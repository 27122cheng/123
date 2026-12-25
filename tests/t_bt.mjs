import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof recordSignalsFromScan === 'function' && typeof computeSimpleSetup === 'function', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日

// 2026-10-02 回測驗證閘門：逆 BTC 日線硬擋、4H ADX<20 硬擋、多空人數比反向 ×0.7；突破單出場 1R/2.5R、減倉 50%、鎖 +0.3R
const MK = `(s, score) => ({
  symbol: s, price: '100', score, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
  ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, width: 7 },
  signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57,
  dayStruct: { dir: 'up', hh: true, hl: true, lastHigh: 110, lastLow: 94, r2: 0.7, pivots: 6 }, h4Struct: { dir: 'up', hh: true, hl: true, lastHigh: 108, lastLow: 96, r2: 0.6, pivots: 5 },
  struct15: { dir: 'up', pivots: 5 }, nakedK: { tags: ['多頭吞噬'], bullEngulf: true }, wickSupports: [97.5, 96.8], wickResistances: [105.2, 107.5],
  // 2026-12-14：追價停損單停用，一般單 1H 突破改回踩限價 → 夾具帶 h1Rt（突破位 98.6、未回踩、12 小時內有效）
  h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: Date.now() + 8 * 3600e3 }, h1Atr: 0.9,
  derivData: { fundingRate: -0.0003, takerBuySell: 1.12, topLongRatio: 0.58, openInterest: 5e7 } })`;
const gate = await p.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const run = async ({ btcD1 = 'bull', h4Adx = null, ls = null } = {}) => {
    const now = Date.now();
    isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'x', label: 'x' });
    getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
    getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
    _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
    localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
    _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0;
    const btc = mkCoin('BTC/USDT', 62); btc.dailySignal = btcD1; _btcD1Dir = btcD1;
    const al = mkCoin('AL/USDT', 74); al.change24h = 4.5; if (h4Adx != null) al.h4Adx = h4Adx; if (ls != null) al.derivData.lsRatio = ls;
    state.data = [btc, al];
    for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
    updateMarketContext(state.data); _rsRank = { 'AL/USDT': 70 }; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
    await recordSignalsFromScan(state.data);
    const f = JSON.parse(localStorage.getItem('csp_scan_funnel') || '{}'); const t = loadTradeLog().find(x => x.symbol === 'AL/USDT' && x.status === 'pending');
    return { built: !!t, softMult: t?.softMult, gates: (t?.softGates || []).map(g => g.reason || g), entryLs: t?.entryLs, h4Adx: t?.h4Adx, btcD1: t?.btcD1, keys: Object.keys(f.rejects || {}).filter(k => /BTC 日線|4H ADX|多空人數比/.test(k)) };
  };
  return { base: await run(), againstD1: await run({ btcD1: 'bear' }), lowAdx: await run({ h4Adx: 15 }), okAdx: await run({ h4Adx: 27 }), lsAgainst: await run({ ls: 0.8 }), lsWith: await run({ ls: 1.4 }) };
}, MK);
if (!gate.base.built || gate.base.softMult !== 1 || gate.base.btcD1 !== 'bull') throw new Error('基準應全額建單：' + JSON.stringify(gate.base));
if (gate.againstD1.built || !gate.againstD1.keys.some(k => k.includes('逆 BTC 日線'))) throw new Error('逆 BTC 日線應不建：' + JSON.stringify(gate.againstD1));
if (gate.lowAdx.built || !gate.lowAdx.keys.some(k => k.includes('4H ADX'))) throw new Error('4H ADX<20 應不建：' + JSON.stringify(gate.lowAdx));
if (!gate.okAdx.built || gate.okAdx.h4Adx !== 27) throw new Error('4H ADX 27 應建單並記錄：' + JSON.stringify(gate.okAdx));
// 2026-12-15：「多空人數比反向 ×0.7」已移除（人數比恆 >1，等於所有空單 ×0.7）→ 0.8 做多也全額，只記錄 entryLs
if (!gate.lsAgainst.built || gate.lsAgainst.softMult !== 1 || gate.lsAgainst.gates.some(g => String(g).includes('多空人數比')) || gate.lsAgainst.entryLs !== 0.8) throw new Error('多空人數比不應再縮倉，但要記錄：' + JSON.stringify(gate.lsAgainst));
if (!gate.lsWith.built || gate.lsWith.softMult !== 1 || gate.lsWith.entryLs !== 1.4) throw new Error('多空人數比同向應全額：' + JSON.stringify(gate.lsWith));
console.log(`✓ 回測閘門：逆 BTC 日線 → 不建；4H ADX 15 → 不建、27 → 建單；多空比 0.8 做多 ×${gate.lsAgainst.softMult}（反向軟門已移除）、1.4 → ×${gate.lsWith.softMult}；紀錄含 entryLs/h4Adx/btcD1`);

// ══ ①b 回踩限價單停用：非突破 setup 不建單，漏斗記「回踩限價單已停用」 ══
const pb = await p.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')'); const now = Date.now();
  isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'x', label: 'x' });
  getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
  getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
  _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
  localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); _tlogRaw = null; _tlogArr = null;
  const btc = mkCoin('BTC/USDT', 62); _btcD1Dir = 'bull'; const al = mkCoin('PK/USDT', 74); al.change24h = 4.5; al.adx = 22; al.signal15m = 'neutral'; al.h4Adx = 30; delete al.h1Rt;   // 沒有 1H 突破回踩 → 一般回踩限價
  state.data = [btc, al]; for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
  updateMarketContext(state.data); _rsRank = { 'PK/USDT': 70 }; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
  delete _tradeSetupCache['PK/USDT']; const mode = computeSimpleSetup(_coinForMain(al), true).entryMode;
  await recordSignalsFromScan(state.data);
  const f = JSON.parse(localStorage.getItem('csp_scan_funnel') || '{}'); const t = loadTradeLog().find(x => x.symbol === 'PK/USDT' && x.status === 'pending');
  return { mode, built: !!t, keys: Object.keys(f.rejects || {}).filter(k => k.includes('回踩限價單')), flag: MAIN_PULLBACK_ENTRIES };
}, MK);
if (pb.mode !== 'limit' || pb.built || !pb.keys.length || pb.flag) throw new Error('回踩限價單應停用：' + JSON.stringify(pb));
console.log(`✓ 回踩限價單停用：setup=${pb.mode} → 不建單，漏斗記「${pb.keys[0]}」`);

// ══ ② 突破單幾何：1H 突破回踩用 H1RT_EXIT_PLAN（0.4R 出 30%、成本、4R、不追蹤）；回踩單不帶計畫 ══
const geo = await p.evaluate((mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const c = mkCoin('GE/USDT', 74); c.adx = 32; c.price = '100'; c.ema20 = '99.2'; delete _tradeSetupCache[c.symbol];
  const s = computeSimpleSetup(c, true);
  const r = Math.abs(s.entry - s.sl);
  const c2 = mkCoin('GL/USDT', 74); c2.adx = 14; c2.price = '100'; c2.ema20 = '99.2'; c2.signal15m = 'neutral'; delete c2.h1Rt; delete _tradeSetupCache[c2.symbol];
  const s2 = computeSimpleSetup(c2, true);
  const plan = { ...H1RT_EXIT_PLAN };   // 2026-12-16：1H 突破回踩改用專用出場（bt14），其他突破單仍 mainExitPlan()
  return { plan, modeName: mainMode(), mode: s.entryMode, tag: s.entryTag, tp1R: +((s.tp1 - s.entry) / r).toFixed(2), tp2R: +((s.tp2 - s.entry) / r).toFixed(2), frac: s.tp1FracPlan, lock: s.tp1LockRPlan, trail: s.trailGiveRPlan, rrBlocked: s.rrBlocked, reason: s.tp1Reason, mode2: s2.entryMode, tag2: s2.entryTag, frac2: s2.tp1FracPlan };
}, MK);
if (geo.tag !== 'h1retest' || geo.mode !== 'limit') throw new Error('夾具應走 1H 突破回踩（2026-12-14 起取代追價停損單）：' + JSON.stringify(geo));
if (geo.modeName !== 'high' || geo.tp1R !== geo.plan.tp1R || geo.tp2R !== geo.plan.tp2R || geo.frac !== geo.plan.tp1Frac || geo.lock !== geo.plan.tp1LockR || geo.trail !== geo.plan.trailGiveR || geo.rrBlocked || !geo.reason.includes(`減倉 ${Math.round(geo.plan.tp1Frac * 100)}%`)) throw new Error('突破單出場幾何錯誤：' + JSON.stringify(geo));
if (geo.tp1R !== 0.4 || geo.frac !== 0.3 || geo.lock !== 0 || geo.trail !== 99) throw new Error('1H 突破回踩應用專用出場（0.4R 出 30%、成本、不追蹤）：' + JSON.stringify(geo));
if (geo.mode2 === 'stop' || geo.frac2 != null || geo.tag2 === 'h1retest') throw new Error('回踩單不應帶突破出場計畫：' + JSON.stringify(geo));
console.log(`✓ 突破單（${geo.modeName} 模式）：止盈一 ${geo.tp1R}R、止盈二 ${geo.tp2R}R、減倉 ${geo.frac * 100}%、鎖 +${geo.lock}R、追蹤回吐 ${geo.trail}R，R/R 門檻不擋；回踩單（${geo.mode2}）不帶計畫`);

// ══ ③ 監控：帶計畫的持倉觸及止盈一 → 止損鎖 +0.3R、tp1Frac=0.5；不帶計畫 → 出場實驗室預設 ══
const hit = await p.evaluate(async () => {
  isSignalMaster = () => true; const sent = []; sendSLChangeNotification = (t, a, b2, why) => { sent.push(why); };
  { const st = loadSettings(); st.trailMode = 'r'; saveSettings(st); }   // 純 R 追蹤：驗證回吐參數
  const now = Date.now();
  localStorage.setItem(TRADE_LOG_KEY, JSON.stringify([
    { id: 'plan', symbol: 'PL/USDT', direction: 'long', status: 'open', entry: 100, baseSl: 98, sl: 98, tp1: 102, tp2: 105, timestamp: now - 3e5, entryTime: now - 3e5, telegramSent: true, conf: 70, entryMode: 'stop', tp1FracPlan: 0.5, tp1LockRPlan: 0.3, trailGiveRPlan: 0.5 },
    { id: 'def', symbol: 'DF/USDT', direction: 'long', status: 'open', entry: 100, baseSl: 98, sl: 98, tp1: 103, tp2: 106, timestamp: now - 3e5, entryTime: now - 3e5, telegramSent: true, conf: 70 },
  ])); _tlogRaw = null; _tlogArr = null;
  updateOpenTrades([{ symbol: 'PL/USDT', price: '102.1', score: 70, trend: '看漲' }, { symbol: 'DF/USDT', price: '103.1', score: 70, trend: '看漲' }]);
  const a = loadTradeLog().find(t => t.id === 'plan'), d = loadTradeLog().find(t => t.id === 'def'); const eff = exitEffective();
  const aSl1 = a.sl, dSl1 = d.sl, dFrac1 = d.tp1Frac, aFrac1 = a.tp1Frac, aHit1 = !!a.tp1Hit;
  // 追蹤：峰值 103.5（+1.75R）→ 突破單止損應推到 峰值 − 0.5R ＝ 102.5；一般單用出場實驗室回吐值
  updateOpenTrades([{ symbol: 'PL/USDT', price: '103.5', score: 70, trend: '看漲' }, { symbol: 'DF/USDT', price: '104.5', score: 70, trend: '看漲' }]);
  const a2 = loadTradeLog().find(t => t.id === 'plan'), d2 = loadTradeLog().find(t => t.id === 'def');
  return { aSl: aSl1, aFrac: aFrac1, aHit: aHit1, dSl: dSl1, dFrac: dFrac1, effFrac: eff.tp1ExitFrac, effLock: eff.tp1LockR, effGive: eff.trailGiveR, aTrail: a2.sl, dTrail: d2.sl, sent };
});
if (!hit.aHit || Math.abs(hit.aSl - 100.6) > 1e-6 || hit.aFrac !== 0.5) throw new Error('突破單止盈一應鎖 +0.3R、減倉 50%：' + JSON.stringify(hit));
if (Math.abs(hit.dSl - (100 + 2 * hit.effLock)) > 1e-6 || hit.dFrac !== hit.effFrac) throw new Error('一般單應沿用出場實驗室參數：' + JSON.stringify(hit));
if (!hit.sent.some(s => s.includes('減倉 50%') && s.includes('+0.3R'))) throw new Error('止盈一通知文字應反映計畫：' + JSON.stringify(hit.sent));
if (Math.abs(hit.aTrail - 102.5) > 1e-6) throw new Error('突破單追蹤應鎖 峰值−0.5R＝102.5：' + JSON.stringify(hit));
if (Math.abs(hit.dTrail - Math.max(100 + 2 * hit.effLock, 104.5 - 2 * hit.effGive)) > 1e-6) throw new Error('一般單追蹤應用出場實驗室回吐值：' + JSON.stringify(hit));
console.log(`✓ 監控（純 R）：突破單止盈一 → 止損 ${hit.aSl}（+0.3R）、減倉 50%，峰值 103.5 後追蹤到 ${hit.aTrail}（回吐 0.5R）；一般單 → +${hit.effLock}R、減倉 ${hit.effFrac * 100}%，追蹤回吐 ${hit.effGive}R → ${hit.dTrail}`);

// ══ ③b 結構錨定（預設）：止損躲在最近支撐外側 0.25×ATR；沒有結構 → 不動；地板止盈一鎖利位 ══
const anc = await p.evaluate(async () => {
  isSignalMaster = () => true; const sent = []; sendSLChangeNotification = (t, a, b2, why) => { sent.push(why); };
  { const st = loadSettings(); st.trailMode = 'struct'; saveSettings(st); }
  const now = Date.now();
  const mk = (id, sym) => ({ id, symbol: sym, direction: 'long', status: 'open', entry: 100, baseSl: 98, sl: 98, tp1: 102, tp2: 108, timestamp: now - 3e5, entryTime: now - 3e5, telegramSent: true, conf: 70, entryMode: 'stop', tp1FracPlan: 0.5, tp1LockRPlan: 0.3, trailGiveRPlan: 0.5 });
  localStorage.setItem(TRADE_LOG_KEY, JSON.stringify([mk('st', 'SA/USDT'), mk('no', 'NB/USDT'), mk('fl', 'FL/USDT')])); _tlogRaw = null; _tlogArr = null;
  const base = { score: 70, trend: '看漲', atr: 1 };
  updateOpenTrades([{ symbol: 'SA/USDT', price: '102.1', ...base }, { symbol: 'NB/USDT', price: '102.1', ...base }, { symbol: 'FL/USDT', price: '102.1', ...base }]);   // 止盈一 → 鎖 +0.3R＝100.6
  updateOpenTrades([
    { symbol: 'SA/USDT', price: '103.5', ...base, wickSupports: [{ level: 102, wicks: 3 }], ema20: '101.5' },   // 結構 102 → 101.75（R 追蹤 102.5 更激進，取結構）
    { symbol: 'NB/USDT', price: '103.5', ...base },                                                            // 無結構 → 不動
    { symbol: 'FL/USDT', price: '103.5', ...base, wickSupports: [{ level: 100.5, wicks: 2 }] },                 // 結構 100.5 → 100.25 < 地板 100.6 → 地板
  ]);
  const g = id => loadTradeLog().find(t => t.id === id).sl;
  return { st: g('st'), no: g('no'), fl: g('fl'), sent };
});
if (Math.abs(anc.st - 101.75) > 1e-6) throw new Error('結構錨定應放在影線支撐 102 外側 0.25ATR＝101.75：' + JSON.stringify(anc));
if (Math.abs(anc.no - 100.6) > 1e-6) throw new Error('無結構應不動（維持 100.6）：' + JSON.stringify(anc));
if (Math.abs(anc.fl - 100.6) > 1e-6) throw new Error('結構外側低於鎖利位應取地板 100.6：' + JSON.stringify(anc));
if (!anc.sent.some(x => x.includes('躲在 影線支撐×3'))) throw new Error('止損調整通知應註明結構：' + JSON.stringify(anc.sent));
console.log(`✓ 結構錨定：峰值 103.5、R 追蹤 102.5，有影線支撐 102 → 止損 ${anc.st}；無結構 → ${anc.no}（不動）；結構太低 → 地板 ${anc.fl}`);

// ══ ④ 快速單設定：A/B 動能模式停用、費用門 8%、學習止損下限 0.7 ══
const sc = await p.evaluate(() => ({ a: SCALP_CFG.enableBreakout, b: SCALP_CFG.enableMomentum, fee: SCALP_CFG.maxFeeR, slMin: SCALP_CFG.slMultMin, c: SCALP_CFG.enableRetest, rev: SCALP_CFG.enableRange }));
if (sc.a || sc.b || sc.fee !== 0.08 || sc.slMin !== 0.7 || !sc.c || !sc.rev) throw new Error('快速單設定未更新：' + JSON.stringify(sc));
console.log(`✓ 快速單：突破／動能模式停用，費用門 ${sc.fee * 100}% R（止損 ≥1.25%），學習止損下限 ${sc.slMin}×ATR；回踩確認／回歸家族保留`);

// ══ ⑤ 1H 突破（2026-12-14 改）：追價停損單停用；有 h1Rt → 在突破位掛限價（h1retest），止損 ≥ max(1×1H ATR, 1%)；反向／已跌回突破位下不採 ══
const { tp1R: mainExitPlanTp1, tp1Frac: mainExitPlanFrac } = await p.evaluate(() => H1RT_EXIT_PLAN);   // 2026-12-16：1H 突破回踩用專用出場（bt14）
const h1 = await p.evaluate((mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const base = () => { const c = mkCoin('HB/USDT', 74); c.price = '100.5'; c.ema20 = '99.5'; c.adx = 22; delete c.h1Rt; c.h1Brk = { dir: 'bull', lvl: 101.5, atr: 1.2, age: 0 }; c.h1Atr = 1.2; return c; };
  const rt = c => { c.h1Rt = { dir: 'bull', lvl: 99.8, atr: 1.2, age: 2, expiresAt: Date.now() + 6 * 3600e3 }; };
  const run = (mut) => { const c = base(); mut && mut(c); delete _tradeSetupCache[c.symbol]; const s = computeSimpleSetup(c, true); const r = Math.abs(s.entry - s.sl); return { tag: s.entryTag, mode: s.entryMode, entry: +(+s.entry).toFixed(4), risk: +r.toFixed(4), slTag: s.slTag, tp1R: +((s.tp1 - s.entry) / r).toFixed(2), frac: s.tp1FracPlan }; };
  const strongPullback = run(c => { rt(c); c.ema20 = '100.2'; c.wickSupports = [{ level: 100.15, wicks: 4 }, { level: 100.25, wicks: 4 }, { level: 100.05, wicks: 3 }]; });
  return { chase: MAIN_STOP_CHASE, stopOnly: run(), ok: run(rt), below: run(c => { rt(c); c.price = '99.6'; }), h4Rev: run(c => { rt(c); c.h4Signal = 'bear'; }), strongPullback };
}, MK);
if (h1.chase !== false || h1.stopOnly.tag === 'h1break' || h1.stopOnly.mode === 'stop') throw new Error('追價停損單應停用：' + JSON.stringify(h1));
if (h1.strongPullback.tag !== 'h1retest') throw new Error('回踩候選佐證更強時仍應選 1H 突破回踩：' + JSON.stringify(h1.strongPullback));
if (h1.ok.tag !== 'h1retest' || h1.ok.mode !== 'limit' || Math.abs(h1.ok.entry - 99.8) > 1e-6 || h1.ok.risk < 1.2 || h1.ok.slTag !== 'h1retest' || h1.ok.tp1R !== mainExitPlanTp1 || h1.ok.frac !== mainExitPlanFrac) throw new Error('1H 突破回踩候選錯誤：' + JSON.stringify(h1.ok));
if (h1.below.tag === 'h1retest' || h1.h4Rev.tag === 'h1retest') throw new Error('價格已跌回突破位下／4H 反向不應採 1H 突破回踩：' + JSON.stringify(h1));
console.log(`✓ 1H 突破回踩：追價停損單停用；限價 ${h1.ok.entry}（突破位）、止損距離 ${h1.ok.risk}（≥1×1H ATR 1.2、≥1%）、止盈一 ${h1.ok.tp1R}R、減倉 ${h1.ok.frac * 100}%；跌回突破位下→${h1.below.tag}、4H 反向→${h1.h4Rev.tag}`);

// ══ ⑥ 回測機率模型：順向特徵 p 較高；掃描時 p<56% → ×0.8 並記 btProb；Telegram 含預測勝率 ══
const bp = await p.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  _btcD1Dir = 'bull'; _rsRank = { 'PB/USDT': 80 }; _marketBreadth = 0.7;
  const good = mkCoin('PB/USDT', 74); good.h4Adx = 40; good.h1Rsi = 68; good.derivData.lsRatio = 1.5;
  const pg = btWinProb(good, true), pgS = btWinProb(good, false);
  _btcD1Dir = 'neutral'; _rsRank = { 'PB/USDT': 0 };
  const weak = mkCoin('PB/USDT', 74); weak.h4Adx = 21; weak.h1Rsi = 25; weak.atr = 0.8;
  const pw = btWinProb(weak, true);
  // 掃描：弱特徵 → 軟門 ×0.8、紀錄 btProb
  const now = Date.now();
  isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'x', label: 'x' });
  getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
  getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
  _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
  localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
  _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0;
  { const st = loadSettings(); st.mainMode = 'balanced'; saveSettings(st); }   // 平衡模式：不分層，才看得到軟門 ×0.8
  const btc = mkCoin('BTC/USDT', 62); btc.dailySignal = 'neutral'; const al = mkCoin('PB/USDT', 74); al.change24h = 4.5; al.h4Adx = 25; al.h1Rsi = 25; al.atr = 0.8;
  state.data = [btc, al]; for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
  updateMarketContext(state.data); _btcD1Dir = 'neutral'; _rsRank = { 'PB/USDT': 0 }; _marketBreadth = 0.5; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
  await recordSignalsFromScan(state.data);
  const t = loadTradeLog().find(x => x.symbol === 'PB/USDT' && x.status === 'pending');
  delete _tradeSetupCache['PB/USDT']; const su = computeSimpleSetup(al, true); su.conf = 70;
  const tg = buildTelegramText(al, 'long', { ...su }, _macroCache, '');
  const tgHasMode = String(tg).includes('平衡模式');
  { const st = loadSettings(); st.mainMode = 'high'; saveSettings(st); }
  return { pg: pg.p, pgS: pgS.p, pw: pw.p, built: !!t, softMult: t?.softMult, gates: (t?.softGates || []).map(g => g.reason || g), btProb: t?.btProb, tg: String(tg).includes('回測模型預測勝率'), tgHasMode, planAfter: mainExitPlan().label };
}, MK);
if (!bp.tgHasMode || bp.planAfter !== '高勝率') throw new Error('模式切換未反映：' + JSON.stringify({ tgHasMode: bp.tgHasMode, planAfter: bp.planAfter }));
if (!(bp.pg > 0.6) || !(bp.pgS < bp.pg) || !(bp.pw < 0.56 && bp.pw >= 0.5)) throw new Error('機率模型數值不合預期：' + JSON.stringify(bp));
if (!bp.built || bp.softMult !== 0.8 || !bp.gates.some(g => g.includes('回測模型預測勝率')) || !(bp.btProb >= 0.5 && bp.btProb < 0.56)) throw new Error('弱特徵應 ×0.8 並記 btProb：' + JSON.stringify(bp));
console.log(`✓ 機率模型：順向強特徵 p=${bp.pg}（反向 ${bp.pgS}）、弱特徵 p=${bp.pw} → 建單 ×${bp.softMult}、紀錄 btProb=${bp.btProb}；Telegram 含預測勝率：${bp.tg}`);

// ══ ⑦ 高勝率模式分層：p<65% 且 RSI 未過熱 → 不建；p<65% 但 RSI 順向過熱 → 建；p≥65% → 建 ══
const tier = await p.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const run = async ({ h1Rsi, atr = 1.6, btcD = 'bull', rs = 70 }) => {
    const now = Date.now();
    isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'x', label: 'x' });
    getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
    getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
    _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
    localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
    _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0; _btCalibCache = null;
    const btc = mkCoin('BTC/USDT', 62); btc.dailySignal = btcD; const al = mkCoin('TR/USDT', 74); al.change24h = 4.5; al.h4Adx = 25; al.h1Rsi = h1Rsi; al.atr = atr;
    state.data = [btc, al]; for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
    updateMarketContext(state.data); _btcD1Dir = btcD; _rsRank = { 'TR/USDT': rs }; _marketBreadth = 0.5; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
    delete _tradeSetupCache['TR/USDT']; const pr = computeSimpleSetup(_coinForMain(al), true).btProb;
    await recordSignalsFromScan(state.data);
    const f = JSON.parse(localStorage.getItem('csp_scan_funnel') || '{}'); const t = loadTradeLog().find(x => x.symbol === 'TR/USDT' && x.status === 'pending');
    return { p: pr, built: !!t, keys: Object.keys(f.rejects || {}).filter(k => k.includes('高勝率模式')) };
  };
  return { weak: await run({ h1Rsi: 50, atr: 0.8, btcD: 'neutral', rs: 0 }), hot: await run({ h1Rsi: 70, atr: 0.8, btcD: 'neutral', rs: 0 }), strong: await run({ h1Rsi: 60, atr: 1.6, btcD: 'bull', rs: 80 }) };
}, MK);
if (tier.weak.built || tier.weak.p >= 0.65 || !tier.weak.keys.length) throw new Error('高勝率模式：弱 p 且未過熱應不建：' + JSON.stringify(tier.weak));
if (!tier.hot.built || tier.hot.p >= 0.65) throw new Error('高勝率模式：RSI 順向過熱應建單：' + JSON.stringify(tier.hot));
if (!tier.strong.built || tier.strong.p < 0.65) throw new Error('高勝率模式：p≥65% 應建單：' + JSON.stringify(tier.strong));
console.log(`✓ 高勝率分層：p=${tier.weak.p} 未過熱 → 不建（${tier.weak.keys[0]}）；p=${tier.hot.p} 但 RSI 70 → 建；p=${tier.strong.p} → 建`);

// ══ ⑧ 校準學習：已完結單預測 70% 但實倉只 40% → 偏移為負、預測值下修；<30 筆不校準 ══
const cal = await p.evaluate((mk) => {
  const mkCoin = (0, eval)('(' + mk + ')'); const now = Date.now();
  const mkT = (i, win) => ({ id: 'c' + i, symbol: 'CA/USDT', direction: 'long', status: 'closed', entry: 100, sl: 98, tp1: 101, tp2: 108, timestamp: now - 86400e3, exitTime: now - 3600e3, btProb: 0.7, pnlR: win ? 0.6 : -1, outcome: win ? 'tp1' : 'sl', conf: 70 });
  const seed = n => { localStorage.setItem(TRADE_LOG_KEY, JSON.stringify(Array.from({ length: n }, (_, i) => mkT(i, i % 5 < 2)))); _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _btCalibCache = null; };
  _btcD1Dir = 'bull'; _rsRank = { 'CB/USDT': 80 }; _marketBreadth = 0.6; const c = mkCoin('CB/USDT', 74); c.h4Adx = 40; c.h1Rsi = 68;
  seed(10); const small = btProbCalib(); const p0 = btWinProb(c, true);
  seed(50); const big = btProbCalib(); const p1 = btWinProb(c, true);
  const html = _btCalibPanel();   // 50 筆時面板應顯示偏移
  localStorage.setItem(TRADE_LOG_KEY, '[]'); _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _btCalibCache = null;
  return { smallN: small.n, smallOff: small.offset, p0: p0.p, bigN: big.n, bigOff: big.offset, realWr: big.realWr, meanP: big.meanP, p1: p1.p, raw: p1.raw, panel: html.includes('回測機率模型校準') && html.includes('偏移') };
}, MK);
if (cal.smallN !== 10 || cal.smallOff !== 0 || cal.p0 !== cal.raw) throw new Error('<30 筆不應校準：' + JSON.stringify(cal));
if (cal.bigN !== 50 || !(cal.bigOff < -0.3) || !(cal.p1 < cal.raw - 0.05) || cal.realWr !== 40 || !cal.panel) throw new Error('50 筆（實倉 40% vs 預測 70%）應下修：' + JSON.stringify(cal));
console.log(`✓ 校準學習：10 筆不校準（p=${cal.p0}）；50 筆預測 ${cal.meanP}% vs 實倉 ${cal.realWr}% → 偏移 ${cal.bigOff}，同一幣預測 ${cal.raw}→${cal.p1}；實驗室面板有校準區塊`);

// ══ ⑨ 移動止損「值得移」門檻：<0.1R 不動；0.1～0.25R 要隔 15 分鐘；≥0.25R 立刻；未平倉量異動不推播 ══
const mv = await p.evaluate(async () => {
  isSignalMaster = () => true; const sent = []; sendSLChangeNotification = (t, a, b2, why) => { sent.push(why); };
  { const st = loadSettings(); st.trailMode = 'r'; saveSettings(st); }
  const now = Date.now();
  const mk = (id, sym) => ({ id, symbol: sym, direction: 'long', status: 'open', entry: 100, baseSl: 98, sl: 98, tp1: 102, tp2: 108, timestamp: now - 3e5, entryTime: now - 3e5, telegramSent: true, conf: 70, entryMode: 'stop', tp1FracPlan: 0.5, tp1LockRPlan: 0.3, trailGiveRPlan: 0.5 });
  localStorage.setItem(TRADE_LOG_KEY, JSON.stringify([mk('a', 'MA/USDT'), mk('b', 'MB/USDT'), mk('c', 'MC/USDT')])); _tlogRaw = null; _tlogArr = null;
  const px = (a, b2, c) => [{ symbol: 'MA/USDT', price: String(a), score: 70, trend: '看漲' }, { symbol: 'MB/USDT', price: String(b2), score: 70, trend: '看漲' }, { symbol: 'MC/USDT', price: String(c), score: 70, trend: '看漲' }];
  updateOpenTrades(px(102.1, 102.1, 102.1));                      // 止盈一 → 鎖 +0.3R＝100.6（事件型，照移）
  updateOpenTrades(px(102.1, 102.1, 102.1));                      // 峰值 102.1 → R 追蹤 101.1（+0.5R，立刻移）
  const sl0 = loadTradeLog().map(t => t.sl);
  // a：峰值 102.2 → 101.2（+0.05R）→ 不動；b：峰值 102.5 → 101.5（+0.2R）但剛移過 → 不動；c：峰值 102.9 → 101.9（+0.4R）→ 立刻
  updateOpenTrades(px(102.2, 102.5, 102.9));
  const sl1 = loadTradeLog().map(t => t.sl);
  // b 距上次移動 16 分鐘 → +0.2R 可以移
  const log = loadTradeLog(); log[1].slMovedAt = Date.now() - 16 * 60e3; saveTradeLog(log);
  updateOpenTrades(px(102.2, 102.5, 102.9));
  const sl2 = loadTradeLog().map(t => t.sl);
  { const st = loadSettings(); st.trailMode = 'struct'; saveSettings(st); }
  return { sl0, sl1, sl2, oiTg: OI_WATCH_TELEGRAM, notes: sent.length };
});
const near = (a, b2) => Math.abs(a - b2) < 1e-6;
if (!near(mv.sl0[0], 101.1) || !near(mv.sl1[0], 101.1) || !near(mv.sl1[1], 101.1) || !near(mv.sl1[2], 101.9) || !near(mv.sl2[1], 101.5) || mv.oiTg !== false) throw new Error('移動止損門檻錯誤：' + JSON.stringify(mv));
console.log(`✓ 移動止損門檻：+0.05R 不動（${mv.sl1[0]}）、+0.2R 剛移過不動（${mv.sl1[1]}）→ 16 分鐘後移到 ${mv.sl2[1]}、+0.4R 立刻移到 ${mv.sl1[2]}；未平倉量異動不推播`);

await p.evaluate(() => { const s = loadSettings(); s.mainPriceSrc = 'okx'; s.mainMode = 'high'; s.trailMode = 'struct'; saveSettings(s); });
if (errs.length) throw new Error('頁面錯誤：' + errs.join(' | '));
console.log('ALL PASS t_bt');
await b.close();
