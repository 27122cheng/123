import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-15：籌碼面改「相對全市場」＋大戶持倉比
   ① 人數比相對值：本幣 ÷ 本輪全部幣中位數；>1.15／<0.87 分桶；少於 8 個幣不算
   ② 回測機率模型 ls 因子：與市場一樣的人數比 → 0（舊式做多 +、做空 −）；比市場更偏多 → 做多 +、做空 −
   ③ 移除「多空人數比反向 ×0.7」軟門
   ④ 實驗層特徵：ls 只看相對值（沒有 entryLsRel 不產生）；資金費率三桶（擁擠／付費／收費）
   ⑤ 訂單流快照記大戶持倉比（相對全市場）
   ⑥ OKX 備援抓大戶持倉多空比 → topLongRatio，15 分鐘快取 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof lsRelOf === 'function' && typeof btWinProb === 'function' && typeof _okxDerivativesData === 'function', { timeout: 15000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const r = await p.evaluate(async () => {
  const mk = (s, ls, top) => ({ symbol: s + '/USDT', price: '100', atr: 1.5, h4Adx: 25, h1Rsi: 55, derivData: { lsRatio: ls, topLSRatio: top } });
  const list = [mk('A', 2.0, 1.0), mk('B', 2.2, 1.1), mk('C', 2.4, 0.9), mk('D', 2.5, 1.0), mk('E', 2.6, 1.0), mk('F', 2.8, 1.2), mk('G', 3.0, 0.8), mk('H', 3.5, 1.5), mk('I', 1.8, 1.0)];
  state.data = list;
  const med = lsMarketMedian(list);
  const relH = lsRelOf(list[7], list), relD = lsRelOf(list[3], list);
  const few = lsMarketMedian(list.slice(0, 5));
  const al = [lsRelAlign(1.3, 'long'), lsRelAlign(1.3, 'short'), lsRelAlign(0.8, 'long'), lsRelAlign(0.8, 'short'), lsRelAlign(1.0, 'long'), lsRelAlign(null, 'long')];
  _btcD1Dir = 'neutral'; _rsRank = {}; _marketBreadth = 0.5;
  const pD = { L: btWinProb(list[3], true).f.ls, S: btWinProb(list[3], false).f.ls };
  const pH = { L: btWinProb(list[7], true).f.ls, S: btWinProb(list[7], false).f.ls };
  const softGone = !/_soft\(`多空人數比反向/.test(String(recordSignalsFromScan));
  const keys = t => expFeatures({ direction: 'long', entryMode: 'limit', ...t }, 'main').map(f => f.k).filter(k => k.startsWith('chips:'));
  const kRel = keys({ entryLs: 2.5, entryLsRel: 1.3 }), kAbs = keys({ entryLs: 0.8 });
  const fr = (dir, v) => expFeatures({ direction: dir, entryMode: 'limit', entryFr: v }, 'main').map(f => f.k).find(k => k.startsWith('chips:fr:'));
  const frs = [fr('long', 0.0003), fr('long', 0.00005), fr('long', -0.0001), fr('short', 0.0001), fr('short', -0.0003)];
  const flow = flowSnapshot(list[7], true), flowS = flowSnapshot(list[7], false);
  // ⑥ OKX 備援：攔 okxApiFetch
  const calls = []; const of = okxApiFetch;
  okxApiFetch = async (path, params) => { calls.push(path); const d = {
    'public/funding-rate': [{ fundingRate: '0.0001' }], 'public/open-interest': [{ oiCcy: '1000' }],
    'rubik/stat/contracts/long-short-account-ratio': [['1', '2.5']], 'rubik/stat/taker-volume': [['1', '10', '12']],
    'rubik/stat/contracts/long-short-position-ratio-contract-top-trader': [['1', '1.5']] }[path]; return { json: { data: d || [] } }; };
  for (const k of Object.keys(_okxTopCache)) delete _okxTopCache[k];
  const okx1 = await _okxDerivativesData('ZZ/USDT'); const okx2 = await _okxDerivativesData('ZZ/USDT');
  okxApiFetch = of;
  const topCalls = calls.filter(c => c.includes('top-trader')).length;
  return { med, relH, relD, few, al, pD, pH, softGone, kRel, kAbs, frs, flow, flowS, okx1, topCalls };
});
const close = (a, b) => Math.abs(a - b) < 1e-3;
const ok = [
  ['① 中位數 2.5、相對值、少於 8 幣不算', close(r.med, 2.5) && close(r.relH, 1.4) && close(r.relD, 1) && r.few === null],
  ['① 分桶：>1.15 做多 aligned／做空 against、<0.87 鏡像、相近 neutral、缺值 null', JSON.stringify(r.al) === JSON.stringify(['aligned', 'against', 'against', 'aligned', 'neutral', null])],
  ['② 與市場一樣的人數比 → ls 因子 0（多空都不偏）', r.pD.L === 0 && r.pD.S === 0],
  ['② 比市場偏多 → 做多 +、做空 −', r.pH.L > 0.5 && r.pH.S < -0.5],
  ['③ 多空人數比反向軟門已移除', r.softGone],
  ['④ 實驗特徵只用相對值', r.kRel.includes('chips:ls:aligned') && !r.kAbs.some(k => k.startsWith('chips:ls:'))],
  ['④ 資金費率三桶', JSON.stringify(r.frs) === JSON.stringify(['chips:fr:crowded', 'chips:fr:pay', 'chips:fr:recv', 'chips:fr:recv', 'chips:fr:crowded'])],
  ['⑤ 訂單流記大戶持倉比（相對值 1.5，做多同向／做空逆向）', r.flow && r.flow.top === 'aligned' && close(r.flow.topRel, 1.5) && r.flowS.top === 'against'],
  ['⑥ OKX 備援有大戶持倉比，15 分鐘內不重抓', r.okx1 && close(r.okx1.topLongRatio, 0.6) && close(r.okx1.topLSRatio, 1.5) && r.topCalls === 1],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
