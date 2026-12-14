import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, loadProfile, loadJobsState, loadTracker, jobsToCsv } from './store.js';
import { generateTailoredCvHtml, generateApplicationKit, listCvAngles } from './cv-generator.js';

const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function buildStaticSite() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  copyDir(PUBLIC_DIR, DIST_DIR);

  // Fix asset paths in index.html so GitHub Pages subpath (/web3-jobs/) works cleanly
  const indexPath = path.join(DIST_DIR, 'index.html');
  let indexHtml = fs.readFileSync(indexPath, 'utf8');
  indexHtml = indexHtml
    .replace('href="/styles.css"', 'href="./styles.css"')
    .replace('src="/app.js"', 'src="./app.js"')
    .replace('href="/api/export.csv"', 'href="./output/web3_high_match_jobs.csv"');
  fs.writeFileSync(indexPath, indexHtml, 'utf8');

  const profile = loadProfile();
  const jobsState = loadJobsState();
  const tracker = loadTracker();
  const angles = listCvAngles();

  // Pre-attach application kits for zero-backend static usage
  const kits = {};
  for (const job of jobsState.jobs || []) {
    kits[job.id] = generateApplicationKit(profile, job);
  }

  fs.mkdirSync(path.join(DIST_DIR, 'data'), { recursive: true });
  fs.writeFileSync(
    path.join(DIST_DIR, 'data', 'state.json'),
    JSON.stringify({
      staticMode: true,
      repoUrl: 'https://github.com/Ikhsandi15/web3-jobs',
      profile,
      angles,
      kits,
      ...jobsState
    }, null, 2),
    'utf8'
  );

  // Generate 4 ATS-ready CV HTML files inside dist/cv/
  const cvDir = path.join(DIST_DIR, 'cv');
  fs.mkdirSync(cvDir, { recursive: true });
  for (const angle of angles) {
    const html = generateTailoredCvHtml(profile, { angle: angle.id });
    const filename = angle.id === 'admin_ops'
      ? 'CV_Ikhsandi_Web3_Admin.html'
      : `CV_Ikhsandi_Web3_${angle.id}.html`;
    fs.writeFileSync(path.join(cvDir, filename), html, 'utf8');
  }

  // Export CSV snapshot
  const outDir = path.join(DIST_DIR, 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const th = Number(profile.minScoreThreshold || 75);
  const highJobs = (jobsState.jobs || []).filter((j) => (j.scoring?.score || 0) >= th);
  fs.writeFileSync(path.join(outDir, 'web3_high_match_jobs.csv'), jobsToCsv(highJobs, tracker), 'utf8');

  console.log(`[Build Static] Built GitHub Pages bundle at ${DIST_DIR} (${(jobsState.jobs || []).length} jobs, ${angles.length} CVs)`);
}

buildStaticSite();
