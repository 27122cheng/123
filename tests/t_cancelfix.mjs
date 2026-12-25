import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-14：一般單「過關發送後又馬上取消」兩個來源＋Pionex 價格偏差
   ① 基差：同時刻配對的 Pionex÷OKX 中位數；Pionex 報價不新鮮時不再用舊價算比值；監控缺報價時留在 Pionex 空間
   ② 軟門放行的單：單上記終審實際接受值，下一輪同樣分數不取消；再惡化 ≥3 分才取消
   ③ 確信度決定方向的單（評分 <50 仍做多）：建單當下的評分／趨勢不算反轉；比建單時再惡化才取消 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof _coinForMain === 'function' && typeof pionexBasis === 'function', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const MK = `(s, score) => ({
  symbol: s, price: '100', score, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
  ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, width: 7 },
  signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57,
  dayStruct: { dir: 'up', hh: true, hl: true, lastHigh: 110, lastLow: 94, r2: 0.7, pivots: 6 }, h4Struct: { dir: 'up', hh: true, hl: true, lastHigh: 108, lastLow: 96, r2: 0.6, pivots: 5 },
  struct15: { dir: 'up', pivots: 5 }, nakedK: { tags: ['多頭吞噬'], bullEngulf: true }, wickSupports: [{ level: 97.5, wicks: 3 }, { level: 96.8, wicks: 2 }], wickResistances: [{ level: 105.2, wicks: 4 }],
  // 2026-12-14：追價停損單停用，一般單 1H 突破改回踩限價 → 夾具帶 h1Rt（突破位 98.6、未回踩、12 小時內有效）
  h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: Date.now() + 8 * 3600e3 }, h1Atr: 0.9,
  derivData: { fundingRate: -0.0003, takerBuySell: 1.12, topLongRatio: 0.58, openInterest: 5e7 } })`;

// ① 基差
const r1 = await p.evaluate((mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const s = loadSettings(); s.mainPriceSrc = 'pionex_perp'; saveSettings(s);
  for (const k of Object.keys(_pxBasis.perp)) delete _pxBasis.perp[k];
  // 5 份同時刻快照：基差 1.002（第 3 份有時間差雜訊 1.006）
  const rs = [1.002, 1.0021, 1.006, 1.0019, 1.002]; const t0 = Date.now() - 5 * 60e3;
  rs.forEach((r, i) => { const t = t0 + i * 30e3; _okxPrices['PXUSDT'] = 100; _okxPricesAt = t; _pionexPx = { at: t, snapAt: t, prices: {}, perp: { 'PX/USDT': 100 * r } }; _pxBasisSample(); });
  const bs = pionexBasis('PX/USDT', 'perp');
  // 時間錯開超過 20 秒不配對
  const n0 = _pxBasis.perp['PX/USDT'].length; _okxPricesAt = Date.now() - 60e3; _pionexPx = { at: Date.now(), snapAt: Date.now(), prices: {}, perp: { 'PX/USDT': 103 } }; _pxBasisSample();
  const unpaired = _pxBasis.perp['PX/USDT'].length === n0;
  // Pionex 報價 4 分鐘前（行情已從 99 漲到 100）：舊版比值 0.99 整組偏 1%；新版用基差
  _pionexPx = { at: Date.now() - 4 * 60e3, snapAt: Date.now() - 4 * 60e3, prices: {}, perp: { 'PX/USDT': 99 } };
  const c = _coinForMain(mkCoin('PX/USDT', 74));
  const monPx = _mainPx('PX/USDT', 100, { priceSrc: 'pionex_perp' });
  // 這輪完全沒有 Pionex 報價：監控仍在 Pionex 空間
  _pionexPx = { at: 0, prices: {}, perp: {} };
  const monNone = _mainPx('PX/USDT', 100, { priceSrc: 'pionex_perp' });
  // 沒有基差樣本、報價又舊 → 不換算（退回 OKX 並寫原因），不用舊價亂乘
  _pionexPx = { at: Date.now() - 4 * 60e3, snapAt: Date.now() - 4 * 60e3, prices: {}, perp: { 'NB/USDT': 99 } };
  const nb = _coinForMain(mkCoin('NB/USDT', 74));
  // 新鮮報價：監控直接用 Pionex 現價
  _pionexPx = { at: Date.now(), snapAt: Date.now(), prices: {}, perp: { 'PX/USDT': 100.5 } };
  const monFresh = _mainPx('PX/USDT', 100, { priceSrc: 'pionex_perp' });
  s.mainPriceSrc = 'okx'; saveSettings(s);
  return { bs, unpaired, price: c.price, src: c._pxSrc, rSrc: c._pxRatioSrc, monPx, monNone, nbSrc: nb._pxSrc || null, nbPrice: nb.price, why: _pionexFallbackWhy['NB/USDT'], monFresh };
}, MK);
if (!r1.bs || Math.abs(r1.bs.r - 1.002) > 1e-6 || r1.bs.n !== 5 || !r1.unpaired || r1.price !== '100.2' || r1.src !== 'pionex_perp' || !/基差/.test(r1.rSrc)
  || Math.abs(r1.monPx - 100.2) > 1e-9 || Math.abs(r1.monNone - 100.2) > 1e-9 || r1.nbSrc || r1.nbPrice !== '100' || !/不換算/.test(r1.why) || r1.monFresh !== 100.5) throw new Error('① 基差錯誤：' + JSON.stringify(r1));
console.log(`✓ ① 基差中位數 ${r1.bs.r}（${r1.bs.n} 樣本，濾掉 1.006 雜訊）；Pionex 報價 4 分鐘前 → 用基差 → 進場空間 ${r1.price}（舊版會用 0.99 整組偏 1%）；缺報價監控 ${r1.monNone}；無樣本＋舊報價不換算；新鮮報價直接用 ${r1.monFresh}`);

// ② 軟門放行 → 下一輪同分不取消；惡化 ≥3 分才取消
const r2 = await p.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const now = Date.now();
  isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'london', label: '倫敦盤' });
  getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
  getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
  _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
  let cancels = []; sendCancelTelegramNotification = (t, why) => { cancels.push(why); };
  const origSq = computeSqMonitorScore;
  window._sqStub = null; computeSqMonitorScore = (...a) => { const o = origSq(...a); if (window._sqStub != null) o.sq = window._sqStub; o.learn = { penalty: 0 }; return o; };
  window._rpStub = 0; calcRiskPenalty = () => window._rpStub;
  const reset = () => { localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
    _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0; };
  const run = async () => {
    state.data = [mkCoin('BTC/USDT', 62), mkCoin('PX/USDT', 74)]; state.data[1].change24h = 4.5;
    for (const c of state.data) _scanFetchCache[c.symbol] = { ts: Date.now(), deriv: c.derivData, whale: null };
    updateMarketContext(state.data); _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
    await recordSignalsFromScan(state.data);
    return loadTradeLog().find(x => x.symbol === 'PX/USDT');
  };
  const out = {};
  // 風控分軟門：風險扣 40 → 風控分 60 < 65（縮倉放行）
  reset(); window._sqStub = 14; window._rpStub = 40; cancels = [];
  let t = await run();
  out.conf = { built: !!t, confGate: t?.confGate, nominal: t?.gateNominal, soft: (t?.softGates || []).filter(x => /風控分/.test(x)).length };
  t = await run(); out.conf.sameRound = t?.status;
  window._rpStub = 43; t = await run(); out.conf.worse = t?.status; out.conf.why = (t?.cancelReason || '').slice(0, 60);
  // SQ 軟門：終審 SQ 11 < 12（縮倉放行）
  reset(); window._sqStub = 11; window._rpStub = 0; cancels = [];
  t = await run();
  out.sq = { built: !!t, sqGate: t?.sqGate };
  t = await run(); out.sq.sameRound = t?.status;
  window._sqStub = 3; t = await run(); out.sq.worse = t?.status;
  computeSqMonitorScore = origSq; window._sqStub = null;
  const f = JSON.parse(localStorage.getItem('csp_scan_funnel') || '{}'); out.rej = Object.keys(f.rejects || {}).slice(0, 5);
  return out;
}, MK);
if (!r2.conf.built || r2.conf.confGate !== 60 || r2.conf.nominal?.conf !== 65 || r2.conf.sameRound !== 'pending' || r2.conf.worse !== 'cancelled'
  || !r2.sq.built || r2.sq.sqGate !== 11 || r2.sq.sameRound !== 'pending' || r2.sq.worse !== 'cancelled') throw new Error('② 軟門放行後取消錯誤：' + JSON.stringify(r2));
console.log(`✓ ② 風控分 60（門檻 65，縮倉放行）→ 單上取消基準 ${r2.conf.confGate}，下一輪同分仍掛單、降到 57 才取消；SQ 11（門檻 12）→ 基準 ${r2.sq.sqGate}，同分不取消、降到 3（扣掉缺資料寬限仍不達標）才取消`);

// ③ 確信度方向：評分 46 做多，建單當下的讀數不算反轉
const r3 = await p.evaluate(() => {
  sendCancelTelegramNotification = () => {}; recordMissedSignal = () => {};
  const now = Date.now();
  const mk = (id, dirSource, score, trend) => ({ id, symbol: id + '/USDT', direction: 'long', status: 'pending', entry: 101, entryPrice: 100, sl: 98, tp1: 105, tp2: 107,
    timestamp: now - 60e3, telegramSent: true, conf: 70, tradeType: 'directional', refined: false, priceSrc: 'okx', entryMode: 'stop', dirSource, score, trend });
  localStorage.setItem(TRADE_LOG_KEY, JSON.stringify([mk('CV', 'conviction', 46, '看跌'), mk('SC', 'score', 58, '看漲')])); _tlogRaw = null; _tlogArr = null;
  const d = (cv, sc, tr) => [{ symbol: 'CV/USDT', price: '100', score: cv, trend: tr }, { symbol: 'SC/USDT', price: '100', score: sc, trend: '看跌' }];
  for (let i = 0; i < 3; i++) updateOpenTrades(d(46, 45, '看跌'));   // 確信度單：同建單時讀數 3 輪；一般單：評分跌破 50 且趨勢翻空
  const a = loadTradeLog(); const cv1 = a.find(t => t.id === 'CV').status, sc1 = a.find(t => t.id === 'SC').status;
  for (let i = 0; i < 2; i++) updateOpenTrades(d(40, 45, '看跌'));   // 確信度單：評分比建單時再弱 6 分（> 4）
  const cv2 = loadTradeLog().find(t => t.id === 'CV');
  return { cv1, sc1, cv2: cv2.status, why: cv2.cancelReason || '' };
});
if (r3.cv1 !== 'pending' || r3.sc1 !== 'cancelled' || r3.cv2 !== 'cancelled' || !/評分跌至 40/.test(r3.why)) throw new Error('③ 確信度方向錯誤：' + JSON.stringify(r3));
console.log('✓ ③ 確信度做多（建單評分 46、趨勢看跌）：同讀數 3 輪不取消；評分再弱到 40 才取消；一般單照舊（評分 <50＋趨勢翻空 2 輪取消）');

if (errs.length) throw new Error('頁面錯誤：' + errs.join(' | '));
console.log('ALL PASS t_cancelfix');
await b.close();
