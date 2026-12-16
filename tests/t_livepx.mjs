import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-16：即時幣價對齊（使用者：即時幣價有時不正確、一般單沒對齊 Pionex、快速單沒對齊 OKX）
   ① 幣安→OKX 對齊用基差中位數，不用「舊 OKX 價 ÷ 現在幣安收盤」
   ② 無基差且 OKX 報價不新鮮（>20 秒）→ 不對齊；新鮮 → 即時比值
   ③ stampLiveOkxPrices：新鮮 OKX 價蓋上 coin.price、保留 klinePrice；不新鮮不動；差 >3% 不動
   ④ fetchKlinesExec 退回幣安時也對齊到 OKX
   ⑤ 全市場報價走 priority：K 線隊列塞滿也照抓
   ⑥ _refreshLivePrices：等報價、蓋現價、記錄狀態；Pionex 模式 _coinForMain 以 OKX 即時價 × Pionex 基差換算 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof okxAlignK === 'function' && typeof stampLiveOkxPrices === 'function' && typeof _refreshLivePrices === 'function', { timeout: 15000 });
const r = await p.evaluate(async () => {
  const out = {};
  const now = Date.now();
  for (const k of Object.keys(_bnBasis)) delete _bnBasis[k];
  // ① 基差樣本 OKX÷幣安 = 1.002，之後 OKX 快取停在 2 分鐘前的 105（行情已走到幣安 100）
  _okxPrices['ZZUSDT'] = 100.2; _okxPricesAt = now - 5e3; _bnBasisSample({ ZZUSDT: 100 }, now - 4e3);
  _okxPrices['ZZUSDT'] = 105; _okxPricesAt = now - 120e3;
  const a1 = okxAlignK('ZZ/USDT', 100);
  out.k1 = a1 && a1.k; out.how1 = a1 && a1.how;
  const rows = [[0, '99', '101', '98', '100', '0', 0, '1000']];
  out.alignedClose = +_alignRowsToOkx('ZZUSDT', rows)[0][4];
  // ② 無基差
  _okxPrices['YYUSDT'] = 50.5; _okxPricesAt = now - 60e3;
  out.stale = okxAlignK('YYUSDT', 50);
  _okxPricesAt = Date.now() - 3e3;
  const a2 = okxAlignK('YYUSDT', 50); out.k2 = a2 && a2.k; out.how2 = a2 && a2.how;
  // ③ 蓋現價
  const data = [{ symbol: 'YY/USDT', price: 50 }, { symbol: 'XX/USDT', price: 10 }, { symbol: 'WW/USDT', price: 1 }];
  _okxPrices['XXUSDT'] = 10.9;   // 差 9% → 不動
  out.n3 = stampLiveOkxPrices(data); out.d3 = data.map(c => ({ p: c.price, k: c.klinePrice, live: c.pxLive }));
  _okxPricesAt = Date.now() - 60e3;
  const d4 = [{ symbol: 'YY/USDT', price: 50 }]; out.n4 = stampLiveOkxPrices(d4); out.p4 = d4[0].price;
  // ④ fetchKlinesExec 退回幣安
  const _fo = fetchOkxKlines, _fb = fetchKlines;
  fetchOkxKlines = async () => null; fetchKlines = async () => [[0, '99', '101', '98', '100', '0', 0, '1000']];
  _okxPrices['ZZUSDT'] = 100.2;
  const ek = await fetchKlinesExec('ZZUSDT', '5m', 7); out.execClose = ek && +ek[0][4];
  fetchOkxKlines = _fo; fetchKlines = _fb;
  // ⑤ priority：隊列塞滿 20 秒仍抓得到
  const _f = window.fetch;
  window.fetch = async (url) => {
    if (String(url).includes('market/tickers')) return new Response(JSON.stringify({ code: '0', data: [{ instId: 'YY-USDT-SWAP', last: '50.7', volCcy24h: '1' }, { instId: 'RT-USDT-SWAP', last: '100', volCcy24h: '1' }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (String(url).includes('/api/pionex')) return new Response(JSON.stringify({ ok: true, at: Date.now(), prices: {}, perp: { 'RT/USDT': 101 } }), { status: 200 });
    return _f(url);
  };
  _okxNextSlot = Date.now() + 20e3; _okxPricesAt = 0;
  await refreshOkxPrices(); out.prio = { at: Date.now() - _okxPricesAt < 5e3, px: _okxPrices['YYUSDT'] };
  // ⑥ _refreshLivePrices（Pionex 合約模式）
  const st = loadSettings(); st.mainPriceSrc = 'pionex_perp'; saveSettings(st);
  for (const k of Object.keys(_pxBasis.perp)) delete _pxBasis.perp[k];
  const d6 = [{ symbol: 'YY/USDT', price: 50 }, { symbol: 'RT/USDT', price: 99.5, atr: 1, ema20: 99 }];
  for (let i = 0; i < 3; i++) { _pionexPx.at = 0; await _refreshLivePrices(d6); }
  out.p6 = d6.map(c => c.price); out.stat6 = { ..._livePxStat };
  const cm = _coinForMain(d6[1]); out.cm = { price: +cm.price, ratio: cm._pxRatio, src: cm._pxRatioSrc };
  st.mainPriceSrc = 'okx'; saveSettings(st);
  window.fetch = _f; _okxNextSlot = 0;
  return out;
});
const ok = [
  ['① 對齊用基差 1.002（不是舊價 105÷100）', Math.abs(r.k1 - 1.002) < 1e-9 && r.how1 === 'basis' && Math.abs(r.alignedClose - 100.2) < 1e-6],
  ['② 無基差＋OKX 報價 60 秒前 → 不對齊', r.stale === null],
  ['② 無基差＋OKX 報價新鮮 → 即時比值', Math.abs(r.k2 - 1.01) < 1e-9 && r.how2 === 'live'],
  ['③ 新鮮 OKX 價蓋上現價、保留 K 線價；差 >3% 與無報價不動', r.n3 === 1 && r.d3[0].p === 50.5 && r.d3[0].k === 50 && r.d3[0].live === true && r.d3[1].p === 10 && r.d3[1].live === false && r.d3[2].p === 1],
  ['③ OKX 報價 60 秒前 → 不蓋', r.n4 === 0 && r.p4 === 50],
  ['④ fetchKlinesExec 退回幣安也對齊 OKX', Math.abs(r.execClose - 100.2) < 1e-6],
  ['⑤ 隊列塞滿仍抓到全市場報價', r.prio.at && r.prio.px === 50.7],
  ['⑥ 掃描後現價＝OKX 即時價', r.p6[0] === 50.7 && r.p6[1] === 100 && r.stat6.stamped === 2 && r.stat6.total === 2],
  ['⑥ Pionex 模式：OKX 即時價 × Pionex 基差', Math.abs(r.cm.price - 101) < 1e-6 && Math.abs(r.cm.ratio - 1.01) < 1e-9 && /基差/.test(r.cm.src)],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
