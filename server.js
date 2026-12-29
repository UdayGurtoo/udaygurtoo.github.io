'use strict';

/* =========================================================================
   Optional Zero-Dependency Node.js Backend — server.js
   Serves static frontend + /api/fx, /api/quotes, /api/market-status
   Run: node server.js  (defaults to http://localhost:3000)
   ========================================================================= */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const QUOTES_PATH = path.join(ROOT, 'quotes.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

/* ---------- In-Memory Short Cache ---------- */
let fxCache = { usdInr: 84.50, source: 'baseline', updatedAt: null, fetchedAt: 0 };
let quotesCache = { data: null, fetchedAt: 0 };

function loadQuotesFile() {
  try {
    return JSON.parse(fs.readFileSync(QUOTES_PATH, 'utf8'));
  } catch (err) {
    return {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      fx: { usdInr: fxCache.usdInr, source: 'fallback', updatedAt: new Date().toISOString() },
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

/* ---------- Timezone / Market-Hours Evaluator ---------- */
function getZonedClock(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(date);
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = map.hour === '24' ? 0 : parseInt(map.hour, 10);
  const minute = parseInt(map.minute, 10);
  const second = parseInt(map.second, 10);
  const isWeekday = !['Sat', 'Sun'].includes(map.weekday);
  const mins = hour * 60 + minute;
  return {
    day: map.weekday,
    isWeekday,
    mins,
    isoTime: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
  };
}

function getMarketStatus(now = new Date()) {
  const ist = getZonedClock(now, 'Asia/Kolkata');
  const et = getZonedClock(now, 'America/New_York');

  let india = 'CLOSED';
  if (ist.isWeekday) {
    if (ist.mins >= 555 && ist.mins < 930) india = 'OPEN';
    else if (ist.mins >= 975 && ist.mins <= 1020) india = 'POST_CLOSE';
  }

  let us = 'CLOSED';
  if (et.isWeekday) {
    if (et.mins >= 570 && et.mins < 960) us = 'OPEN';
    else if (et.mins >= 1005 && et.mins <= 1050) us = 'POST_CLOSE';
  }

  const mfNps = ist.mins >= 480 && ist.mins <= 510 ? 'NAV_WINDOW' : 'FROZEN';
  const snapshot = loadQuotesFile();

  return {
    now: now.toISOString(),
    clocks: { ist: `${ist.day} ${ist.isoTime}`, et: `${et.day} ${et.isoTime}` },
    india: {
      status: india,
      hours: '09:15 - 15:30 IST (Mon-Fri)',
      postCloseWindow: '16:15 - 17:00 IST'
    },
    us: {
      status: us,
      hours: '09:30 - 16:00 EST/ET (Mon-Fri)',
      postCloseWindow: '16:45 - 17:30 ET'
    },
    mfNps: {
      status: mfNps,
      schedule: 'Daily 08:00 AM IST (Strictly Frozen Intraday)',
      lastNavSync: snapshot.marketWindows?.mfNps?.lastNavSync || null
    },
    googleVerified: snapshot.googleVerified || { verifiedCount: 0, totalEquities: 0 }
  };
}

/* ---------- Live Fetchers with Outlier Guard ---------- */
function readBaselineHoldings() {
  try {
    const src = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    const match = src.match(/\/\* BASELINE_HOLDINGS_START \*\/([\s\S]*?)\/\* BASELINE_HOLDINGS_END \*\//);
    if (!match) return [];
    const arrMatch = match[1].match(/const BASELINE_HOLDINGS = (\[[\s\S]*?\]);/);
    if (!arrMatch) return [];
    // Evaluate array literal safely inside minimal Function scope (no external input)
    return new Function(`"use strict"; return (${arrMatch[1]});`)();
  } catch (_) {
    return [];
  }
}

function isPriceSafe(price, avgBuy) {
  if (!Number.isFinite(price) || price <= 0) return false;
  if (!Number.isFinite(avgBuy) || avgBuy <= 0) return true;
  const r = price / avgBuy;
  return r >= 0.25 && r <= 3.0;
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PortfolioScreener/1.0)' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveFx(force = false) {
  const ageMs = Date.now() - fxCache.fetchedAt;
  if (!force && fxCache.fetchedAt > 0 && ageMs < 5 * 60 * 1000) {
    return fxCache;
  }
  try {
    const data = await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD', 6000);
    const rate = Number(data?.rates?.INR);
    if (Number.isFinite(rate) && rate > 50 && rate < 150) {
      fxCache = {
        usdInr: Number(rate.toFixed(2)),
        source: 'open.er-api.com',
        updatedAt: new Date().toISOString(),
        fetchedAt: Date.now()
      };
      return fxCache;
    }
  } catch (_) {
    /* fallback below */
  }
  const file = loadQuotesFile();
  if (file.fx && Number.isFinite(Number(file.fx.usdInr))) {
    fxCache = {
      usdInr: Number(file.fx.usdInr),
      source: file.fx.source || 'quotes.json',
      updatedAt: file.fx.updatedAt || file.updatedAt,
      fetchedAt: Date.now()
    };
  }
  return fxCache;
}

async function fetchYahooQuote(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=2d`;
  const data = await fetchJsonWithTimeout(url, 6000);
  const meta = data?.chart?.result?.[0]?.meta;
  if (!meta) return null;
  const price = Number(meta.regularMarketPrice);
  const prevClose = Number(meta.chartPreviousClose || meta.previousClose || price);
  if (!Number.isFinite(price) || price <= 0) return null;
  return { price: Number(price.toFixed(2)), prevClose: Number(prevClose.toFixed(2)) };
}

async function getQuotesPayload(force = false) {
  const ageMs = Date.now() - quotesCache.fetchedAt;
  if (!force && quotesCache.data && ageMs < 45 * 1000) {
    return quotesCache.data;
  }

  const base = loadQuotesFile();
  const status = getMarketStatus();
  const fx = await fetchLiveFx(force);
  const holdings = readBaselineHoldings();
  const quotes = { ...(base.quotes || {}) };

  const shouldPollIndia = force || status.india.status === 'OPEN' || status.india.status === 'POST_CLOSE';
  const shouldPollUS = force || status.us.status === 'OPEN' || status.us.status === 'POST_CLOSE';

  const tasks = [];
  for (const h of holdings) {
    if (!h.ticker) continue;
    const isEquityLike = h.assetType === 'Equity' || h.assetType === 'ETF' || h.assetType === 'Gold';
    if (!isEquityLike) continue;
    const isIndia = h.currency === 'INR';
    if ((isIndia && !shouldPollIndia) || (!isIndia && !shouldPollUS)) continue;

    tasks.push(
      fetchYahooQuote(h.ticker)
        .then((q) => {
          if (!q || !isPriceSafe(q.price, h.avgBuy)) return;
          const prev = quotes[h.ticker] || {};
          quotes[h.ticker] = {
            ...prev,
            price: q.price,
            prevClose: q.prevClose,
            currency: h.currency,
            source: 'yahoo',
            updatedAt: new Date().toISOString()
          };
        })
        .catch(() => {
          /* preserve existing frozen quote on upstream failure */
        })
    );
  }

  await Promise.allSettled(tasks);

  const payload = {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    fx: { usdInr: fx.usdInr, source: fx.source, updatedAt: fx.updatedAt },
    marketWindows: {
      india: { status: status.india.status, postCloseVerified: base.marketWindows?.india?.postCloseVerified ?? false },
      us: { status: status.us.status, postCloseVerified: base.marketWindows?.us?.postCloseVerified ?? false },
      mfNps: { status: status.mfNps.status, lastNavSync: base.marketWindows?.mfNps?.lastNavSync || null }
    },
    googleVerified: base.googleVerified || { verifiedCount: 0, totalEquities: 0, lastVerifiedAt: null },
    quotes
  };

  quotesCache = { data: payload, fetchedAt: Date.now() };
  return payload;
}

/* ---------- HTTP Helpers ---------- */
function sendJson(res, statusCode, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

function serveStatic(reqPath, res) {
  const safePath = path.normalize(reqPath === '/' ? '/index.html' : reqPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(ROOT, safePath);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': ext === '.html' || ext === '.json' ? 'no-store' : 'public, max-age=60'
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = reqUrl.pathname;

    if (pathname === '/api/market-status') {
      return sendJson(res, 200, getMarketStatus());
    }
    if (pathname === '/api/fx') {
      const force = reqUrl.searchParams.get('force') === '1';
      const fx = await fetchLiveFx(force);
      return sendJson(res, 200, fx);
    }
    if (pathname === '/api/quotes') {
      const force = reqUrl.searchParams.get('force') === '1';
      const payload = await getQuotesPayload(force);
      return sendJson(res, 200, payload);
    }

    serveStatic(pathname, res);
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, () => {
  console.log(`Multi-Portfolio Screener server listening at http://localhost:${PORT}`);
  console.log('Endpoints: /api/market-status | /api/fx | /api/quotes');
});
