/* =========================================================================
   Multi-Portfolio Screener & Live Equity Tracker — app.js
   Pure Vanilla JS | Zero build steps | Static GitHub Pages + Node.js ready
   ========================================================================= */

(function () {
  'use strict';

  /* ---------- Versioned Auto-Healing Cache Constants ---------- */
  const STORAGE_KEY = 'portfolio_screener_holdings_v3';
  const THEME_KEY = 'portfolio_screener_theme';
  const FX_OVERRIDE_KEY = 'portfolio_screener_fx_override_v2';
  const BANNER_DISMISSED_KEY = 'portfolio_screener_banner_dismissed_v2';
  const LEGACY_KEY_PREFIXES = [
    'portfolio_screener_holdings_v1',
    'portfolio_screener_holdings_v2',
    'portfolio_screener_fx_override_v1',
    'portfolio_screener_banner_dismissed_v1',
    'portfolio_holdings_',
    'portfolio_screener_v0',
    'multi_portfolio_v',
    'equity_tracker_holdings'
  ];

  /* ---------- Accounts ---------- */
  const BASELINE_ACCOUNTS = [
    { id: 'IN', name: 'Indian Portfolio', broker: 'NSE/BSE · INR', region: 'IN', currency: 'INR' },
    { id: 'US', name: 'US Equities', broker: 'NASDAQ/NYSE · USD', region: 'US', currency: 'USD' }
  ];

  /* ---------- Baseline Active Holdings ----------
     NOTE: scripts/update-quotes.js updates "cmp" values inside this array in-place.
     Keep one holding per line with numeric "cmp" preserving 4dp for MF/NPS and 2dp/3dp for equities/ETFs.
  ------------------------------------------------------------------------------------- */
  /* BASELINE_HOLDINGS_START */
  const BASELINE_HOLDINGS = [
    { id: 'h-goog', account: 'US', name: 'Alphabet Inc.', ticker: 'GOOG', code: 'US02079K1079', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 1.536962, avgBuy: 282.694, cmp: 277.68, prevClose: 281.75, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-nvda', account: 'US', name: 'NVIDIA Corporation', ticker: 'NVDA', code: 'US67066G1040', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 2.324322, avgBuy: 140.200, cmp: 134.85, prevClose: 140.11, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-amzn', account: 'US', name: 'Amazon.com Inc.', ticker: 'AMZN', code: 'US0231351067', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 1.194100, avgBuy: 272.900, cmp: 270.02, prevClose: 273.99, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-schw', account: 'US', name: 'Charles Schwab Corp.', ticker: 'SCHW', code: 'US8085131055', exchange: 'NYSE', assetType: 'Equity', currency: 'USD', qty: 2.289252, avgBuy: 94.900, cmp: 92.25, prevClose: 94.92, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-rost', account: 'US', name: 'Ross Stores Inc.', ticker: 'ROST', code: 'US7782961038', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 1.097888, avgBuy: 197.880, cmp: 195.49, prevClose: 197.85, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-spgi', account: 'US', name: 'S&P Global Inc.', ticker: 'SPGI', code: 'US78409V1044', exchange: 'NYSE', assetType: 'Equity', currency: 'USD', qty: 0.462539, avgBuy: 469.690, cmp: 466.76, prevClose: 471.05, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-snps', account: 'US', name: 'Synopsys Inc.', ticker: 'SNPS', code: 'US8716071076', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 0.416697, avgBuy: 417.090, cmp: 405.27, prevClose: 419.66, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-amat', account: 'US', name: 'Applied Materials Inc.', ticker: 'AMAT', code: 'US0382221051', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 0.436504, avgBuy: 298.600, cmp: 286.24, prevClose: 298.04, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-klac', account: 'US', name: 'KLA Corporation', ticker: 'KLAC', code: 'US4824801009', exchange: 'NASDAQ', assetType: 'Equity', currency: 'USD', qty: 0.931333, avgBuy: 139.950, cmp: 134.24, prevClose: 139.43, buyDate: '2026-12-29', googleVerified: false },
    { id: 'h-cholafin', account: 'IN', name: 'Cholamandalam Investment & Finance', ticker: 'CHOLAFIN.NS', code: 'INE121A01024', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 27, avgBuy: 1703.87, cmp: 1742.70, prevClose: 1732.00, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-bajfinance', account: 'IN', name: 'Bajaj Finance Ltd', ticker: 'BAJFINANCE.NS', code: 'INE296A01032', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 43, avgBuy: 1058.96, cmp: 1102.00, prevClose: 1104.10, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-cams', account: 'IN', name: 'CAMS Ltd', ticker: 'CAMS.NS', code: 'INE596I01012', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 62, avgBuy: 718.50, cmp: 701.45, prevClose: 699.10, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-tatacap', account: 'IN', name: 'Tata Capital Ltd', ticker: 'TATACAP.NS', code: '', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 68, avgBuy: 333.00, cmp: 342.65, prevClose: 343.85, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-hdbfs', account: 'IN', name: 'HDB Financial Services Ltd', ticker: 'HDBFS.NS', code: '', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 45, avgBuy: 501.40, cmp: 476.15, prevClose: 476.15, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-mmfin', account: 'IN', name: 'Mahindra & Mahindra Financial Services', ticker: 'M&MFIN.NS', code: 'INE774D01024', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 89, avgBuy: 253.50, cmp: 268.70, prevClose: 263.05, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-fedfina', account: 'IN', name: 'Fedbank Financial Services Ltd', ticker: 'FEDFINA.NS', code: 'INE007N01010', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 178, avgBuy: 126.55, cmp: 130.17, prevClose: 125.86, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-vbl', account: 'IN', name: 'Varun Beverages Ltd', ticker: 'VBL.NS', code: 'INE200M01039', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 53, avgBuy: 423.00, cmp: 404.00, prevClose: 415.00, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-cumminsind', account: 'IN', name: 'Cummins India Ltd', ticker: 'CUMMINSIND.NS', code: 'INE298A01020', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 5, avgBuy: 4189.00, cmp: 4191.90, prevClose: 4212.80, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-fivestar', account: 'IN', name: 'Five-Star Business Finance Ltd', ticker: 'FIVESTAR.NS', code: 'INE128S01021', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 34, avgBuy: 337.50, cmp: 360.10, prevClose: 344.80, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-shriramfin', account: 'IN', name: 'Shriram Finance Ltd', ticker: 'SHRIRAMFIN.NS', code: 'INE721A01047', exchange: 'NSE', assetType: 'Equity', currency: 'INR', qty: 13, avgBuy: 855.55, cmp: 845.00, prevClose: 841.80, buyDate: '2026-12-22', googleVerified: false },
    { id: 'h-hdfc-mcf', account: 'IN', name: 'HDFC Multi Cap Fund - Direct Plan - Growth', ticker: '', code: 'INF179KC1BS5', exchange: 'AMFI', assetType: 'Mutual Fund', currency: 'INR', qty: 2443.07, avgBuy: 20.47, cmp: 20.1360, prevClose: 19.9380, buyDate: '2024-09-03', googleVerified: false },
    { id: 'h-nippon-mlcf', account: 'IN', name: 'Nippon India Multi Cap Fund - Direct Plan - Growth', ticker: '', code: 'INF204K01XF9', exchange: 'AMFI', assetType: 'Mutual Fund', currency: 'INR', qty: 153.02, avgBuy: 326.74, cmp: 333.5798, prevClose: 331.2308, buyDate: '2024-09-03', googleVerified: false }
  ];
  /* BASELINE_HOLDINGS_END */

  /* ---------- Closed / Realized Trades ---------- */
  const BASELINE_CLOSED_TRADES = [
    { id: 'c-atomberg', name: 'Atomberg Technologies Ltd', ticker: 'ATOMBERG.NS', account: 'IN', assetType: 'Equity', currency: 'INR', sellDate: '2026-12-22', qty: 1652, avgBuy: 127.00, sellPrice: 177.60, charges: 0.00 }
  ];

  const DEFAULT_FX = 93.53;

  /* ---------- Neutral + Semantic Palette for SVG Donut ---------- */
  const CHART_COLORS = [
    '#10b981', // emerald
    '#64748b', // slate
    '#f59e0b', // amber
    '#a1a1aa', // zinc
    '#06b6d4', // cyan
    '#f43f5e'  // rose
  ];

  /* ---------- Application State ---------- */
  const state = {
    accounts: BASELINE_ACCOUNTS,
    holdings: [],
    closedTrades: BASELINE_CLOSED_TRADES,
    fxLive: DEFAULT_FX,
    fxRate: DEFAULT_FX,
    fxSource: 'baseline',
    quotesMeta: {
      updatedAt: null,
      googleVerified: { verifiedCount: 0, totalEquities: 0, lastVerifiedAt: null },
      marketWindows: {
        india: { status: 'CLOSED', postCloseVerified: false },
        us: { status: 'CLOSED', postCloseVerified: false },
        mfNps: { status: 'FROZEN', lastNavSync: null }
      }
    },
    activeTab: 'ALL', // 'ALL', 'P1', 'P2', 'P3', 'REALIZED'
    allocMode: 'account', // 'account' | 'asset'
    activeSliceKey: null,
    search: '',
    assetFilter: 'ALL',
    pnlFilter: 'ALL',
    sortBy: 'value_desc',
    hasLocalApi: false,
    apiChecked: false,
    isSyncing: false
  };

  /* ---------- Formatting Helpers ---------- */
  const fmtINR = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  const fmtINR2 = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const fmtUSD2 = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function formatMoneyINR(val, decimals = 0) {
    if (!Number.isFinite(val)) return '₹0';
    return decimals === 2 ? fmtINR2.format(val) : fmtINR.format(val);
  }

  function formatSignedINR(val) {
    if (!Number.isFinite(val)) return '₹0';
    const sign = val > 0 ? '+' : val < 0 ? '-' : '';
    return `${sign}${fmtINR.format(Math.abs(val))}`;
  }

  function formatSignedUSD(val) {
    if (!Number.isFinite(val)) return '$0.00';
    const sign = val > 0 ? '+' : val < 0 ? '-' : '';
    return `${sign}${fmtUSD2.format(Math.abs(val))}`;
  }

  function formatSignedPct(val, suffix = '') {
    if (!Number.isFinite(val)) return `0.00%${suffix}`;
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(2)}%${suffix}`;
  }

  function formatUnitPrice(val, currency, assetType) {
    if (!Number.isFinite(val)) return '—';
    const isFourDec = assetType === 'Mutual Fund' || assetType === 'NPS';
    if (currency === 'USD') {
      return fmtUSD2.format(val);
    }
    return isFourDec
      ? `₹${val.toFixed(4)}`
      : fmtINR2.format(val);
  }

  function formatQty(val, assetType) {
    if (!Number.isFinite(val)) return '0';
    if (assetType === 'Mutual Fund' || assetType === 'NPS') {
      return val.toLocaleString('en-IN', { maximumFractionDigits: 3 });
    }
    return Number.isInteger(val)
      ? val.toLocaleString('en-IN')
      : val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  }

  function pnlClass(val) {
    if (val > 0.005) return 'gain';
    if (val < -0.005) return 'loss';
    return 'muted';
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- Safety Outlier Guard (0.25x - 3.0x vs Avg Buy) ---------- */
  function isPriceSafe(candidatePrice, avgBuy) {
    if (!Number.isFinite(candidatePrice) || candidatePrice <= 0) return false;
    if (!Number.isFinite(avgBuy) || avgBuy <= 0) return true;
    const ratio = candidatePrice / avgBuy;
    return ratio >= 0.25 && ratio <= 3.0;
  }

  /* ---------- Market-Hours Evaluator (Strict Timezone Math) ---------- */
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
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const hour = map.hour === '24' ? 0 : parseInt(map.hour, 10);
    const minute = parseInt(map.minute, 10);
    const second = parseInt(map.second, 10);
    const dayStr = map.weekday;
    const isWeekday = !['Sat', 'Sun'].includes(dayStr);
    const mins = hour * 60 + minute;
    return {
      dayStr,
      isWeekday,
      hour,
      minute,
      second,
      mins,
      hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      hhmmss: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
    };
  }

  function evaluateMarketStatus(now = new Date()) {
    const ist = getZonedClock(now, 'Asia/Kolkata');
    const et = getZonedClock(now, 'America/New_York');

    // India NSE/BSE: 09:15 (555) to 15:30 (930), post-close final check 16:15 (975) to 17:00 (1020)
    let indiaState = 'CLOSED';
    if (ist.isWeekday) {
      if (ist.mins >= 555 && ist.mins < 930) indiaState = 'OPEN';
      else if (ist.mins >= 975 && ist.mins <= 1020) indiaState = 'POST_CLOSE';
    }

    // US NYSE/NASDAQ: 09:30 (570) to 16:00 (960), post-close final check 16:45 (1005) to 17:30 (1050)
    let usState = 'CLOSED';
    if (et.isWeekday) {
      if (et.mins >= 570 && et.mins < 960) usState = 'OPEN';
      else if (et.mins >= 1005 && et.mins <= 1050) usState = 'POST_CLOSE';
    }

    // MF/NPS daily 8:00 AM IST window: 08:00–08:30 IST
    const mfWindowActive = ist.mins >= 480 && ist.mins <= 510;

    return { ist, et, indiaState, usState, mfWindowActive };
  }

  /* ---------- Versioned Auto-Healing localStorage ---------- */
  function purgeLegacyKeys() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k === STORAGE_KEY) continue;
        if (LEGACY_KEY_PREFIXES.some((prefix) => k.startsWith(prefix))) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch (_) {
      /* ignore storage errors */
    }
  }

  function isValidHolding(h) {
    return (
      h &&
      typeof h === 'object' &&
      typeof h.id === 'string' &&
      h.id.trim().length > 0 &&
      typeof h.name === 'string' &&
      h.name.trim().length > 0 &&
      typeof h.account === 'string' &&
      typeof h.assetType === 'string' &&
      (h.currency === 'INR' || h.currency === 'USD') &&
      Number.isFinite(Number(h.qty)) &&
      Number(h.qty) > 0 &&
      Number.isFinite(Number(h.avgBuy)) &&
      Number(h.avgBuy) > 0 &&
      Number.isFinite(Number(h.cmp)) &&
      Number(h.cmp) > 0
    );
  }

  function loadHoldings() {
    purgeLegacyKeys();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneBaseline();
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        parsed.version !== 3 ||
        !Array.isArray(parsed.holdings) ||
        parsed.holdings.length === 0 ||
        !parsed.holdings.every(isValidHolding)
      ) {
        console.warn('[Cache Auto-Heal] Corrupted or outdated cache detected — restoring baseline.');
        const baseline = cloneBaseline();
        saveHoldings(baseline);
        return baseline;
      }
      return parsed.holdings.map((h) => ({
        ...h,
        qty: Number(h.qty),
        avgBuy: Number(h.avgBuy),
        cmp: Number(h.cmp),
        prevClose: Number.isFinite(Number(h.prevClose)) ? Number(h.prevClose) : Number(h.cmp)
      }));
    } catch (err) {
      console.warn('[Cache Auto-Heal] Failed to parse localStorage — restoring baseline.', err);
      const baseline = cloneBaseline();
      saveHoldings(baseline);
      return baseline;
    }
  }

  function cloneBaseline() {
    return BASELINE_HOLDINGS.map((h) => ({ ...h }));
  }

  function saveHoldings(holdings) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 3, savedAt: new Date().toISOString(), holdings })
      );
    } catch (_) {
      /* ignore quota errors */
    }
  }

  /* ---------- Toast Notifications ---------- */
  function showToast(msg, tone = '') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${tone}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  /* ---------- Theme Handling (Top + Floating Toggle) ---------- */
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_) {
      /* ignore */
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    setTheme(current === 'dark' ? 'light' : 'dark');
  }

  /* ---------- Core Financial Calculations ---------- */
  function computeHoldingMetrics(h) {
    const fx = h.currency === 'USD' ? state.fxRate : 1;
    const investedOrig = h.qty * h.avgBuy;
    const currentOrig = h.qty * h.cmp;
    const investedINR = investedOrig * fx;
    const currentINR = currentOrig * fx;
    const pnlOrig = currentOrig - investedOrig;
    const pnlINR = currentINR - investedINR;
    const pnlPct = investedOrig > 0 ? (pnlOrig / investedOrig) * 100 : 0;
    const dayDiffOrig = Number.isFinite(h.prevClose) ? h.cmp - h.prevClose : 0;
    const dayPct = Number.isFinite(h.prevClose) && h.prevClose > 0 ? (dayDiffOrig / h.prevClose) * 100 : 0;
    return {
      investedOrig,
      currentOrig,
      investedINR,
      currentINR,
      pnlOrig,
      pnlINR,
      pnlPct,
      dayPct
    };
  }

  function computeClosedMetrics(c) {
    const fx = c.currency === 'USD' ? state.fxRate : 1;
    const buyValOrig = c.qty * c.avgBuy;
    const sellValOrig = c.qty * c.sellPrice;
    const pnlOrig = sellValOrig - buyValOrig;
    const buyValINR = buyValOrig * fx;
    const sellValINR = sellValOrig * fx;
    const pnlINR = sellValINR - buyValINR;
    const roiPct = buyValOrig > 0 ? (pnlOrig / buyValOrig) * 100 : 0;
    return { buyValOrig, sellValOrig, pnlOrig, buyValINR, sellValINR, pnlINR, roiPct };
  }

  function bucketForAsset(h) {
    if (h.currency === 'USD') return 'US Equities';
    if (h.assetType === 'Mutual Fund') return 'Mutual Funds';
    if (h.assetType === 'NPS') return 'NPS (Tier-I)';
    return 'Indian Stocks & ETFs';
  }

  function computePortfolioTotals() {
    let totalInvested = 0;
    let totalCurrent = 0;
    let realizedBuyINR = 0;
    let realizedPnlINR = 0;

    const bucketInit = () => ({
      investedINR: 0,
      currentINR: 0,
      unrealizedINR: 0,
      investedUSD: 0,
      currentUSD: 0,
      unrealizedUSD: 0,
      realizedBuyINR: 0,
      realizedPnlINR: 0,
      realizedBuyUSD: 0,
      realizedPnlUSD: 0,
      tradeCount: 0,
      holdingCount: 0
    });

    const buckets = {
      'Indian Stocks & ETFs': bucketInit(),
      'Mutual Funds': bucketInit(),
      'NPS (Tier-I)': bucketInit(),
      'US Equities': bucketInit()
    };

    for (const h of state.holdings) {
      const m = computeHoldingMetrics(h);
      totalInvested += m.investedINR;
      totalCurrent += m.currentINR;
      const b = buckets[bucketForAsset(h)];
      b.investedINR += m.investedINR;
      b.currentINR += m.currentINR;
      b.unrealizedINR += m.pnlINR;
      b.holdingCount += 1;
      if (h.currency === 'USD') {
        b.investedUSD += m.investedOrig;
        b.currentUSD += m.currentOrig;
        b.unrealizedUSD += m.pnlOrig;
      }
    }

    for (const c of state.closedTrades) {
      const cm = computeClosedMetrics(c);
      realizedBuyINR += cm.buyValINR;
      realizedPnlINR += cm.pnlINR;
      const b = buckets[bucketForAsset(c)];
      b.realizedBuyINR += cm.buyValINR;
      b.realizedPnlINR += cm.pnlINR;
      b.tradeCount += 1;
      if (c.currency === 'USD') {
        b.realizedBuyUSD += cm.buyValOrig;
        b.realizedPnlUSD += cm.pnlOrig;
      }
    }

    const totalUnrealized = totalCurrent - totalInvested;
    const unrealizedPct = totalInvested > 0 ? (totalUnrealized / totalInvested) * 100 : 0;
    const realizedROI = realizedBuyINR > 0 ? (realizedPnlINR / realizedBuyINR) * 100 : 0;
    const realizedContribPct = totalInvested > 0 ? (realizedPnlINR / totalInvested) * 100 : 0;
    const netReturn = totalUnrealized + realizedPnlINR;
    const netReturnPct = totalInvested > 0 ? (netReturn / totalInvested) * 100 : 0;

    return {
      totalInvested,
      totalCurrent,
      totalUnrealized,
      unrealizedPct,
      realizedBuyINR,
      realizedPnlINR,
      realizedROI,
      realizedContribPct,
      closedCount: state.closedTrades.length,
      netReturn,
      netReturnPct,
      buckets
    };
  }

  /* ---------- Render Market Status Strip & Clocks ---------- */
  function renderMarketStatus() {
    const status = evaluateMarketStatus();
    const pillIndia = document.getElementById('pillIndia');
    const pillIndiaMeta = document.getElementById('pillIndiaMeta');
    const pillUS = document.getElementById('pillUS');
    const pillUSMeta = document.getElementById('pillUSMeta');
    const pillMF = document.getElementById('pillMF');
    const pillMFMeta = document.getElementById('pillMFMeta');
    const pillGFinMeta = document.getElementById('pillGFinMeta');
    const clockStrip = document.getElementById('clockStrip');

    // India pill
    pillIndia.classList.remove('is-open', 'is-closed', 'is-postclose');
    if (status.indiaState === 'OPEN') {
      pillIndia.classList.add('is-open');
      pillIndiaMeta.textContent = `OPEN · Live Tracking (${status.ist.hhmm} IST)`;
    } else if (status.indiaState === 'POST_CLOSE') {
      pillIndia.classList.add('is-postclose');
      pillIndiaMeta.textContent = `POST-CLOSE · Final EOD Check (${status.ist.hhmm} IST)`;
    } else {
      pillIndia.classList.add('is-closed');
      pillIndiaMeta.textContent = `CLOSED · Frozen (09:15–15:30 IST)`;
    }

    // US pill
    pillUS.classList.remove('is-open', 'is-closed', 'is-postclose');
    if (status.usState === 'OPEN') {
      pillUS.classList.add('is-open');
      pillUSMeta.textContent = `OPEN · Live Tracking (${status.et.hhmm} ET)`;
    } else if (status.usState === 'POST_CLOSE') {
      pillUS.classList.add('is-postclose');
      pillUSMeta.textContent = `POST-CLOSE · Final EOD Check (${status.et.hhmm} ET)`;
    } else {
      pillUS.classList.add('is-closed');
      pillUSMeta.textContent = `CLOSED · Frozen (09:30–16:00 EST)`;
    }

    // MF & NPS pill (strictly frozen intraday)
    pillMF.classList.remove('is-open', 'is-closed');
    if (status.mfWindowActive) {
      pillMF.classList.add('is-postclose');
      pillMFMeta.textContent = '08:00 AM IST NAV Window · AMFI/PFRDA';
    } else {
      pillMF.classList.add('is-closed');
      pillMFMeta.textContent = 'Daily 8:00 AM IST NAV · Strictly Frozen';
    }

    // Google Finance cross-check pill
    const equities = state.holdings.filter((h) => h.assetType === 'Equity' || h.assetType === 'ETF' || h.assetType === 'Gold');
    const verified = equities.filter((h) => h.googleVerified).length;
    pillGFinMeta.textContent = `${verified}/${equities.length} EOD Verified (±1% guard)`;

    if (clockStrip) {
      clockStrip.textContent = `IST: ${status.ist.dayStr} ${status.ist.hhmmss} · ET: ${status.et.dayStr} ${status.et.hhmmss}`;
    }
  }

  /* ---------- Render Top 4 KPIs ---------- */
  function renderKPIs(totals) {
    const elTotal = document.getElementById('kpiTotalValue');
    const elInv = document.getElementById('kpiTotalInvested');
    const elUnr = document.getElementById('kpiUnrealized');
    const elUnrPct = document.getElementById('kpiUnrealizedPct');
    const elReal = document.getElementById('kpiRealized');
    const elRealROI = document.getElementById('kpiRealizedROI');
    const elRealContrib = document.getElementById('kpiRealizedContrib');
    const elClosedCount = document.getElementById('kpiClosedCount');
    const elNet = document.getElementById('kpiNetReturn');
    const elNetPct = document.getElementById('kpiNetReturnPct');

    elTotal.textContent = formatMoneyINR(totals.totalCurrent);
    elInv.textContent = formatMoneyINR(totals.totalInvested);

    elUnr.textContent = formatSignedINR(totals.totalUnrealized);
    elUnr.className = `kpi-value mono ${pnlClass(totals.totalUnrealized)}`;
    elUnrPct.textContent = formatSignedPct(totals.unrealizedPct, ' overall');
    elUnrPct.className = `mono kpi-badge ${pnlClass(totals.unrealizedPct)}`;

    elReal.textContent = formatSignedINR(totals.realizedPnlINR);
    elReal.className = `kpi-value mono ${pnlClass(totals.realizedPnlINR)}`;
    elRealROI.textContent = formatSignedPct(totals.realizedROI, ' ROI');
    elRealROI.className = `mono kpi-badge ${pnlClass(totals.realizedROI)}`;
    elRealContrib.textContent = `${formatSignedPct(totals.realizedContribPct, ' of invested')}`;
    elClosedCount.textContent = `${totals.closedCount} ${totals.closedCount === 1 ? 'trade' : 'trades'}`;

    elNet.textContent = formatSignedINR(totals.netReturn);
    elNet.className = `kpi-value mono ${pnlClass(totals.netReturn)}`;
    elNetPct.textContent = formatSignedPct(totals.netReturnPct, ' net return');
    elNetPct.className = `mono kpi-badge ${pnlClass(totals.netReturnPct)}`;
  }

  /* ---------- Render Asset Class Breakdown Cards ---------- */
  function renderBreakdownCards(totals) {
    const grid = document.getElementById('breakdownGrid');
    const defs = [
      { key: 'Indian Stocks & ETFs', tag: 'NSE/BSE', isUS: false, showAlways: true },
      { key: 'Mutual Funds', tag: 'AMFI 4dp', isUS: false, showAlways: false },
      { key: 'NPS (Tier-I)', tag: 'PFRDA 4dp', isUS: false, showAlways: false },
      { key: 'US Equities', tag: 'USD + INR', isUS: true, showAlways: true },
      { key: 'Consolidated Total', tag: 'All Assets', isConsolidated: true, showAlways: true }
    ];

    const visibleDefs = defs.filter((d) => {
      if (d.showAlways || d.isConsolidated) return true;
      const b = totals.buckets[d.key];
      return b && (b.holdingCount > 0 || b.tradeCount > 0);
    });
    grid.style.gridTemplateColumns = `repeat(auto-fit, minmax(230px, 1fr))`;

    const html = visibleDefs
      .map((d) => {
        let b;
        if (d.isConsolidated) {
          b = {
            currentINR: totals.totalCurrent,
            investedINR: totals.totalInvested,
            unrealizedINR: totals.totalUnrealized,
            realizedPnlINR: totals.realizedPnlINR,
            realizedBuyINR: totals.realizedBuyINR,
            tradeCount: totals.closedCount,
            holdingCount: state.holdings.length
          };
        } else {
          b = totals.buckets[d.key];
        }

        const unrPct = b.investedINR > 0 ? (b.unrealizedINR / b.investedINR) * 100 : 0;
        const realROI = b.realizedBuyINR > 0 ? (b.realizedPnlINR / b.realizedBuyINR) * 100 : 0;
        const netINR = b.unrealizedINR + b.realizedPnlINR;
        const netPct = b.investedINR > 0 ? (netINR / b.investedINR) * 100 : 0;

        const usdSub = d.isUS
          ? `<div class="bc-sub-usd mono">${fmtUSD2.format(b.currentUSD)} · Inv ${fmtUSD2.format(b.investedUSD)}</div>`
          : '';

        const unrUsdSub = d.isUS ? ` (${formatSignedUSD(b.unrealizedUSD)})` : '';
        const realUsdSub = d.isUS && b.tradeCount > 0 ? ` (${formatSignedUSD(b.realizedPnlUSD)})` : '';
        const netUsdSub = d.isUS ? ` (${formatSignedUSD(b.unrealizedUSD + b.realizedPnlUSD)})` : '';

        return `
          <article class="breakdown-card ${d.isConsolidated ? 'is-consolidated' : ''}">
            <div class="bc-header">
              <span class="bc-title">${escapeHtml(d.key)}</span>
              <span class="bc-tag mono">${escapeHtml(d.tag)}</span>
            </div>
            <div class="bc-main-val mono">${formatMoneyINR(b.currentINR)}</div>
            ${usdSub}
            <div class="bc-rows">
              <div class="bc-row">
                <span class="bc-row-label">Invested</span>
                <span class="bc-row-val mono">${formatMoneyINR(b.investedINR)}</span>
              </div>
              <div class="bc-row">
                <span class="bc-row-label">Unrealized P&amp;L</span>
                <span class="bc-row-val mono ${pnlClass(b.unrealizedINR)}">
                  ${formatSignedINR(b.unrealizedINR)}
                  <span class="bc-row-sub">${formatSignedPct(unrPct)}${unrUsdSub}</span>
                </span>
              </div>
              <div class="bc-row">
                <span class="bc-row-label">Realized (${b.tradeCount})</span>
                <span class="bc-row-val mono ${b.tradeCount > 0 ? pnlClass(b.realizedPnlINR) : 'muted'}">
                  ${b.tradeCount > 0 ? formatSignedINR(b.realizedPnlINR) : '—'}
                  <span class="bc-row-sub">${b.tradeCount > 0 ? `${formatSignedPct(realROI, ' ROI')}${realUsdSub}` : '0 closed trades'}</span>
                </span>
              </div>
              <div class="bc-row">
                <span class="bc-row-label">Net Return</span>
                <span class="bc-row-val mono ${pnlClass(netINR)}">
                  ${formatSignedINR(netINR)}
                  <span class="bc-row-sub">${formatSignedPct(netPct)}${netUsdSub}</span>
                </span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.innerHTML = html;
  }

  /* ---------- Interactive SVG Donut Allocation Chart ---------- */
  function renderAllocationDonut(totals) {
    const svg = document.getElementById('allocationDonut');
    const legend = document.getElementById('allocationLegend');
    const centerLabel = document.getElementById('donutCenterLabel');
    const centerVal = document.getElementById('donutCenterVal');
    const centerSub = document.getElementById('donutCenterSub');

    const map = new Map();
    for (const h of state.holdings) {
      const m = computeHoldingMetrics(h);
      const key = state.allocMode === 'account' ? h.account : h.assetType;
      const acctObj = state.accounts.find((a) => a.id === h.account);
      const label = state.allocMode === 'account'
        ? (acctObj ? `${acctObj.id} · ${acctObj.name}` : h.account)
        : h.assetType;
      if (!map.has(key)) map.set(key, { key, label, value: 0 });
      map.get(key).value += m.currentINR;
    }

    const slices = Array.from(map.values())
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);

    const totalVal = slices.reduce((acc, s) => acc + s.value, 0) || 1;
    const radius = 82;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;
    svg.innerHTML = slices
      .map((s, idx) => {
        const frac = s.value / totalVal;
        const dash = frac * circumference;
        const color = CHART_COLORS[idx % CHART_COLORS.length];
        const isActive = state.activeSliceKey === s.key;
        const el = `<circle
          class="donut-slice ${isActive ? 'is-active' : ''}"
          cx="110" cy="110" r="${radius}"
          fill="transparent"
          stroke="${color}"
          stroke-width="${isActive ? 32 : 26}"
          stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          data-key="${escapeHtml(s.key)}"
          data-label="${escapeHtml(s.label)}"
          data-value="${s.value}"
          data-pct="${(frac * 100).toFixed(1)}"
        ></circle>`;
        offset += dash;
        return el;
      })
      .join('');

    legend.innerHTML = slices
      .map((s, idx) => {
        const color = CHART_COLORS[idx % CHART_COLORS.length];
        const pct = (s.value / totalVal) * 100;
        const isActive = state.activeSliceKey === s.key;
        return `
          <li class="legend-item ${isActive ? 'is-active' : ''}" data-key="${escapeHtml(s.key)}" data-label="${escapeHtml(s.label)}" data-value="${s.value}" data-pct="${pct.toFixed(1)}">
            <div class="legend-left">
              <span class="legend-swatch" style="background:${color}"></span>
              <span class="legend-name">${escapeHtml(s.label)}</span>
            </div>
            <div class="legend-right mono">
              <span>${formatMoneyINR(s.value)}</span>
              <span class="legend-pct">${pct.toFixed(1)}%</span>
            </div>
          </li>
        `;
      })
      .join('');

    function resetCenter() {
      centerLabel.textContent = state.allocMode === 'account' ? 'Total Portfolio' : 'All Asset Classes';
      centerVal.textContent = formatMoneyINR(totals.totalCurrent);
      centerSub.textContent = '100.0%';
    }
    resetCenter();

    const bindInteractions = (el) => {
      el.addEventListener('mouseenter', () => {
        centerLabel.textContent = el.dataset.label;
        centerVal.textContent = formatMoneyINR(Number(el.dataset.value));
        centerSub.textContent = `${el.dataset.pct}% share`;
      });
      el.addEventListener('mouseleave', resetCenter);
      el.addEventListener('click', () => {
        const key = el.dataset.key;
        state.activeSliceKey = state.activeSliceKey === key ? null : key;
        if (state.allocMode === 'account') {
          state.activeTab = state.activeSliceKey || 'ALL';
        } else {
          state.assetFilter = state.activeSliceKey || 'ALL';
          document.getElementById('assetFilter').value = state.assetFilter;
          if (state.activeTab === 'REALIZED') state.activeTab = 'ALL';
        }
        renderAll();
      });
    };

    svg.querySelectorAll('.donut-slice').forEach(bindInteractions);
    legend.querySelectorAll('.legend-item').forEach(bindInteractions);
  }

  /* ---------- Top Gainers & Laggards ---------- */
  function renderMovers() {
    const scored = state.holdings.map((h) => ({ h, m: computeHoldingMetrics(h) }));
    const gainers = [...scored].sort((a, b) => b.m.pnlPct - a.m.pnlPct).slice(0, 4);
    const laggards = [...scored].sort((a, b) => a.m.pnlPct - b.m.pnlPct).slice(0, 4);

    const renderList = (items) =>
      items
        .map(({ h, m }) => `
          <li class="mover-row">
            <div class="mover-info">
              <div class="mover-name">${escapeHtml(h.name)}</div>
              <div class="mover-sub mono">${escapeHtml(h.account)} · ${escapeHtml(h.assetType)}</div>
            </div>
            <div class="mover-stats mono">
              <div class="mover-pct ${pnlClass(m.pnlPct)}">${formatSignedPct(m.pnlPct)}</div>
              <div class="mover-val">${formatSignedINR(m.pnlINR)}</div>
            </div>
          </li>
        `)
        .join('');

    document.getElementById('topGainersList').innerHTML = renderList(gainers);
    document.getElementById('topLaggardsList').innerHTML = renderList(laggards);
  }

  /* ---------- Account Tabs ---------- */
  function renderTabs() {
    const container = document.getElementById('accountTabs');
    const tabs = [
      { id: 'ALL', label: 'All Holdings', count: state.holdings.length },
      ...state.accounts.map((a) => ({
        id: a.id,
        label: `${a.id} · ${a.name}`,
        count: state.holdings.filter((h) => h.account === a.id).length
      })),
      { id: 'REALIZED', label: 'Realized Profits', count: state.closedTrades.length }
    ];

    container.innerHTML = tabs
      .map(
        (t) => `
          <button type="button" class="tab-btn ${state.activeTab === t.id ? 'active' : ''}" data-tab="${escapeHtml(t.id)}" role="tab" aria-selected="${state.activeTab === t.id}">
            <span>${escapeHtml(t.label)}</span>
            <span class="tab-count">${t.count}</span>
          </button>
        `
      )
      .join('');

    container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.dataset.tab;
        state.activeSliceKey = null;
        renderAll();
      });
    });
  }

  /* ---------- Filtered Rows & Table Rendering ---------- */
  function getFilteredHoldings() {
    const q = state.search.trim().toLowerCase();
    let list = state.holdings.map((h) => ({ h, m: computeHoldingMetrics(h) }));

    if (state.activeTab !== 'ALL' && state.activeTab !== 'REALIZED') {
      list = list.filter(({ h }) => h.account === state.activeTab);
    }
    if (state.assetFilter !== 'ALL') {
      list = list.filter(({ h }) => h.assetType === state.assetFilter);
    }
    if (state.pnlFilter === 'GAIN') list = list.filter(({ m }) => m.pnlINR > 0.005);
    else if (state.pnlFilter === 'LOSS') list = list.filter(({ m }) => m.pnlINR < -0.005);
    else if (state.pnlFilter === 'FLAT') list = list.filter(({ m }) => Math.abs(m.pnlINR) <= 0.005);

    if (q) {
      list = list.filter(({ h }) =>
        h.name.toLowerCase().includes(q) ||
        (h.ticker || '').toLowerCase().includes(q) ||
        (h.code || '').toLowerCase().includes(q) ||
        h.account.toLowerCase().includes(q)
      );
    }

    switch (state.sortBy) {
      case 'value_asc': list.sort((a, b) => a.m.currentINR - b.m.currentINR); break;
      case 'pnl_desc': list.sort((a, b) => b.m.pnlINR - a.m.pnlINR); break;
      case 'pnl_asc': list.sort((a, b) => a.m.pnlINR - b.m.pnlINR); break;
      case 'pct_desc': list.sort((a, b) => b.m.pnlPct - a.m.pnlPct); break;
      case 'pct_asc': list.sort((a, b) => a.m.pnlPct - b.m.pnlPct); break;
      case 'invested_desc': list.sort((a, b) => b.m.investedINR - a.m.investedINR); break;
      case 'name_asc': list.sort((a, b) => a.h.name.localeCompare(b.h.name)); break;
      case 'value_desc':
      default: list.sort((a, b) => b.m.currentINR - a.m.currentINR); break;
    }
    return list;
  }

  function getFilteredClosedTrades() {
    const q = state.search.trim().toLowerCase();
    let list = state.closedTrades.map((c) => ({ c, cm: computeClosedMetrics(c) }));

    if (state.assetFilter !== 'ALL') {
      list = list.filter(({ c }) => c.assetType === state.assetFilter);
    }
    if (state.pnlFilter === 'GAIN') list = list.filter(({ cm }) => cm.pnlINR > 0.005);
    else if (state.pnlFilter === 'LOSS') list = list.filter(({ cm }) => cm.pnlINR < -0.005);
    else if (state.pnlFilter === 'FLAT') list = list.filter(({ cm }) => Math.abs(cm.pnlINR) <= 0.005);

    if (q) {
      list = list.filter(({ c }) =>
        c.name.toLowerCase().includes(q) ||
        c.account.toLowerCase().includes(q) ||
        c.assetType.toLowerCase().includes(q)
      );
    }

    switch (state.sortBy) {
      case 'pnl_asc': list.sort((a, b) => a.cm.pnlINR - b.cm.pnlINR); break;
      case 'pct_desc': list.sort((a, b) => b.cm.roiPct - a.cm.roiPct); break;
      case 'pct_asc': list.sort((a, b) => a.cm.roiPct - b.cm.roiPct); break;
      case 'name_asc': list.sort((a, b) => a.c.name.localeCompare(b.c.name)); break;
      case 'pnl_desc':
      default: list.sort((a, b) => b.cm.pnlINR - a.cm.pnlINR); break;
    }
    return list;
  }

  function renderTable() {
    const thead = document.getElementById('tableHead');
    const tbody = document.getElementById('tableBody');
    const summary = document.getElementById('filteredSummary');

    if (state.activeTab === 'REALIZED') {
      const rows = getFilteredClosedTrades();
      const sumBuy = rows.reduce((a, r) => a + r.cm.buyValINR, 0);
      const sumSell = rows.reduce((a, r) => a + r.cm.sellValINR, 0);
      const sumPnl = rows.reduce((a, r) => a + r.cm.pnlINR, 0);
      const roi = sumBuy > 0 ? (sumPnl / sumBuy) * 100 : 0;

      summary.innerHTML = `
        <span>Showing <strong>${rows.length}</strong> closed trades</span>
        <span>Total Buy: <strong>${formatMoneyINR(sumBuy)}</strong></span>
        <span>Total Proceeds: <strong>${formatMoneyINR(sumSell)}</strong></span>
        <span class="${pnlClass(sumPnl)}">Realized P&amp;L: <strong>${formatSignedINR(sumPnl)} (${formatSignedPct(roi, ' ROI')})</strong></span>
      `;

      thead.innerHTML = `
        <tr>
          <th>Company / Fund</th>
          <th>Account</th>
          <th>Asset Class</th>
          <th>Sell Date</th>
          <th class="num">Qty</th>
          <th class="num">Avg Buy</th>
          <th class="num">Sell Price</th>
          <th class="num">Realized P&amp;L</th>
          <th class="num">ROI %</th>
        </tr>
      `;

      if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="empty-state">No closed trades match the current filters.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows
        .map(({ c, cm }) => `
          <tr>
            <td>
              <div class="asset-cell">
                <span class="asset-name">${escapeHtml(c.name)}</span>
                <span class="asset-sub mono">${escapeHtml(c.currency)}</span>
              </div>
            </td>
            <td><span class="acct-badge mono">${escapeHtml(c.account)}</span></td>
            <td><span class="type-badge">${escapeHtml(c.assetType)}</span></td>
            <td class="mono">${escapeHtml(c.sellDate)}</td>
            <td class="num mono">${formatQty(c.qty, c.assetType)}</td>
            <td class="num mono">${formatUnitPrice(c.avgBuy, c.currency, c.assetType)}</td>
            <td class="num mono">${formatUnitPrice(c.sellPrice, c.currency, c.assetType)}</td>
            <td class="num mono ${pnlClass(cm.pnlINR)}">
              ${formatSignedINR(cm.pnlINR)}
              ${c.currency === 'USD' ? `<span class="cell-sub">${formatSignedUSD(cm.pnlOrig)}</span>` : ''}
            </td>
            <td class="num mono ${pnlClass(cm.roiPct)}">${formatSignedPct(cm.roiPct)}</td>
          </tr>
        `)
        .join('');
      return;
    }

    // Active holdings view
    const rows = getFilteredHoldings();
    const sumInv = rows.reduce((a, r) => a + r.m.investedINR, 0);
    const sumCur = rows.reduce((a, r) => a + r.m.currentINR, 0);
    const sumPnl = sumCur - sumInv;
    const sumPct = sumInv > 0 ? (sumPnl / sumInv) * 100 : 0;

    summary.innerHTML = `
      <span>Showing <strong>${rows.length}</strong> of ${state.holdings.length} holdings</span>
      <span>Invested: <strong>${formatMoneyINR(sumInv)}</strong></span>
      <span>Current: <strong>${formatMoneyINR(sumCur)}</strong></span>
      <span class="${pnlClass(sumPnl)}">Unrealized: <strong>${formatSignedINR(sumPnl)} (${formatSignedPct(sumPct)})</strong></span>
    `;

    thead.innerHTML = `
      <tr>
        <th>Holding</th>
        <th>Acct / Class</th>
        <th class="num">Qty</th>
        <th class="num">Avg Buy</th>
        <th class="num">CMP / NAV</th>
        <th class="num">Invested (INR)</th>
        <th class="num">Current (INR)</th>
        <th class="num">Unrealized P&amp;L</th>
        <th class="num">Actions</th>
      </tr>
    `;

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="empty-state">No holdings match the current search or filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(({ h, m }) => {
        const isFrozenAsset = h.assetType === 'Mutual Fund' || h.assetType === 'NPS';
        const statusChip = h.googleVerified
          ? `<span class="verified-chip" title="Google Finance EOD Cross-Checked (±1%)">✓ GFin</span>`
          : isFrozenAsset
            ? `<span class="frozen-chip" title="8:00 AM IST Official NAV · Strictly Frozen Intraday">4dp NAV</span>`
            : '';

        const subId = [h.ticker, h.code, h.buyDate ? `Bought ${h.buyDate}` : ''].filter(Boolean).join(' · ');

        return `
          <tr>
            <td>
              <div class="asset-cell">
                <span class="asset-name">${escapeHtml(h.name)} ${statusChip}</span>
                <span class="asset-sub mono">${escapeHtml(subId || h.exchange)}</span>
              </div>
            </td>
            <td>
              <span class="acct-badge mono">${escapeHtml(h.account)}</span>
              <span class="cell-sub"><span class="type-badge">${escapeHtml(h.assetType)}</span></span>
            </td>
            <td class="num mono">${formatQty(h.qty, h.assetType)}</td>
            <td class="num mono">${formatUnitPrice(h.avgBuy, h.currency, h.assetType)}</td>
            <td class="num mono">
              ${formatUnitPrice(h.cmp, h.currency, h.assetType)}
              <span class="cell-sub ${pnlClass(m.dayPct)}">${m.dayPct !== 0 ? formatSignedPct(m.dayPct, ' 1D') : '0.00% 1D'}</span>
            </td>
            <td class="num mono">
              ${formatMoneyINR(m.investedINR)}
              ${h.currency === 'USD' ? `<span class="cell-sub">${fmtUSD2.format(m.investedOrig)}</span>` : ''}
            </td>
            <td class="num mono">
              ${formatMoneyINR(m.currentINR)}
              ${h.currency === 'USD' ? `<span class="cell-sub">${fmtUSD2.format(m.currentOrig)}</span>` : ''}
            </td>
            <td class="num mono ${pnlClass(m.pnlINR)}">
              ${formatSignedINR(m.pnlINR)}
              <span class="cell-sub">${formatSignedPct(m.pnlPct)}${h.currency === 'USD' ? ` · ${formatSignedUSD(m.pnlOrig)}` : ''}</span>
            </td>
            <td class="num">
              <div class="row-actions">
                <button type="button" class="icon-btn edit" data-edit="${escapeHtml(h.id)}" title="Edit holding" aria-label="Edit ${escapeHtml(h.name)}">✎</button>
                <button type="button" class="icon-btn del" data-del="${escapeHtml(h.id)}" title="Delete holding" aria-label="Delete ${escapeHtml(h.name)}">🗑</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openHoldingModal(btn.dataset.edit));
    });
    tbody.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => deleteHolding(btn.dataset.del));
    });
  }

  function renderAll() {
    const totals = computePortfolioTotals();
    renderMarketStatus();
    renderKPIs(totals);
    renderBreakdownCards(totals);
    renderAllocationDonut(totals);
    renderMovers();
    renderTabs();
    renderTable();
  }

  /* ---------- Apply Quotes Payload (with Strict Outlier Guard) ---------- */
  function applyQuotesPayload(payload, label = 'quotes.json') {
    if (!payload || typeof payload !== 'object') return 0;

    let updatedCount = 0;
    const quotes = payload.quotes || {};

    for (const h of state.holdings) {
      const lookupKeys = [h.ticker, h.code].filter(Boolean);
      let q = null;
      for (const k of lookupKeys) {
        if (quotes[k]) { q = quotes[k]; break; }
      }
      if (!q) continue;

      const candidate = Number(q.price);
      if (isPriceSafe(candidate, h.avgBuy)) {
        const isFourDec = h.assetType === 'Mutual Fund' || h.assetType === 'NPS';
        h.cmp = isFourDec ? Number(candidate.toFixed(4)) : Number(candidate.toFixed(2));
        if (Number.isFinite(Number(q.prevClose)) && Number(q.prevClose) > 0) {
          h.prevClose = isFourDec ? Number(Number(q.prevClose).toFixed(4)) : Number(Number(q.prevClose).toFixed(2));
        }
        if (typeof q.googleVerified === 'boolean') {
          h.googleVerified = q.googleVerified;
        }
        updatedCount += 1;
      } else {
        console.warn(`[Outlier Guard] Rejected price ${candidate} for ${h.name} (avgBuy: ${h.avgBuy})`);
      }
    }

    if (payload.fx && Number.isFinite(Number(payload.fx.usdInr))) {
      state.fxLive = Number(Number(payload.fx.usdInr).toFixed(2));
      state.fxSource = payload.fx.source || 'feed';
      const hasOverride = localStorage.getItem(FX_OVERRIDE_KEY);
      if (!hasOverride) {
        state.fxRate = state.fxLive;
        document.getElementById('fxInput').value = state.fxRate.toFixed(2);
      }
    }

    if (payload.updatedAt) {
      state.quotesMeta.updatedAt = payload.updatedAt;
      const dt = new Date(payload.updatedAt);
      const lastSyncedLabel = document.getElementById('lastSyncedLabel');
      if (lastSyncedLabel && !Number.isNaN(dt.getTime())) {
        lastSyncedLabel.textContent = `Last synced: ${dt.toLocaleString('en-IN', {
          day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata'
        })} IST (${label})`;
      }
    }

    if (payload.googleVerified) state.quotesMeta.googleVerified = payload.googleVerified;
    if (payload.marketWindows) state.quotesMeta.marketWindows = payload.marketWindows;

    saveHoldings(state.holdings);
    return updatedCount;
  }

  /* ---------- Backend Detection & Static Host Safe Sync ---------- */
  async function detectLocalApi() {
    if (state.apiChecked) return state.hasLocalApi;
    state.apiChecked = true;
    const isLocalHost =
      location.protocol.startsWith('http') &&
      (location.hostname === 'localhost' || location.hostname === '127.0.0.1');
    if (!isLocalHost) {
      state.hasLocalApi = false;
      return false;
    }
    try {
      const res = await fetch('/api/market-status', { cache: 'no-store' });
      state.hasLocalApi = res.ok && (res.headers.get('content-type') || '').includes('application/json');
    } catch (_) {
      state.hasLocalApi = false;
    }
    return state.hasLocalApi;
  }

  async function syncQuotes({ force = false, silent = false } = {}) {
    if (state.isSyncing) return;
    state.isSyncing = true;
    const refreshBtn = document.getElementById('refreshBtn');
    const sourceBadge = document.getElementById('dataSourceBadge');
    refreshBtn.classList.add('is-loading');

    try {
      const useLocalApi = await detectLocalApi();
      let updated = 0;

      if (useLocalApi) {
        const res = await fetch(`/api/quotes${force ? '?force=1' : ''}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          updated = applyQuotesPayload(data, 'Node.js API');
          sourceBadge.textContent = 'Live via local Node.js backend (/api/quotes)';
        }
      } else {
        // Static Host (GitHub Pages / file server) — zero mixed-content localhost errors
        const qRes = await fetch(`./quotes.json?t=${Date.now()}`, { cache: 'no-store' });
        if (qRes.ok) {
          const data = await qRes.json();
          updated = applyQuotesPayload(data, 'quotes.json');
        }

        // CORS-enabled live USD/INR FX
        try {
          const fxRes = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
          if (fxRes.ok) {
            const fxJson = await fxRes.json();
            const rate = Number(fxJson?.rates?.INR);
            if (Number.isFinite(rate) && rate > 50 && rate < 150) {
              state.fxLive = Number(rate.toFixed(2));
              state.fxSource = 'open.er-api.com';
              if (!localStorage.getItem(FX_OVERRIDE_KEY)) {
                state.fxRate = state.fxLive;
                document.getElementById('fxInput').value = state.fxRate.toFixed(2);
              }
            }
          }
        } catch (_) {
          /* FX offline fallback stays on quotes.json/baseline */
        }

        // CORS-enabled NPSNAV check ONLY during 8:00 AM IST window or explicit user force
        const ms = evaluateMarketStatus();
        if (force || ms.mfWindowActive) {
          const npsHoldings = state.holdings.filter((h) => h.assetType === 'NPS' && h.code);
          for (const nh of npsHoldings) {
            try {
              const nRes = await fetch(`https://npsnav.in/api/${encodeURIComponent(nh.code)}`, { cache: 'no-store' });
              if (nRes.ok) {
                const nData = await nRes.json();
                const nav = Number(nData?.NAV || nData?.nav);
                if (isPriceSafe(nav, nh.avgBuy)) {
                  nh.cmp = Number(nav.toFixed(4));
                  updated += 1;
                }
              }
            } catch (_) {
              /* ignore CORS/network errors gracefully */
            }
          }
          saveHoldings(state.holdings);
        }

        sourceBadge.textContent = 'Static Snapshot Mode (quotes.json + CORS FX/NPS)';
      }

      renderAll();
      if (!silent) {
        showToast(
          updated > 0
            ? `Synced ${updated} holdings (market-hours freeze enforced)`
            : 'Quotes up to date (closed markets frozen)',
          'gain'
        );
      }
    } catch (err) {
      console.warn('[Sync] Falling back to cached baseline:', err);
      sourceBadge.textContent = 'Cached Baseline Mode (offline fallback)';
      if (!silent) showToast('Offline — displaying cached baseline values', 'loss');
    } finally {
      state.isSyncing = false;
      refreshBtn.classList.remove('is-loading');
    }
  }

  /* ---------- Add / Edit / Delete Holding Modal ---------- */
  function populateAccountSelect() {
    const sel = document.getElementById('fieldAccount');
    sel.innerHTML = state.accounts
      .map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.id)} — ${escapeHtml(a.name)}</option>`)
      .join('');
  }

  function openHoldingModal(editId = null) {
    populateAccountSelect();
    const modal = document.getElementById('holdingModal');
    const title = document.getElementById('modalTitle');
    const deleteBtn = document.getElementById('modalDeleteBtn');
    const form = document.getElementById('holdingForm');

    form.reset();
    document.getElementById('editId').value = editId || '';

    if (editId) {
      const h = state.holdings.find((item) => item.id === editId);
      if (!h) return;
      title.textContent = 'Edit Holding';
      deleteBtn.hidden = false;
      document.getElementById('fieldName').value = h.name;
      document.getElementById('fieldAccount').value = h.account;
      document.getElementById('fieldAssetType').value = h.assetType;
      document.getElementById('fieldTicker').value = h.ticker || '';
      document.getElementById('fieldCode').value = h.code || '';
      document.getElementById('fieldExchange').value = h.exchange || 'NSE';
      document.getElementById('fieldCurrency').value = h.currency;
      document.getElementById('fieldQty').value = h.qty;
      document.getElementById('fieldAvgBuy').value = h.avgBuy;
      document.getElementById('fieldCmp').value = h.cmp;
      document.getElementById('fieldBuyDate').value = h.buyDate || '';
    } else {
      title.textContent = 'Add Holding';
      deleteBtn.hidden = true;
      if (state.activeTab !== 'ALL' && state.activeTab !== 'REALIZED') {
        document.getElementById('fieldAccount').value = state.activeTab;
        const acct = state.accounts.find((a) => a.id === state.activeTab);
        if (acct) document.getElementById('fieldCurrency').value = acct.currency;
      }
      document.getElementById('fieldBuyDate').value = new Date().toISOString().slice(0, 10);
    }

    modal.hidden = false;
    document.getElementById('fieldName').focus();
  }

  function closeHoldingModal() {
    document.getElementById('holdingModal').hidden = true;
  }

  function deleteHolding(id) {
    const h = state.holdings.find((item) => item.id === id);
    if (!h) return;
    if (!confirm(`Delete "${h.name}" from ${h.account}?`)) return;
    state.holdings = state.holdings.filter((item) => item.id !== id);
    saveHoldings(state.holdings);
    closeHoldingModal();
    renderAll();
    showToast(`Deleted ${h.name}`, 'loss');
  }

  function handleHoldingSubmit(e) {
    e.preventDefault();
    const editId = document.getElementById('editId').value.trim();
    const assetType = document.getElementById('fieldAssetType').value;
    const isFourDec = assetType === 'Mutual Fund' || assetType === 'NPS';
    const qty = Number(document.getElementById('fieldQty').value);
    const avgBuy = Number(document.getElementById('fieldAvgBuy').value);
    const cmpRaw = Number(document.getElementById('fieldCmp').value);
    const cmp = isFourDec ? Number(cmpRaw.toFixed(4)) : Number(cmpRaw.toFixed(2));

    const record = {
      id: editId || `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: document.getElementById('fieldName').value.trim(),
      account: document.getElementById('fieldAccount').value,
      assetType,
      ticker: document.getElementById('fieldTicker').value.trim().toUpperCase(),
      code: document.getElementById('fieldCode').value.trim().toUpperCase(),
      exchange: document.getElementById('fieldExchange').value,
      currency: document.getElementById('fieldCurrency').value,
      qty,
      avgBuy,
      cmp,
      prevClose: cmp,
      buyDate: document.getElementById('fieldBuyDate').value,
      googleVerified: false
    };

    if (editId) {
      const idx = state.holdings.findIndex((item) => item.id === editId);
      if (idx !== -1) {
        record.prevClose = state.holdings[idx].prevClose;
        record.googleVerified = state.holdings[idx].googleVerified;
        state.holdings[idx] = record;
        showToast(`Updated ${record.name}`, 'gain');
      }
    } else {
      state.holdings.push(record);
      showToast(`Added ${record.name}`, 'gain');
    }

    saveHoldings(state.holdings);
    closeHoldingModal();
    renderAll();
  }

  /* ---------- Export CSV ---------- */
  function exportCSV() {
    let csv = '';
    let filename = 'portfolio_holdings.csv';

    if (state.activeTab === 'REALIZED') {
      filename = 'realized_profits.csv';
      csv = 'Company/Fund,Account,Asset Class,Currency,Sell Date,Qty,Avg Buy,Sell Price,Realized P&L (INR),ROI %\n';
      for (const { c, cm } of getFilteredClosedTrades()) {
        csv += [
          `"${c.name.replace(/"/g, '""')}"`,
          c.account, c.assetType, c.currency, c.sellDate, c.qty,
          c.avgBuy, c.sellPrice, cm.pnlINR.toFixed(2), cm.roiPct.toFixed(2)
        ].join(',') + '\n';
      }
    } else {
      csv = 'Name,Account,Asset Class,Ticker,ISIN/Code,Exchange,Currency,Qty,Avg Buy,CMP/NAV,Invested (INR),Current (INR),Unrealized P&L (INR),Return %,Buy Date,GFin Verified\n';
      for (const { h, m } of getFilteredHoldings()) {
        csv += [
          `"${h.name.replace(/"/g, '""')}"`,
          h.account, h.assetType, h.ticker || '', h.code || '', h.exchange || '',
          h.currency, h.qty, h.avgBuy, h.cmp,
          m.investedINR.toFixed(2), m.currentINR.toFixed(2), m.pnlINR.toFixed(2),
          m.pnlPct.toFixed(2), h.buyDate || '', h.googleVerified ? 'YES' : 'NO'
        ].join(',') + '\n';
      }
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`, 'gain');
  }

  /* ---------- Wire Up Event Listeners ---------- */
  function bindEvents() {
    document.getElementById('themeToggleTop').addEventListener('click', toggleTheme);
    document.getElementById('themeToggleFloat').addEventListener('click', toggleTheme);

    document.getElementById('dismissBannerBtn').addEventListener('click', () => {
      document.getElementById('sampleBanner').style.display = 'none';
      try { localStorage.setItem(BANNER_DISMISSED_KEY, '1'); } catch (_) {}
    });

    const fxInput = document.getElementById('fxInput');
    fxInput.addEventListener('input', () => {
      const val = Number(fxInput.value);
      if (Number.isFinite(val) && val >= 50 && val <= 150) {
        state.fxRate = val;
        try { localStorage.setItem(FX_OVERRIDE_KEY, String(val)); } catch (_) {}
        renderAll();
      }
    });

    document.getElementById('fxResetBtn').addEventListener('click', () => {
      try { localStorage.removeItem(FX_OVERRIDE_KEY); } catch (_) {}
      state.fxRate = state.fxLive;
      fxInput.value = state.fxRate.toFixed(2);
      renderAll();
      showToast(`FX reset to ₹${state.fxRate.toFixed(2)} (${state.fxSource})`);
    });

    document.getElementById('refreshBtn').addEventListener('click', () => syncQuotes({ force: true }));

    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.allocMode = btn.dataset.alloc;
        state.activeSliceKey = null;
        renderAllocationDonut(computePortfolioTotals());
      });
    });

    document.getElementById('searchInput').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderTable();
    });

    document.getElementById('assetFilter').addEventListener('change', (e) => {
      state.assetFilter = e.target.value;
      renderTable();
    });

    document.getElementById('pnlFilter').addEventListener('change', (e) => {
      state.pnlFilter = e.target.value;
      renderTable();
    });

    document.getElementById('sortSelect').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderTable();
    });

    document.getElementById('addHoldingBtn').addEventListener('click', () => openHoldingModal(null));
    document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
    document.getElementById('resetBaselineBtn').addEventListener('click', () => {
      if (!confirm('Reset all holdings back to the original baseline portfolio?')) return;
      state.holdings = cloneBaseline();
      saveHoldings(state.holdings);
      state.activeTab = 'ALL';
      state.activeSliceKey = null;
      renderAll();
      showToast('Restored baseline portfolio', 'gain');
    });

    document.getElementById('modalCloseBtn').addEventListener('click', closeHoldingModal);
    document.getElementById('modalCancelBtn').addEventListener('click', closeHoldingModal);
    document.getElementById('modalDeleteBtn').addEventListener('click', () => {
      const id = document.getElementById('editId').value;
      if (id) deleteHolding(id);
    });
    document.getElementById('holdingModal').addEventListener('click', (e) => {
      if (e.target.id === 'holdingModal') closeHoldingModal();
    });
    document.getElementById('holdingForm').addEventListener('submit', handleHoldingSubmit);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('holdingModal').hidden) {
        closeHoldingModal();
      }
    });
  }

  /* ---------- Bootstrap ---------- */
  function init() {
    state.holdings = loadHoldings();

    // Restore manual FX override if present
    try {
      const savedFx = Number(localStorage.getItem(FX_OVERRIDE_KEY));
      if (Number.isFinite(savedFx) && savedFx >= 50 && savedFx <= 150) {
        state.fxRate = savedFx;
      }
      if (localStorage.getItem(BANNER_DISMISSED_KEY) === '1') {
        document.getElementById('sampleBanner').style.display = 'none';
      }
    } catch (_) {}

    document.getElementById('fxInput').value = state.fxRate.toFixed(2);
    bindEvents();
    renderAll();

    // Initial silent sync (never forces MF/NPS outside 8:00 AM IST window)
    syncQuotes({ force: false, silent: true });

    // Live clock update every second (strictly updates UI clock + status pills only)
    setInterval(renderMarketStatus, 1000);

    // Intraday polling strictly gated to open market sessions (never polls closed markets or MF/NPS)
    setInterval(() => {
      const ms = evaluateMarketStatus();
      if (ms.indiaState === 'OPEN' || ms.usState === 'OPEN' || ms.indiaState === 'POST_CLOSE' || ms.usState === 'POST_CLOSE') {
        syncQuotes({ force: false, silent: true });
      }
    }, 60 * 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
