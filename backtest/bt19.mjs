// bt19（2026-12-25）：一般單「使用條件」與組合層規則的回測驗證
// 用法：node backtest/bt19.mjs <dataDir>
// 對象：bt15 線上一般單（1H 突破回踩，ADX≥25、順 BTC 日線、高勝率門檻、延伸 ≥0.14、飛越 1R、嚴格成交、線上出場）
// ① 時段軟門（computeKillZone：low ×0.8）本身有沒有根據；與 POC 持平 ×0.5 疊加（0.4 < 軟門預算 0.5 → 不建）的實際效果
// ② 週末／平日
// ③ 組合層：同方向活躍上限（4／3）、同向最小間隔 20 分鐘、連虧熔斷（5 筆停 6h、8 筆停 24h）、單日虧損上限——逐項開關看淨 R／回撤
//    限制：回測只有「有成交」的單；線上未成交的掛單也會佔同方向名額（最多 12 小時），所以這裡的名額壓力偏低
const _l = console.log; console.log = () => {};
const M = await import('./bt15.mjs'); const { al } = await import('./bt9.mjs'); const B18 = await import('./bt18.mjs');
console.log = _l;
const { ALL, flyOk, mid } = M; const { FEE_RT } = await import('./btlib.mjs');
const H = 3600e3;
const live = r => al(r) && r.c.adx4 >= 25 && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03 && r.wait <= 12 && flyOk(r, 1, true);
// 與 bt15 sim 相同，另回傳出場時間
function simT(b, k, isLong, e, A, o = { sl: 1.3, t1: 0.4, f1: 0.3, L1: 0, t3: 4, hold: 72 }) {
  const d = isLong ? 1 : -1, risk = Math.max(o.sl * A, 0.01 * e); let sl = e - d * risk;
  const P = R => e + d * risk * R; let left = 1, r = 0, s1 = false; const fee = FEE_RT * e / risk;
  for (let i = k; i < Math.min(b.length, k + o.hold); i++) {
    let h = b[i][2], l = b[i][3];
    if (isLong ? l <= sl : h >= sl) return { r: r + left * d * (sl - e) / risk - fee, xt: b[i][0] + H };
    if (i === k) { if (isLong) h = b[i][4]; else l = b[i][4]; }
    if (!s1 && (isLong ? h >= P(o.t1) : l <= P(o.t1))) { s1 = true; r += o.f1 * o.t1; left -= o.f1; sl = P(o.L1); }
    if (s1 && (isLong ? h >= P(o.t3) : l <= P(o.t3))) return { r: r + left * o.t3 - fee, xt: b[i][0] + H };
  }
  const j = Math.min(b.length - 1, k + o.hold - 1); return { r: r + left * d * (b[j][4] - e) / risk - fee, xt: b[j][0] + H };
}
const kz = ts => { const t = new Date(ts).getUTCHours() + new Date(ts).getUTCMinutes() / 60;
  if (t >= 1 && t < 4) return 'medium'; if ((t >= 7 && t < 10) || (t >= 12 && t < 15)) return 'high'; return 'low'; };
const S = ALL.filter(live).map(r => { const x = simT(r.x.b, r.x.k, r.isLong, r.x.fill, r.x.A); const f = B18.feats(r);
  return { ...r, r: x.r, xt: x.xt, kz: kz(r.ts), flat: !!(f && f.pocMig === 'POC 持平'), wkend: [0, 6].includes(new Date(r.ts).getUTCDay()) }; }).sort((a, b) => a.ts - b.ts);
const T = S.map(r => r.ts), t13 = T[T.length / 3 | 0], t23 = T[2 * T.length / 3 | 0];
const fx = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(3) : '  -  ';
const st = a => { const n = a.length; let eq = 0, pk = 0, dd = 0, w = 0; for (const x of a) { eq += x.r; if (x.r > 0.001) w++; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } return { n, wr: n ? w / n * 100 : NaN, exp: n ? eq / n : NaN, net: eq, dd }; };
const f = s => `${String(s.n).padStart(4)} 筆 勝${(s.wr || 0).toFixed(0).padStart(3)}% ${fx(s.exp)}R 淨${s.net.toFixed(1)} 回撤${s.dd.toFixed(1)}`;
const thirds = a => [a.filter(r => r.ts < t13), a.filter(r => r.ts >= t13 && r.ts < t23), a.filter(r => r.ts >= t23)];
const L = (a, lab) => console.log(`${lab.padEnd(28)} ${f(st(a))}｜三段期望 ${thirds(a).map(x => fx(st(x).exp)).join(' / ')}`);
console.log(`線上一般單 ${S.length} 筆（${new Date(T[0]).toISOString().slice(0, 10)}～${new Date(T[T.length - 1]).toISOString().slice(0, 10)}），三等分 ${new Date(t13).toISOString().slice(0, 10)}／${new Date(t23).toISOString().slice(0, 10)}\n`);

console.log('══ ① 時段（以突破棒收盤＝建單時間判定，UTC）══');
for (const q of ['high', 'medium', 'low']) L(S.filter(r => r.kz === q), `時段品質 ${q}`);
{ const by = {}; for (const r of S) { const h = new Date(r.ts).getUTCHours(); const k = `${String(h - h % 4).padStart(2, '0')}–${String(h - h % 4 + 4).padStart(2, '0')}`; (by[k] = by[k] || []).push(r); }
  for (const k of Object.keys(by).sort()) L(by[k], `　UTC ${k}`); }
console.log('\n══ ② 週末／平日 ══');
L(S.filter(r => r.wkend), '週末（UTC 六日）'); L(S.filter(r => !r.wkend), '平日');

// ③ 倉位係數組合（以 R × 倉位計）
console.log('\n══ ③ 倉位規則組合（R × 倉位；係數 <0.5 → 不建，與線上軟門預算一致）══');
const W = (lab, w) => { let eq = 0, pk = 0, dd = 0, n = 0; const seg = [0, 0, 0];
  for (const r of S) { let m = w(r); if (m < 0.5 - 1e-9) m = 0; if (!m) continue; n++; eq += r.r * m; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); seg[r.ts < t13 ? 0 : r.ts < t23 ? 1 : 2] += r.r * m; }
  console.log(`${lab.padEnd(34)} ${String(n).padStart(4)} 筆 淨${eq.toFixed(1)} 回撤${dd.toFixed(1)} 淨/回撤 ${(eq / dd).toFixed(2)}｜三段淨 ${seg.map(x => x.toFixed(1)).join(' / ')}`); };
W('全額（無軟門）', () => 1);
W('只有 POC 持平 ×0.5', r => r.flat ? 0.5 : 1);
W('只有低品質時段 ×0.8', r => r.kz === 'low' ? 0.8 : 1);
W('線上現況：時段 ×0.8 × POC 持平 ×0.5', r => (r.kz === 'low' ? 0.8 : 1) * (r.flat ? 0.5 : 1));
W('時段 ×0.8，POC 持平 ×0.5 但下限 0.5', r => r.flat ? 0.5 : (r.kz === 'low' ? 0.8 : 1));

// ④ 組合層模擬：同向活躍上限、最小間隔、連虧熔斷、單日虧損上限
console.log('\n══ ④ 組合層規則（逐項開關；線上倉位係數＝POC 持平 ×0.5，時段軟門依 ① 結論另列）══');
function port({ maxActive = 4, gapMin = 20, streak = true, dayCap = null, w = r => (r.flat ? 0.5 : 1) } = {}) {
  const open = []; let eq = 0, pk = 0, dd = 0, n = 0, st5 = 0, pauseUntil = 0, skipped = 0; const lastDir = { 1: -Infinity, 0: -Infinity }; const day = {};
  const seg = [0, 0, 0]; const closed = [];
  const settle = now => { for (let i = open.length - 1; i >= 0; i--) if (open[i].xt <= now) { const o = open.splice(i, 1)[0]; closed.push(o); } closed.sort((a, b) => a.xt - b.xt);
    while (closed.length) { const o = closed.shift(); eq += o.pnl; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); const dk = new Date(o.xt).toISOString().slice(0, 10); day[dk] = (day[dk] || 0) + o.pnl;
      if (o.pnl < 0) { st5++; if (streak && st5 >= 8) pauseUntil = Math.max(pauseUntil, o.xt + 24 * H); else if (streak && st5 >= 5) pauseUntil = Math.max(pauseUntil, o.xt + 6 * H); } else if (o.pnl > 0.05) st5 = 0; } };
  for (const r of S) {
    settle(r.ts);
    let m = w(r); if (m < 0.5 - 1e-9) { skipped++; continue; }
    if (r.ts < pauseUntil) { skipped++; continue; }
    const key = +r.isLong; if ((r.ts - lastDir[key]) / 60000 < gapMin) { skipped++; continue; }
    if (open.filter(o => o.isLong === r.isLong).length >= maxActive) { skipped++; continue; }
    const dk = new Date(r.ts).toISOString().slice(0, 10); if (dayCap != null && (day[dk] || 0) <= -dayCap) { skipped++; continue; }
    lastDir[key] = r.ts; n++; open.push({ isLong: r.isLong, xt: r.xt, pnl: r.r * m }); seg[r.ts < t13 ? 0 : r.ts < t23 ? 1 : 2] += r.r * m;
  }
  settle(Infinity);
  return { n, skipped, net: eq, dd, seg };
}
const P = (lab, o) => { const z = port(o); console.log(`${lab.padEnd(34)} ${String(z.n).padStart(4)} 筆（擋 ${z.skipped}）淨${z.net.toFixed(1)} 回撤${z.dd.toFixed(1)} 淨/回撤 ${(z.net / z.dd).toFixed(2)}｜三段淨 ${z.seg.map(x => x.toFixed(1)).join(' / ')}`); };
P('線上規則（上限4、間隔20m、熔斷）', {});
P('不設任何組合層規則', { maxActive: 99, gapMin: 0, streak: false });
P('同向上限 2', { maxActive: 2 }); P('同向上限 3', { maxActive: 3 }); P('同向上限 6', { maxActive: 6 });
P('同向間隔 0 分', { gapMin: 0 }); P('同向間隔 60 分', { gapMin: 60 }); P('同向間隔 120 分', { gapMin: 120 });
P('不設連虧熔斷', { streak: false });
P('單日虧損上限 2R', { dayCap: 2 }); P('單日虧損上限 3R', { dayCap: 3 });
P('線上＋時段 ×0.8（現況）', { w: r => (r.kz === 'low' ? 0.8 : 1) * (r.flat ? 0.5 : 1) });
// 同時持倉數分佈（回撤的乘數）
{ const cnt = {}; for (const r of S) { const k = S.filter(o => o.isLong === r.isLong && o.t <= r.ts && o.xt > r.ts).length; cnt[k] = (cnt[k] || 0) + 1; }
  console.log('\n建單當下同方向已有的持倉數（只計已成交）：' + Object.keys(cnt).sort((a, b) => a - b).map(k => `${k} 筆→${cnt[k]} 次`).join('、')); }

// ⑤ 週末效應穩健度：放寬組合、多空分開、逐月、週五晚／週一早邊界、半倉 vs 不建
console.log('\n══ ⑤ 週末效應穩健度 ══');
const wide = r => al(r) && r.c.adx4 >= 20 && r.ext0 >= 0.14 && r.dist <= 0.03 && r.wait <= 12 && flyOk(r, 1, true);
const SW = ALL.filter(wide).map(r => ({ ...r, ts: r.ts, wkend: [0, 6].includes(new Date(r.ts).getUTCDay()) }));
const half = a => [a.filter(r => r.ts < mid), a.filter(r => r.ts >= mid)];
const L2 = (a, lab) => console.log(`${lab.padEnd(30)} ${f(st(a))}｜前後半 ${half(a).map(x => fx(st(x).exp)).join(' / ')}`);
L2(SW.filter(r => r.wkend), '放寬組合 週末'); L2(SW.filter(r => !r.wkend), '放寬組合 平日');
L2(S.filter(r => r.wkend && r.isLong), '線上 週末做多'); L2(S.filter(r => !r.wkend && r.isLong), '線上 平日做多');
L2(S.filter(r => r.wkend && !r.isLong), '線上 週末做空'); L2(S.filter(r => !r.wkend && !r.isLong), '線上 平日做空');
{ const dn = ['日', '一', '二', '三', '四', '五', '六']; for (let d = 0; d < 7; d++) L2(S.filter(r => new Date(r.ts).getUTCDay() === d), `週${dn[d]}（UTC）`); }
{ const mo = {}; for (const r of S) { const k = new Date(r.ts).toISOString().slice(0, 7); (mo[k] = mo[k] || { w: [], d: [] })[r.wkend ? 'w' : 'd'].push(r); }
  for (const k of Object.keys(mo).sort()) console.log(`　${k} 週末 ${f(st(mo[k].w))}｜平日 ${f(st(mo[k].d))}`); }
// 台北時間（UTC+8）的週末定義
{ const tw = r => [0, 6].includes(new Date(r.ts + 8 * H).getUTCDay()); L2(S.filter(tw), '週末（台北時間六日）'); }
// 週末 + 出場在週末之後（持倉跨到週一）
L2(S.filter(r => r.wkend && ![0, 6].includes(new Date(r.xt).getUTCDay())), '　週末建、平日出場');
L2(S.filter(r => r.wkend && [0, 6].includes(new Date(r.xt).getUTCDay())), '　週末建、週末出場');
W('週末 ×0.5（＋POC 持平 ×0.5，下限 0.5 照算）', r => (r.wkend ? 0.5 : 1) * (r.flat ? 0.5 : 1));
W('週末不建（＋POC 持平 ×0.5）', r => r.wkend ? 0 : (r.flat ? 0.5 : 1));
W('週末 ×0.5，與 POC 持平取較小（不疊加）', r => Math.min(r.wkend ? 0.5 : 1, r.flat ? 0.5 : 1));

// ⑥ 組合層網格：同向上限 × 同向間隔（POC 持平 ×0.5、週末依 ⑤ 另列）
console.log('\n══ ⑥ 組合層網格（同向上限 × 同向最小間隔；含熔斷）══');
for (const wk of ['平日週末同權', '週末 ×0.5']) { console.log(`— ${wk}`);
  for (const cap of [2, 3, 4, 6, 99]) for (const gap of [0, 20, 60]) {
    const z = port({ maxActive: cap, gapMin: gap, w: r => Math.min(wk === '週末 ×0.5' && r.wkend ? 0.5 : 1, r.flat ? 0.5 : 1) });
    console.log(`  上限 ${String(cap).padStart(2)} 間隔 ${String(gap).padStart(2)}m：${String(z.n).padStart(4)} 筆 淨${z.net.toFixed(1).padStart(5)} 回撤${z.dd.toFixed(1).padStart(5)} 淨/回撤 ${(z.net / z.dd).toFixed(2)}｜三段淨 ${z.seg.map(x => x.toFixed(1)).join(' / ')}`); } }

// ⑦ 週末做多：放寬組合驗證；以及最終組合比較
console.log('\n══ ⑦ 週末做多（放寬組合驗證）══');
L2(SW.filter(r => r.wkend && r.isLong), '放寬 週末做多'); L2(SW.filter(r => !r.wkend && r.isLong), '放寬 平日做多');
L2(SW.filter(r => r.wkend && !r.isLong), '放寬 週末做空'); L2(SW.filter(r => !r.wkend && !r.isLong), '放寬 平日做空');
{ const S3 = SW.sort((a, b) => a.ts - b.ts), q1 = S3[S3.length / 3 | 0].ts, q2 = S3[2 * S3.length / 3 | 0].ts;
  const th = a => [a.filter(r => r.ts < q1), a.filter(r => r.ts >= q1 && r.ts < q2), a.filter(r => r.ts >= q2)].map(x => `${x.length}筆 ${fx(st(x).exp)}`).join(' / ');
  console.log(`放寬 週末做多 三段：${th(SW.filter(r => r.wkend && r.isLong))}｜平日做多 三段：${th(SW.filter(r => !r.wkend && r.isLong))}`); }
console.log('\n══ ⑧ 最終組合（組合層模擬；POC 持平 ×0.5、移除時段軟門）══');
const wkL = r => r.wkend && r.isLong;
P('現況（上限4、間隔20m、時段 ×0.8）', { w: r => (r.kz === 'low' ? 0.8 : 1) * (r.flat ? 0.5 : 1) });
P('移除時段軟門', {});
P('移除時段軟門＋間隔 0', { gapMin: 0 });
P('＋週末做多 ×0.5', { gapMin: 0, w: r => Math.min(wkL(r) ? 0.5 : 1, r.flat ? 0.5 : 1) });
P('＋週末做多 ×0.5（上限 3）', { gapMin: 0, maxActive: 3, w: r => Math.min(wkL(r) ? 0.5 : 1, r.flat ? 0.5 : 1) });
P('間隔 0、上限 3（無週末）', { gapMin: 0, maxActive: 3 });
P('＋週末做多 ×0.5（線上相乘語意：與 POC 持平疊加→不建）', { gapMin: 0, w: r => (wkL(r) ? 0.5 : 1) * (r.flat ? 0.5 : 1) });
