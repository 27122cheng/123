import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-17：1H 突破回踩的飛越門檻與 4H ADX 硬門（bt15）
   ① 建單：flyPx＝突破位外 1R（max(1×1H ATR, 1%)），與止盈一（0.4R）脫鉤；現價已超過 1R → 不掛回踩、h1RtSkip 寫明原因
   ② 監控：掛單中價格越過止盈一但未到 flyPx → 不取消；越過 flyPx → 飛越取消，理由寫「突破位外 1R」
   ③ 沒有 flyPx 的舊單仍用止盈一當門檻
   ④ 常數：H1RT_FLY_R 1、MAIN_H4_ADX_MIN 25 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof computeSimpleSetup === 'function' && typeof H1RT_FLY_R === 'number', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const r = await p.evaluate(() => {
  const mk = (px, lvl) => ({
    symbol: 'RF/USDT', price: String(px), score: 74, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
    ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, middle: 100, width: 7 },
    signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57, h4Adx: 30,
    wickSupports: [{ level: 97.5, wicks: 3 }], wickResistances: [{ level: 105.2, wicks: 4 }], h1Atr: 1.2,
    h1Rt: { dir: 'bull', lvl, atr: 1.2, ext: 0.5, t: Date.now() - 3 * 3600e3, age: 2, expiresAt: Date.now() + 9 * 3600e3 } });
  const out = {};
  const s1 = computeSimpleSetup(mk(100, 99.4), true);          // 離突破位 0.6 < 1R(1.2) → 掛
  out.s1 = { tag: s1.entryTag, entry: +s1.entry, tp1: +s1.tp1, flyPx: s1.flyPx, skip: s1.h1RtSkip };
  const s2 = computeSimpleSetup(mk(100, 98.6), true);          // 離突破位 1.4 ≥ 1R(1.2) → 飛走，不掛
  out.s2 = { tag: s2.entryTag, flyPx: s2.flyPx, skip: s2.h1RtSkip || '' };
  // ② 監控
  const now = Date.now();
  const base = { symbol: 'FX/USDT', direction: 'long', status: 'pending', timestamp: now - 600e3, entry: 99.4, sl: 97.84, tp1: 100.024, tp2: 105.64,
    entryMode: 'limit', entryTag: 'h1retest', score: 74, trend: '看漲', confGate: 0, sqGate: 0, priceSrc: 'okx', refined: true, entryValidUntil: now + 9 * 3600e3 };
  const coin = px => ({ symbol: 'FX/USDT', price: String(px), score: 74, trend: '看漲', rsi: 55, adx: 25, atr: 1, ema20: '99', ema50: '98', ema200: '90' });
  const g = id => loadTradeLog().find(x => x.id === id);
  saveTradeLog([{ ...base, id: 'f1', flyPx: 100.6 }]);
  updateOpenTrades([coin(100.3)]); out.between = g('f1').status;                         // 過止盈一 100.024、未到 flyPx 100.6
  updateOpenTrades([coin(100.7)]); const c = g('f1'); out.flown = { status: c.status, why: c.cancelReason || '' };
  saveTradeLog([{ ...base, id: 'f2' }]);                                                  // 舊單（沒有 flyPx）
  updateOpenTrades([coin(100.3)]); out.legacy = g('f2').status;
  out.k = { fly: H1RT_FLY_R, adx: MAIN_H4_ADX_MIN };
  return out;
});
const ok = [
  ['① 1R 內：掛回踩，flyPx = 突破位 + max(1H ATR, 1%)', r.s1.tag === 'h1retest' && Math.abs(r.s1.flyPx - (99.4 + 1.2)) < 1e-6 && !r.s1.skip],
  ['① flyPx 比止盈一遠（脫鉤）', r.s1.flyPx > r.s1.tp1],
  ['① 超過 1R：不掛回踩、寫明已飛走', r.s2.tag !== 'h1retest' && !r.s2.flyPx && /飛走/.test(r.s2.skip)],
  ['② 過止盈一但未到 flyPx：不取消', r.between === 'pending'],
  ['② 越過 flyPx：飛越取消、理由寫突破位外 1R', r.flown.status === 'cancelled' && /突破位外 1R/.test(r.flown.why)],
  ['③ 舊單沒有 flyPx：仍以止盈一為門檻', r.legacy === 'cancelled'],
  ['④ 常數 H1RT_FLY_R 1、MAIN_H4_ADX_MIN 25', r.k.fly === 1 && r.k.adx === 25],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
