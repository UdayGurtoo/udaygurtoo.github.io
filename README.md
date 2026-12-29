# Multi-Portfolio Screener & Live Equity Tracker

Responsive, zero-build-step multi-portfolio screener for **Indian Stocks & ETFs**, **Gold**, **Mutual Funds (4-decimal AMFI NAV)**, **NPS Tier-I (4-decimal PFRDA/NPSNAV)**, and **US Equities (USD + INR)** — ready for **GitHub Pages** and optional **zero-dependency Node.js backend**.

## Features
- **Theme Support:** Day Mode & Neutral Obsidian Night Mode (`#0c0d0e` background, `#17181a` cards, `#2c2e33` borders) with top-bar toggle, floating quick-toggle, `localStorage` persistence, and zero initial-load flicker.
- **Market Status Strip:** 4 live status pills (`NSE/BSE`, `NYSE/NASDAQ`, `Mutual Funds & NPS`, `Google Finance Cross-Check`).
- **Top 4 KPI Cards:** Total Current Value (INR), Total Unrealized P&L, Realized Profits (ROI %, % of active invested capital, trade count), and Net Overall Return.
- **Asset Class Breakdown Cards:** Indian Stocks & ETFs, Mutual Funds, NPS (Tier-I), US Equities (INR + USD), and Consolidated Total.
- **Analytics & Screener:** Interactive SVG Donut chart (`By Account` / `By Asset Class`), Top Gainers & Laggards, Account tabs + `Realized Profits` tab, Search, Asset Class / P&L filters, Multi-sort dropdown, Live editable USD/INR FX box, Add/Edit/Delete modal, Reset to Baseline, and CSV export.
- **Strict Market-Hours Gating:**
  - India (`09:15–15:30 IST`, Mon–Fri) and US (`09:30–16:00 ET`, Mon–Fri) strictly freeze on close.
  - 1-hour post-close Google Finance cross-check corrects mismatches > 1%.
  - Outlier guard rejects ticks outside `0.25x–3.0x` vs average buy price.
  - Mutual Funds & NPS update once daily at `08:00 AM IST` (4-decimal precision, never fake-ticked intraday).

## Running Locally (Zero-Dependency Node.js Backend)
```bash
node server.js
```
Open `http://localhost:3000`.
API endpoints:
- `GET /api/market-status`
- `GET /api/fx`
- `GET /api/quotes` (supports `?force=1`)

## Updating Quotes Manually
```bash
node scripts/update-quotes.js           # respects market-hours rules
node scripts/update-quotes.js --force   # force sync all markets, FX, AMFI, NPS
node scripts/update-quotes.js --india-eod
node scripts/update-quotes.js --us-eod
node scripts/update-quotes.js --mf-nps
```

## Replacing Sample Data With Your Portfolio
Edit `BASELINE_ACCOUNTS`, `BASELINE_HOLDINGS`, and `BASELINE_CLOSED_TRADES` inside `app.js`, then run:
```bash
node scripts/update-quotes.js --force
```
Note: Keep one holding object per line between `/* BASELINE_HOLDINGS_START */` and `/* BASELINE_HOLDINGS_END */` so the sync script updates baseline prices cleanly without touching `STORAGE_KEY` or rounding 4-decimal MF/NPS NAVs.

## Deploying to GitHub Pages
1. Initialize git, commit, and push to `main`:
   ```bash
   git init
   git add .
   git commit -m "feat: initial multi-portfolio screener"
   git branch -M main
   git remote add origin https://github.com/<USER>/<REPO>.git
   git push -u origin main
   ```
2. In GitHub **Settings → Pages**, select branch `gh-pages` and folder `/ (root)`.
3. In GitHub **Settings → Actions → General**, ensure **Read and write permissions** are enabled so `.github/workflows/deploy.yml` can commit updated `quotes.json` / `app.js` to `main` and publish to `gh-pages`.
