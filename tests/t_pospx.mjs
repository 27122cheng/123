import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-16：持倉頁現價（使用者：持倉頁面的價格與實際幣價不同）
   ① Pionex 合約單：現價＝90 秒內的 Pionex 合約報價（不是 OKX 掃描價），標示「Pionex 合約」
   ② Pionex 報價不新鮮：OKX 現價 × 基差
   ③ OKX 單：現價＝OKX 掃描價
   ④ 幣種不在本輪掃描清單：用 5 分鐘內的 OKX 全市場報價（舊版空白）
   ⑤ 持倉頁實際畫出的現價＝Pionex 報價、未實現 R 以 Pionex 價計 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof tradeLivePx === 'function' && typeof renderPositionsPage === 'function', { timeout: 15000 });
const r = await p.evaluate(() => {
  const now = Date.now(); const out = {};
  state.data = [{ symbol: 'PX/USDT', price: 100, score: 70, trend: '看漲' }, { symbol: 'OK/USDT', price: 20, score: 70, trend: '看漲' }];
  for (const k of Object.keys(_pxBasis.perp)) delete _pxBasis.perp[k];
  _pionexPx = { at: now, snapAt: now - 5e3, prices: {}, perp: { 'PX/USDT': 101.5 } };
  const tP = { symbol: 'PX/USDT', priceSrc: 'pionex_perp', direction: 'long', entry: 101, sl: 99.99, tp1: 102.01, tp2: 105, status: 'open' };
  out.a = tradeLivePx(tP);
  // ② 不新鮮 → 基差（先灌 3 個基差樣本 1.01）
  for (let i = 0; i < 3; i++) { const t = now - (i + 1) * 60e3; _pxBasis.perp['PX/USDT'] = (_pxBasis.perp['PX/USDT'] || []).concat([{ r: 1.01, t }]); }
  _pionexPx.snapAt = now - 200e3;
  out.b = tradeLivePx(tP);
  _pionexPx.snapAt = now - 5e3;
  out.c = tradeLivePx({ symbol: 'OK/USDT', priceSrc: 'okx' });
  _okxPrices['GONEUSDT'] = 3.21; _okxPricesAt = now - 30e3;
  out.d = tradeLivePx({ symbol: 'GONE/USDT' });
  // ⑤ 實際渲染
  saveTradeLog([{ id: 'pp1', timestamp: now - 3600e3, entryTime: now - 3000e3, score: 74, trend: '看漲', ...tP }]);
  state.currentPage = 'positions';
  try { renderPositionsPage(); } catch (e) { out.err = e.message; }
  const html = (document.getElementById('positions-content') || document.body).innerHTML;
  out.has1015 = html.includes('101.5000'); out.hasLbl = html.includes('Pionex 合約');
  const card = document.querySelector('.pos-card[data-symbol="PX/USDT"]'); out.unreal = card && card.getAttribute('data-unreal');
  return out;
});
const ok = [
  ['① Pionex 合約單現價＝Pionex 報價', r.a.px === 101.5 && r.a.src === 'Pionex 合約'],
  ['② 報價不新鮮 → OKX×基差', Math.abs(r.b.px - 101) < 1e-9 && /基差/.test(r.b.src)],
  ['③ OKX 單現價＝OKX 掃描價', r.c.px === 20 && r.c.src === 'OKX'],
  ['④ 不在掃描清單 → OKX 全市場報價', r.d.px === 3.21],
  ['⑤ 持倉頁畫出 Pionex 現價與標示', !r.err && r.has1015 && r.hasLbl],
  ['⑤ 未實現 R 以 Pionex 價計（(101.5−101)/1.01≈0.495）', Math.abs(parseFloat(r.unreal) - 0.495) < 0.01],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
