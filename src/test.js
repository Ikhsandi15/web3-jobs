import assert from 'node:assert/strict';
import { scoreJob } from './scorer.js';
import { generateTailoredCvHtml, generateApplicationKit } from './cv-generator.js';
import { buildTelegramMessages } from './telegram.js';
import { loadProfile } from './store.js';

const profile = loadProfile();

// 1. Technical role must be excluded
const techRes = scoreJob({
  title: 'Senior Solidity Smart Contract Engineer',
  company: 'Uniswap',
  location: 'Remote (Global)',
  description: 'Write Solidity smart contracts and Rust backend.',
  sourceType: 'company_ats'
}, profile);
assert.equal(techRes.excluded, true, 'Technical role should be excluded');

// 2. US-only remote must be excluded for Indonesia applicant
const usOnlyRes = scoreJob({
  title: 'Operations Associate',
  company: 'Coinbase',
  location: 'Remote - USA',
  description: 'Support operations and spreadsheets.',
  sourceType: 'company_ats'
}, profile);
assert.equal(usOnlyRes.excluded, true, 'Remote - USA should be excluded');

// 3. Global remote entry-level Web3 Admin/Ops role should score >= 75%
const goodRes = scoreJob({
  title: 'Junior Operations & Admin Associate',
  company: 'CoinGecko',
  location: 'Worldwide Remote',
  employmentType: 'Full-Time',
  description: 'Support daily operations, Google Sheets reconciliation, billing checks, Notion SOP documentation, Discord & Telegram async support. 1+ year experience.',
  sourceType: 'company_ats'
}, profile);
assert.equal(goodRes.excluded, false, 'Valid Web3 non-tech global remote job should pass');
assert.ok(goodRes.score >= 75, `Expected score >= 75, got ${goodRes.score}`);

// 4. Tailored CV & Application kit generation
const sampleJob = {
  id: 'test-1',
  title: 'Operations Associate',
  company: 'CoinGecko',
  location: 'APAC Remote',
  applyUrl: 'https://example.com/apply',
  scoring: goodRes
};
const cvHtml = generateTailoredCvHtml(profile, { angle: 'admin_ops', job: sampleJob });
assert.ok(cvHtml.includes(profile.fullName), 'CV HTML must include user full name');
assert.ok(cvHtml.includes('CoinGecko'), 'Tailored CV must mention target company');

const kit = generateApplicationKit(profile, sampleJob);
assert.ok(kit.coverNote.includes('CoinGecko'), 'Cover note must mention target company');
assert.ok(kit.dmPitch.length > 40, 'DM pitch must be generated');

// 5. Telegram digest formatter
const msgs = buildTelegramMessages([sampleJob], { sourcesOk: 41, sourcesTotal: 41, totalFetched: 1600 });
assert.equal(msgs.length, 1);
assert.ok(msgs[0].includes('Operations Associate'));

console.log('All unit & smoke tests passed! Good job sample score:', goodRes.score + '%');
