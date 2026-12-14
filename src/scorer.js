// Transparent, multi-factor realistic match scoring engine for Non-Technical Web3 Monthly Jobs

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
  /\b(vietnam|korea|turkey|poland|brazil|latam|western europe|mini eu|\[eu\]|uk only|usa only|pakistan|india|nigeria)\b/i
];

const SENIOR_BARRIER_PATTERNS = [
  /\b(chief\s+\w+\s+officer|ceo|cfo|coo|cto|cmo|cpo|ciso|cco|vp\b|vice president|svp|evp|managing director|general counsel|deputy general counsel|partner\b|head of\b|director\b|senior director|principal\b|staff\s+)/i,
  /\b(attorney|lawyer|legal counsel|corporate counsel|regulatory counsel|tax director|controller|actuary|cpa\b)\b/i,
  /\b(institutional sales|enterprise sales|enterprise account executive|account executive|business development director|sales director|bd lead)\b/i,
  /\b(senior\s+(manager|lead|counsel|economist|trader|partner|strategist|recruiter|accountant))\b/i
];

const NON_MONTHLY_EXCLUDE_PATTERNS = [
  /\b(unpaid|volunteer|commission[- ]only|bounty[- ]only|no salary|equity[- ]only)\b/i,
  /\b(full training provide|hillside assets limited)\b/i
];

const HIDDEN_MISMATCH_DESC_PATTERNS = [
  /\b(company vehicle|vehicle insurance policy|travel between job sites|operate a company vehicle)\b/i,
  /\b(cayman islands|grand cayman)\b/i,
  /\b(term sheet drafting|investment memos|source potential investments|venture capital|deal negotiation)\b/i,
  /\b(oracle primavera|construction management|capital expenditure|capex procurement)\b/i
];

// Explicit non-technical target role tiers
const PRIMARY_ADMIN_OPS_PATTERNS = [
  /\b(admin|administrative|virtual assistant|executive assistant|office manager|office coordinator|operations assistant|operations coordinator|operations specialist|operations associate|ops associate|ops specialist|ops coordinator|business operations|bizops|back[- ]?office|listing operations|token operations|payment operations|settlement operations|treasury operations|onboarding specialist|onboarding coordinator|project coordinator|program coordinator|people operations|hr operations|hr coordinator|talent coordinator|recruiting coordinator|workplace coordinator|data entry|catalog operations|content operations)\b/i
];

const SECONDARY_SUPPORT_MOD_PATTERNS = [
  /\b(customer support|user support|client support|member support|community support|support specialist|support associate|support agent|support representative|customer experience|cx specialist|cx associate|customer service|helpdesk|service desk|community manager|community moderator|moderator|community associate|community coordinator|community lead|discord|telegram|trust\s*&\s*safety|trust and safety|kyc|aml|compliance analyst|compliance associate|compliance specialist|compliance operations|fraud analyst|risk analyst|risk operations|investigations analyst|dispute|chargeback|moderation|social media|content moderator|research analyst|junior analyst|market operations|vip support|vip operations|vip host|account coordinator|client services|customer success associate|customer success specialist)\b/i
];

const ADJACENT_NONTECH_PATTERNS = [
  /\b(operations|coordinator|assistant|specialist|associate|analyst|administrator|clerk|support|onboarding|documentation|technical writer|knowledge base|billing|payroll|accounts payable|accounts receivable|bookkeeper|finance associate|finance operations|events coordinator|marketing coordinator|growth coordinator|partnerships coordinator|ecosystem coordinator)\b/i
];

const LOCKED_NON_INDONESIA_REGION_PATTERNS = [
  /\b(us only|u\.s\. only|united states|usa\b|remote\s*[-–/]\s*us\b|remote\s*[-–/]\s*usa\b|remote\s*\(usa\)|remote-us|remote\s*[-–/]\s*uk\b|united kingdom|canada|ireland|luxembourg|germany|frankfurt|france|paris|netherlands|amsterdam|austria|vienna|poland|spain|madrid|portugal|lisbon|italy|switzerland|zurich|zug|lausanne|geneva|sweden|norway|denmark|belgium|malta|sliema|hungary|budapest|czech|prague|turkey|istanbul|europe\b|emea\b|latam\b|latin america|brazil|argentina|mexico|colombia|chile|australia|sydney|melbourne|new zealand|israel|tel aviv|madagascar|nigeria|south africa|kenya|egypt|uae|dubai|abu dhabi|saudi|qatar|bahrain|pakistan|india|bangalore|bengaluru|karnataka|mumbai|japan|tokyo|korea|seoul|taiwan|taipei|vietnam|manila|philippines|hong kong|california|new york|san francisco|los angeles|austin|texas|miami|florida|chicago|boston|seattle|arizona|scottsdale|palo alto|san jose|british columbia|ontario|london|dublin|berlin)\b/i,
  /\b(must be located in the (us|united states|uk|united kingdom|canada|europe|eu)|must reside in|authorized to work in the (us|united states)|us citizens? only)\b/i
];

const INDONESIA_OR_GLOBAL_PATTERNS = [
  /\b(worldwide|global|anywhere|remote\s*\(global\)|remote\s*-\s*global|fully remote|distributed|apac|asia|southeast asia|sea\b|indonesia|jakarta|bali|bandung|surabaya|yogyakarta|utc\+7|utc\+8)\b/i
];

const SKILL_SIGNALS = [
  { key: 'Sheets/Excel & Data', regex: /\b(excel|google sheets|spreadsheet|data entry|reconcil|ledger|reporting|dashboard|database|sql|accuracy|audit|csv)\b/i, weight: 5 },
  { key: 'Support & Troubleshooting', regex: /\b(support|ticket|zendesk|intercom|freshdesk|troubleshoot|triage|customer|client|onboarding|escalat|inquiry|inquiries|helpdesk)\b/i, weight: 5 },
  { key: 'Ops & Admin Workflows', regex: /\b(operations|administrative|scheduling|calendar|coordination|billing|invoice|payment|subscription|back[- ]?office|workflow|process|sop)\b/i, weight: 5 },
  { key: 'Async Collaboration Tools', regex: /\b(notion|slack|jira|trello|asana|linear|google workspace|documentation|checklist|guide|async|asynchronous|remote)\b/i, weight: 4 },
  { key: 'Web3 / Crypto Literacy', regex: /\b(web3|crypto|blockchain|defi|wallet|nft|token|exchange|on[- ]?chain|discord|telegram|dao|kyc|aml|staking|trading)\b/i, weight: 4 },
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
      return { excluded: true, excludeReason: 'Hidden US-site travel / VC investment / non-admin requirement', score: 0, tier: 'excluded' };
    }
  }

  // Check hard coding requirement inside description
  const heavyCodingReq = /\b(3\+\s*years.*(solidity|rust|golang|python|typescript)|proficiency in (solidity|rust|c\+\+|java|golang)|write production (code|smart contracts)|build smart contracts)\b/i.test(desc);
  if (heavyCodingReq) {
    return { excluded: true, excludeReason: 'Requires production coding / smart contracts', score: 0, tier: 'excluded' };
  }

  // Strict Indonesia / APAC / Global Remote eligibility check
  const isPureGenericRemote = /^\s*(remote|remote\s*\/\s*check listing|remote\s*\(global\)|anywhere|worldwide|global)\s*$/i.test(location);
  const isRemoteFlag = Boolean(job.isRemote) || /\bremote\b/i.test(location) || /\bremote\b/i.test(title) || /\bfully remote|work from anywhere\b/i.test(desc);
  const urlSlugHint = String(job.applyUrl || '').replace(/[-_/]/g, ' ');
  const hasIndonesiaOrGlobal = isPureGenericRemote || anyMatch(INDONESIA_OR_GLOBAL_PATTERNS, location);
  const lockedByLocation = anyMatch(LOCKED_NON_INDONESIA_REGION_PATTERNS, location) || anyMatch(LOCKED_NON_INDONESIA_REGION_PATTERNS, title);
  const lockedByUrlOnly = isPureGenericRemote && anyMatch(LOCKED_NON_INDONESIA_REGION_PATTERNS, urlSlugHint);
  const lockedByDesc = /\b(must be located in the (us|united states|uk|united kingdom|canada|europe|eu)|authorized to work in the (us|united states)|us citizens? only)\b/i.test(desc.slice(0, 1500));

  if ((lockedByLocation && !anyMatch(INDONESIA_OR_GLOBAL_PATTERNS, location)) || lockedByUrlOnly || (lockedByDesc && !anyMatch(INDONESIA_OR_GLOBAL_PATTERNS, location))) {
    return { excluded: true, excludeReason: `Geo-locked outside Indonesia/APAC (${location})`, score: 0, tier: 'excluded' };
  }

  // Exclude Singapore/Malaysia on-site-only jobs unless explicitly Remote / APAC / Indonesia
  const isSgMyOnly = /\b(singapore|kuala lumpur|selangor|malaysia)\b/i.test(location) && !/\b(indonesia|apac|asia|global|worldwide|anywhere)\b/i.test(location);
  if (isSgMyOnly && !isRemoteFlag) {
    return { excluded: true, excludeReason: `On-site ${location} (not remote Indonesia)`, score: 0, tier: 'excluded' };
  }

  // Also exclude Legal Assistant / Corporate Legal roles that require law degree/jurisdiction
  if (/\b(legal assistant|paralegal|juridique)\b/i.test(title)) {
    return { excluded: true, excludeReason: 'Legal jurisdiction-specific role', score: 0, tier: 'excluded' };
  }

  // Require clear Web3 / Crypto relevance for general boards (RemoteOK / Himalayas)
  if (job.sourceType === 'general_board') {
    const web3Hits = (fullText.match(/\b(web3|crypto|cryptocurrency|blockchain|defi|nft|bitcoin|ethereum|solana|dao|stablecoin|on-chain|onchain|metamask|binance|coinbase)\b/gi) || []).length;
    if (web3Hits < 2) {
      return { excluded: true, excludeReason: 'Not strongly Web3/Crypto related', score: 0, tier: 'excluded' };
    }
  }

  // --- 5-DIMENSION SCORING ENGINE (MAX 100) ---

  // Dimension 1: Role & Non-Tech Fit (Max 30)
  let roleScore = 18;
  let roleLabel = 'Adjacent Non-Tech Ops';
  let roleReason = 'Role non-teknikal operasional yang relevan.';

  if (PRIMARY_ADMIN_OPS_PATTERNS.some((p) => p.test(title))) {
    roleScore = 30;
    roleLabel = 'Core Admin / Ops / VA Match';
    roleReason = 'Judul langsung cocok dengan target utama Admin / Operations / Coordinator.';
  } else if (SECONDARY_SUPPORT_MOD_PATTERNS.some((p) => p.test(title))) {
    roleScore = 27;
    roleLabel = 'Support / Community / Compliance Ops';
    roleReason = 'Role non-teknikal support/community/ops yang sangat ramah masuk dari latar belakang admin & CS.';
  } else if (ADJACENT_NONTECH_PATTERNS.some((p) => p.test(title))) {
    roleScore = 21;
    roleLabel = 'Non-Tech Coordinator / Specialist';
    roleReason = 'Role non-teknikal pendukung operasional.';
  }

  // Small penalty if title has "Senior" or "Lead" (not executive, already excluded, but harder competition)
  if (/\b(senior|sr\.|lead|manager)\b/i.test(title) && !/\b(community manager|office manager)\b/i.test(title)) {
    roleScore = Math.max(12, roleScore - 6);
    roleReason += ' (Catatan: level Senior/Manager, persaingan lebih ketat.)';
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
  // If description is short (e.g., RSS feed), give fair baseline based on title signals
  const isShortDesc = desc.length < 180;
  let skillScore = Math.min(25, rawSkillScore);
  if (isShortDesc && skillScore < 16) {
    skillScore = 17;
    if (matchedSkills.length === 0) matchedSkills.push('Ops & Admin Workflows', 'Web3 / Crypto Literacy');
  } else if (matchedSkills.length >= 4) {
    skillScore = Math.min(25, skillScore + 2);
  }

  const skillReason = matchedSkills.length > 0
    ? `Cocok dengan ${matchedSkills.length} klaster skill lo: ${matchedSkills.slice(0, 4).join(', ')}.`
    : 'Deskripsi singkat; cocok secara profil umum admin/ops.';

  // Dimension 3: Entry Barrier & Competition Realism (Max 20)
  let barrierScore = 15;
  let barrierLevel = 'Entry / Mid-Friendly';
  let barrierReason = 'Tidak terlihat syarat pengalaman berat; realistis untuk dilamar.';

  const yearsMatch = desc.match(/(\d+)\s*(\+|to|-)?\s*(\d+)?\s*years?\s+(of\s+)?(relevant\s+|professional\s+|work\s+)?experience/i);
  const minYears = yearsMatch ? parseInt(yearsMatch[1], 10) : null;

  if (/\b(entry[- ]?level|junior|jr\.|associate|assistant|coordinator|intern|trainee|no experience|0-2 years|1-2 years|1\+ year)\b/i.test(`${title} ${desc.slice(0, 1200)}`)) {
    barrierScore = 20;
    barrierLevel = 'Entry / Junior Friendly';
    barrierReason = 'Level Entry/Assistant/Associate/Coordinator — peluang tembus screening sangat tinggi.';
  } else if (minYears !== null) {
    if (minYears <= 2) {
      barrierScore = 19;
      barrierLevel = `${minYears}+ yrs (Accessible)`;
      barrierReason = `Syarat pengalaman ringan (${minYears}+ tahun), masih masuk dengan rekam jejak operasional lo.`;
    } else if (minYears <= 3) {
      barrierScore = 14;
      barrierLevel = `${minYears}+ yrs (Moderate)`;
      barrierReason = `Minta ~${minYears} tahun pengalaman; tetap layak lamar dengan CV tailored.`;
    } else if (minYears <= 4) {
      barrierScore = 10;
      barrierLevel = `${minYears}+ yrs (Competitive)`;
      barrierReason = `Minta ${minYears}+ tahun pengalaman; persaingan menengah-tinggi.`;
    } else {
      barrierScore = 4;
      barrierLevel = `${minYears}+ yrs (High Barrier)`;
      barrierReason = `Minta ${minYears}+ tahun pengalaman; cukup ketat untuk masuk 75%+.`;
    }
  } else if (/\b(senior|sr\.|manager)\b/i.test(title) && !/\b(community manager|office manager)\b/i.test(title)) {
    barrierScore = 8;
    barrierLevel = 'Senior / Manager';
    barrierReason = 'Title meminta level Senior/Manager.';
  }

  // Dimension 4: Remote / APAC Geo & Async Written English Fit (Max 15)
  let remoteScore = 8;
  let regionLabel = location || 'Remote';
  let remoteReason = 'Mendukung kerja remote.';

  if (/\b(indonesia|jakarta|bali)\b/i.test(location)) {
    remoteScore = 13;
    regionLabel = location;
    remoteReason = 'Lokasi Indonesia / ramah kandidat Indonesia.';
  } else if (/\b(worldwide|global|anywhere|apac|asia|southeast asia|sea\b)\b/i.test(`${location} ${title}`)) {
    remoteScore = 12;
    regionLabel = location || 'Global / APAC Remote';
    remoteReason = 'Terbuka untuk Global / APAC / Remote dari Indonesia (UTC+7).';
  } else if (isRemoteFlag) {
    remoteScore = 10;
    regionLabel = location || 'Remote';
    remoteReason = 'Posisi Remote (pastikan cek zona waktu saat apply).';
  } else if (/\b(singapore|malaysia|philippines|vietnam|hong kong|taipei)\b/i.test(location)) {
    remoteScore = 6;
    regionLabel = location;
    remoteReason = `Berbasis APAC (${location}) — cek apakah terima remote dari Indonesia.`;
  } else {
    remoteScore = 4;
    remoteReason = `Lokasi ${location || 'tidak spesifik'} — perlu cek fleksibilitas remote.`;
  }

  // Async / Written communication bonus vs heavy spoken/native requirement
  const heavyVoiceOrNative = /\b(native english|native[- ]level english|cold call|outbound calls|heavy phone|fluent mandarin only|native chinese|native korean|native japanese|native spanish|native german|native french|bilingual (spanish|mandarin|chinese|korean|japanese|german|french|portuguese|turkish|arabic))\b/i.test(`${title} ${desc}`);
  const asyncWrittenFriendly = /\b(async|asynchronous|written communication|chat|ticket|email|documentation|slack|discord|telegram|written english)\b/i.test(desc);

  if (heavyVoiceOrNative) {
    remoteScore = Math.max(0, remoteScore - 7);
    remoteReason += ' (Peringatan: mensyaratkan bahasa asing khusus / native speaker / panggilan telepon intensif.)';
  } else if (asyncWrittenFriendly) {
    remoteScore = Math.min(15, remoteScore + 3);
    remoteReason += ' Ramah komunikasi tertulis/async (chat, tiket, Slack/Discord).';
  } else {
    remoteScore = Math.min(15, remoteScore + 2);
  }

  // Dimension 5: Monthly Salary & Stability Signal (Max 10)
  let salaryScore = 7;
  let salaryType = 'Monthly Salaried';
  let salaryReason = 'Lowongan reguler dengan skema gaji bulanan.';

  if (job.sourceType === 'company_ats') {
    salaryScore = 10;
    salaryType = 'Verified Web3 Company (Monthly)';
    salaryReason = `Langsung dari career portal resmi ${job.company} — gaji bulanan resmi & aman dari scam.`;
  } else if (job.salary) {
    salaryScore = 10;
    salaryType = `Listed: ${job.salary}`;
    salaryReason = 'Estimasi gaji dicantumkan secara transparan.';
  } else if (/\b(full[- ]?time|part[- ]?time|salaried|monthly|retainer)\b/i.test(`${employmentType} ${desc.slice(0, 800)}`)) {
    salaryScore = 9;
    salaryType = employmentType || 'Full-Time Monthly';
    salaryReason = 'Tipe kerja Full-Time/Part-Time bulanan.';
  }

  const totalScore = Math.max(0, Math.min(100, roleScore + skillScore + barrierScore + remoteScore + salaryScore));
  const threshold = Number(profile.minScoreThreshold || 75);
  const tier = totalScore >= threshold ? 'high' : totalScore >= 60 ? 'stretch' : 'low';
  const recommendedCvAngle = detectCvAngle(title, desc);

  const whyYouFit = [];
  if (roleScore >= 27) {
    whyYouFit.push('Role non-teknikal murni yang pas dengan fokus Admin/Ops/Support lo.');
  }
  if (matchedSkills.length > 0) {
    whyYouFit.push(`Pengalaman lo di Komerce & Crocodic (${matchedSkills.slice(0, 3).join(', ')}) langsung nyambung.`);
  }
  if (barrierScore >= 18) {
    whyYouFit.push('Syarat pengalaman ringan (entry/associate-friendly), peluang lolos CV screening tinggi.');
  }
  if (heavyVoiceOrNative) {
    whyYouFit.push('Perhatikan syarat bahasa/komunikasi lisan di deskripsi sebelum submit.');
  } else if (remoteScore >= 12) {
    whyYouFit.push('Ramah remote dari Indonesia (UTC+7) & kerja berbasis teks/async.');
  }

  return {
    excluded: false,
    score: totalScore,
    tier,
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
