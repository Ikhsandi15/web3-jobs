import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const OUTPUT_DIR = path.join(ROOT_DIR, 'output');

const PROFILE_PATH = path.join(DATA_DIR, 'profile.json');
const JOBS_PATH = path.join(DATA_DIR, 'jobs.json');
const TRACKER_PATH = path.join(DATA_DIR, 'tracker.json');

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

export function loadProfile() {
  ensureDirs();
  return JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8'));
}

export function saveProfile(profile) {
  ensureDirs();
  fs.writeFileSync(PROFILE_PATH, JSON.stringify(profile, null, 2), 'utf8');
  return profile;
}

export function loadJobsState() {
  ensureDirs();
  if (!fs.existsSync(JOBS_PATH)) {
    return {
      lastScannedAt: null,
      stats: { totalFetched: 0, nonTechCandidates: 0, highMatch: 0, stretch: 0, sourcesOk: 0, sourcesTotal: 0 },
      sourceResults: [],
      jobs: []
    };
  }
  return JSON.parse(fs.readFileSync(JOBS_PATH, 'utf8'));
}

export function saveJobsState(state) {
  ensureDirs();
  fs.writeFileSync(JOBS_PATH, JSON.stringify(state, null, 2), 'utf8');
  return state;
}

export function loadTracker() {
  ensureDirs();
  if (!fs.existsSync(TRACKER_PATH)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(TRACKER_PATH, 'utf8'));
}

export function saveTracker(tracker) {
  ensureDirs();
  fs.writeFileSync(TRACKER_PATH, JSON.stringify(tracker, null, 2), 'utf8');
  return tracker;
}

export function updateJobStatus(jobId, patch) {
  const tracker = loadTracker();
  const prev = tracker[jobId] || { status: 'new', notes: '', updatedAt: null };
  tracker[jobId] = {
    ...prev,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  saveTracker(tracker);
  return tracker[jobId];
}

export function jobsToCsv(jobs, tracker = {}) {
  const headers = [
    'Score',
    'Tier',
    'Status',
    'Title',
    'Company',
    'Location',
    'EmploymentType',
    'Salary',
    'CVAngle',
    'Source',
    'PostedAt',
    'ApplyURL'
  ];
  const esc = (v) => {
    const s = String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
    return `"${s}"`;
  };
  const rows = jobs.map((j) => [
    j.scoring.score,
    j.scoring.tier,
    tracker[j.id]?.status || 'new',
    j.title,
    j.company,
    j.location,
    j.employmentType,
    j.salary || 'Monthly (Unlisted)',
    j.scoring.recommendedCvAngle,
    j.source,
    j.postedAt || '',
    j.applyUrl
  ].map(esc).join(','));

  return [headers.join(','), ...rows].join('\n');
}
