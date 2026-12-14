// ATS-Friendly 1-Page Web3 Non-Technical CV Generator + Per-Job Application Copy Kit

function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const ANGLE_META = {
  admin_ops: {
    label: 'Web3 Operations, Admin & Virtual Assistant',
    headline: 'Web3 Operations, Administrative & Back-Office Support Specialist',
    summary: (company, role) =>
      `Detail-oriented Operations & Administrative Specialist with hands-on experience supporting 10+ live SaaS e-commerce workflows, billing and ledger reconciliation, access governance, and structured SOP documentation. Skilled in Google Sheets/Excel, Notion, Slack, Jira/Trello, Discord, and Telegram for async remote operations. ${company ? `Eager to bring reliable, high-accuracy daily execution as ${role || 'an Operations/Admin Specialist'} at ${company}.` : 'Crypto-literate and ready to deliver high-accuracy remote administrative and operations support for Web3 teams on a monthly retainer or full-time basis.'}`,
    skillGroups: [
      {
        name: 'Administration & Operations',
        items: 'Back-Office Operations, Billing & Balance Reconciliation, Order & Data Auditing, Calendar & Workflow Coordination, SOP & Checklist Documentation, Access Control (RBAC) Governance'
      },
      {
        name: 'Spreadsheets & Productivity Tools',
        items: 'Google Sheets & Microsoft Excel (Formulas, Reconciliation, Cleaning), Google Workspace, Notion, Jira, Trello, Slack, Loom Screen-Recording SOPs, AI Productivity Workflows'
      },
      {
        name: 'Web3 & User Support Readiness',
        items: 'Discord & Telegram Community Operations, Non-Custodial Wallet & Block Explorer Familiarity, Issue Triage & Escalation, Cross-Functional Reporting, Async Remote Collaboration (UTC+7)'
      }
    ]
  },
  support_onboarding: {
    label: 'Web3 Customer / User Support & Onboarding',
    headline: 'Web3 User Support, Onboarding & Operations Specialist',
    summary: (company, role) =>
      `Empathetic, detail-oriented User Support & SaaS Operations Specialist experienced in resolving billing, top-up, payment callback, and onboarding issues across 10+ live digital services. Proven ability to bridge non-technical users and technical teams through clear written guides, structured bug triage, and accurate follow-through. ${company ? `Ready to help ${company} scale responsive, high-trust user support as ${role || 'a Support Specialist'}.` : 'Equipped for async ticket, chat, Discord, and Telegram support with strong written English and crypto-native literacy.'}`,
    skillGroups: [
      {
        name: 'User Support & Troubleshooting',
        items: 'Ticket & Chat Issue Triage, Root-Cause Escalation, Account & Billing Troubleshooting, User Onboarding Support, Step-by-Step Help Guides & Knowledge Base Writing'
      },
      {
        name: 'Operations & Verification',
        items: 'SaaS Workflow Verification, Role & Access Permission Checks, Payment & Order Reconciliation, Reproducible Bug Reporting, Quality Checklists'
      },
      {
        name: 'Support & Web3 Tools',
        items: 'Discord, Telegram, Slack, Notion, Google Sheets/Excel, Jira/Trello, Screen-Recording Guides, Web3 Wallets & Block Explorer Basics, Async Written Communication'
      }
    ]
  },
  community_mod: {
    label: 'Web3 Community Operations & Moderator',
    headline: 'Web3 Community Operations, Moderation & Support Specialist',
    summary: (company, role) =>
      `Organized, crypto-native Community & Operations Specialist combining real-world SaaS user troubleshooting, structured documentation, and clear written communication. Experienced in guiding non-technical users through digital products, escalating issues cleanly to core teams, and keeping async workspaces orderly. ${company ? `Excited to help ${company} maintain a helpful, safe, and well-organized community as ${role || 'a Community Operations Specialist'}.` : 'Active on Discord and Telegram with full readiness for remote global shift coverage.'}`,
    skillGroups: [
      {
        name: 'Community & Moderation Operations',
        items: 'Discord & Telegram Moderation, User Inquiry Resolution, Announcement & FAQ Drafting, Feedback Collection & Sentiment Tracking, Community Escalation Workflows'
      },
      {
        name: 'Documentation & Coordination',
        items: 'Plain-Language User Guides, Onboarding Checklists, Notion Knowledge Bases, Cross-Team Issue Tracking (Jira/Trello/Slack), Google Sheets Reporting'
      },
      {
        name: 'Web3 & Remote Readiness',
        items: 'Crypto/DeFi/Wallet Literacy, Scam & Anomaly Vigilance, Async Written English, Reliable High-Speed Remote Setup (UTC+7 / Flexible Overlap)'
      }
    ]
  },
  data_research: {
    label: 'Web3 Data Entry, Reconciliation & Compliance Ops',
    headline: 'Web3 Operations, Data Reconciliation & Compliance Support Associate',
    summary: (company, role) =>
      `Analytical, high-accuracy Operations & Data Support Associate with practical experience auditing billing ledgers, reconciling multi-carrier transaction datasets, validating structured records, and maintaining auditable documentation across 10+ live SaaS services. ${company ? `Prepared to support ${company} with disciplined data accuracy and operational verification as ${role || 'an Operations Associate'}.` : 'Strong command of Google Sheets/Excel, database-aware verification, and crypto/Web3 fundamentals.'}`,
    skillGroups: [
      {
        name: 'Data Accuracy & Reconciliation',
        items: 'Transaction & Billing Reconciliation, High-Volume Data Entry & Cleaning, Validation & Discrepancy Auditing, Structured Reporting, Spreadsheet Formulas (Excel / Google Sheets)'
      },
      {
        name: 'Compliance & Operational Checks',
        items: 'Role & Access Verification, Policy & Checklist Adherence, Incident Logging, Documentation Control, Cross-Team Escalation'
      },
      {
        name: 'Tools & Web3 Fundamentals',
        items: 'Google Workspace, Notion, Slack, Jira/Trello, Basic SQL Awareness, Block Explorers & Wallet Flows, AI-Assisted Research & Verification'
      }
    ]
  }
};

export function generateTailoredCvHtml(profile, options = {}) {
  const angle = ANGLE_META[options.angle] ? options.angle : 'admin_ops';
  const meta = ANGLE_META[angle];
  const targetJob = options.job || null;
  const company = targetJob?.company || '';
  const roleTitle = targetJob?.title || '';
  const matchedKeywords = targetJob?.scoring?.breakdown?.skillMatch?.matchedSkills || [];

  const headline = targetJob
    ? `${meta.headline} — Tailored for ${roleTitle}`
    : meta.headline;

  const contacts = [
    profile.location,
    profile.phone,
    profile.email
  ].filter(Boolean).map(escHtml).join(' &nbsp;|&nbsp; ');

  const links = [
    profile.linkedin ? `LinkedIn: ${escHtml(profile.linkedin)}` : '',
    profile.telegram && !profile.telegram.includes('your_') ? `Telegram: ${escHtml(profile.telegram)}` : '',
    profile.discord && !profile.discord.includes('your_') ? `Discord: ${escHtml(profile.discord)}` : ''
  ].filter(Boolean).join(' &nbsp;|&nbsp; ');

  const expHtml = (profile.experience || []).map((exp) => {
    const bullets = (exp.highlights && exp.highlights[angle]) || (exp.highlights && exp.highlights.admin_ops) || [];
    return `
      <div class="exp-item">
        <div class="exp-header">
          <div>
            <span class="exp-role">${escHtml(exp.role)}</span>
            <span class="exp-company"> | ${escHtml(exp.company)}, ${escHtml(exp.location)}</span>
          </div>
          <div class="exp-period">${escHtml(exp.period)}</div>
        </div>
        <ul>
          ${bullets.map((b) => `<li>${escHtml(b)}</li>`).join('\n')}
        </ul>
      </div>
    `;
  }).join('\n');

  const skillsHtml = meta.skillGroups.map((g) => `
    <div class="skill-row"><strong>${escHtml(g.name)}:</strong> ${escHtml(g.items)}</div>
  `).join('\n');

  const eduHtml = (profile.education || []).map((ed) => `
    <div class="edu-row">
      <div><strong>${escHtml(ed.school)}</strong> — ${escHtml(ed.degree)}</div>
      <div class="exp-period">${escHtml(ed.period)}</div>
    </div>
  `).join('\n');

  const addHtml = (profile.additional || []).map((item) => `<li>${escHtml(item)}</li>`).join('\n');

  const tailorBanner = targetJob
    ? `<div class="no-print tailor-bar">
        <div>
          <strong>Tailored CV Ready</strong> — Sudut pandang: <code>${escHtml(meta.label)}</code> untuk <strong>${escHtml(roleTitle)}</strong> di <strong>${escHtml(company)}</strong>
          ${matchedKeywords.length ? ` · Matched keywords: ${escHtml(matchedKeywords.join(', '))}` : ''}
        </div>
        <button onclick="window.print()">Print / Save as PDF (A4)</button>
      </div>`
    : `<div class="no-print tailor-bar">
        <div>
          <strong>Master Web3 Non-Tech CV</strong> — Sudut pandang: <code>${escHtml(meta.label)}</code> · Format ATS 1 halaman A4
        </div>
        <button onclick="window.print()">Print / Save as PDF (A4)</button>
      </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CV - ${escHtml(profile.fullName)} - ${escHtml(roleTitle || meta.label)}</title>
  <style>
    @page {
      size: A4;
      margin: 9mm 12mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #e5e7eb;
      color: #111827;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 9.2pt;
      line-height: 1.32;
    }
    .tailor-bar {
      max-width: 210mm;
      margin: 0 auto 14px auto;
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 16px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
    }
    .tailor-bar code {
      background: rgba(16, 185, 129, 0.2);
      color: #6ee7b7;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .tailor-bar button {
      background: #10b981;
      color: #052e16;
      border: none;
      padding: 8px 14px;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .tailor-bar button:hover { background: #34d399; }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 10mm 13mm;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
    }
    header {
      text-align: center;
      border-bottom: 1.5px solid #111827;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    h1 {
      margin: 0 0 2px 0;
      font-size: 17.5pt;
      letter-spacing: 0.04em;
      color: #0f172a;
    }
    .headline {
      font-size: 10pt;
      font-weight: 600;
      color: #1f2937;
      margin-bottom: 3px;
    }
    .meta {
      font-size: 8.4pt;
      color: #374151;
    }
    section {
      margin-bottom: 7.5px;
    }
    h2 {
      font-size: 9.4pt;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0f172a;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
      margin: 0 0 4.5px 0;
    }
    p.summary {
      margin: 0;
      text-align: justify;
    }
    .skill-row {
      margin-bottom: 2.5px;
      font-size: 8.9pt;
    }
    .exp-item {
      margin-bottom: 6px;
    }
    .exp-header, .edu-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 1.5px;
    }
    .exp-role {
      font-weight: 700;
      color: #0f172a;
    }
    .exp-company {
      color: #374151;
      font-weight: 500;
    }
    .exp-period {
      font-size: 8.4pt;
      color: #4b5563;
      white-space: nowrap;
      font-weight: 600;
    }
    ul {
      margin: 2px 0 0 0;
      padding-left: 15px;
    }
    li {
      margin-bottom: 2px;
      font-size: 8.9pt;
    }
    .edu-row {
      font-size: 8.9pt;
      margin-bottom: 2px;
    }
    @media print {
      @page {
        margin: 7mm 10mm;
      }
      body {
        background: #ffffff;
        padding: 0;
        font-size: 8.4pt;
        line-height: 1.24;
      }
      .no-print {
        display: none !important;
      }
      .page {
        width: auto;
        min-height: auto;
        margin: 0;
        padding: 0;
        box-shadow: none;
      }
      header {
        padding-bottom: 4px;
        margin-bottom: 6px;
      }
      h1 { font-size: 16pt; margin-bottom: 1px; }
      .headline { font-size: 9.2pt; margin-bottom: 2px; }
      .meta { font-size: 7.9pt; }
      section { margin-bottom: 5.5px; }
      h2 { font-size: 8.8pt; margin-bottom: 3px; padding-bottom: 1.5px; }
      .skill-row { font-size: 8.2pt; margin-bottom: 1.8px; }
      .exp-item { margin-bottom: 4.5px; }
      .exp-period { font-size: 7.9pt; }
      ul { margin-top: 1.5px; padding-left: 14px; }
      li { font-size: 8.2pt; margin-bottom: 1.2px; }
      .edu-row { font-size: 8.2pt; margin-bottom: 1.5px; }
    }
  </style>
</head>
<body>
  ${tailorBanner}
  <div class="page">
    <header>
      <h1>${escHtml(profile.fullName)}</h1>
      <div class="headline">${escHtml(headline)}</div>
      <div class="meta">${contacts}</div>
      ${links ? `<div class="meta">${links}</div>` : ''}
    </header>

    <section>
      <h2>Professional Summary</h2>
      <p class="summary">${escHtml(meta.summary(company, roleTitle))}</p>
    </section>

    <section>
      <h2>Core Skills &amp; Operational Tools</h2>
      ${skillsHtml}
    </section>

    <section>
      <h2>Relevant Experience</h2>
      ${expHtml}
    </section>

    <section>
      <h2>Education</h2>
      ${eduHtml}
    </section>

    <section>
      <h2>Web3 Readiness &amp; Additional Information</h2>
      <ul>
        ${addHtml}
      </ul>
    </section>
  </div>
</body>
</html>`;
}

export function generateApplicationKit(profile, job) {
  const angle = job?.scoring?.recommendedCvAngle || 'admin_ops';
  const meta = ANGLE_META[angle] || ANGLE_META.admin_ops;
  const matched = job?.scoring?.breakdown?.skillMatch?.matchedSkills || ['Operations', 'Documentation', 'Data Reconciliation'];
  const name = profile.fullName
    .toLowerCase()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  const coverNote = `Hi ${job.company} team,

I am applying for the ${job.title} role. I currently support live operations, billing/balance reconciliation, user troubleshooting, and SOP documentation across 10+ production SaaS services at Komerce, and previously coordinated client portal operations and role-based access verification at Crocodic.

My day-to-day strengths align closely with what this role needs — especially ${matched.slice(0, 3).join(', ')}. I am comfortable working asynchronously in remote environments using Google Sheets/Excel, Notion, Slack, Jira/Trello, Discord, and Telegram, and I am familiar with Web3 wallets, block explorers, and crypto-native workflows.

I am based in Indonesia (UTC+7), available immediately for a monthly full-time/part-time commitment, and would love to contribute reliable, high-accuracy support to ${job.company}.

Best regards,
${name}
${profile.email} | ${profile.linkedin}`;

  const dmPitch = `Hi! Saw ${job.company} is hiring for ${job.title}. I'm ${name} (UTC+7, remote) with hands-on experience in SaaS operations, billing/data reconciliation, user troubleshooting, and async SOP docs (Google Sheets, Notion, Slack, Discord/Telegram). Already submitted my application — happy to share my tailored CV here if helpful!`;

  const emailSubject = `Application: ${job.title} — ${name} (Web3 Operations & Admin)`;
  const emailBody = `Subject: ${emailSubject}\n\n${coverNote}`;

  return {
    angle,
    angleLabel: meta.label,
    coverNote,
    dmPitch,
    emailSubject,
    emailBody
  };
}

export function listCvAngles() {
  return Object.entries(ANGLE_META).map(([id, m]) => ({
    id,
    label: m.label,
    headline: m.headline
  }));
}
