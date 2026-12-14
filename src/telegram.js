import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_DIR, loadJobsState, loadProfile } from './store.js';

const SENT_PATH = path.join(DATA_DIR, 'sent_jobs.json');

const ANGLE_META = {
  admin_ops: { label: 'Admin / Ops / VA', file: 'CV_Ikhsandi_Web3_Admin.html' },
  support_onboarding: { label: 'User Support', file: 'CV_Ikhsandi_Web3_support_onboarding.html' },
  community_mod: { label: 'Community / Mod', file: 'CV_Ikhsandi_Web3_community_mod.html' },
  data_research: { label: 'Data / Compliance', file: 'CV_Ikhsandi_Web3_data_research.html' }
};

function escHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function loadSentJobs() {
  if (!fs.existsSync(SENT_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(SENT_PATH, 'utf8'));
  } catch {
    return {};
  }
}

export function saveSentJobs(sent) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  // Prune entries older than 90 days to keep repo small
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const cleaned = {};
  for (const [id, ts] of Object.entries(sent)) {
    const t = Date.parse(ts);
    if (!Number.isNaN(t) && t >= cutoff) cleaned[id] = ts;
  }
  fs.writeFileSync(SENT_PATH, JSON.stringify(cleaned, null, 2), 'utf8');
}

export function buildTelegramMessages(newJobs, stats, options = {}) {
  const dashboardUrl = (options.dashboardUrl || 'https://ikhsandi15.github.io/web3-jobs/').replace(/\/+$/, '');
  const threshold = Number(options.threshold || 75);
  const dateStr = new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  if (newJobs.length === 0) {
    return [
      `<b>Web3 Non-Tech Job Radar (${escHtml(dateStr)})</b>\n` +
      `Scan selesai (${stats.sourcesOk || 0}/${stats.sourcesTotal || 0} boards, ${stats.totalFetched || 0} lowongan mentah).\n` +
      `Belum ada lowongan baru ≥${threshold}% hari ini. Cek semua daftar aktif di:\n` +
      `<a href="${dashboardUrl}/">Buka Web3 Jobs Dashboard</a>`
    ];
  }

  const chunkSize = 8;
  const messages = [];
  const totalPages = Math.ceil(newJobs.length / chunkSize);

  for (let i = 0; i < newJobs.length; i += chunkSize) {
    const page = Math.floor(i / chunkSize) + 1;
    const slice = newJobs.slice(i, i + chunkSize);
    const lines = [];

    if (page === 1) {
      lines.push(`<b>Web3 Non-Tech Filter Match (≥${threshold}%) — ${escHtml(dateStr)}</b>`);
      lines.push(`<b>${newJobs.length}</b> kandidat baru lolos filter ketat Indonesia/Global Remote dari ${stats.totalFetched || 0} listing (${stats.sourcesOk || 0}/${stats.sourcesTotal || 0} boards). <i>Tetap cek JD asli 1 menit sebelum apply.</i>\n`);
    } else {
      lines.push(`<b>Lanjutan Web3 Jobs (${page}/${totalPages})</b>\n`);
    }

    for (const j of slice) {
      const angle = ANGLE_META[j.scoring?.recommendedCvAngle] || ANGLE_META.admin_ops;
      const cvUrl = `${dashboardUrl}/cv/${angle.file}`;
      const sal = j.salary ? ` · ${escHtml(j.salary)}` : '';
      const techNote = j.scoring?.techLevel === 'semi_tech' ? ' · [Semi-Tech SQL/API]' : '';
      lines.push(
        `<b>[Match ${j.scoring.score}%] ${escHtml(j.title)}</b>\n` +
        `${escHtml(j.company)} · ${escHtml(j.location)}${sal}${techNote}\n` +
        `CV: <i>${escHtml(angle.label)}</i> · <a href="${j.applyUrl}">Cek &amp; Apply</a> | <a href="${cvUrl}">CV</a>\n`
      );
    }

    if (page === totalPages) {
      lines.push(`<a href="${dashboardUrl}/">Buka Dashboard Lengkap &amp; Copy Kit</a>`);
    }

    messages.push(lines.join('\n'));
  }

  return messages;
}

async function sendTelegramMessage(token, chatId, htmlText) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: htmlText,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(`Telegram API error: ${data.description || res.status}`);
  }
  return data;
}

export async function runTelegramNotify({ dryRun = false } = {}) {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  const chatId = process.env.TELEGRAM_CHAT_ID || '';
  const dashboardUrl = process.env.DASHBOARD_URL || 'https://ikhsandi15.github.io/web3-jobs/';
  const notifyEmpty = process.env.TELEGRAM_NOTIFY_EMPTY === 'true';

  const profile = loadProfile();
  const state = loadJobsState();
  const sent = loadSentJobs();
  const threshold = Number(profile.minScoreThreshold || 75);

  const highJobs = (state.jobs || []).filter((j) => (j.scoring?.score || 0) >= threshold);
  const newJobs = highJobs.filter((j) => !sent[j.id]);

  console.log(`[Telegram] High match (>=${threshold}%): ${highJobs.length}, New unsent: ${newJobs.length}`);

  if (newJobs.length === 0 && !notifyEmpty) {
    console.log('[Telegram] No new jobs to send today (set TELEGRAM_NOTIFY_EMPTY=true to send empty digest).');
    return { sentCount: 0, skipped: true };
  }

  // Cap single daily digest to top 16 highest-scoring new jobs so chat stays readable
  const toSend = newJobs.slice(0, 16);
  const messages = buildTelegramMessages(toSend, state.stats || {}, { dashboardUrl, threshold });

  if (dryRun || !token || !chatId) {
    console.log(`[Telegram] ${dryRun ? 'DRY RUN' : 'Secrets TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID not configured'} — previewing ${messages.length} message(s):\n`);
    messages.forEach((m, idx) => {
      console.log(`--- Message ${idx + 1}/${messages.length} ---\n${m}\n`);
    });
    return { sentCount: 0, dryRun: true, previewCount: messages.length };
  }

  for (const msg of messages) {
    await sendTelegramMessage(token, chatId, msg);
  }

  const now = new Date().toISOString();
  for (const j of toSend) {
    sent[j.id] = now;
  }
  saveSentJobs(sent);

  console.log(`[Telegram] Successfully sent ${toSend.length} new job(s) in ${messages.length} message(s).`);
  return { sentCount: toSend.length, messageCount: messages.length };
}

// Allow running directly via CLI: node src/telegram.js [--dry-run]
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const dryRun = process.argv.includes('--dry-run');
  runTelegramNotify({ dryRun }).catch((err) => {
    console.error('[Telegram Error]', err.message);
    process.exit(1);
  });
}
