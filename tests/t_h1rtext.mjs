import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-16：1H 突破回踩的突破力度門檻（backtest/bt12.mjs）
   ① ext（突破棒收盤離突破位 ÷ ATR）< H1RT_MIN_EXT（0.14）→ 不掛 h1retest
   ② ext ≥ 0.14 → 照常 h1retest，理由寫出「收盤超出 x×ATR」
   ③ ext 缺值（舊快取）→ 不擋
   ④ 門檻常數 = 0.14（規則④：約擋三成，不會全擋） */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof computeSimpleSetup === 'function', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const r = await p.evaluate(() => {
  const mk = (extra) => ({
    symbol: 'RX/USDT', price: '100', score: 74, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
    ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, middle: 100, width: 7 },
    signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57, h4Adx: 26,
    wickSupports: [{ level: 97.5, wicks: 3 }], wickResistances: [{ level: 105.2, wicks: 4 }], h1Atr: 0.9, ...extra });
  const rt = ext => ({ h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, ext, t: Date.now() - 5 * 3600e3, age: 3, expiresAt: Date.now() + 8 * 3600e3 } });
  const s = x => { const o = computeSimpleSetup(mk(x), true); return o && { tag: o.entryTag, ev: JSON.stringify(o.entryEvidence || o.entryEv || o.evidence || o) }; };
  return { weak: s(rt(0.05)), strong: s(rt(0.3)), none: s(rt(undefined)), k: H1RT_MIN_EXT };
});
const ok = [
  ['① ext 0.05 → 不用 h1retest', !r.weak || r.weak.tag !== 'h1retest'],
  ['② ext 0.3 → h1retest，理由含 ×ATR', r.strong && r.strong.tag === 'h1retest' && r.strong.ev.includes('0.30×ATR')],
  ['③ ext 缺值不擋', r.none && r.none.tag === 'h1retest'],
  ['④ H1RT_MIN_EXT = 0.14', r.k === 0.14],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1).slice(0, 3000), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
