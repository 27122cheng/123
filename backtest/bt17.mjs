// bt17（2026-12-17）：「還有沒有更好的方案」——進場門檻與出場參數一起搜（聯合網格），檢查線上組合是否已在前緣
// 用法：node backtest/bt17.mjs <dataDir>
// 網格：4H ADX × 高勝率門檻 p × 突破延伸 × 飛越門檻 × 止損 × 止盈一 × 減倉比例 × 尾倉目標（全部嚴格成交、建單時檢查飛越）
// 判讀：① 前後半段「期望、淨R 都更高且回撤都更低」完全勝過線上組合的有幾組、勝多少
//       ② 只用前半段挑最好的（淨R 最高且回撤不超過線上），看後半段是否仍勝過線上（樣本外）
//       ③ 前移驗證：前 1/3 挑 → 中 1/3 驗；前 2/3 挑 → 後 1/3 驗
const _l = console.log; console.log = () => {};
const M = await import('./bt15.mjs'); const { al } = await import('./bt9.mjs');
console.log = _l;
const { ALL, sim } = M;
const T = ALL.map(r => r.t).sort((a, b) => a - b); const t13 = T[T.length / 3 | 0], t23 = T[2 * T.length / 3 | 0], mid = T[T.length >> 1];
const LIVE = { adx: 25, p: 0.65, ext: 0.14, fly: 1, sl: 1.3, t1: 0.4, f1: 0.3, t3: 4 };
const pass = (r, c) => al(r) && r.c.adx4 >= c.adx && (r.p >= c.p || r.hot) && r.ext0 >= c.ext && r.dist <= 0.03 && r.wait <= 12 && r.pre < c.fly && r.ext0R < c.fly;
const cache = new Map();
const rOf = (r, c) => { const k = `${c.sl}|${c.t1}|${c.f1}|${c.t3}`; let m = cache.get(r); if (!m) cache.set(r, m = {}); if (m[k] == null) m[k] = sim(r.x.b, r.x.k, r.isLong, r.x.fill, r.x.A, { sl: c.sl, t1: c.t1, f1: c.f1, L1: 0, t3: c.t3, hold: 72 }); return m[k]; };
const st = (rows, c) => { let eq = 0, pk = 0, dd = 0, w = 0; for (const r of rows) { const v = rOf(r, c); eq += v; if (v > 0.001) w++; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } const n = rows.length; return { n, wr: n ? w / n * 100 : 0, exp: n ? eq / n : 0, net: eq, dd }; };
const ev = (c, lo = -Infinity, hi = Infinity) => st(ALL.filter(r => r.t >= lo && r.t < hi && pass(r, c)), c);
const grid = [];
for (const adx of [20, 22, 25, 28, 30]) for (const p of [0.6, 0.65, 0.7]) for (const ext of [0.1, 0.14, 0.2]) for (const fly of [0.75, 1, 1.5])
  for (const sl of [1.0, 1.3, 1.6]) for (const t1 of [0.3, 0.4, 0.6]) for (const f1 of [0.3, 0.5]) for (const t3 of [3, 4, 6]) grid.push({ adx, p, ext, fly, sl, t1, f1, t3 });
const tag = c => `ADX≥${c.adx} p≥${c.p} 延伸≥${c.ext} 飛越${c.fly}R｜止損${c.sl}ATR 一${c.t1}R出${c.f1 * 100}% 尾${c.t3}R`;
const fx = v => (v >= 0 ? '+' : '') + v.toFixed(3);
const f = s => `${s.n} 筆 勝${s.wr.toFixed(1)}% ${fx(s.exp)}R 淨${s.net.toFixed(1)} 回撤${s.dd.toFixed(1)}`;
const res = grid.map(c => ({ c, a: ev(c, -Infinity, mid), b: ev(c, mid), all: ev(c) }));
const cur = res.find(z => Object.keys(LIVE).every(k => z.c[k] === LIVE[k]));
console.log(`網格 ${grid.length} 組，前後半分界 ${new Date(mid).toISOString().slice(0, 10)}`);
console.log(`【線上】${tag(cur.c)}\n　全部 ${f(cur.all)}｜前半 ${f(cur.a)}｜後半 ${f(cur.b)}`);
const pct = (x, arr) => (arr.filter(v => v <= x).length / arr.length * 100).toFixed(0);
console.log(`線上組合在網格中的百分位（全期淨R／期望／回撤越低越好）：淨R 第 ${pct(cur.all.net, res.map(z => z.all.net))}、期望 第 ${pct(cur.all.exp, res.map(z => z.all.exp))}、回撤 低於 ${(res.filter(z => z.all.dd > cur.all.dd).length / res.length * 100).toFixed(0)}% 的組合`);

const dom = (z, c) => z.exp > c.exp && z.net > c.net && z.dd < c.dd;
const both = res.filter(z => z !== cur && dom(z.a, cur.a) && dom(z.b, cur.b));
console.log(`\n① 前後半段「期望、淨R 更高且回撤更低」完全勝過線上：${both.length} 組（依兩半段淨R 最小增幅排序，前 8）`);
both.map(z => ({ z, g: Math.min(z.a.net - cur.a.net, z.b.net - cur.b.net) })).sort((x, y) => y.g - x.g).slice(0, 8)
  .forEach(({ z, g }) => console.log(`　${tag(z.c)}\n　　全部 ${f(z.all)}｜前半 ${f(z.a)}｜後半 ${f(z.b)}｜兩半段淨R 至少多 ${g.toFixed(1)}`));

console.log('\n② 只用前半段挑（回撤 ≤ 線上前半，淨R 最高前 5）→ 後半段樣本外');
res.filter(z => z.a.dd <= cur.a.dd).sort((x, y) => y.a.net - x.a.net).slice(0, 5)
  .forEach(z => console.log(`　${tag(z.c)}\n　　前半 ${f(z.a)} → 後半 ${f(z.b)}（線上後半 ${fx(cur.b.exp)}R 淨${cur.b.net.toFixed(1)} 回撤${cur.b.dd.toFixed(1)}）`));

console.log('\n③ 前移驗證：挑選段只看淨R（回撤 ≤ 線上同段），驗證段比較');
for (const [lab, a0, a1, b0, b1] of [['前 1/3 挑 → 中 1/3 驗', -Infinity, t13, t13, t23], ['前 2/3 挑 → 後 1/3 驗', -Infinity, t23, t23, Infinity]]) {
  const curA = ev(cur.c, a0, a1), curB = ev(cur.c, b0, b1);
  const pick = grid.map(c => ({ c, a: ev(c, a0, a1) })).filter(z => z.a.dd <= curA.dd).sort((x, y) => y.a.net - x.a.net)[0];
  const pb = ev(pick.c, b0, b1);
  console.log(`　${lab}：挑到 ${tag(pick.c)}\n　　驗證段 挑選 ${f(pb)}｜線上 ${f(curB)}`); }

// ④ 換一個進場模型能不能更好：順勢回踩 1H EMA20 限價（bt9 ③），同樣的新出場、嚴格成交、同樣的硬門（順 BTC 日線＋4H ADX≥25＋高勝率門檻）
{ const { D, atr, ema, ctxFor, TFMS, okSym } = await import('./btlib.mjs'); const { probOf } = await import('./bt9.mjs');
  const out = [];
  for (const sym of Object.keys(D['1H']).filter(okSym)) {
    const b = D['1H'][sym], A = atr(b), e20 = ema(b.map(x => x[4]), 20), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 12) continue; if (isLong ? !(c.h4Up && c.h1Up) : !(c.h4Dn && c.h1Dn)) continue;
        const lim = e20[i]; const dist = (b[i][4] - lim) / A[i]; if (isLong ? !(dist > 0.3 && dist < 2.5) : !(dist < -0.3 && dist > -2.5)) continue;
        last[key] = i; let k = -1;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + 6); j++) if (isLong ? b[j][3] <= lim : b[j][2] >= lim) { k = j; break; }
        if (k < 0) continue; const fill = isLong ? Math.min(lim, b[k][1]) : Math.max(lim, b[k][1]);
        const r = { sym, isLong, c, t: b[k][0], r: sim(b, k, isLong, fill, A[i]) }; r.p = probOf(r); r.hot = isLong ? c.h1Rsi >= 65 : c.h1Rsi <= 35; out.push(r);
      } } }
  const g = out.filter(r => al(r) && r.c.adx4 >= 25 && (r.p >= 0.65 || r.hot)).sort((a, b) => a.t - b.t);
  const s2 = a => { let eq = 0, pk = 0, dd = 0; for (const x of a) { eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } return { n: a.length, wr: a.filter(x => x.r > 0.001).length / a.length * 100, exp: eq / a.length, net: eq, dd }; };
  console.log('\n④ 另一個進場模型：順勢回踩 1H EMA20（新出場、嚴格成交、同硬門）');
  console.log(`　全部 ${f(s2(g))}｜前半 ${f(s2(g.filter(r => r.t < mid)))}｜後半 ${f(s2(g.filter(r => r.t >= mid)))}`);
  // 與線上回踩合併（同幣同向 12 小時內只算先到的一筆）
  const liveRows = ALL.filter(r => pass(r, LIVE)).map(r => ({ ...r, r: rOf(r, LIVE), src: 'rt' }));
  const merged = [...liveRows, ...g.map(r => ({ ...r, src: 'ema' }))].sort((a, b) => a.t - b.t); const seen = {}; const m2 = [];
  for (const r of merged) { const k = r.sym + r.isLong; if (seen[k] && r.t - seen[k] < 12 * 3600e3) continue; seen[k] = r.t; m2.push(r); }
  console.log(`　與線上合併：全部 ${f(s2(m2))}｜前半 ${f(s2(m2.filter(r => r.t < mid)))}｜後半 ${f(s2(m2.filter(r => r.t >= mid)))}（線上單獨 ${f(cur.all)}）`); }
