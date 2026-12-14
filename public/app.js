const ANGLE_LABELS = {
  admin_ops: 'Admin & Ops',
  support_onboarding: 'User Support',
  community_mod: 'Community / Mod',
  data_research: 'Data / Compliance'
};

const ANGLE_CV_FILES = {
  admin_ops: 'CV_Ikhsandi_Web3_Admin.html',
  support_onboarding: 'CV_Ikhsandi_Web3_support_onboarding.html',
  community_mod: 'CV_Ikhsandi_Web3_community_mod.html',
  data_research: 'CV_Ikhsandi_Web3_data_research.html'
};

const STORAGE_TRACKER_KEY = 'web3_admin_hunter_tracker_v1';

let appState = {
  staticMode: false,
  repoUrl: 'https://github.com/Ikhsandi15/web3-jobs',
  profile: null,
  jobs: [],
  tracker: {},
  kits: {},
  angles: [],
  stats: {},
  lastScannedAt: null
};

let ui = {
  tier: 'high',
  angle: 'all',
  search: '',
  threshold: 75,
  activeJobId: null,
  activeKit: null,
  activeKitTab: 'coverNote'
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2800);
}

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtRelativeDate(iso) {
  if (!iso) return 'Baru saja';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffH = Math.floor((Date.now() - d.getTime()) / 3600000);
  if (diffH < 1) return 'Baru saja';
  if (diffH < 24) return `${diffH} jam lalu`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return `${diffD} hari lalu`;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function loadLocalTracker() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_TRACKER_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveLocalTracker(tracker) {
  try {
    localStorage.setItem(STORAGE_TRACKER_KEY, JSON.stringify(tracker));
  } catch {}
}

async function loadState() {
  let data = null;
  try {
    const res = await fetch('/api/state');
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      data = await res.json();
      data.staticMode = false;
    }
  } catch {}

  if (!data) {
    const res = await fetch('./data/state.json');
    data = await res.json();
    data.staticMode = true;
    data.tracker = { ...(data.tracker || {}), ...loadLocalTracker() };
  }

  appState = data;
  if (data.profile?.minScoreThreshold) {
    ui.threshold = Number(data.profile.minScoreThreshold);
    $('thresholdRange').value = ui.threshold;
    $('thresholdVal').textContent = ui.threshold;
  }

  if (appState.staticMode) {
    $('btnScanText').textContent = 'Trigger Scan (Actions)';
    $('btnExportCsv').href = './output/web3_high_match_jobs.csv';
  }

  renderAll();
}

function getFilteredJobs() {
  const q = ui.search.trim().toLowerCase();
  return (appState.jobs || []).filter((j) => {
    const score = j.scoring?.score || 0;
    const status = appState.tracker?.[j.id]?.status || 'new';

    if (ui.tier === 'high' && score < ui.threshold) return false;
    if (ui.tier === 'stretch' && (score < 60 || score >= ui.threshold)) return false;
    if (ui.tier === 'tracked' && status === 'new') return false;

    if (ui.angle !== 'all' && j.scoring?.recommendedCvAngle !== ui.angle) return false;

    if (q) {
      const hay = `${j.title} ${j.company} ${j.location} ${j.department} ${(j.scoring?.breakdown?.skillMatch?.matchedSkills || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderKpis() {
  const jobs = appState.jobs || [];
  const highCount = jobs.filter((j) => (j.scoring?.score || 0) >= ui.threshold).length;
  const trackerVals = Object.values(appState.tracker || {});
  const appliedCount = trackerVals.filter((t) => t.status === 'applied' || t.status === 'interview').length;
  const savedCount = trackerVals.filter((t) => t.status === 'saved').length;

  $('kpiThreshold').textContent = ui.threshold;
  document.querySelectorAll('.th-inline').forEach((el) => { el.textContent = ui.threshold; });
  $('kpiHigh').textContent = highCount;
  $('kpiPool').textContent = jobs.length;
  $('kpiRaw').textContent = appState.stats?.totalFetched || 0;
  $('kpiApplied').textContent = appliedCount + savedCount;
  $('kpiAppliedMeta').textContent = `${appliedCount} applied · ${savedCount} saved`;
  $('kpiSources').textContent = `${appState.stats?.sourcesOk || 0}/${appState.stats?.sourcesTotal || 0}`;
  $('kpiLastScan').textContent = appState.lastScannedAt
    ? `Scan terakhir: ${fmtRelativeDate(appState.lastScannedAt)}`
    : 'Klik "Scan Live Jobs" untuk mulai';

  if (!appState.staticMode) {
    $('btnExportCsv').href = `/api/export.csv?minScore=${ui.threshold}`;
  }
}

function renderJobsList() {
  const list = getFilteredJobs();
  const container = $('jobsList');
  $('resultCount').textContent = `Menampilkan ${list.length} lowongan non-teknikal`;

  if (list.length === 0) {
    const emptyMsg = (appState.jobs || []).length === 0
      ? '<h3>Belum ada data lowongan</h3><p>Klik tombol <strong>Scan Live Jobs</strong> di kanan atas untuk menarik lowongan Web3 non-teknikal terbaru.</p>'
      : `<h3>Tidak ada lowongan di filter ini</h3><p>Coba turunkan slider Min Skor dari ${ui.threshold}% atau pindah ke tab <strong>Stretch</strong> / <strong>Semua Non-Tech</strong>.</p>`;
    container.innerHTML = `<div class="empty-state">${emptyMsg}</div>`;
    return;
  }

  container.innerHTML = list.map((j) => {
    const score = j.scoring?.score || 0;
    const tierCls = score >= ui.threshold ? 'high' : score >= 60 ? 'stretch' : 'low';
    const angle = j.scoring?.recommendedCvAngle || 'admin_ops';
    const status = appState.tracker?.[j.id]?.status || 'new';
    const statusTag = status !== 'new'
      ? `<span class="tag tag-status-${esc(status)}">${esc(status.toUpperCase())}</span>`
      : '';
    const salaryTag = j.salary
      ? `<span class="tag tabular">${esc(j.salary)}</span>`
      : `<span class="tag">${esc(j.employmentType || 'Monthly')}</span>`;

    const techTag = j.scoring?.techLevel === 'semi_tech'
      ? `<span class="tag tag-status-saved">SEMI-TECH (SQL/API)</span>`
      : `<span class="tag">PURE NON-TECH</span>`;

    return `
      <article class="job-row" data-job-id="${esc(j.id)}" tabindex="0" role="button">
        <div class="score-badge ${tierCls}">
          <span class="score-num tabular">${score}%</span>
          <span class="score-sub">${tierCls === 'high' ? 'MATCH' : j.scoring?.tier === 'verify' ? 'VERIFY' : tierCls === 'stretch' ? 'STRETCH' : 'LOW'}</span>
        </div>

        <div class="job-main">
          <div class="job-title-line">
            <span class="job-title">${esc(j.title)}</span>
            <span class="job-company">@ ${esc(j.company)}</span>
            ${statusTag}
          </div>
          <div class="job-meta-line">
            <span>${esc(j.location)}</span>
            <span>&middot;</span>
            ${techTag}
            <span class="tag tag-angle">CV: ${esc(ANGLE_LABELS[angle] || angle)}</span>
            ${salaryTag}
            <span class="tag">${esc(j.source)}</span>
          </div>
        </div>

        <div class="job-actions">
          <button class="btn btn-ghost btn-open-detail" data-job-id="${esc(j.id)}" type="button">Inspect &amp; CV</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderAll() {
  renderKpis();
  renderJobsList();
}

function getCvUrlForJob(job) {
  const angle = job?.scoring?.recommendedCvAngle || 'admin_ops';
  if (appState.staticMode) {
    return `./cv/${ANGLE_CV_FILES[angle] || ANGLE_CV_FILES.admin_ops}`;
  }
  return `/api/cv/preview?jobId=${encodeURIComponent(job.id)}`;
}

function getCvUrlForAngle(angleId) {
  if (appState.staticMode) {
    return `./cv/${ANGLE_CV_FILES[angleId] || ANGLE_CV_FILES.admin_ops}`;
  }
  return `/api/cv/preview?angle=${encodeURIComponent(angleId)}`;
}

async function openInspector(jobId) {
  const job = (appState.jobs || []).find((j) => j.id === jobId);
  if (!job) return;
  ui.activeJobId = jobId;
  ui.activeKitTab = 'coverNote';

  $('dCompanySource').textContent = `${job.company} // ${job.source}`;
  $('dTitle').textContent = job.title;
  $('dMeta').textContent = `${job.location} · ${job.employmentType || 'Full-Time'}${job.salary ? ` · ${job.salary}` : ''}`;
  $('dApplyLink').href = job.applyUrl;
  $('dCvLink').href = getCvUrlForJob(job);

  const tr = appState.tracker?.[job.id] || { status: 'new', notes: '' };
  $('dStatusSelect').value = tr.status || 'new';
  $('dNotesInput').value = tr.notes || '';

  const sc = job.scoring;
  $('dScoreTotal').textContent = `${sc.score}%`;

  const bd = sc.breakdown;
  const rows = [
    { name: 'Role & Non-Tech Fit', ...bd.roleFit },
    { name: 'Skill & Profile Overlap', ...bd.skillMatch },
    { name: 'Barrier & Seniority Realism', ...bd.barrierRealism },
    { name: 'Remote / APAC & Async Fit', ...bd.remoteAndAsync },
    { name: 'Monthly Salary Signal', ...bd.salarySignal }
  ];

  $('dBreakdown').innerHTML = rows.map((r) => {
    const pct = Math.round((r.score / r.max) * 100);
    return `
      <div class="bd-item">
        <div class="bd-item-top">
          <strong>${esc(r.name)}</strong>
          <span class="tabular">${r.score}/${r.max}</span>
        </div>
        <div class="bd-bar"><div class="bd-fill" style="width:${pct}%"></div></div>
        <div class="bd-reason">${esc(r.reason)}</div>
      </div>
    `;
  }).join('');

  $('dWhyFit').innerHTML = (sc.whyYouFit || []).map((w) => `<li>${esc(w)}</li>`).join('');
  $('dDescription').textContent = job.description || 'Deskripsi singkat di sumber feed — klik "Buka Form Apply" untuk membaca halaman resmi.';

  $('dKitText').value = 'Membuat draft pesan lamaran...';
  $('drawerBackdrop').classList.remove('hidden');
  $('inspectorDrawer').classList.remove('hidden');

  if (appState.staticMode && appState.kits?.[job.id]) {
    ui.activeKit = appState.kits[job.id];
    $('dKitAngle').textContent = `Angle CV otomatis: ${ui.activeKit.angleLabel}`;
    updateKitView();
    return;
  }

  try {
    const res = await fetch(`/api/kit?jobId=${encodeURIComponent(job.id)}`);
    const data = await res.json();
    ui.activeKit = data.kit;
    $('dKitAngle').textContent = `Angle CV otomatis: ${data.kit.angleLabel}`;
    updateKitView();
  } catch {
    $('dKitText').value = 'Gagal memuat application kit.';
  }
}

function updateKitView() {
  if (!ui.activeKit) return;
  document.querySelectorAll('.kit-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.kit === ui.activeKitTab);
  });
  $('dKitText').value = ui.activeKit[ui.activeKitTab] || '';
}

function closeInspector() {
  $('drawerBackdrop').classList.add('hidden');
  $('inspectorDrawer').classList.add('hidden');
  ui.activeJobId = null;
}

function openProfileModal() {
  const p = appState.profile || {};
  const form = $('profileForm');
  form.fullName.value = p.fullName || '';
  form.email.value = p.email || '';
  form.phone.value = p.phone || '';
  form.location.value = p.location || '';
  form.telegram.value = p.telegram || '';
  form.discord.value = p.discord || '';
  form.linkedin.value = p.linkedin || '';
  form.minScoreThreshold.value = p.minScoreThreshold || 75;
  $('profileSaveMsg').textContent = appState.staticMode
    ? 'Mode GitHub Pages (read-only): edit data/profile.json di GitHub untuk update permanen.'
    : '';

  $('cvAnglesGrid').innerHTML = (appState.angles || []).map((a) => `
    <div class="angle-card">
      <div>
        <div class="angle-title">${esc(a.label)}</div>
        <div class="angle-sub">${esc(a.headline)}</div>
      </div>
      <a class="btn btn-emerald-outline" href="${getCvUrlForAngle(a.id)}" target="_blank" rel="noopener noreferrer">
        Buka Preview &amp; Print PDF
      </a>
    </div>
  `).join('');

  $('modalBackdrop').classList.remove('hidden');
  $('profileModal').classList.remove('hidden');
}

function closeProfileModal() {
  $('modalBackdrop').classList.add('hidden');
  $('profileModal').classList.add('hidden');
}

async function triggerScan() {
  if (appState.staticMode) {
    window.open(`${appState.repoUrl}/actions/workflows/daily-scan.yml`, '_blank', 'noopener,noreferrer');
    showToast('Buka GitHub Actions → klik "Run workflow" untuk scan manual!');
    return;
  }

  const btn = $('btnScan');
  btn.disabled = true;
  $('btnScanText').textContent = 'Scanning 41 Web3 Boards...';
  $('liveDot').classList.add('scanning');

  try {
    const res = await fetch('/api/scan', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Scan gagal');
    await loadState();
    showToast(`Scan selesai: ${data.stats.highMatch} job >=${ui.threshold}% ditemukan!`);
  } catch (err) {
    showToast(`Error: ${err.message}`);
  } finally {
    btn.disabled = false;
    $('btnScanText').textContent = 'Scan Live Jobs';
    $('liveDot').classList.remove('scanning');
  }
}

// Event bindings
$('btnScan').addEventListener('click', triggerScan);
$('btnProfile').addEventListener('click', openProfileModal);
$('btnCloseDrawer').addEventListener('click', closeInspector);
$('drawerBackdrop').addEventListener('click', closeInspector);
$('btnCloseModal').addEventListener('click', closeProfileModal);
$('modalBackdrop').addEventListener('click', closeProfileModal);

$('searchInput').addEventListener('input', (e) => {
  ui.search = e.target.value;
  renderJobsList();
});

$('angleFilter').addEventListener('change', (e) => {
  ui.angle = e.target.value;
  renderJobsList();
});

$('thresholdRange').addEventListener('input', (e) => {
  ui.threshold = Number(e.target.value);
  $('thresholdVal').textContent = ui.threshold;
  renderAll();
});

document.querySelectorAll('.pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    ui.tier = btn.dataset.tier;
    document.querySelectorAll('.pill').forEach((b) => {
      const active = b.dataset.tier === ui.tier;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderJobsList();
  });
});

$('jobsList').addEventListener('click', (e) => {
  const row = e.target.closest('[data-job-id]');
  if (row) openInspector(row.dataset.jobId);
});

$('jobsList').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const row = e.target.closest('[data-job-id]');
    if (row) {
      e.preventDefault();
      openInspector(row.dataset.jobId);
    }
  }
});

document.querySelectorAll('.kit-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    ui.activeKitTab = btn.dataset.kit;
    updateKitView();
  });
});

$('btnCopyKit').addEventListener('click', async () => {
  const text = $('dKitText').value;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Teks lamaran berhasil dicopy!');
  } catch {
    $('dKitText').select();
    document.execCommand('copy');
    showToast('Teks lamaran dicopy!');
  }
});

$('btnSaveTracker').addEventListener('click', async () => {
  if (!ui.activeJobId) return;
  const status = $('dStatusSelect').value;
  const notes = $('dNotesInput').value.trim();

  if (appState.staticMode) {
    const entry = { status, notes, updatedAt: new Date().toISOString() };
    appState.tracker[ui.activeJobId] = entry;
    saveLocalTracker(appState.tracker);
    renderAll();
    showToast(`Status disimpan lokal di browser: ${status.toUpperCase()}`);
    return;
  }

  const res = await fetch(`/api/tracker/${encodeURIComponent(ui.activeJobId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes })
  });
  const data = await res.json();
  if (res.ok) {
    appState.tracker[ui.activeJobId] = data.entry;
    renderAll();
    showToast(`Status diubah ke ${status.toUpperCase()}`);
  }
});

$('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (appState.staticMode) {
    window.open(`${appState.repoUrl}/edit/main/data/profile.json`, '_blank', 'noopener,noreferrer');
    showToast('Edit data/profile.json di GitHub untuk update profil & CV permanen.');
    return;
  }

  const f = e.target;
  const payload = {
    fullName: f.fullName.value.trim(),
    email: f.email.value.trim(),
    phone: f.phone.value.trim(),
    location: f.location.value.trim(),
    telegram: f.telegram.value.trim(),
    discord: f.discord.value.trim(),
    linkedin: f.linkedin.value.trim(),
    minScoreThreshold: Number(f.minScoreThreshold.value || 75)
  };
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (res.ok) {
    $('profileSaveMsg').textContent = 'Tersimpan & CV master diperbarui!';
    await loadState();
    showToast('Profil & CV berhasil diperbarui');
  }
});

// Keyboard shortcuts: / for search, Esc to close drawers/modals
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault();
    $('searchInput').focus();
  }
  if (e.key === 'Escape') {
    closeInspector();
    closeProfileModal();
  }
});

loadState();
