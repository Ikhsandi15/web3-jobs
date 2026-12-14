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
  location: 'Worldwide Remote',
  description: 'Write Solidity smart contracts and Rust backend for DeFi protocols across multiple chains.',
  sourceType: 'company_ats'
}, profile);
assert.equal(techRes.excluded, true, 'Technical role should be excluded');

// 2. US-only & Singapore/Malaysia location-bound remote must be excluded
const usOnlyRes = scoreJob({
  title: 'Operations Associate',
  company: 'Coinbase',
  location: 'Remote - USA',
  description: 'Support operations and spreadsheets for US customers with full time benefits.',
  sourceType: 'company_ats'
}, profile);
assert.equal(usOnlyRes.excluded, true, 'Remote - USA should be excluded');

const sgBoundRes = scoreJob({
  title: 'Operations Associate',
  company: 'CoinGecko',
  location: 'Selangor (Remote)',
  description: 'Support daily operations and customer inquiries across channels with strict SOP and SLA compliance.',
  sourceType: 'company_ats'
}, profile);
assert.equal(sgBoundRes.excluded, true, 'Selangor (Remote) location-bound should be excluded');

// 3. Hidden US company vehicle / Cayman Islands / 5+ years must be excluded
const hiddenUsRes = scoreJob({
  title: 'Commercial Operations Associate',
  company: 'CleanSpark',
  location: 'Worldwide Remote',
  description: 'Full-time remote role. This position may involve duties that require operation of a company vehicle or travel between job sites. Candidates must be insurable under our vehicle insurance policy.',
  sourceType: 'web3_board'
}, profile);
assert.equal(hiddenUsRes.excluded, true, 'Hidden US vehicle/site travel should be excluded');

const fiveYrRes = scoreJob({
  title: 'Operations Specialist',
  company: 'Web3 Corp',
  location: 'Worldwide Remote',
  description: 'You must have at least 5+ years of relevant experience managing institutional treasury operations, reconciliation, and risk frameworks across exchanges.',
  sourceType: 'company_ats'
}, profile);
assert.equal(fiveYrRes.excluded, true, '5+ years requirement should be excluded');

// 4. Short RSS description (<280 chars) must NEVER score >= 75% (no guessing!)
const shortDescRes = scoreJob({
  title: 'Operations Associate',
  company: 'SomeWeb3',
  location: 'Worldwide Remote',
  description: 'SomeWeb3 is hiring a remote Operations Associate to join their team.',
  sourceType: 'web3_board'
}, profile);
assert.equal(shortDescRes.excluded, false);
assert.ok(shortDescRes.score <= 68, `Short description must be capped <= 68, got ${shortDescRes.score}`);
assert.equal(shortDescRes.tier, 'verify');

// 5. Genuine Global Remote entry-level Web3 Admin/Ops with full description should score >= 75%
const goodRes = scoreJob({
  title: 'Junior Operations & Admin Associate',
  company: 'GlobalWeb3',
  location: 'Worldwide Remote',
  employmentType: 'Full-Time',
  description: 'We hire from any geographical location! Support daily non-technical operations, Google Sheets reconciliation, billing checks, Notion SOP documentation, Discord & Telegram async user support, and onboarding checklists. Open to candidates with 1+ year experience or still in school who care deeply about accuracy and documentation.',
  sourceType: 'company_ats'
}, profile);
assert.equal(goodRes.excluded, false, 'Valid Web3 non-tech global remote job should pass');
assert.ok(goodRes.score >= 75, `Expected score >= 75, got ${goodRes.score}`);
assert.equal(goodRes.techLevel, 'pure_non_tech');

// 6. Tailored CV & Application kit generation
const sampleJob = {
  id: 'test-1',
  title: 'Operations Associate',
  company: 'GlobalWeb3',
  location: 'Worldwide Remote',
  applyUrl: 'https://example.com/apply',
  scoring: goodRes
};
const cvHtml = generateTailoredCvHtml(profile, { angle: 'admin_ops', job: sampleJob });
assert.ok(cvHtml.includes(profile.fullName), 'CV HTML must include user full name');
assert.ok(cvHtml.includes('GlobalWeb3'), 'Tailored CV must mention target company');

const kit = generateApplicationKit(profile, sampleJob);
assert.ok(kit.coverNote.includes('GlobalWeb3'), 'Cover note must mention target company');
assert.ok(kit.dmPitch.length > 40, 'DM pitch must be generated');

// 7. Telegram digest formatter
const msgs = buildTelegramMessages([sampleJob], { sourcesOk: 41, sourcesTotal: 41, totalFetched: 1600 });
assert.equal(msgs.length, 1);
assert.ok(msgs[0].includes('Operations Associate'));

console.log('All strict no-BS filter & CV tests passed! Valid global job filter score:', goodRes.score + '%');
