// bt14（2026-12-16）：一般單出場結構——找「勝率更高、且每筆期望與最大回撤都不比現行差」的出場
// 用法：node backtest/bt14.mjs <dataDir>
// 對象：線上實際會建的單（硬門＋高勝率門檻＋突破延伸 ≥0.14 ATR，bt12）
// 出場模擬（逐根、同根先算止損＝保守）：止損 → 止盈一（出 f1、止損鎖 L1）→ 止盈二（出 f2、鎖 L2）→ 尾倉止盈三或追蹤（回吐 G）→ 持有上限
// 成交棒的止盈只認收盤（BT14_LOOSE=1 可關閉，對照舊算法：舊 simulate 用成交棒高低點算止盈，止盈一越近偏差越大）
// 選法：只用前半段排名，後半段驗；並列出「前後半段都同時勝過現行（勝率、期望、回撤）」的組合
const _log = console.log; console.log = () => {};
const M = await import('./bt12.mjs');
console.log = _log;
const { FEE_RT } = await import('./btlib.mjs');
const S0 = M.gated.filter(r => r.f.ext >= M.EXT).sort((a, b) => a.t - b.t);
const mid = S0[S0.length >> 1].t;

const STRICT = process.env.BT14_LOOSE ? false : true;
function sim(x, o) {
  const b = x.b, isLong = x.isLong, d = isLong ? 1 : -1, e = x.fill;
  const risk = Math.max(o.sl * x.A, 0.01 * e); let sl = e - d * risk;
  const P = R => e + d * risk * R;
  let left = 1, r = 0, s1 = false, s2 = false, peak = e;
  const fee = FEE_RT * e / risk;
  for (let i = x.k; i < Math.min(b.length, x.k + o.hold); i++) {
    let h = b[i][2], l = b[i][3];
    if (isLong ? l <= sl : h >= sl) { r += left * d * (sl - e) / risk; return r - fee; }
    // 成交棒：限價是「價格回到限價」才成交，這根的高點（多）可能在成交之前——只認收盤已越過的止盈（收盤一定在成交之後）
    if (i === x.k && STRICT) { if (isLong) h = b[i][4]; else l = b[i][4]; }
    if (!s1 && (isLong ? h >= P(o.t1) : l <= P(o.t1))) { s1 = true; r += o.f1 * o.t1; left -= o.f1; sl = P(o.L1); if (left <= 1e-9) return r - fee; }
    if (s1 && !s2 && o.t2 && (isLong ? h >= P(o.t2) : l <= P(o.t2))) { s2 = true; r += o.f2 * o.t2; left -= o.f2; sl = P(o.L2); if (left <= 1e-9) return r - fee; }
    if (s1 && (isLong ? h >= P(o.t3) : l <= P(o.t3))) { r += left * o.t3; return r - fee; }
    if (s1 && o.G) { peak = isLong ? Math.max(peak, h) : Math.min(peak, l); const pr = d * (peak - e) / risk; const tr = P(Math.max(isLong ? (sl - e) / risk : (e - sl) / risk, pr - o.G)); if (isLong ? tr > sl : tr < sl) sl = tr; }
  }
  const c = b[Math.min(b.length - 1, x.k + o.hold - 1)][4]; r += left * d * (c - e) / risk; return r - fee;
}
const ev = (set, o) => { const rs = set.map(r => sim(r.x, o)); const n = rs.length; let eq = 0, pk = 0, dd = 0; for (const v of rs) { eq += v; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); }
  return { n, wr: rs.filter(v => v > 0.001).length / n * 100, exp: rs.reduce((a, v) => a + v, 0) / n, dd }; };
const A = S0.filter(r => r.t < mid), B = S0.filter(r => r.t >= mid);
const CUR = { sl: 1.0, t1: 1.0, f1: 0.5, L1: 0.3, t2: 0, f2: 0, L2: 0, t3: 4, G: 0, hold: 72 };
const grid = [];
for (const sl of [1.0, 1.3, 1.6]) for (const t1 of [0.4, 0.6, 0.8, 1.0]) for (const f1 of [0.3, 0.5, 0.7]) for (const L1 of [-0.5, 0, 0.1, 0.3]) {
  if (L1 >= t1) continue;
  for (const [t2, f2, L2] of [[0, 0, 0], [1.5, 0.25, 0.5], [2.0, 0.25, 1.0]]) { if (t2 && f1 + f2 >= 1) continue;
    for (const t3 of [3, 4, 6]) for (const G of [0, 1.0]) grid.push({ sl, t1, f1, L1, t2, f2, L2, t3, G, hold: 72 }); }
}
const tag = o => `止損${o.sl}ATR｜一 ${o.t1}R 出${o.f1 * 100}% 鎖${o.L1 >= 0 ? '+' : ''}${o.L1}R${o.t2 ? `｜二 ${o.t2}R 出${o.f2 * 100}% 鎖+${o.L2}R` : ''}｜尾 ${o.t3}R${o.G ? ` 追蹤回吐${o.G}R` : ''}`;
const res = grid.map(o => ({ o, a: ev(A, o), b: ev(B, o), all: ev(S0, o) }));
const cur = { o: CUR, a: ev(A, CUR), b: ev(B, CUR), all: ev(S0, CUR) };
const f = z => `勝 ${z.wr.toFixed(1)}% ${z.exp >= 0 ? '+' : ''}${z.exp.toFixed(3)}R 回撤 ${z.dd.toFixed(1)}`;
const pr = (z, l = '') => console.log(`${l}${tag(z.o)}\n　　前半 ${f(z.a)}｜後半 ${f(z.b)}｜全部 ${f(z.all)}`);
console.log(`對象：${S0.length} 筆（前半 ${A.length}／後半 ${B.length}，分界 ${new Date(mid).toISOString().slice(0, 10)}），網格 ${grid.length} 組\n`);
pr(cur, '【現行】');
const dom = (z, c) => z.wr > c.wr && z.exp >= c.exp && z.dd <= c.dd;
const both = res.filter(z => dom(z.a, cur.a) && dom(z.b, cur.b));
console.log(`\n══ 前後半段「勝率、期望、回撤」三項都不輸現行：${both.length} 組（依前半段勝率排序，前 10）══`);
both.sort((x, y) => y.a.wr - x.a.wr || y.a.exp - x.a.exp).slice(0, 10).forEach(z => pr(z));
// 只用前半段：在「期望 ≥ 現行、回撤 ≤ 現行」中挑勝率最高者，後半段驗
const pickA = res.filter(z => z.a.exp >= cur.a.exp && z.a.dd <= cur.a.dd).sort((x, y) => y.a.wr - x.a.wr).slice(0, 5);
console.log('\n══ 只用前半段挑（期望與回撤不輸現行、勝率最高前 5）→ 後半段驗 ══'); pickA.forEach(z => pr(z));
const pickE = res.filter(z => z.a.wr >= cur.a.wr + 8).sort((x, y) => y.a.exp - x.a.exp).slice(0, 5);
console.log('\n══ 只用前半段挑（勝率比現行高 ≥8 點中期望最高前 5）→ 後半段驗 ══'); pickE.forEach(z => pr(z));

// ── 舊算法偏差對照：現行出場在不同子集（嚴格 vs 舊）──
{ const sets = [['硬門後（不分層）', M.base], ['高勝率門檻後', M.gated], ['門檻後＋延伸 ≥0.14', M.gated.filter(r => r.f.ext >= M.EXT)], ['門檻後、延伸 <0.14（被擋）', M.gated.filter(r => r.f.ext < M.EXT)]];
  console.log('\n══ 現行出場：成交棒止盈只認收盤（嚴格）══');
  for (const [lab, s] of sets) { const ss = [...s].sort((a, b) => a.t - b.t); const m = ss[ss.length >> 1].t; console.log(`${lab}：${ss.length} 筆　全部 ${f(ev(ss, CUR))}｜前半 ${f(ev(ss.filter(r => r.t < m), CUR))}｜後半 ${f(ev(ss.filter(r => r.t >= m), CUR))}`); } }

// ── 新出場下的預測勝率校準先驗（硬門＋延伸 ≥0.14，各桶）──
{ const NEW = { sl: 1.3, t1: 0.4, f1: 0.3, L1: 0, t2: 0, f2: 0, L2: 0, t3: 4, G: 0, hold: 72 };
  const S = M.base.filter(r => r.f.ext >= M.EXT).sort((a, b) => a.t - b.t); const m = S[S.length >> 1].t;
  console.log(`\n══ 新出場（止損 1.3ATR、0.4R 出 30%、保本、4R）下的預測勝率校準（硬門＋延伸 ≥${M.EXT}，${S.length} 筆）══`);
  for (const [lab, lo, hi] of [['55～65%', 0.55, 0.65], ['≥65%', 0.65, 1.01]]) {
    const s = S.filter(r => r.p >= lo && r.p < hi); const mp = s.reduce((a, r) => a + r.p, 0) / s.length;
    console.log(`${lab} ${s.length} 筆　模型平均 ${(mp * 100).toFixed(1)}%　實際 ${f(ev(s, NEW))}｜前半 ${f(ev(s.filter(r => r.t < m), NEW))}｜後半 ${f(ev(s.filter(r => r.t >= m), NEW))}`); }
  console.log(`高勝率門檻後（${S0.length} 筆）：${f(ev(S0, NEW))}；被高勝率門檻擋的（${S.filter(r => !(r.p >= 0.65 || r.hot)).length} 筆）：${f(ev(S.filter(r => !(r.p >= 0.65 || r.hot)), NEW))}`);
  const blk = M.gated.filter(r => r.f.ext < M.EXT); console.log(`被突破力度門檻擋的（${blk.length} 筆）：${f(ev(blk, NEW))}`); }
