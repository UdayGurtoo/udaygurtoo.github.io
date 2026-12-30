#!/usr/bin/env node
'use strict';

/* =========================================================================
   Automated Quote Sync & Google Finance EOD Cross-Check
   File: scripts/update-quotes.js
   Flags:
     --force      Sync all eligible assets regardless of market hours
     --india-eod  Run India 1-hour post-close Google Finance cross-check
     --us-eod     Run US 1-hour post-close Google Finance cross-check
     --mf-nps     Run daily 8:00 AM IST AMFI & NPSNAV 4-decimal NAV sync
   ========================================================================= */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const APP_JS_PATH = path.join(ROOT, 'app.js');
const QUOTES_PATH = path.join(ROOT, 'quotes.json');

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const INDIA_EOD = args.has('--india-eod');
const US_EOD = args.has('--us-eod');
const MF_NPS_FLAG = args.has('--mf-nps');

/* ---------- Timezone Helper ---------- */
function getZonedClock(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date);
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = map.hour === '24' ? 0 : parseInt(map.hour, 10);
  const minute = parseInt(map.minute, 10);
  const isWeekday = !['Sat', 'Sun'].includes(map.weekday);
  return { day: map.weekday, isWeekday, mins: hour * 60 + minute };
}

function detectWindows(now = new Date()) {
  const ist = getZonedClock(now, 'Asia/Kolkata');
  const et = getZonedClock(now, 'America/New_York');

  const indiaOpen = ist.isWeekday && ist.mins >= 555 && ist.mins < 930;
  const indiaPostClose = INDIA_EOD || (ist.isWeekday && ist.mins >= 975 && ist.mins <= 1035);
  const usOpen = et.isWeekday && et.mins >= 570 && et.mins < 960;
  const usPostClose = US_EOD || (et.isWeekday && et.mins >= 1005 && et.mins <= 1065);
  const mfNpsWindow = MF_NPS_FLAG || (ist.mins >= 475 && ist.mins <= 525); // ~8:00 AM IST

  return {
    indiaOpen,
    indiaPostClose,
    indiaStatus: indiaOpen ? 'OPEN' : indiaPostClose ? 'POST_CLOSE' : 'CLOSED',
    usOpen,
    usPostClose,
    usStatus: usOpen ? 'OPEN' : usPostClose ? 'POST_CLOSE' : 'CLOSED',
    mfNpsWindow
  };
}

/* ---------- Outlier Guard (0.25x - 3.0x vs Avg Buy) ---------- */
function isPriceSafe(price, avgBuy) {
  if (!Number.isFinite(price) || price <= 0) return false;
  if (!Number.isFinite(avgBuy) || avgBuy <= 0) return true;
  const ratio = price / avgBuy;
  return ratio >= 0.25 && ratio <= 3.0;
}

/* ---------- Read/Write Helpers ---------- */
function readExistingQuotes() {
  try {
    return JSON.parse(fs.readFileSync(QUOTES_PATH, 'utf8'));
  } catch (_) {
    return {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      fx: { usdInr: 84.50, source: 'baseline', updatedAt: new Date().toISOString() },
      marketWindows: {
        india: { status: 'CLOSED', postCloseVerified: false },
        us: { status: 'CLOSED', postCloseVerified: false },
        mfNps: { status: 'FROZEN', lastNavSync: null }
      },
      googleVerified: { verifiedCount: 0, totalEquities: 0, lastVerifiedAt: null },
      quotes: {}
    };
  }
}

function readBaselineHoldings(appSrc) {
  const blockMatch = appSrc.match(/\/\* BASELINE_HOLDINGS_START \*\/([\s\S]*?)\/\* BASELINE_HOLDINGS_END \*\//);
  if (!blockMatch) throw new Error('BASELINE_HOLDINGS markers not found in app.js');
  const arrMatch = blockMatch[1].match(/const BASELINE_HOLDINGS = (\[[\s\S]*?\]);/);
  if (!arrMatch) throw new Error('BASELINE_HOLDINGS array not found in app.js');
  return new Function(`"use strict"; return (${arrMatch[1]});`)();
}

function updateAppJsBaseline(appSrc, quotesMap, holdings) {
  // Update ONLY cmp, prevClose, and googleVerified inside BASELINE_HOLDINGS lines.
  // Never touch STORAGE_KEY version or round 4-decimal MF/NPS NAVs!
  const startMarker = '/* BASELINE_HOLDINGS_START */';
  const endMarker = '/* BASELINE_HOLDINGS_END */';
  const startIdx = appSrc.indexOf(startMarker);
  const endIdx = appSrc.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1) return appSrc;

  let block = appSrc.slice(startIdx, endIdx);

  for (const h of holdings) {
    const key = h.ticker || h.code;
    const q = key ? quotesMap[key] : null;
    if (!q || !isPriceSafe(Number(q.price), h.avgBuy)) continue;

    const isFourDec = h.assetType === 'Mutual Fund' || h.assetType === 'NPS';
    const priceStr = Number(q.price).toFixed(isFourDec ? 4 : 2);
    const prevStr = Number.isFinite(Number(q.prevClose)) && Number(q.prevClose) > 0
      ? Number(q.prevClose).toFixed(isFourDec ? 4 : 2)
      : null;

    // Match the single object line by its unique id
    const escapedId = h.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lineRe = new RegExp(`(\\{[^\\n]*id:\\s*'${escapedId}'[^\\n]*\\})`);
    block = block.replace(lineRe, (line) => {
      let updated = line.replace(/(cmp:\s*)[0-9]+(?:\.[0-9]+)?/, `$1${priceStr}`);
      if (prevStr) {
        updated = updated.replace(/(prevClose:\s*)[0-9]+(?:\.[0-9]+)?/, `$1${prevStr}`);
      }
      if (typeof q.googleVerified === 'boolean') {
        updated = updated.replace(/(googleVerified:\s*)(true|false)/, `$1${q.googleVerified}`);
      }
      return updated;
    });
  }

  return appSrc.slice(0, startIdx) + block + appSrc.slice(endIdx);
}

/* ---------- Upstream Fetchers ---------- */
async function fetchWithTimeout(url, timeoutMs = 10000, userAgent = 'Mozilla/5.0 (compatible; PortfolioScreener/1.0)') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': userAgent,
        'Accept': '*/*',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchFx() {
  const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD', 8000);
  const data = await res.json();
  const rate = Number(data?.rates?.INR);
  if (!Number.isFinite(rate) || rate < 50 || rate > 150) {
    throw new Error(`Invalid USD/INR FX rate: ${rate}`);
  }
  return { usdInr: Number(rate.toFixed(2)), source: 'open.er-api.com', updatedAt: new Date().toISOString() };
}

async function fetchYahoo(symbol) {
  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  const uas = [
    'Mozilla/5.0 (compatible; PortfolioScreener/1.0)',
    'PortfolioScreener/1.0'
  ];
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const host of hosts) {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=2d`;
      try {
        const res = await fetchWithTimeout(url, 8000, uas[attempt % uas.length]);
        const data = await res.json();
        const meta = data?.chart?.result?.[0]?.meta;
        if (!meta) throw new Error(`Missing chart meta for ${symbol}`);
        const price = Number(meta.regularMarketPrice);
        const prevClose = Number(meta.chartPreviousClose || meta.previousClose || price);
        if (!Number.isFinite(price) || price <= 0) throw new Error(`Bad price for ${symbol}`);
        return { price: Number(price.toFixed(2)), prevClose: Number(prevClose.toFixed(2)) };
      } catch (err) {
        lastErr = err;
        if (String(err.message).includes('HTTP 429')) {
          await sleep(300 * (attempt + 1));
        }
      }
    }
  }
  throw lastErr || new Error(`Yahoo fetch failed for ${symbol}`);
}

function toGoogleFinanceSlug(holding) {
  if (!holding.ticker) return null;
  const clean = holding.ticker.replace(/\.NS$/i, '').replace(/\.BO$/i, '');
  if (holding.currency === 'INR') return `${clean}:NSE`;
  const ex = holding.exchange === 'NYSE' ? 'NYSE' : holding.exchange === 'NYSEARCA' ? 'NYSEARCA' : 'NASDAQ';
  return `${clean}:${ex}`;
}

async function fetchGoogleFinancePrice(slug) {
  const url = `https://www.google.com/finance/quote/${encodeURIComponent(slug)}`;
  const res = await fetchWithTimeout(url, 8000);
  const html = await res.text();
  // Match Google Finance data-last-price attribute
  const match = html.match(/data-last-price="([0-9]+(?:\.[0-9]+)?)"/);
  if (!match) return null;
  const price = Number(match[1]);
  return Number.isFinite(price) && price > 0 ? Number(price.toFixed(2)) : null;
}

async function fetchAmfiNavMap(targetIsins) {
  const res = await fetchWithTimeout('https://www.amfiindia.com/spages/NAVAll.txt', 20000);
  const text = await res.text();
  const result = new Map();
  const want = new Set(targetIsins.map((s) => s.toUpperCase()));

  for (const rawLine of text.split(/\r?\n/)) {
    const parts = rawLine.split(';');
    if (parts.length < 5) continue;
    const isinGrowth = (parts[1] || '').trim().toUpperCase();
    const isinDiv = (parts[2] || '').trim().toUpperCase();
    const matchedIsin = want.has(isinGrowth) ? isinGrowth : want.has(isinDiv) ? isinDiv : null;
    if (!matchedIsin) continue;
    // AMFI NAVAll.txt uses 8 cols (SchemeCode;ISIN;ISIN_Div;Name;Plan;Option;NAV;Date) or legacy 6 cols (NAV at index 4)
    const navStr = (parts.length >= 8 ? parts[6] : parts[4] || '').trim();
    const nav = Number(navStr);
    if (Number.isFinite(nav) && nav > 0) {
      result.set(matchedIsin, Number(nav.toFixed(4)));
    }
  }
  return result;
}

async function fetchNpsNav(schemeCode) {
  const res = await fetchWithTimeout(`https://npsnav.in/api/${encodeURIComponent(schemeCode)}`, 8000);
  const data = await res.json();
  const nav = Number(data?.NAV || data?.nav);
  if (!Number.isFinite(nav) || nav <= 0) throw new Error(`Invalid NPS NAV for ${schemeCode}`);
  return Number(nav.toFixed(4));
}

/* ---------- Main Sync Pipeline ---------- */
async function main() {
  const now = new Date();
  const win = detectWindows(now);
  const appSrc = fs.readFileSync(APP_JS_PATH, 'utf8');
  const holdings = readBaselineHoldings(appSrc);
  const existing = readExistingQuotes();
  const quotes = { ...(existing.quotes || {}) };

  const doIndia = FORCE || win.indiaOpen || win.indiaPostClose;
  const doUS = FORCE || win.usOpen || win.usPostClose;
  const doIndiaGFin = FORCE || win.indiaPostClose;
  const doUSGFin = FORCE || win.usPostClose;
  const doMfNps = FORCE || win.mfNpsWindow;

  console.log(`[Sync] ${now.toISOString()} | force=${FORCE} | India=${win.indiaStatus} | US=${win.usStatus} | MF/NPS=${doMfNps}`);

  if (!doIndia && !doUS && !doMfNps) {
    console.log('[Sync] All markets closed and outside 8:00 AM IST NAV window — preserving frozen quotes.');
    return;
  }

  // 1. Live FX
  let fx = existing.fx || { usdInr: 84.50, source: 'baseline', updatedAt: now.toISOString() };
  try {
    fx = await fetchFx();
    console.log(`[FX] USD/INR = ${fx.usdInr} (${fx.source})`);
  } catch (err) {
    console.warn(`[FX] Skipped (${err.message})`);
  }

  // 2. Equities / ETFs / Gold (Yahoo primary + Google Finance EOD cross-check)
  for (const h of holdings) {
    if (!h.ticker || (h.assetType !== 'Equity' && h.assetType !== 'ETF' && h.assetType !== 'Gold')) continue;
    const isIndia = h.currency === 'INR';
    if ((isIndia && !doIndia) || (!isIndia && !doUS)) continue;

    let candidatePrice = null;
    let prevClose = quotes[h.ticker]?.prevClose ?? h.prevClose ?? h.cmp;
    let source = quotes[h.ticker]?.source || 'yahoo';
    let googleVerified = quotes[h.ticker]?.googleVerified ?? false;
    let gfinDiffPct = quotes[h.ticker]?.gfinDiffPct ?? 0;

    try {
      const y = await fetchYahoo(h.ticker);
      if (isPriceSafe(y.price, h.avgBuy)) {
        candidatePrice = y.price;
        prevClose = y.prevClose;
        source = 'yahoo';
      } else {
        console.warn(`[Outlier Guard] Rejected Yahoo ${y.price} for ${h.ticker} (avgBuy=${h.avgBuy})`);
      }
    } catch (err) {
      console.warn(`[Yahoo] ${h.ticker} failed: ${err.message}`);
    }

    // 1-Hour Post-Close Google Finance Verification (±1% mismatch correction)
    if ((isIndia && doIndiaGFin) || (!isIndia && doUSGFin)) {
      const slug = toGoogleFinanceSlug(h);
      if (slug) {
        try {
          const gPrice = await fetchGoogleFinancePrice(slug);
          if (gPrice && isPriceSafe(gPrice, h.avgBuy)) {
            if (candidatePrice) {
              const diffPct = (Math.abs(gPrice - candidatePrice) / candidatePrice) * 100;
              gfinDiffPct = Number(diffPct.toFixed(2));
              if (diffPct > 1.0) {
                console.log(`[GFin Fix] ${h.ticker}: Yahoo ${candidatePrice} -> GFin ${gPrice} (${gfinDiffPct}% mismatch)`);
                candidatePrice = gPrice;
                source = 'google_finance_corrected';
              }
            } else {
              candidatePrice = gPrice;
              source = 'google_finance';
            }
            googleVerified = true;
          }
        } catch (err) {
          console.warn(`[GFin] ${slug} cross-check failed: ${err.message}`);
        }
      }
    }

    if (candidatePrice !== null) {
      quotes[h.ticker] = {
        price: Number(candidatePrice.toFixed(2)),
        prevClose: Number(prevClose.toFixed(2)),
        currency: h.currency,
        source,
        googleVerified,
        gfinDiffPct,
        updatedAt: now.toISOString()
      };
      console.log(`[Quote] ${h.ticker} = ${candidatePrice.toFixed(2)} (${source}${googleVerified ? ', GFin ✓' : ''})`);
    }
    await sleep(120);
  }

  // 3. Mutual Funds (AMFI 4-decimal NAV) & NPS Tier-I (NPSNAV 4-decimal NAV)
  let lastNavSync = existing.marketWindows?.mfNps?.lastNavSync || null;
  if (doMfNps) {
    const mfHoldings = holdings.filter((h) => h.assetType === 'Mutual Fund' && h.code);
    if (mfHoldings.length > 0) {
      try {
        const navMap = await fetchAmfiNavMap(mfHoldings.map((h) => h.code));
        for (const mf of mfHoldings) {
          const nav = navMap.get(mf.code.toUpperCase());
          if (nav && isPriceSafe(nav, mf.avgBuy)) {
            const prev = quotes[mf.code]?.price ?? mf.prevClose ?? nav;
            quotes[mf.code] = {
              price: Number(nav.toFixed(4)),
              prevClose: Number(Number(prev).toFixed(4)),
              currency: 'INR',
              source: 'amfi',
              precision: 4,
              googleVerified: false,
              updatedAt: now.toISOString()
            };
            lastNavSync = now.toISOString();
            console.log(`[AMFI] ${mf.code} = ${nav.toFixed(4)}`);
          }
        }
      } catch (err) {
        console.warn(`[AMFI] Sync failed: ${err.message}`);
      }
    }

    const npsHoldings = holdings.filter((h) => h.assetType === 'NPS' && h.code);
    for (const nps of npsHoldings) {
      try {
        const nav = await fetchNpsNav(nps.code);
        if (isPriceSafe(nav, nps.avgBuy)) {
          const prev = quotes[nps.code]?.price ?? nps.prevClose ?? nav;
          quotes[nps.code] = {
            price: Number(nav.toFixed(4)),
            prevClose: Number(Number(prev).toFixed(4)),
            currency: 'INR',
            source: 'npsnav',
            precision: 4,
            googleVerified: false,
            updatedAt: now.toISOString()
          };
          lastNavSync = now.toISOString();
          console.log(`[NPS] ${nps.code} = ${nav.toFixed(4)}`);
        }
      } catch (err) {
        console.warn(`[NPS] ${nps.code} failed: ${err.message}`);
      }
    }
  }

  // Count Google Finance verified equities
  const equityHoldings = holdings.filter((h) => h.assetType === 'Equity' || h.assetType === 'ETF' || h.assetType === 'Gold');
  const verifiedCount = equityHoldings.filter((h) => quotes[h.ticker]?.googleVerified).length;

  const out = {
    schemaVersion: 1,
    updatedAt: now.toISOString(),
    fx,
    marketWindows: {
      india: { status: win.indiaStatus, postCloseVerified: doIndiaGFin || Boolean(existing.marketWindows?.india?.postCloseVerified) },
      us: { status: win.usStatus, postCloseVerified: doUSGFin || Boolean(existing.marketWindows?.us?.postCloseVerified) },
      mfNps: { status: doMfNps ? 'UPDATED' : 'FROZEN', lastNavSync }
    },
    googleVerified: {
      verifiedCount,
      totalEquities: equityHoldings.length,
      lastVerifiedAt: (doIndiaGFin || doUSGFin) ? now.toISOString() : (existing.googleVerified?.lastVerifiedAt || null)
    },
    quotes
  };

  fs.writeFileSync(QUOTES_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
  const updatedAppSrc = updateAppJsBaseline(appSrc, quotes, holdings);
  fs.writeFileSync(APP_JS_PATH, updatedAppSrc, 'utf8');

  console.log(`[Done] Wrote quotes.json & updated app.js baseline (${verifiedCount}/${equityHoldings.length} GFin verified).`);
}

main().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
