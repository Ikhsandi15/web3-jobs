# Web3 Jobs — Non-Tech Monthly Jobs Automation & Tailored CV Portal

Sistem otomasi pencarian kerja **Web3 Non-Teknikal Bergaji Bulanan** (Admin, Operations, Virtual Assistant, User Support, Community Ops, Data/Compliance Ops) dengan **Scoring Engine 5 Dimensi (target ≥75%)**, **Notifikasi Telegram Harian**, **CI/CD GitHub Actions + `cron-job.org`**, dan **4 CV ATS-Friendly Siap PDF**.

- **Repository**: `https://github.com/Ikhsandi15/web3-jobs`
- **Live Dashboard (GitHub Pages)**: `https://ikhsandi15.github.io/web3-jobs/`

---

## Arsitektur Otomasi Harian

```text
cron-job.org (tiap 08:00 WIB)
   └─ POST /repos/Ikhsandi15/web3-jobs/dispatches { "event_type": "run-scan" }
        └─ GitHub Actions (daily-scan.yml)
             ├─ 1. Scan 41 Web3 boards (CoinGecko, OKX, Bybit, Coinbase, Gate.io, CryptoJobsList, dll)
             ├─ 2. Filter ketat non-tech + Indonesia/APAC/Global Remote + Skor >= 75%
             ├─ 3. Kirim lowongan BARU ke Telegram Bot (anti-duplikat via data/sent_jobs.json)
             ├─ 4. Auto-commit snapshot & CSV ke branch main
             └─ 5. Deploy Dashboard & 4 CV PDF-ready ke GitHub Pages
```

---

## Setup 1: Telegram Bot & GitHub Secrets (5 Menit)

1. Buka Telegram, chat **`@BotFather`** → kirim `/newbot` → ikutin nama bot → salin **Bot Token**.
2. Chat bot yang baru dibuat (klik **Start**), lalu cek Chat ID lo lewat **`@userinfobot`** (salin angka `Id`).
3. Buka repo GitHub → **Settings → Secrets and variables → Actions → New repository secret**, tambahkan 2 secret:
   - `TELEGRAM_BOT_TOKEN` = token dari `@BotFather`
   - `TELEGRAM_CHAT_ID` = angka ID Telegram lo
4. Aktifkan GitHub Pages: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

---

## Setup 2: Cronjob Tepat Waktu di `cron-job.org` (Gratis)

1. Buat **Fine-grained Personal Access Token (PAT)** di GitHub:
   - GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - **Repository access**: Only select repositories → pilih `Ikhsandi15/web3-jobs`.
   - **Permissions → Repository permissions → Contents**: **Read and write** (wajib untuk `repository_dispatch`).
   - Copy tokennya (`github_pat_...`).
2. Login ke [cron-job.org](https://cron-job.org) → **Create Cronjob**:
   - **Title**: `Web3 Non-Tech Daily Jobs Scan`
   - **URL**: `https://api.github.com/repos/Ikhsandi15/web3-jobs/dispatches`
   - **Execution schedule**: Every day at **08:00** (Timezone: `Asia/Jakarta`)
   - Buka tab **Advanced**:
     - **Request method**: `POST`
     - **Headers**:
       - `Accept`: `application/vnd.github+json`
       - `Authorization`: `Bearer github_pat_TOKEN_LO`
       - `X-GitHub-Api-Version`: `2022-11-28`
       - `Content-Type`: `application/json`
       - `User-Agent`: `cron-job-org-web3-jobs`
     - **Request body**:
       ```json
       {"event_type":"run-scan"}
       ```
3. Klik **TEST RUN** — pastikan dapat HTTP **204 No Content**, lalu cek tab **Actions** di GitHub!

---

## Menjalankan di Lokal

```powershell
npm test        # Jalankan unit test scoring engine & CV generator
npm run scan    # Scan live 41 sumber Web3 sekarang
npm run cv      # Generate ulang 4 file CV HTML siap Print PDF A4
npm run notify:dry  # Preview format pesan Telegram tanpa kirim
npm start       # Jalankan dashboard lokal di http://127.0.0.1:3737
```
