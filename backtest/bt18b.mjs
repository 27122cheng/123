// bt18b（2026-12-25）：bt18 的「尾部」特徵門檻敏感度（0.3～1.0 ATR、順向／逆向極值）與多空分開
// 用法：node backtest/bt18b.mjs <dataDir>
const _l = console.log; console.log = () => {};
const M = await import('./bt15.mjs'); const { al } = await import('./bt9.mjs');
console.log = _l;
const { ALL, flyOk, mid } = M; const H = 3600e3, DAY = 86400e3;
const bsearch = (b, t) => { let lo = 0, hi = b.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (b[m][0] <= t) lo = m; else hi = m - 1; } return lo; };
const live = r => al(r) && r.c.adx4 >= 25 && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03 && r.wait <= 12 && flyOk(r, 1, true);
const SL = ALL.filter(live);
const st = a => { const n = a.length; let s = 0; for (const x of a) s += x.r; return { n, exp: n ? s / n : NaN }; };
const fx = v => (v >= 0 ? '+' : '') + v.toFixed(3);
const T = SL.map(r => r.t).sort((a, b) => a - b), t13 = T[T.length / 3 | 0], t23 = T[2 * T.length / 3 | 0];
for (const x of [0.3, 0.4, 0.5, 0.75, 1.0]) for (const side of ['back', 'front']) {
  const has = r => { const b = r.x.b, A = r.x.A, day0 = Math.floor(r.ts / DAY) * DAY, iS = bsearch(b, r.ts - H);
    const p1 = b.filter((q, i) => i <= iS && q[0] >= day0 - DAY && q[0] < day0); if (p1.length < 20) return null;
    const lowSide = (side === 'back') === r.isLong;
    const e = lowSide ? p1.map(q => q[3]).sort((a, c) => a - c) : p1.map(q => q[2]).sort((a, c) => c - a);
    return Math.abs(e[0] - e[1]) >= x * A; };
  const V = SL.filter(r => has(r) !== null); const inn = V.filter(has), out = V.filter(r => !has(r));
  const th = a => [a.filter(r => r.t < t13), a.filter(r => r.t >= t13 && r.t < t23), a.filter(r => r.t >= t23)].map(z => fx(st(z).exp)).join('/');
  console.log(`${side === 'back' ? '逆向極值尾部' : '順向極值尾部'} ≥${x}ATR：有 ${inn.length} 筆 ${fx(st(inn).exp)}（三段 ${th(inn)}）｜無 ${out.length} 筆 ${fx(st(out).exp)}（三段 ${th(out)}）`);
}
// 多空分開
for (const isLong of [true, false]) { const S = SL.filter(r => r.isLong === isLong);
  const has = r => { const b = r.x.b, A = r.x.A, day0 = Math.floor(r.ts / DAY) * DAY, iS = bsearch(b, r.ts - H); const p1 = b.filter((q, i) => i <= iS && q[0] >= day0 - DAY && q[0] < day0); if (p1.length < 20) return false;
    const e = r.isLong ? p1.map(q => q[3]).sort((a, c) => a - c) : p1.map(q => q[2]).sort((a, c) => c - a); return Math.abs(e[0] - e[1]) >= 0.5 * A; };
  console.log(`${isLong ? '做多' : '做空'} 逆向尾部 ${S.filter(has).length} 筆 ${fx(st(S.filter(has)).exp)} vs ${fx(st(S.filter(r => !has(r))).exp)}`); }
