import fs from 'node:fs';
import path from 'node:path';
import { loadProfile, saveJobsState, OUTPUT_DIR, jobsToCsv, loadTracker } from './store.js';
import { runFullScan } from './sources.js';

const profile = loadProfile();
console.log(`[Web3 Admin Hunter] Starting live scan across verified Web3 job boards (min score target: >=${profile.minScoreThreshold}%)...`);

const state = await runFullScan(profile);
saveJobsState(state);

const tracker = loadTracker();
const highJobs = state.jobs.filter((j) => j.scoring.score >= (profile.minScoreThreshold || 75));
const csvPath = path.join(OUTPUT_DIR, 'web3_high_match_jobs.csv');
fs.writeFileSync(csvPath, jobsToCsv(highJobs, tracker), 'utf8');

console.log('\n=== SCAN SUMMARY ===');
console.log(`Sources OK         : ${state.stats.sourcesOk}/${state.stats.sourcesTotal}`);
console.log(`Total Raw Fetched  : ${state.stats.totalFetched}`);
console.log(`Non-Tech Passed    : ${state.stats.nonTechCandidates}`);
console.log(`High Match (>=${profile.minScoreThreshold}%) : ${state.stats.highMatch}`);
console.log(`Stretch (60-74%)   : ${state.stats.stretch}`);
console.log(`CSV Exported       : ${csvPath}`);

console.log('\n=== TOP 15 HIGH-CHANCE JOBS ===');
for (const j of state.jobs.slice(0, 15)) {
  console.log(`[${j.scoring.score}%] ${j.title} @ ${j.company} | ${j.location} | Angle: ${j.scoring.recommendedCvAngle}`);
  console.log(`       Apply: ${j.applyUrl}`);
}
