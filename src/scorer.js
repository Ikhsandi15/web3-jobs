// Strict, honest, multi-factor Filter Match Engine for Indonesia-eligible Non-Technical Web3 Monthly Jobs
// Note: Score = text/criteria filter match (0-100), NOT a guaranteed acceptance probability.

const TECH_EXCLUDE_PATTERNS = [
  /\b(software|backend|back-end|frontend|front-end|full[- ]?stack|blockchain|smart contract|protocol|devops|sre|infrastructure|platform|systems|embedded|mobile|ios|android|cloud|network|security|data|ml|machine learning|ai|qa automation|automation|test|release|solutions|sales|field|customer|support|forward deployed|site reliability)\s+(engineer|developer|architect|programmer)\b/i,
  /\b(engineer|developer|programmer|architect|sdet|devops|sysadmin|cryptographer|penetration tester|pentester|red team|technicien)\b/i,
  /\b(database|systems?|system|it|network|linux|cloud|salesforce|jira|workday|security)\s+administrator\b/i,
  /\b(security operations|secops|devsecops|techops|soc analyst|technical support team lead|it support|helpdesk technician|systems?\s*&\s*networks?)\b/i,
  /\b(solidity|rust|golang|go developer|c\+\+|python developer|typescript developer|react developer|node\.js developer|smart contract auditor|zk[- ]?proof|evm core|mev researcher|quant|quantitative|algorithmic trader|trading strategist)\b/i,
  /\b(data scientist|research scientist|ai researcher|applied scientist|security researcher|cryptography researcher)\b/i,
  /\b(product designer|ui\/ux designer|ux designer|brand designer|graphic designer|motion designer|3d artist|video editor|illustrator|creative specialist|creative operations)\b/i
];

const FOREIGN_LANGUAGE_OR_COUNTRY_ROLE_PATTERNS = [
  /\b(swedish|dutch|german|french|spanish|portuguese|mandarin|cantonese|chinese|japanese|korean|vietnamese|thai|turkish|polish|italian|russian|arabic|hebrew|czech|hungarian|persian|farsi|urdu|hindi|ukrainian|greek|romanian|juridique)\s*(speaker|support|speaking|only|native|fluent)?\b/i,
  /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/,
  /\b(vietnam|korea|turkey|poland|brazil|latam|western europe|mini eu|\[eu\]|uk only|usa only|pakistan|india|nigeria|philippines)\b/i
];

const SENIOR_BARRIER_PATTERNS = [
  /\b(chief\s+\w+\s+officer|ceo|cfo|coo|cto|cmo|cpo|ciso|cco|vp\b|vice president|svp|evp|managing director|general counsel|deputy general counsel|partner\b|head of\b|director\b|senior director|principal\b|staff\s+)\b/i,
  /\b(attorney|lawyer|legal counsel|corporate counsel|regulatory counsel|tax director|controller|actuary|cpa\b|legal assistant|paralegal)\b/i,
  /\b(institutional sales|enterprise sales|enterprise account executive|account executive|business development director|sales director|bd lead)\b/i,
  /\b(senior\s+(manager|lead|counsel|economist|trader|partner|strategist|recruiter|accountant|sales))\b/i
];

const NON_MONTHLY_EXCLUDE_PATTERNS = [
  /\b(unpaid|volunteer|commission[- ]only|bounty[- ]only|no salary|equity[- ]only)\b/i,
  /\b(full training provide|hillside assets limited)\b/i
];

const HIDDEN_MISMATCH_DESC_PATTERNS = [
  /\b(company vehicle|vehicle insurance policy|travel between job sites|operate a company vehicle)\b/i,
  /\b(cayman islands|grand cayman)\b/i,
  /\b(term sheet drafting|investment memos|source potential investments|venture capital|deal negotiation)\b/i,
  /\b(oracle primavera|construction management|capital expenditure|capex procurement)\b/i,
  /\b(must be located in|must reside in|must be based in|authorized to work in|legally eligible to work in|eligible to work in)\s+(the\s+)?(us|u\.s\.|united states|uk|united kingdom|canada|europe|eu|singapore|malaysia|australia|japan|germany|ireland)\b/i,
  /\b(us citizens? only|u\.s\. citizens? only|singapore citizens? or pr|malaysian citizens? only|location-bound)\b/i
];

const PRIMARY_ADMIN_OPS_PATTERNS = [
  /\b(admin|administrative|virtual assistant|executive assistant|office manager|office coordinator|operations assistant|operations coordinator|operations specialist|operations associate|ops associate|ops specialist|ops coordinator|business operations|bizops|back[- ]?office|listing operations|token operations|payment operations|settlement operations|treasury operations|onboarding specialist|onboarding coordinator|project coordinator|program coordinator|people operations|hr operations|hr coordinator|talent coordinator|recruiting coordinator|workplace coordinator|data entry|catalog operations|content operations)\b/i
];

const SECONDARY_SUPPORT_MOD_PATTERNS = [
  /\b(customer support|user support|client support|member support|community support|support specialist|support associate|support agent|support representative|support analyst|customer experience|cx specialist|cx associate|customer service|helpdesk|service desk|community manager|community moderator|moderator|community associate|community coordinator|community lead|discord|telegram|trust\s*&\s*safety|trust and safety|kyc|aml|compliance analyst|compliance associate|compliance specialist|compliance operations|fraud analyst|risk analyst|risk operations|investigations analyst|dispute|chargeback|moderation|social media|content moderator|research analyst|junior analyst|market operations|vip support|vip operations|vip host|account coordinator|client services|customer success associate|customer success specialist)\b/i
];

const ADJACENT_NONTECH_PATTERNS = [
  /\b(operations|coordinator|assistant|specialist|associate|analyst|administrator|clerk|support|onboarding|documentation|technical writer|knowledge base|billing|payroll|accounts payable|accounts receivable|bookkeeper|finance associate|finance operations|events coordinator|marketing coordinator|growth coordinator|partnerships coordinator|ecosystem coordinator)\b/i
];

// Any single-country / foreign city location that is NOT Indonesia and NOT explicitly Global/Worldwide/APAC/SEA
const LOCKED_NON_INDONESIA_REGION_PATTERNS = [
  /\b(us only|u\.s\. only|united states|usa\b|north america|remote\s*[-–/]\s*us\b|remote\s*[-–/]\s*usa\b|remote\s*\(usa\)|remote-us|remote\s*[-–/]\s*uk\b|united kingdom|canada|ireland|luxembourg|germany|frankfurt|france|paris|netherlands|amsterdam|austria|vienna|poland|spain|madrid|portugal|lisbon|italy|switzerland|zurich|zug|lausanne|geneva|sweden|norway|denmark|belgium|malta|sliema|hungary|budapest|czech|prague|turkey|istanbul|europe\b|emea\b|latam\b|latin america|brazil|argentina|mexico|colombia|chile|australia|sydney|melbourne|new zealand|israel|tel aviv|madagascar|nigeria|south africa|kenya|egypt|uae|dubai|abu dhabi|saudi|qatar|bahrain|pakistan|india|bangalore|bengaluru|karnataka|mumbai|japan|tokyo|korea|seoul|taiwan|taipei|vietnam|manila|philippines|hong kong|singapore|malaysia|selangor|kuala lumpur|california|new york|san francisco|los angeles|austin|texas|miami|florida|chicago|boston|seattle|arizona|scottsdale|palo alto|san jose|british columbia|ontario|london|dublin|berlin|cayman)\b/i
];

const INDONESIA_OR_GLOBAL_PATTERNS = [
  /\b(worldwide|global|anywhere|remote\s*\(global\)|remote\s*-\s*global|fully remote|distributed|apac|asia|southeast asia|sea\b|indonesia|jakarta|bali|bandung|surabaya|yogyakarta|utc\+7|utc\+8)\b/i
];

const SKILL_SIGNALS = [
  { key: 'Sheets/Excel & Data', regex: /\b(excel|google sheets|spreadsheet|data entry|reconcil|ledger|reporting|dashboard|database|sql|accuracy|audit|csv)\b/i, weight: 5 },
  { key: 'Support & Troubleshooting', regex: /\b(support|ticket|zendesk|intercom|freshdesk|troubleshoot|triage|customer|client|onboarding|escalat|inquiry|inquiries|helpdesk)\b/i, weight: 5 },
  { key: 'Ops & Admin Workflows', regex: /\b(operations|administrative|scheduling|calendar|coordination|billing|invoice|payment|subscription|back[- ]?office|workflow|process|sop)\b/i, weight: 5 },
  { key: 'Async Collaboration Tools', regex: /\b(notion|slack|jira|trello|asana|linear|google workspace|documentation|checklist|guide|async|asynchronous|remote)\b/i, weight: 4 },
  { key: 'Web3 / Crypto Literacy', regex: /\b(web3|crypto|cryptocurrency|blockchain|defi|wallet|nft|token|exchange|on[- ]?chain|discord|telegram|dao|kyc|aml|staking)\b/i, weight: 4 },
  { key: 'QA & Attention to Detail', regex: /\b(detail|quality|qa|verify|verification|testing|bug report|check|compliance|review|policy)\b/i, weight: 3 }
];

export function stripHtml(html = '') {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function quickTitlePreFilter(title = '') {
  const t = String(title).trim();
  if (!t) return { pass: false, reason: 'Empty title' };
  for (const p of TECH_EXCLUDE_PATTERNS) {
    if (p.test(t)) return { pass: false, reason: 'Technical/Engineering role' };
  }
  for (const p of SENIOR_BARRIER_PATTERNS) {
    if (p.test(t)) return { pass: false, reason: 'Senior/Executive/Legal barrier' };
  }
  const hasNonTechSignal =
    PRIMARY_ADMIN_OPS_PATTERNS.some((p) => p.test(t)) ||
    SECONDARY_SUPPORT_MOD_PATTERNS.some((p) => p.test(t)) ||
    ADJACENT_NONTECH_PATTERNS.some((p) => p.test(t));

  if (!hasNonTechSignal) {
    return { pass: false, reason: 'Outside target non-tech admin/ops/support scope' };
  }
  return { pass: true };
}

function detectCvAngle(title, text) {
  const combined = `${title} ${text.slice(0, 1200)}`;
  if (/\b(community|moderator|discord|telegram|social media|ambassador)\b/i.test(title)) {
    return 'community_mod';
  }
  if (/\b(support|customer|user|client|helpdesk|cx|onboarding|vip|trust\s*&\s*safety)\b/i.test(title)) {
    return 'support_onboarding';
  }
  if (/\b(data entry|research|analyst|kyc|aml|compliance|risk|reconcil|billing|finance|catalog)\b/i.test(title)) {
    return 'data_research';
  }
  if (/\b(support|ticket|zendesk|intercom)\b/i.test(combined) && !/\b(admin|virtual assistant|executive assistant|office)\b/i.test(title)) {
    return 'support_onboarding';
  }
  return 'admin_ops';
}

export function scoreJob(job, profile = {}) {
  const title = String(job.title || '').trim();
  const location = String(job.location || '').trim();
  const department = String(job.department || '').trim();
  const employmentType = String(job.employmentType || '').trim();
  const desc = stripHtml(job.description || '');
  const fullText = `${title} ${department} ${location} ${employmentType} ${desc}`;

  // 1. Hard Exclusions
  const pre = quickTitlePreFilter(title);
  if (!pre.pass) {
    return { excluded: true, excludeReason: pre.reason, score: 0, tier: 'excluded' };
  }

  const anyMatch = (arr, txt) => arr.some((p) => p.test(txt));

  if (anyMatch(FOREIGN_LANGUAGE_OR_COUNTRY_ROLE_PATTERNS, title)) {
    return { excluded: true, excludeReason: 'Specific non-ID language or country-locked role', score: 0, tier: 'excluded' };
  }

  for (const p of NON_MONTHLY_EXCLUDE_PATTERNS) {
    if (p.test(fullText)) {
      return { excluded: true, excludeReason: 'Unpaid / Commission-only / Low-trust listing', score: 0, tier: 'excluded' };
    }
  }

  for (const p of HIDDEN_MISMATCH_DESC_PATTERNS) {
    if (p.test(desc)) {
      return { excluded: true, excludeReason: 'Hidden country-lock, site-travel, or VC/procurement mismatch', score: 0, tier: 'excluded' };
    }
  }

  // Exclude roles requiring 5+ years of experience (not entry/junior realistic)
  const yearsMatch = desc.match(/(\d+)\s*(\+|to|-)?\s*(\d+)?\s*years?\s+(of\s+)?(relevant\s+|professional\s+|work\s+|proven\s+|hands-on\s+)?experience/i);
  const minYears = yearsMatch ? parseInt(yearsMatch[1], 10) : null;
  if (minYears !== null && minYears >= 5) {
    return { excluded: true, excludeReason: `Requires ${minYears}+ years experience (high barrier)`, score: 0, tier: 'excluded' };
  }

  // Check hard coding requirement inside description
  const heavyCodingReq = /\b(3\+\s*years.*(solidity|rust|golang|python|typescript)|proficiency in (solidity|rust|c\+\+|java|golang)|write production (code|smart contracts)|build smart contracts)\b/i.test(desc);
  if (heavyCodingReq) {
    return { excluded: true, excludeReason: 'Requires production coding / smart contracts', score: 0, tier: 'excluded' };
  }

  // Strict Indonesia / APAC / Global Remote eligibility check (now ALSO excludes location-bound Singapore/Malaysia/etc.)
  const isPureGenericRemote = /^\s*(remote|remote\s*\/\s*check listing|remote\s*\(global\)|anywhere|worldwide|global)\s*$/i.test(location);
  const isRemoteFlag = Boolean(job.isRemote) || /\bremote\b/i.test(location) || /\bremote\b/i.test(title) || /\bfully remote|work from anywhere|hire from any geographical location\b/i.test(desc);
  const urlSlugHint = String(job.applyUrl || '').replace(/[-_/]/g, ' ');
  const explicitlyGlobalOrId = anyMatch(INDONESIA_OR_GLOBAL_PATTERNS, location) || /\b(hire from any geographical location|work remotely from anywhere|no geographical restrictions)\b/i.test(desc);
  const lockedByLocation = anyMatch(LOCKED_NON_INDONESIA_REGION_PATTERNS, location) || anyMatch(LOCKED_NON_INDONESIA_REGION_PATTERNS, title);
  const lockedByUrlOnly = isPureGenericRemote && anyMatch(LOCKED_NON_INDONESIA_REGION_PATTERNS, urlSlugHint);

  if (!isRemoteFlag && !/\b(indonesia|jakarta|bali)\b/i.test(location)) {
    return { excluded: true, excludeReason: `Non-remote outside Indonesia (${location})`, score: 0, tier: 'excluded' };
  }

  if ((lockedByLocation && !explicitlyGlobalOrId) || lockedByUrlOnly) {
    return { excluded: true, excludeReason: `Location-bound outside Indonesia (${location})`, score: 0, tier: 'excluded' };
  }

  // Require clear Web3 / Crypto relevance for general boards (RemoteOK / Himalayas)
  if (job.sourceType === 'general_board') {
    const web3Hits = (fullText.match(/\b(web3|crypto|cryptocurrency|blockchain|defi|nft|bitcoin|ethereum|solana|dao|stablecoin|on-chain|onchain|metamask|binance|coinbase)\b/gi) || []).length;
    if (web3Hits < 2) {
      return { excluded: true, excludeReason: 'Not strongly Web3/Crypto related', score: 0, tier: 'excluded' };
    }
  }

  // Detect semi-technical flag (e.g. SQL/API/CLI support like Allium) so UI is 100% transparent
  const semiTechHits = (desc.match(/\b(sql|snowflake|bigquery|kafka|etl|python|bash|linux|api troubleshooting|postman|terraform|dbt|airbyte)\b/gi) || []).length;
  const techLevel = semiTechHits >= 3 ? 'semi_tech' : 'pure_non_tech';

  // --- 5-DIMENSION HONEST FILTER MATCH ENGINE (MAX 100) ---

  // Dimension 1: Role & Non-Tech Fit (Max 30)
  let roleScore = 18;
  let roleLabel = 'Adjacent Non-Tech Ops';
  let roleReason = 'Role operasional pendukung di luar engineering.';

  if (PRIMARY_ADMIN_OPS_PATTERNS.some((p) => p.test(title))) {
    roleScore = 30;
    roleLabel = 'Core Admin / Ops / VA Match';
    roleReason = 'Judul langsung cocok dengan target Admin / Operations / Coordinator.';
  } else if (SECONDARY_SUPPORT_MOD_PATTERNS.some((p) => p.test(title))) {
    roleScore = 27;
    roleLabel = techLevel === 'semi_tech' ? 'Semi-Tech Support (SQL/API)' : 'User Support / Community / Ops';
    roleReason = techLevel === 'semi_tech'
      ? 'Role Customer/Technical Support (butuh dasar SQL/API/CLI, bukan coding produk).'
      : 'Role non-teknikal support/community/compliance ops.';
  } else if (ADJACENT_NONTECH_PATTERNS.some((p) => p.test(title))) {
    roleScore = 21;
    roleLabel = 'Non-Tech Coordinator / Specialist';
    roleReason = 'Role non-teknikal pendukung operasional.';
  }

  if (/\b(senior|sr\.|lead|manager)\b/i.test(title) && !/\b(community manager|office manager)\b/i.test(title)) {
    roleScore = Math.max(12, roleScore - 6);
    roleReason += ' Catatan: level Senior/Manager, persaingan lebih ketat.';
  }

  // Dimension 2: Skill & Profile Overlap (Max 25)
  const matchedSkills = [];
  let rawSkillScore = 0;
  for (const sig of SKILL_SIGNALS) {
    if (sig.regex.test(fullText)) {
      matchedSkills.push(sig.key);
      rawSkillScore += sig.weight;
    }
  }
  const isShortDesc = desc.length < 280;
  let skillScore = Math.min(25, rawSkillScore);
  if (matchedSkills.length >= 4 && !isShortDesc) {
    skillScore = Math.min(25, skillScore + 2);
  }

  const skillReason = isShortDesc
    ? 'Deskripsi di feed terlalu singkat (<280 karakter) — skor dibatasi max 68% sampai dicek manual.'
    : matchedSkills.length > 0
    ? `Keyword cocok dengan ${matchedSkills.length} klaster skill lo: ${matchedSkills.slice(0, 4).join(', ')}.`
    : 'Overlap keyword rendah; cek detail JD sebelum apply.';

  // Dimension 3: Entry Barrier & Degree Realism (Max 20)
  let barrierScore = 14;
  let barrierLevel = 'General / Unspecified';
  let barrierReason = 'Tidak menyebut syarat tahun pengalaman berat; tetap cek JD asli.';

  const strictFinanceDegree = /\b(bachelor'?s?\s+degree|bs\/ba|ba\/bs)\s+in\s+(finance|accounting|economics|business|law)\b/i.test(desc)
    && !/\b(or equivalent|equivalent experience|still in school|no degree)\b/i.test(desc);

  if (/\b(entry[- ]?level|junior|jr\.|associate|assistant|coordinator|intern|trainee|no experience|0-2 years|1-2 years|1\+ year|still in school)\b/i.test(`${title} ${desc.slice(0, 1800)}`)) {
    barrierScore = 19;
    barrierLevel = 'Entry / Associate Friendly';
    barrierReason = 'Level Entry/Associate/Coordinator atau terbuka buat mahasiswa/junior.';
  } else if (minYears !== null) {
    if (minYears <= 2) {
      barrierScore = 18;
      barrierLevel = `${minYears}+ yrs`;
      barrierReason = `Minta ${minYears}+ tahun pengalaman — masih realistis dengan pengalaman lo.`;
    } else if (minYears === 3) {
      barrierScore = 13;
      barrierLevel = '3+ yrs (Stretch)';
      barrierReason = 'Minta 3+ tahun pengalaman (agak stretch, cek apakah sepadan).';
    } else {
      barrierScore = 9;
      barrierLevel = `${minYears}+ yrs (Strict)`;
      barrierReason = `Minta ${minYears}+ tahun pengalaman — persaingan ketat.`;
    }
  } else if (/\b(senior|sr\.|manager)\b/i.test(title) && !/\b(community manager|office manager)\b/i.test(title)) {
    barrierScore = 8;
    barrierLevel = 'Senior / Manager';
    barrierReason = 'Title meminta level Senior/Manager.';
  }

  if (strictFinanceDegree) {
    barrierScore = Math.max(4, barrierScore - 8);
    barrierLevel += ' · Degree Req';
    barrierReason += ' Peringatan: meminta S1 Finance/Business/Accounting tanpa catatan equivalent.';
  }

  // Dimension 4: Indonesia / Global Remote & Async Written Fit (Max 15)
  let remoteScore = 9;
  let regionLabel = location || 'Remote';
  let remoteReason = 'Terdeteksi Remote (verifikasi timezone & izin kerja di halaman asli).';

  if (/\b(indonesia|jakarta|bali)\b/i.test(location)) {
    remoteScore = 13;
    regionLabel = location;
    remoteReason = 'Secara eksplisit menyebut Indonesia.';
  } else if (explicitlyGlobalOrId) {
    remoteScore = 12;
    regionLabel = location || 'Global / APAC Remote';
    remoteReason = 'Secara eksplisit membuka Global / Worldwide / APAC Remote (terbuka dari UTC+7).';
  }

  const heavyVoiceOrNative = /\b(native english|native[- ]level english|cold call|outbound calls|heavy phone|fluent mandarin|native chinese|native korean|native japanese|native spanish|native german|native french|bilingual (spanish|mandarin|chinese|korean|japanese|german|french|portuguese|turkish|arabic))\b/i.test(`${title} ${desc}`);
  const asyncWrittenFriendly = /\b(async|asynchronous|written communication|chat|ticket|email|documentation|slack|discord|telegram|written english)\b/i.test(desc);

  if (heavyVoiceOrNative) {
    remoteScore = Math.max(0, remoteScore - 7);
    remoteReason += ' Peringatan: syarat bahasa asing khusus / panggilan telepon intensif.';
  } else if (asyncWrittenFriendly) {
    remoteScore = Math.min(15, remoteScore + 3);
    remoteReason += ' Mendukung komunikasi tertulis/async.';
  }

  // Dimension 5: Monthly Salary & Source Credibility (Max 10)
  let salaryScore = 7;
  let salaryType = 'Monthly Salaried';
  let salaryReason = 'Lowongan reguler non-bounty.';

  if (job.sourceType === 'company_ats') {
    salaryScore = 10;
    salaryType = 'Direct Company ATS (Monthly)';
    salaryReason = `Langsung dari career portal resmi ${job.company}.`;
  } else if (job.salary) {
    salaryScore = 9;
    salaryType = `Listed: ${job.salary}`;
    salaryReason = 'Estimasi kompensasi tercantum.';
  } else if (/\b(full[- ]?time|part[- ]?time|salaried|monthly|retainer)\b/i.test(`${employmentType} ${desc.slice(0, 800)}`)) {
    salaryScore = 8;
    salaryType = employmentType || 'Full-Time';
    salaryReason = 'Tipe kerja Full-Time/Part-Time bulanan.';
  }

  let totalScore = Math.max(0, Math.min(100, roleScore + skillScore + barrierScore + remoteScore + salaryScore));

  // HARD HONESTY CAP: never score >=75% if description wasn't fully fetched!
  if (isShortDesc && totalScore > 68) {
    totalScore = 68;
  }

  const threshold = Number(profile.minScoreThreshold || 75);
  const tier = isShortDesc ? 'verify' : totalScore >= threshold ? 'high' : totalScore >= 60 ? 'stretch' : 'low';
  const recommendedCvAngle = detectCvAngle(title, desc);

  const whyYouFit = [];
  if (isShortDesc) {
    whyYouFit.push('PERLU CEK MANUAL: Feed cuma kasih ringkasan singkat — buka halaman asli untuk verifikasi syarat lokasi & ijazah.');
  }
  if (techLevel === 'semi_tech') {
    whyYouFit.push('SEMI-TEKNIS: Butuh dasar SQL/API/CLI (bukan coding smart contract) — cocok pakai CV QA/Product Support lo.');
  }
  if (strictFinanceDegree) {
    whyYouFit.push('CATATAN IJAZAH: Listing menyebut S1 Finance/Business — cek apakah pengalaman relevan bisa menggantikan.');
  }
  if (explicitlyGlobalOrId) {
    whyYouFit.push('Lokasi lolos filter ketat: eksplisit Global / Worldwide / APAC / Indonesia Remote.');
  }
  if (matchedSkills.length > 0 && !isShortDesc) {
    whyYouFit.push(`Keyword JD cocok dengan skill lo: ${matchedSkills.slice(0, 4).join(', ')}.`);
  }

  return {
    excluded: false,
    score: totalScore,
    tier,
    techLevel,
    needsManualCheck: isShortDesc || strictFinanceDegree,
    recommendedCvAngle,
    whyYouFit,
    breakdown: {
      roleFit: { score: roleScore, max: 30, label: roleLabel, reason: roleReason },
      skillMatch: { score: skillScore, max: 25, matchedSkills, reason: skillReason },
      barrierRealism: { score: barrierScore, max: 20, level: barrierLevel, reason: barrierReason },
      remoteAndAsync: { score: remoteScore, max: 15, region: regionLabel, reason: remoteReason },
      salarySignal: { score: salaryScore, max: 10, type: salaryType, reason: salaryReason }
    }
  };
}
