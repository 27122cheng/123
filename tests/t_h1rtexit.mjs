import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-16：1H 突破回踩專用出場（bt14）
   ① 建單：止損 max(1.3×1H ATR, 1%, 既有掃描 ATR 地板)、止盈一 0.4R、減倉 30%、止盈一後止損到成本、不追蹤（trailGiveRPlan 99）、止盈二 4R
   ② 監控：觸及止盈一 → 止損移到成本；之後價格續漲不追蹤（止損不動）；回到成本出場 → be、pnlR > 0（30%×0.4R 扣手續費）
   ③ 其他突破單仍用 MAIN_EXIT_PLANS（1R 出 50%） */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof computeSimpleSetup === 'function' && typeof H1RT_EXIT_PLAN === 'object', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const r = await p.evaluate(() => {
  const mk = (extra) => ({
    symbol: 'RE/USDT', price: '100', score: 74, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
    ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, middle: 100, width: 7 },
    signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57, h4Adx: 26,
    wickSupports: [{ level: 97.5, wicks: 3 }], wickResistances: [{ level: 105.2, wicks: 4 }], h1Atr: 0.9, ...extra });
  const s = computeSimpleSetup(mk({ h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, ext: 0.5, t: Date.now() - 5 * 3600e3, age: 3, expiresAt: Date.now() + 8 * 3600e3 } }), true);
  const s2 = computeSimpleSetup(mk({ atr: 0.5, h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, ext: 0.5, t: Date.now() - 5 * 3600e3, age: 3, expiresAt: Date.now() + 8 * 3600e3 } }), true);
  const out = { slDist2: s2 && s2.entryTag === 'h1retest' ? +(+s2.entry - +s2.sl).toFixed(6) : null, tag: s.entryTag, entry: +s.entry, sl: +s.sl, tp1: +s.tp1, tp2: +s.tp2, frac: s.tp1FracPlan, lock: s.tp1LockRPlan, give: s.trailGiveRPlan, why: s.tp1Reason || '' };
  // ② 監控
  const now = Date.now(); const E = 100, SL = 98.7, R = 1.3;
  const t = { id: 'x1', symbol: 'MX/USDT', direction: 'long', status: 'open', timestamp: now - 3 * 3600e3, entryTime: now - 2 * 3600e3, entry: E, sl: SL, tp1: E + 0.4 * R, tp2: E + 4 * R,
    entryMode: 'limit', entryTag: 'h1retest', tp1FracPlan: 0.3, tp1LockRPlan: 0, trailGiveRPlan: 99, score: 74, trend: '看漲', confGate: 0, sqGate: 0, priceSrc: 'okx' };
  saveTradeLog([t]);
  const coin = px => ({ symbol: 'MX/USDT', price: String(px), score: 74, trend: '看漲', rsi: 55, adx: 25, atr: 1, ema20: '99', ema50: '98', ema200: '90' });
  const g = () => loadTradeLog().find(x => x.id === 'x1');
  updateOpenTrades([coin(100.6)]); const a = g(); out.afterTp1 = { tp1Hit: a.tp1Hit, sl: a.sl, frac: a.tp1Frac };
  updateOpenTrades([coin(103.5)]); const b2 = g(); out.afterRun = { sl: b2.sl, status: b2.status };
  updateOpenTrades([coin(99.95)]); const c = g(); out.afterBack = { status: c.status, outcome: c.outcome, pnlR: c.pnlR };
  out.mainPlan = mainExitPlan().tp1R;
  return out;
});
const ok = [
  ['① h1retest 出場計畫：0.4R／30%／成本／不追蹤／4R', r.tag === 'h1retest' && r.frac === 0.3 && r.lock === 0 && r.give === 99 && Math.abs((r.tp1 - r.entry) / (r.entry - r.sl) - 0.4) < 0.01 && Math.abs((r.tp2 - r.entry) / (r.entry - r.sl) - 4) < 0.02],
  ['① 止損 = max(1.3×1H ATR, 1%, 掃描 ATR 地板 0.9×1.6×1.05)', Math.abs((r.entry - r.sl) - Math.max(1.3 * 0.9, 0.01 * r.entry, 0.9 * 1.6 * 1.05)) < 1e-6],
  ['① 1H ATR 主導時止損 = 1.3×0.9', Math.abs(r.slDist2 - 1.17) < 1e-6],
  ['① 止盈一說明寫明不追蹤', /不追蹤/.test(r.why)],
  ['② 觸及止盈一 → 止損到成本、減倉 30%', r.afterTp1.tp1Hit === true && Math.abs(r.afterTp1.sl - 100) < 1e-9 && r.afterTp1.frac === 0.3],
  ['② 續漲不追蹤（止損仍在成本）', r.afterRun.status === 'open' && Math.abs(r.afterRun.sl - 100) < 1e-9],
  ['② 回到成本出場：be、pnlR > 0', r.afterBack.status === 'closed' && r.afterBack.outcome === 'be' && r.afterBack.pnlR > 0],
  ['③ 其他突破單仍是 1R', r.mainPlan === 1],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
