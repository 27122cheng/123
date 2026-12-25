// 2026-12-25 市場輪廓（Market Profile，backtest/bt18.mjs）：
//  ① computeMarketProfile 用合成 1H K 線：P／b／D 形、POC 遷移（持平／上移）、平頂／尾部、裸 POC、只用 refTs 前已收盤棒
//  ② 掃描建單：1H 突破回踩 + POC 持平 → 軟門 ×0.5、紀錄 mp；POC 上移 → 全額
//  ③ 實驗室特徵 mp:*、封存保留 mp、Telegram 一行摘要（持平附「倉位減半」）、詳情頁輪廓卡只讀快照
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof recordSignalsFromScan === 'function' && typeof computeMarketProfile === 'function', { timeout: 20000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日

const r1 = await p.evaluate(() => {
  const H = 3600e3, DAY = 86400e3, D0 = Math.floor(Date.now() / DAY) * DAY - 5 * DAY;   // 合成資料從 5 天前的 UTC 0 點開始
  // 一天 24 根：18 根黏在 center 附近（量集中＝POC），3 根到 hi、3 根到 lo；up/dn 控制區間不對稱（P／b 形）
  const day = (k, center, up, dn, opt = {}) => { const out = []; const t0 = D0 + k * DAY;
    for (let i = 0; i < 24; i++) { let h = center + 0.3, l = center - 0.3, v = 100;
      if (i >= 4 && i < 7) { h = center + up - (opt.poorHi ? 0 : (i - 4) * 0.4); l = center; v = 20; }
      if (i >= 10 && i < 13) { l = center - dn + (opt.tailLo && i > 10 ? 1.5 : (i - 10) * 0.05); h = center; v = 20; }
      out.push([t0 + i * H, String(center), String(h), String(l), String(center), String(v)]); }
    return out; };
  const mk = (c2, c1) => [...day(0, 100, 3, 3), ...day(1, 100, 3, 3), ...day(2, c2, 3, 3), ...day(3, c1, 1, 6, { poorHi: true, tailLo: true }),
    ...Array.from({ length: 30 }, (_, i) => [D0 + 4 * DAY + i * H, '101', '101.3', '100.7', '101', '50'])];
  const refTs = D0 + 4 * DAY + 5 * H;
  const flat = computeMarketProfile(mk(100, 100.2), 1, refTs, 101);
  const up = computeMarketProfile(mk(100, 102), 1, refTs, 103);
  const late = computeMarketProfile(mk(100, 100.2).map((k, i, a) => i === a.length - 1 ? k : k), 1, D0 + 4 * DAY + 2 * H, 101);   // 只用 refTs 前已收盤棒
  const relF = marketProfileRel(flat, true, 101), relU = marketProfileRel(up, true, 103), relUS = marketProfileRel(up, false, 103);
  return { flat, up, relF, relU, relUS, lateOk: !!late && late.refTs === D0 + 4 * DAY + 2 * H, nullShort: computeMarketProfile(mk(100, 100).slice(0, 20), 1, refTs, 100) };
});
const F = r1.flat, U = r1.up;
if (!F || F.p1.shape !== 'P') throw new Error('前一日 POC 在上方應為 P 形：' + JSON.stringify(F && F.p1));
if (r1.relF.mig !== 'flat' || Math.abs(F.migAtr) >= 0.5) throw new Error('POC 只差 0.2 應為持平：' + JSON.stringify(r1.relF));
if (r1.relU.mig !== 'with' || r1.relUS.mig !== 'against') throw new Error('POC 上移：做多順向、做空逆向：' + JSON.stringify([r1.relU, r1.relUS]));
if (F.p1.extHi !== 'poor' || F.p1.extLo !== 'tail') throw new Error('前日高應為平頂、低應有尾部：' + JSON.stringify(F.p1));
if (r1.relF.shapeAl !== 'with' || r1.relF.ext !== 'poor' || r1.relF.back !== 'tail') throw new Error('做多：P 形順向、順向極值平頂、逆向尾部：' + JSON.stringify(r1.relF));
if (!r1.lateOk || r1.nullShort !== null) throw new Error('refTs／資料不足處理錯');
if (!Array.isArray(F.naked)) throw new Error('裸 POC 應為陣列');
console.log(`✓ computeMarketProfile：前日 ${F.p1.shape} 形、POC 遷移 ${F.migAtr} ATR → 持平；上移 ${U.migAtr} ATR → 多順向／空逆向；前日高平頂、低有尾部；裸 POC ${F.naked.length} 個；資料不足回 null`);

// ② 掃描建單
const MK = `(s, score) => ({
  symbol: s, price: '100', score, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
  ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, width: 7 },
  signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57, h4Adx: 30,
  dayStruct: { dir: 'up', hh: true, hl: true, lastHigh: 110, lastLow: 94, r2: 0.7, pivots: 6 }, h4Struct: { dir: 'up', hh: true, hl: true, lastHigh: 108, lastLow: 96, r2: 0.6, pivots: 5 },
  struct15: { dir: 'up', pivots: 5 }, nakedK: { tags: ['多頭吞噬'], bullEngulf: true }, wickSupports: [97.5, 96.8], wickResistances: [105.2, 107.5],
  h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: Date.now() + 8 * 3600e3 }, h1Atr: 0.9,
  derivData: { fundingRate: -0.0003, takerBuySell: 1.12, topLongRatio: 0.58, openInterest: 5e7 } })`;
const r2 = await p.evaluate(async ({ mk, flat, up }) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const run = async (mp) => {
    const now = Date.now();
    isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'x', label: 'x' });
    getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
    getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
    _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
    localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
    _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0;
    const btc = mkCoin('BTC/USDT', 62); _btcD1Dir = 'bull';
    const al = mkCoin('MP/USDT', 74); al.change24h = 4.5; al.h1Rt.mp = mp; al.mprof = mp;
    state.data = [btc, al]; for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
    updateMarketContext(state.data); _rsRank = { 'MP/USDT': 70 }; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
    delete _tradeSetupCache['MP/USDT'];
    await recordSignalsFromScan(state.data);
    const t = loadTradeLog().find(x => x.symbol === 'MP/USDT' && x.status === 'pending');
    let tg = ''; try { tg = buildTelegramText(al, 'long', { ...computeSimpleSetup(_coinForMain(al), true), conf: 70 }, _macroCache, 'https://x/'); } catch (e) { tg = 'ERR ' + e.message; }
    const card = buildMarketProfileHtml(al);
    return { built: !!t, mult: t?.softMult, gates: t?.softGates || [], mp: t?.mp || null, feats: t ? expFeatures(t, 'main').map(f => f.k).filter(k => k.startsWith('mp:')) : [],
      slim: t ? !!(_learnSlim(t).mp) : false, tg: tg.split('\n').find(l => l.includes('市場輪廓')) || '', card: card.includes('市場輪廓') && card.includes('POC'), sizeWhy: t?.sizeWhy || '' };
  };
  return { flat: await run(flat), up: await run(up) };
}, { mk: MK, flat: F, up: U });
const fl = r2.flat, ok = r2.up;
if (!fl.built || fl.mult !== 0.5 || !fl.gates.some(g => g.includes('POC 持平')) || fl.mp?.mig !== 'flat') throw new Error('POC 持平應建單 ×0.5 並記錄：' + JSON.stringify(fl));
if (!ok.built || ok.mult !== 1 || ok.mp?.mig !== 'with') throw new Error('POC 上移應全額：' + JSON.stringify(ok));
if (!fl.feats.includes('mp:mig:flat') || !ok.feats.includes('mp:mig:with') || !fl.feats.some(k => k.startsWith('mp:shapeAl:'))) throw new Error('實驗室特徵缺：' + JSON.stringify([fl.feats, ok.feats]));
if (!fl.slim) throw new Error('封存應保留 mp');
if (!fl.tg.includes('POC 持平') || !fl.tg.includes('倉位減半') || !ok.tg.includes('順向遷移') || ok.tg.includes('倉位減半')) throw new Error('Telegram 摘要錯：' + JSON.stringify([fl.tg, ok.tg]));
if (!fl.card || !ok.card) throw new Error('詳情頁輪廓卡沒渲染');
console.log(`✓ 掃描建單：POC 持平 → ×${fl.mult}（${fl.gates.find(g => g.includes('POC')).split('（')[0]}）、POC 上移 → ×${ok.mult}；實驗室特徵 ${fl.feats.length} 個（${fl.feats.slice(0, 3).join('、')}…）；封存保留 mp`);
console.log(`✓ Telegram：「${fl.tg.trim()}」／「${ok.tg.trim()}」；詳情頁輪廓卡已渲染`);
if (errs.length) throw new Error('頁面錯誤：' + errs.join(' | '));
await b.close();
console.log('ALL PASS t_mprofile');
