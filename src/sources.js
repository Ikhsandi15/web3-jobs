import crypto from 'node:crypto';
import { quickTitlePreFilter, scoreJob, stripHtml } from './scorer.js';

const GREENHOUSE_BOARDS = [
  { slug: 'okx', company: 'OKX' },
  { slug: 'bybit', company: 'Bybit' },
  { slug: 'coinbase', company: 'Coinbase' },
  { slug: 'ripple', company: 'Ripple' },
  { slug: 'bitgo', company: 'BitGo' },
  { slug: 'fireblocks', company: 'Fireblocks' },
  { slug: 'consensys', company: 'Consensys' },
  { slug: 'aptoslabs', company: 'Aptos Labs' },
  { slug: 'gemini', company: 'Gemini' },
  { slug: 'layerzerolabs', company: 'LayerZero Labs' },
  { slug: 'bitpanda', company: 'Bitpanda' },
  { slug: 'openzeppelin', company: 'OpenZeppelin' },
  { slug: 'b2c2', company: 'B2C2' }
];

const ASHBY_BOARDS = [
  { slug: 'polymarket', company: 'Polymarket' },
  { slug: 'phantom', company: 'Phantom' },
  { slug: 'safe', company: 'Safe' },
  { slug: 'alchemy', company: 'Alchemy' },
  { slug: 'turnkey', company: 'Turnkey' },
  { slug: 'morpho', company: 'Morpho' },
  { slug: 'uniswap', company: 'Uniswap Labs' },
  { slug: 'helius', company: 'Helius' },
  { slug: 'compound', company: 'Compound' },
  { slug: 'paradigm', company: 'Paradigm' },
  { slug: 'kalshi', company: 'Kalshi' },
  { slug: 'sardine', company: 'Sardine' },
  { slug: 'paxos', company: 'Paxos' },
  { slug: 'quicknode', company: 'QuickNode' },
  { slug: 'circle', company: 'Circle' },
  { slug: 'opensea', company: 'OpenSea' },
  { slug: 'dune', company: 'Dune' }
];

const LEVER_BOARDS = [
  { slug: 'binance', company: 'Binance' },
  { slug: 'certik', company: 'CertiK' },
  { slug: 'coingecko', company: 'CoinGecko' },
  { slug: 'gate', company: 'Gate.io' },
  { slug: 'moonpay', company: 'MoonPay' },
  { slug: 'swissborg', company: 'SwissBorg' },
  { slug: 'immutable', company: 'Immutable' }
];

function makeId(source, key) {
  return crypto.createHash('sha1').update(`${source}::${key}`).digest('hex').slice(0, 14);
}

async function fetchJson(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Web3AdminHunter/1.0 (Non-Tech Job Aggregator)',
        'Accept': 'application/json'
      },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Web3AdminHunter/1.0 (Non-Tech Job Aggregator)'
      },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      results[cur] = await fn(items[cur], cur);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function fetchGreenhouseBoard({ slug, company }) {
  const data = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`);
  const list = Array.isArray(data.jobs) ? data.jobs : [];
  // Pre-filter by title before fetching full job descriptions to keep scans super fast and polite
  const candidates = list.filter((item) => quickTitlePreFilter(item.title).pass).slice(0, 35);

  const enriched = await mapWithConcurrency(candidates, 5, async (item) => {
    let content = '';
    let departments = [];
    try {
      const detail = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs/${item.id}`, 8000);
      content = detail.content || '';
      departments = Array.isArray(detail.departments) ? detail.departments.map((d) => d.name) : [];
    } catch {
      content = '';
    }
    const location = item.location?.name || 'Remote';
    return {
      id: makeId('greenhouse', `${slug}-${item.id}`),
      title: item.title,
      company,
      location,
      isRemote: /remote|global|anywhere|apac/i.test(location),
      department: departments.join(', '),
      employmentType: 'Full-Time',
      salary: '',
      description: stripHtml(content).slice(0, 5000),
      applyUrl: item.absolute_url,
      postedAt: item.updated_at || null,
      source: `Greenhouse (${company})`,
      sourceType: 'company_ats'
    };
  });

  return { fetched: list.length, jobs: enriched };
}

async function fetchAshbyBoard({ slug, company }) {
  const data = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
  const list = Array.isArray(data.jobs) ? data.jobs : [];
  const jobs = list.map((item) => {
    const loc = item.location || (item.isRemote ? 'Remote' : 'Unspecified');
    const comp = item.compensation?.compensationTierSummary || '';
    return {
      id: makeId('ashby', `${slug}-${item.id}`),
      title: item.title,
      company,
      location: item.isRemote && !/remote/i.test(loc) ? `${loc} (Remote)` : loc,
      isRemote: Boolean(item.isRemote) || /remote|global|anywhere/i.test(loc),
      department: [item.department, item.team].filter(Boolean).join(' / '),
      employmentType: item.employmentType || 'Full-Time',
      salary: comp,
      description: String(item.descriptionPlain || stripHtml(item.descriptionHtml || '')).slice(0, 5000),
      applyUrl: item.applyUrl || item.jobUrl,
      postedAt: item.publishedAt || null,
      source: `Ashby (${company})`,
      sourceType: 'company_ats'
    };
  });
  return { fetched: list.length, jobs };
}

async function fetchLeverBoard({ slug, company }) {
  const list = await fetchJson(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  if (!Array.isArray(list)) return { fetched: 0, jobs: [] };
  const jobs = list.map((item) => {
    const loc = item.categories?.location || 'Remote';
    const wp = item.workplaceType || '';
    const listsText = Array.isArray(item.lists)
      ? item.lists.map((l) => `${l.text}: ${stripHtml(l.content)}`).join(' ')
      : '';
    return {
      id: makeId('lever', `${slug}-${item.id}`),
      title: item.text,
      company,
      location: wp === 'remote' && !/remote/i.test(loc) ? `${loc} (Remote)` : loc,
      isRemote: wp === 'remote' || /remote|global|anywhere/i.test(loc),
      department: item.categories?.team || item.categories?.department || '',
      employmentType: item.categories?.commitment || 'Full-Time',
      salary: item.salaryRange
        ? `${item.salaryRange.currency || '$'}${item.salaryRange.min}–${item.salaryRange.max} / ${item.salaryRange.interval || 'yr'}`
        : '',
      description: `${item.descriptionPlain || ''} ${listsText}`.slice(0, 5000),
      applyUrl: item.hostedUrl || item.applyUrl,
      postedAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
      source: `Lever (${company})`,
      sourceType: 'company_ats'
    };
  });
  return { fetched: list.length, jobs };
}

async function fetchCryptocurrencyJobsRss() {
  const xml = await fetchText('https://cryptocurrencyjobs.co/index.xml', 10000);
  const rawItems = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const getTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      if (!m) return '';
      return m[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').trim();
    };
    const rawTitle = stripHtml(getTag('title'));
    const link = getTag('link');
    const pubDate = getTag('pubDate');
    const desc = stripHtml(getTag('description'));
    if (!rawTitle || !link) continue;

    let title = rawTitle;
    let company = 'Web3 Company';
    const atIdx = rawTitle.lastIndexOf(' at ');
    if (atIdx > 0) {
      title = rawTitle.slice(0, atIdx).trim();
      company = rawTitle.slice(atIdx + 4).trim();
    }
    rawItems.push({ rawTitle, title, company, link, pubDate, desc });
  }

  // Enrich non-tech candidates by fetching the full HTML listing page so hidden geo-locks & full requirements are caught
  const candidates = rawItems.filter((it) => quickTitlePreFilter(it.title).pass).slice(0, 20);
  const enriched = await mapWithConcurrency(candidates, 4, async (it) => {
    let fullDesc = it.desc;
    let location = /remote|anywhere/i.test(`${it.rawTitle} ${it.desc}`) ? 'Remote (Global)' : 'Check Listing';
    let salary = '';

    try {
      const html = await fetchText(it.link, 9000);
      const plain = stripHtml(html);
      if (plain.length > fullDesc.length) {
        fullDesc = plain.slice(0, 6000);
      }
      // Check explicit global remote wording FIRST so "we have people based in NY..." doesn't overwrite true global remote
      const basedMatch = plain.match(/can be based in ([^.\n]{3,80})/i) || plain.match(/(?:role|position)\s+(?:is|will be)\s+based in ([^.\n]{3,60})/i);
      if (basedMatch && !/remote|anywhere|global/i.test(basedMatch[1])) {
        location = basedMatch[1].trim();
      } else if (/hire from any geographical location|work remotely from anywhere|100% remote with no geographical restrictions/i.test(plain)) {
        location = 'Worldwide Remote';
      }
      const salMatch = plain.match(/(\$[\d,]+(?:\s*[-–]\s*\$?[\d,]+)?(?:\s*USD)?(?:\s*\/\s*(?:yr|year|mo|month))?)/i);
      if (salMatch) salary = salMatch[1];
    } catch {
      // Fallback to RSS summary if detail page fetch fails
    }

    return {
      id: makeId('ccj', it.link),
      title: it.title,
      company: it.company,
      location,
      isRemote: /remote|anywhere|worldwide|global/i.test(location),
      department: 'Web3',
      employmentType: 'Full-Time',
      salary,
      description: fullDesc.slice(0, 5000),
      applyUrl: it.link,
      postedAt: it.pubDate ? new Date(it.pubDate).toISOString() : null,
      source: 'CryptocurrencyJobs.co',
      sourceType: 'web3_board'
    };
  });

  return { fetched: rawItems.length, jobs: enriched };
}

async function fetchRemoteOk() {
  const list = await fetchJson('https://remoteok.com/api', 12000);
  if (!Array.isArray(list)) return { fetched: 0, jobs: [] };
  const rawJobs = list.filter((x) => x && x.id && x.position);
  const jobs = rawJobs.map((item) => {
    const sal = item.salary_min && item.salary_max
      ? `$${Number(item.salary_min).toLocaleString()}–$${Number(item.salary_max).toLocaleString()}/yr`
      : '';
    return {
      id: makeId('remoteok', item.id),
      title: item.position,
      company: item.company || 'Remote Company',
      location: item.location || 'Worldwide Remote',
      isRemote: true,
      department: Array.isArray(item.tags) ? item.tags.join(', ') : '',
      employmentType: 'Full-Time',
      salary: sal,
      description: stripHtml(item.description || '').slice(0, 5000),
      applyUrl: item.apply_url || item.url,
      postedAt: item.date || null,
      source: 'RemoteOK',
      sourceType: 'general_board'
    };
  });
  return { fetched: rawJobs.length, jobs };
}

async function fetchHimalayas() {
  const data = await fetchJson('https://himalayas.app/jobs/api?limit=50', 12000);
  const rawJobs = Array.isArray(data.jobs) ? data.jobs : [];
  const jobs = rawJobs.map((item) => {
    const locs = Array.isArray(item.locationRestrictions) && item.locationRestrictions.length > 0
      ? item.locationRestrictions.join(', ')
      : 'Worldwide Remote';
    const sal = item.minSalary && item.maxSalary
      ? `${item.currency || '$'}${Number(item.minSalary).toLocaleString()}–${Number(item.maxSalary).toLocaleString()}/yr`
      : '';
    return {
      id: makeId('himalayas', item.guid || item.applicationLink || item.title),
      title: item.title,
      company: item.companyName || 'Remote Company',
      location: locs,
      isRemote: true,
      department: Array.isArray(item.categories) ? item.categories.join(', ') : '',
      employmentType: item.employmentType || 'Full-Time',
      salary: sal,
      description: stripHtml(item.description || item.excerpt || '').slice(0, 5000),
      applyUrl: item.applicationLink || item.guid,
      postedAt: item.pubDate ? new Date(item.pubDate * 1000).toISOString() : null,
      source: 'Himalayas',
      sourceType: 'general_board'
    };
  });
  return { fetched: rawJobs.length, jobs };
}

async function fetchCryptoJobsListRss() {
  const xml = await fetchText('https://cryptojobslist.com/rss', 12000);
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const getTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      if (!m) return '';
      return m[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').trim();
    };
    const rawTitle = stripHtml(getTag('title'));
    const link = getTag('link');
    const pubDate = getTag('pubDate');
    const creator = stripHtml(getTag('dc:creator'));
    const desc = stripHtml(getTag('content:encoded') || getTag('description'));
    if (!rawTitle || !link) continue;

    let title = rawTitle;
    let company = creator || 'Web3 Company';
    const atIdx = rawTitle.lastIndexOf(' at ');
    if (atIdx > 0) {
      title = rawTitle.slice(0, atIdx).trim();
      company = rawTitle.slice(atIdx + 4).trim();
    }

    // Extract location hint from description if present
    let location = 'Remote (Global)';
    const locMatch = desc.match(/Location:\s*([^\n.|]{2,60})/i);
    if (locMatch) {
      location = locMatch[1].trim();
    } else if (!/remote/i.test(`${rawTitle} ${desc}`)) {
      location = 'Remote / Check Listing';
    }

    // Extract salary hint if present
    let salary = '';
    const salMatch = desc.match(/(\$[\d,]+k?\s*[-–]\s*\$?[\d,]+k?(?:\s*\/\s*(?:yr|year|mo|month))?)/i);
    if (salMatch) salary = salMatch[1];

    items.push({
      id: makeId('cjl', link),
      title,
      company,
      location,
      isRemote: /remote|global|anywhere/i.test(`${location} ${desc}`),
      department: 'Web3',
      employmentType: /part[- ]?time/i.test(desc) ? 'Part-Time' : 'Full-Time',
      salary,
      description: desc.slice(0, 4500),
      applyUrl: link,
      postedAt: pubDate ? new Date(pubDate).toISOString() : null,
      source: 'CryptoJobsList',
      sourceType: 'web3_board'
    });
  }
  return { fetched: items.length, jobs: items };
}

export async function runFullScan(profile) {
  const sourceTasks = [
    ...GREENHOUSE_BOARDS.map((b) => ({ name: `Greenhouse:${b.company}`, run: () => fetchGreenhouseBoard(b) })),
    ...ASHBY_BOARDS.map((b) => ({ name: `Ashby:${b.company}`, run: () => fetchAshbyBoard(b) })),
    ...LEVER_BOARDS.map((b) => ({ name: `Lever:${b.company}`, run: () => fetchLeverBoard(b) })),
    { name: 'CryptoJobsList RSS', run: fetchCryptoJobsListRss },
    { name: 'CryptocurrencyJobs RSS', run: fetchCryptocurrencyJobsRss },
    { name: 'RemoteOK API', run: fetchRemoteOk },
    { name: 'Himalayas API', run: fetchHimalayas }
  ];

  let totalFetched = 0;
  const sourceResults = [];
  const allRawJobs = [];

  const settled = await mapWithConcurrency(sourceTasks, 6, async (task) => {
    const started = Date.now();
    try {
      const res = await task.run();
      return {
        name: task.name,
        ok: true,
        fetched: res.fetched,
        jobs: res.jobs,
        ms: Date.now() - started
      };
    } catch (err) {
      return {
        name: task.name,
        ok: false,
        fetched: 0,
        jobs: [],
        error: err.message,
        ms: Date.now() - started
      };
    }
  });

  for (const r of settled) {
    totalFetched += r.fetched;
    sourceResults.push({
      name: r.name,
      ok: r.ok,
      fetched: r.fetched,
      ms: r.ms,
      error: r.error || null
    });
    if (r.ok && Array.isArray(r.jobs)) {
      allRawJobs.push(...r.jobs);
    }
  }

  // Deduplicate by normalized company + title
  const seen = new Set();
  const scoredJobs = [];

  for (const job of allRawJobs) {
    const dedupKey = `${String(job.company || '').toLowerCase().trim()}::${String(job.title || '').toLowerCase().trim()}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const scoring = scoreJob(job, profile);
    if (scoring.excluded) continue;

    scoredJobs.push({
      ...job,
      scoring
    });
  }

  scoredJobs.sort((a, b) => {
    if (b.scoring.score !== a.scoring.score) return b.scoring.score - a.scoring.score;
    return String(b.postedAt || '').localeCompare(String(a.postedAt || ''));
  });

  const threshold = Number(profile.minScoreThreshold || 75);
  const highMatch = scoredJobs.filter((j) => j.scoring.score >= threshold).length;
  const stretch = scoredJobs.filter((j) => j.scoring.score >= 60 && j.scoring.score < threshold).length;
  const sourcesOk = sourceResults.filter((s) => s.ok).length;

  return {
    lastScannedAt: new Date().toISOString(),
    stats: {
      totalFetched,
      nonTechCandidates: scoredJobs.length,
      highMatch,
      stretch,
      sourcesOk,
      sourcesTotal: sourceResults.length
    },
    sourceResults,
    jobs: scoredJobs
  };
}
