import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadProfile,
  saveProfile,
  loadJobsState,
  saveJobsState,
  loadTracker,
  updateJobStatus,
  jobsToCsv,
  OUTPUT_DIR
} from './store.js';
import { runFullScan } from './sources.js';
import { scoreJob } from './scorer.js';
import { generateTailoredCvHtml, generateApplicationKit, listCvAngles } from './cv-generator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const PORT = Number(process.env.PORT || 3737);

let scanInProgress = false;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, reqPath) {
  const clean = reqPath === '/' ? '/index.html' : reqPath;
  const full = path.resolve(PUBLIC_DIR, `.${clean}`);
  if (!full.startsWith(PUBLIC_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(full);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/state' && req.method === 'GET') {
      const profile = loadProfile();
      const jobsState = loadJobsState();
      const tracker = loadTracker();
      return sendJson(res, 200, {
        scanInProgress,
        profile,
        tracker,
        angles: listCvAngles(),
        ...jobsState
      });
    }

    if (pathname === '/api/scan' && req.method === 'POST') {
      if (scanInProgress) {
        return sendJson(res, 409, { error: 'Scan sedang berjalan, tunggu sebentar.' });
      }
      scanInProgress = true;
      try {
        const profile = loadProfile();
        const state = await runFullScan(profile);
        saveJobsState(state);
        const tracker = loadTracker();
        // Auto-refresh CSV snapshot
        const highJobs = state.jobs.filter((j) => j.scoring.score >= (profile.minScoreThreshold || 75));
        fs.writeFileSync(path.join(OUTPUT_DIR, 'web3_high_match_jobs.csv'), jobsToCsv(highJobs, tracker), 'utf8');
        return sendJson(res, 200, { ok: true, ...state });
      } finally {
        scanInProgress = false;
      }
    }

    if (pathname === '/api/profile' && req.method === 'PUT') {
      const patch = await readBody(req);
      const current = loadProfile();
      const updated = { ...current, ...patch };
      saveProfile(updated);

      // Re-score cached jobs against new threshold/profile
      const state = loadJobsState();
      if (Array.isArray(state.jobs) && state.jobs.length > 0) {
        state.jobs = state.jobs.map((j) => ({
          ...j,
          scoring: scoreJob(j, updated)
        })).filter((j) => !j.scoring.excluded);
        state.jobs.sort((a, b) => b.scoring.score - a.scoring.score);
        const th = Number(updated.minScoreThreshold || 75);
        state.stats.highMatch = state.jobs.filter((j) => j.scoring.score >= th).length;
        state.stats.stretch = state.jobs.filter((j) => j.scoring.score >= 60 && j.scoring.score < th).length;
        saveJobsState(state);
      }

      // Regenerate main master CV file
      const masterHtml = generateTailoredCvHtml(updated, { angle: 'admin_ops' });
      fs.writeFileSync(path.join(OUTPUT_DIR, 'CV_Ikhsandi_Web3_Admin.html'), masterHtml, 'utf8');

      return sendJson(res, 200, { ok: true, profile: updated });
    }

    if (pathname.startsWith('/api/tracker/') && req.method === 'PATCH') {
      const jobId = decodeURIComponent(pathname.slice('/api/tracker/'.length));
      const patch = await readBody(req);
      const entry = updateJobStatus(jobId, patch);
      return sendJson(res, 200, { ok: true, jobId, entry });
    }

    if (pathname === '/api/kit' && req.method === 'GET') {
      const jobId = url.searchParams.get('jobId');
      const profile = loadProfile();
      const state = loadJobsState();
      const job = state.jobs.find((j) => j.id === jobId);
      if (!job) return sendJson(res, 404, { error: 'Job tidak ditemukan' });
      const kit = generateApplicationKit(profile, job);
      return sendJson(res, 200, { ok: true, kit });
    }

    if (pathname === '/api/cv/preview' && req.method === 'GET') {
      const profile = loadProfile();
      const jobId = url.searchParams.get('jobId');
      const angleParam = url.searchParams.get('angle');
      let job = null;
      if (jobId) {
        const state = loadJobsState();
        job = state.jobs.find((j) => j.id === jobId) || null;
      }
      const angle = angleParam || job?.scoring?.recommendedCvAngle || 'admin_ops';
      const html = generateTailoredCvHtml(profile, { angle, job });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    if (pathname === '/api/export.csv' && req.method === 'GET') {
      const profile = loadProfile();
      const state = loadJobsState();
      const tracker = loadTracker();
      const minScore = Number(url.searchParams.get('minScore') || profile.minScoreThreshold || 75);
      const filtered = state.jobs.filter((j) => j.scoring.score >= minScore);
      const csv = jobsToCsv(filtered, tracker);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="web3_non_tech_jobs_${minScore}plus.csv"`
      });
      res.end(csv);
      return;
    }

    return serveStatic(res, pathname);
  } catch (err) {
    console.error('[Server Error]', err);
    return sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Web3 Admin Hunter Dashboard running at http://127.0.0.1:${PORT}\n`);
});
