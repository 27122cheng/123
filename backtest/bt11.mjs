// bt11（2026-12-16）：OKX 前 5% 大戶「持倉」多空比對「1H 突破回踩」（線上一般單模型，誠實成交）有沒有預測力
// 用法：node backtest/bt11.mjs <dataDir>
// 資料：chips.json 的 topPos（1H，約 33 天，12/15 起每 3 天自動累積）；散戶人數比 lsRatio 一起拿來對照
// 防偷看：與 bt10 相同，取「成交棒開盤前 1 小時」以前、且該小時已收完的最後一筆（ts + 1h ≤ 成交 − 1h）
// 大戶比結構上偏空（94% 的時間 <1），所以一律用「相對全市場中位數」判斷偏向，與線上 derivRelOf/lsRelAlign 一致
process.env.BT9_LIB = '1';
const { genRetest, line, head, probOf, al, EX } = await import('./bt9.mjs');
const { CH, mkIdx } = await import('./btlib.mjs');

const rows = genRetest({ off: 0, maxDist: 0.03, fly: true, ex: { ...EX, tp2: 4.0 } });
const H = 3600e3;
const syms = Object.keys(CH).filter(s => (CH[s].topPos || []).length);
const Q = {};
for (const s of syms) Q[s] = { t: mkIdx(CH[s].topPos.map(x => x[0])), l: mkIdx(CH[s].lsRatio.map(x => x[0])) };
const valAt = (arr, idx, t, back = 0) => { const i = idx(t, H); if (i < back || t - arr[i][0] >= 3 * H) return null; return arr[i - back][1]; };
const topAt = (s, t, back = 0) => Q[s] ? valAt(CH[s].topPos, Q[s].t, t, back) : null;
const lsAt = (s, t) => Q[s] && CH[s].lsRatio.length ? valAt(CH[s].lsRatio, Q[s].l, t) : null;
const med = v => { const a = v.filter(x => x > 0).sort((x, y) => x - y); return a.length >= 8 ? a[a.length >> 1] : null; };
const _mc = {};
const medAt = (k, f, t) => { const key = k + t; if (!(key in _mc)) _mc[key] = med(syms.map(s => f(s, t))); return _mc[key]; };

const S = [];
for (const r of rows) {
  const t = r.t - H, top = topAt(r.sym, t), tm = medAt('t', topAt, t);
  if (!(top > 0 && tm > 0)) continue;
  const s = r.isLong ? 1 : -1;
  r.top = top; r.topRel = top / tm;
  r.topDir = s * Math.log(r.topRel);                       // >0＝大戶相對全市場偏向我方
  const t24 = topAt(r.sym, t, 24); r.topChgDir = t24 > 0 ? s * Math.log(top / t24) : null;   // 24h 大戶往我方加碼
  const ls = lsAt(r.sym, t), lm = medAt('l', lsAt, t);
  r.lsDir = ls > 0 && lm > 0 ? s * Math.log(ls / lm) : null;   // >0＝散戶相對偏向我方
  r.p = probOf(r); r.hot = r.isLong ? r.c.h1Rsi >= 65 : r.c.h1Rsi <= 35;
  S.push(r);
}
const gated = r => al(r) && r.c.adx4 >= 20 && (r.p >= 0.65 || r.hot);
const LO = Math.log(0.87), HI = Math.log(1.15);
const terc = (set, k) => { const v = set.map(r => r[k]).filter(x => x != null).sort((a, b) => a - b); return [v[v.length / 3 | 0], v[2 * v.length / 3 | 0]]; };

const t0 = Math.min(...S.map(r => r.t)), t1 = Math.max(...S.map(r => r.t));
console.log(`有大戶持倉資料的 1H 突破回踩：${S.length} 筆（${new Date(t0).toISOString().slice(0, 10)} ~ ${new Date(t1).toISOString().slice(0, 10)}），閘門後 ${S.filter(gated).length} 筆\n`);

const show = (set, title) => {
  console.log(`══ ${title} ══`); head();
  console.log(line(set, '全部'));
  console.log(line(set.filter(r => (r.isLong ? r.topRel > 1.15 : r.topRel < 0.87)), '大戶相對偏我方（線上門檻 ×1.15／×0.87）'));
  console.log(line(set.filter(r => r.isLong ? r.topRel < 0.87 : r.topRel > 1.15), '大戶相對偏對手（線上門檻）'));
  console.log(line(set.filter(r => r.topRel >= 0.87 && r.topRel <= 1.15), '大戶與市場相近（線上門檻）'));
  const [a, b] = terc(set, 'topDir');
  console.log(line(set.filter(r => r.topDir > b), `三分位｜大戶最偏我方（log>${b?.toFixed(3)}）`));
  console.log(line(set.filter(r => r.topDir >= a && r.topDir <= b), '三分位｜中間'));
  console.log(line(set.filter(r => r.topDir < a), `三分位｜大戶最偏對手（log<${a?.toFixed(3)}）`));
  const C = set.filter(r => r.topChgDir != null);
  console.log(line(C.filter(r => r.topChgDir > 0.02), '24h 大戶往我方加碼 >2%'));
  console.log(line(C.filter(r => Math.abs(r.topChgDir) <= 0.02), '24h 大戶變化 ±2%'));
  console.log(line(C.filter(r => r.topChgDir < -0.02), '24h 大戶往對手加碼 >2%'));
  const X = set.filter(r => r.lsDir != null);
  console.log(line(X.filter(r => r.topDir > 0 && r.lsDir < 0), '背離｜大戶偏我方、散戶偏對手（聰明錢同向）'));
  console.log(line(X.filter(r => r.topDir < 0 && r.lsDir > 0), '背離｜大戶偏對手、散戶偏我方（散戶接刀）'));
  console.log(line(X.filter(r => (r.topDir > 0) === (r.lsDir > 0)), '大戶與散戶同邊'));
  console.log('');
};
show(S, '1H 突破回踩（全部，有大戶資料）');
show(S.filter(gated), '1H 突破回踩（線上閘門後：順 BTC 日線＋ADX≥20＋高勝率門檻）');

// 多空分開（這段行情空單多，避免「偏我方」只是方向代理）
console.log('══ 大戶相對偏向 × 多空分開（全部）══'); head();
for (const side of [true, false]) {
  const n = side ? '多' : '空', X = S.filter(r => r.isLong === side);
  console.log(line(X, `${n} 全部`));
  console.log(line(X.filter(r => r.topDir > 0), `${n}｜大戶相對偏我方（log>0）`));
  console.log(line(X.filter(r => r.topDir <= 0), `${n}｜大戶相對偏對手（log≤0）`));
}
// 線上門檻觸發頻率：大戶比分布窄，×1.15／×0.87 可能很少觸發
{ const all = []; for (const s of syms) for (const [t] of CH[s].topPos) { const m = medAt('t', topAt, t + H); const v = topAt(s, t + H); if (m > 0 && v > 0) all.push(v / m); }
  all.sort((a, b) => a - b); const q = p => all[Math.floor(all.length * p)].toFixed(3);
  console.log(`\n══ 大戶比 ÷ 全市場中位數 的分布（${all.length} 小時）══`);
  console.log(`p5 ${q(0.05)}　p25 ${q(0.25)}　p50 ${q(0.5)}　p75 ${q(0.75)}　p95 ${q(0.95)}　>1.15：${(all.filter(x => x > 1.15).length / all.length * 100).toFixed(1)}%　<0.87：${(all.filter(x => x < 0.87).length / all.length * 100).toFixed(1)}%`); }
