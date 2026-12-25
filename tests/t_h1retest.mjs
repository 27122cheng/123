import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-14：一般單 1H 突破改「回踩限價」（bt9 誠實成交：追價停損單 −0.08R、回踩突破位限價 +0.08R）
   ① 有 h1Rt（4H 同向、限價離現價 ≤3%）→ setup 走 h1retest：進場＝突破位、entryMode=limit、有效期、固定 R 出場計畫、止損 ≥1%
   ② 追價停損單停用：只有未穿越的 h1Brk、沒有 h1Rt → 不會出現 h1break／stopbreak
   ③ 限價離現價 >3% 或已過有效期 → 不用 h1retest
   ④ Pionex 換算會把 h1Rt／h1Brk 的價位與 ATR 一起換算
   ⑤ 掛單有效期：建單 6 小時後仍 pending（舊制 4 小時就作廢），過了 entryValidUntil 才作廢 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof computeSimpleSetup === 'function' && typeof _coinForMain === 'function', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const r = await p.evaluate(() => {
  const mk = (extra) => ({
    symbol: 'RT/USDT', price: '100', score: 74, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
    ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, middle: 100, width: 7 },
    signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57, h4Adx: 26,
    wickSupports: [{ level: 97.5, wicks: 3 }], wickResistances: [{ level: 105.2, wicks: 4 }], ...extra });
  const exp = Date.now() + 8 * 3600e3;
  const s1 = computeSimpleSetup(mk({ h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, t: Date.now() - 5 * 3600e3, age: 3, expiresAt: exp }, h1Atr: 0.9 }), true);
  const s2 = computeSimpleSetup(mk({ h1Brk: { dir: 'bull', lvl: 100.4, atr: 0.9, t: Date.now() - 2 * 3600e3, age: 1 }, h1Atr: 0.9 }), true);
  const s3 = computeSimpleSetup(mk({ h1Rt: { dir: 'bull', lvl: 95.5, atr: 0.9, expiresAt: exp }, h1Atr: 0.9 }), true);
  const s4 = computeSimpleSetup(mk({ h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: Date.now() - 1 }, h1Atr: 0.9 }), true);
  // ④ Pionex 換算
  const st = loadSettings(); st.mainPriceSrc = 'pionex_perp'; saveSettings(st);
  for (const k of Object.keys(_pxBasis.perp)) delete _pxBasis.perp[k];
  const t0 = Date.now() - 3 * 60e3;
  for (let i = 0; i < 4; i++) { const t = t0 + i * 30e3; _okxPrices['RTUSDT'] = 100; _okxPricesAt = t; _pionexPx = { at: t, snapAt: t, prices: {}, perp: { 'RT/USDT': 101 } }; _pxBasisSample(); }
  const cv = _coinForMain(mk({ h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: exp }, h1Brk: { dir: 'bull', lvl: 99.4, atr: 0.9 }, h1Atr: 0.9 }));
  st.mainPriceSrc = 'okx'; saveSettings(st);
  return {
    s1: s1 && { tag: s1.entryTag, entry: +s1.entry, mode: s1.entryMode, vu: s1.entryValidUntil, frac: s1.tp1FracPlan, sl: +s1.sl, slTag: s1.slTag, exp },
    s2tag: s2 && s2.entryTag, s3tag: s3 && s3.entryTag, s4tag: s4 && s4.entryTag,
    cv: { rt: cv.h1Rt && cv.h1Rt.lvl, rta: cv.h1Rt && cv.h1Rt.atr, brk: cv.h1Brk && cv.h1Brk.lvl, a: cv.h1Atr, ratio: cv._pxRatio },
  };
});
// ⑤ 有效期：直接驅動 updateOpenTrades
const r5 = await p.evaluate(() => {
  const now = Date.now();
  const mkT = (id, ts, vu) => ({ id, symbol: 'VU/USDT', direction: 'long', status: 'pending', timestamp: ts, entry: 98, entryPrice: 100, sl: 96.5, tp1: 99.5, tp2: 104, entryMode: 'limit', entryTag: 'h1retest', entryValidUntil: vu, score: 74, trend: '看漲', confGate: 0, sqGate: 0 });
  saveTradeLog([mkT('a', now - 6 * 3600e3, now + 3 * 3600e3), mkT('b', now - 6 * 3600e3, now - 60e3)]);
  const coin = { symbol: 'VU/USDT', price: '99', score: 74, trend: '看漲', rsi: 55, adx: 25, atr: 1, ema20: '98.5', ema50: '97', ema200: '90' };
  try { updateOpenTrades([coin]); } catch(e) { return { err: e.message }; }
  const L = loadTradeLog(); const g = id => L.find(t => t.id === id);
  return { a: g('a')?.status, b: g('b')?.status, bWhy: g('b')?.cancelReason || '' };
});
const ok = [
  ['① h1retest：進場＝突破位、限價、有效期、固定 R 出場', r.s1 && r.s1.tag === 'h1retest' && Math.abs(r.s1.entry - 99.4) < 1e-6 && r.s1.mode === 'limit' && r.s1.vu === r.s1.exp && r.s1.frac > 0 && r.s1.slTag === 'h1retest' && (r.s1.entry - r.s1.sl) / r.s1.entry >= 0.0099],
  ['② 追價停損單停用（無 h1break）', r.s2tag !== 'h1break' && r.s2tag !== 'stopbreak'],
  ['③ 離現價 >3% 不用 h1retest', r.s3tag !== 'h1retest'],
  ['③ 已過有效期不用 h1retest', r.s4tag !== 'h1retest'],
  ['④ Pionex 換算 h1Rt／h1Brk／h1Atr', Math.abs(r.cv.rt - 99.4 * 1.01) < 1e-6 && Math.abs(r.cv.rta - 0.909) < 1e-6 && Math.abs(r.cv.brk - 99.4 * 1.01) < 1e-6 && Math.abs(r.cv.a - 0.909) < 1e-6],
  ['⑤ 有效期內 6 小時仍掛單；過期才作廢', r5.a === 'pending' && r5.b === 'expired'],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify({ r, r5 }, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
