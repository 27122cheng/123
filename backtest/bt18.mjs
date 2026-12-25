// bt18（2026-12-25）：市場輪廓／成交量分佈（Market Profile / Volume Profile）能不能改善一般單
// 用法：node backtest/bt18.mjs <dataDir>
// 對象：bt15 的 1H 突破回踩單（嚴格成交、線上出場），線上組合（ADX≥25）與放寬組合（ADX≥20，看穩健度）
// 每筆單在「突破棒收盤」當下，只用之前的 1H K 線算：
//   前一個 UTC 日的分佈（D／P／b 形、POC、價值區 VAH／VAL、平頂／尾部、趨勢日、雙重分佈）
//   POC 遷移（前一日 POC 相對前兩日）、未測試的前日 POC（裸 POC，最近 10 日）、72 小時複合分佈的 LVN／HVN
// 判讀：每個特徵分桶看期望；要前後半段同方向、差距 ≥0.10R、子樣本 ≥30 筆，且放寬組合也同方向，才算「可用」。
const _l = console.log; console.log = () => {};
const M = await import('./bt15.mjs'); const { al } = await import('./bt9.mjs');
console.log = _l;
const { ALL, flyOk, mid } = M;
const H = 3600e3, DAY = 86400e3;

function profile(bars, n = 30) {
  if (!bars.length) return null;
  let hi = -Infinity, lo = Infinity; for (const b of bars) { if (b[2] > hi) hi = b[2]; if (b[3] < lo) lo = b[3]; }
  if (!(hi > lo)) return null;
  const sz = (hi - lo) / n, v = new Array(n).fill(0);
  for (const b of bars) { const r = b[2] - b[3] || sz * 0.01;
    for (let j = Math.max(0, Math.floor((b[3] - lo) / sz)); j <= Math.min(n - 1, Math.floor((b[2] - lo) / sz)); j++) {
      const ov = Math.max(0, Math.min(b[2], lo + (j + 1) * sz) - Math.max(b[3], lo + j * sz)); v[j] += b[5] * ov / r; } }
  const tot = v.reduce((s, x) => s + x, 0); let pi = 0; for (let j = 1; j < n; j++) if (v[j] > v[pi]) pi = j;
  let a = pi, c = pi, acc = v[pi];
  while (acc < tot * 0.7 && (a > 0 || c < n - 1)) { const up = c + 1 < n ? v[c + 1] : -1, dn = a > 0 ? v[a - 1] : -1; if (up >= dn) acc += v[++c]; else acc += v[--a]; }
  const mid = j => lo + (j + 0.5) * sz;
  // 雙重分佈：兩個高量峰（各 ≥ POC 60%）中間夾一段 ≤ 峰值 35% 的低量區
  let dbl = false; { const pk = []; for (let j = 1; j < n - 1; j++) if (v[j] >= v[j - 1] && v[j] >= v[j + 1] && v[j] >= 0.6 * v[pi]) pk.push(j);
    for (let x = 0; x < pk.length && !dbl; x++) for (let y = x + 1; y < pk.length && !dbl; y++) if (pk[y] - pk[x] >= 4) { let m = Infinity; for (let j = pk[x]; j <= pk[y]; j++) m = Math.min(m, v[j]); if (m <= 0.35 * Math.min(v[pk[x]], v[pk[y]])) dbl = true; } }
  return { hi, lo, sz, v, tot, poc: mid(pi), pocPos: (pi + 0.5) / n, vah: lo + (c + 1) * sz, val: lo + a * sz, dbl, pocShare: v[pi] / tot, volAt: p => { const j = Math.floor((p - lo) / sz); return j < 0 || j >= n ? 0 : v[j] / v[pi]; } };
}
const bsearch = (b, t) => { let lo = 0, hi = b.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (b[m][0] <= t) lo = m; else hi = m - 1; } return lo; };

function feats(r) {
  const b = r.x.b, A = r.x.A, lvl = r.x.fill, d = r.isLong ? 1 : -1, R = Math.max(A, 0.01 * lvl);
  const iS = bsearch(b, r.ts - H);              // 突破棒（收盤＝ts）
  const day0 = Math.floor(r.ts / DAY) * DAY;     // 突破當下所在 UTC 日
  const sess = k => { const s = day0 - k * DAY; const out = []; for (let i = bsearch(b, s); i <= iS && i < b.length; i++) { if (b[i][0] < s) continue; if (b[i][0] >= s + DAY) break; out.push(b[i]); } return out; };
  const p1b = sess(1), p2b = sess(2); const P1 = p1b.length >= 20 ? profile(p1b) : null, P2 = p2b.length >= 20 ? profile(p2b) : null;
  if (!P1 || !P2) return null;
  const f = {};
  // ① 分佈形態（前一日）：P 形（POC 在上 40%）、b 形（下 40%）、D 形
  f.shape = P1.pocPos >= 0.6 ? 'P' : P1.pocPos <= 0.4 ? 'b' : 'D';
  f.shapeAl = f.shape === 'D' ? 'D形' : ((f.shape === 'P') === r.isLong ? '順向形(多P/空b)' : '逆向形(多b/空P)');
  // ② 價格運動：趨勢日（前日區間 ≥ 2.5×ATR、收在極端 20%、POC 佔比低＝拉長分佈）、雙重分佈、POC 遷移
  const rng = P1.hi - P1.lo, cl = p1b[p1b.length - 1][4], clPos = (cl - P1.lo) / rng;
  const tday = rng >= 2.5 * A && P1.pocShare <= 0.08 && (clPos >= 0.8 || clPos <= 0.2);
  f.trendDay = !tday ? '非趨勢日' : ((clPos >= 0.8) === r.isLong ? '前日順向趨勢日' : '前日逆向趨勢日');
  f.dbl = P1.dbl ? '前日雙重分佈' : '單一分佈';
  const mig = (P1.poc - P2.poc) / A;
  f.pocMig = Math.abs(mig) < 0.5 ? 'POC 持平' : ((mig > 0) === r.isLong ? 'POC 順向遷移' : 'POC 逆向遷移');
  // ③ 關鍵價位：突破位相對前日價值區、相對前日 POC
  const rel = d * (lvl - (r.isLong ? P1.vah : P1.val)) / R;
  f.vaPos = rel > 0 ? '突破位在價值區外(順向)' : (d * (lvl - P1.poc) > 0 ? '價值區內、POC 順向側' : '價值區內／逆向側');
  // 72h 複合分佈：突破位所在量能（LVN＝<25% POC，HVN＝>70%）
  const cb = b.slice(Math.max(0, iS - 71), iS + 1); const C = profile(cb, 40);
  const va = C ? C.volAt(lvl) : 0.5; f.lvlNode = va < 0.25 ? '突破位在 LVN' : va > 0.7 ? '突破位在 HVN' : '突破位一般量';
  // 進場前方 1R 內是否有複合 HVN（阻擋）
  let hvnAhead = false; if (C) for (let j = 0; j < C.v.length; j++) { const p = C.lo + (j + 0.5) * C.sz, dd = d * (p - lvl) / R; if (dd > 0.15 && dd <= 1 && C.v[j] / Math.max(...C.v) > 0.7) hvnAhead = true; }
  f.hvnAhead = hvnAhead ? '前方 1R 內有 HVN' : '前方 1R 內無 HVN';
  // ④ 留下的痕跡：裸 POC（最近 10 日、之後未被觸及）在前方／後方；平頂／尾部（前一日）
  let ahead = Infinity, behind = Infinity;
  for (let k = 1; k <= 10; k++) { const sb = sess(k); if (sb.length < 20) continue; const P = profile(sb); if (!P) continue;
    const sEnd = day0 - (k - 1) * DAY; let touched = false;
    for (let i = bsearch(b, sEnd); i <= iS; i++) { if (b[i][0] < sEnd) continue; if (b[i][3] <= P.poc && b[i][2] >= P.poc) { touched = true; break; } }
    if (touched) continue; const dd = d * (P.poc - lvl) / R; if (dd > 0) ahead = Math.min(ahead, dd); else behind = Math.min(behind, -dd); }
  f.nakedAhead = ahead <= 1.5 ? '前方 1.5R 內有裸 POC' : ahead <= 4 ? '前方 1.5～4R 有裸 POC' : '前方 4R 內無裸 POC';
  f.nakedBehind = behind <= 1 ? '後方 1R 內有裸 POC' : '後方 1R 內無裸 POC';
  // 平頂：前日高（做多）／低（做空）有 ≥2 根 1H 的極值在 0.15 ATR 內＝沒走完的弱極值；尾部：極值只 1 根且比第二名多 ≥0.5 ATR
  const ext = r.isLong ? p1b.map(x => x[2]).sort((a, c) => c - a) : p1b.map(x => x[3]).sort((a, c) => a - c);
  const poor = Math.abs(ext[0] - ext[1]) <= 0.15 * A, tail = Math.abs(ext[0] - ext[1]) >= 0.5 * A;
  f.extreme = poor ? '前日順向極值平頂(poor)' : tail ? '前日順向極值有尾部' : '前日順向極值普通';
  // 逆向那一側（做多看前日低）有尾部＝前日有人在低點積極接手
  const ext2 = r.isLong ? p1b.map(x => x[3]).sort((a, c) => a - c) : p1b.map(x => x[2]).sort((a, c) => c - a);
  f.backTail = Math.abs(ext2[0] - ext2[1]) >= 0.5 * A ? '前日逆向極值有尾部(接手)' : '前日逆向極值無尾部';
  // 突破位剛好吃掉前日平頂（做多突破位 ≥ 前日高且前日高是 poor）
  f.brkPoor = poor && d * (lvl - ext[0]) >= -0.1 * A ? '突破的是前日平頂' : '其他';
  return f;
}

const live = r => al(r) && r.c.adx4 >= 25 && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03 && r.wait <= 12 && flyOk(r, 1, true);
const wide = r => al(r) && r.c.adx4 >= 20 && r.ext0 >= 0.14 && r.dist <= 0.03 && r.wait <= 12 && flyOk(r, 1, true);
const st = a => { const n = a.length; if (!n) return { n: 0, wr: NaN, exp: NaN, net: 0, dd: 0 }; let eq = 0, pk = 0, dd = 0; for (const x of a) { eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } return { n, wr: a.filter(x => x.r > 0.001).length / n * 100, exp: eq / n, net: eq, dd }; };
const fx = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(3) : '  -  ';
const g = s => `${String(s.n).padStart(4)} 勝${(s.wr || 0).toFixed(0).padStart(3)}% ${fx(s.exp)}R`;
const F = new Map(); for (const r of ALL) if (live(r) || wide(r)) F.set(r, feats(r));
const SL = ALL.filter(r => live(r) && F.get(r)), SW = ALL.filter(r => wide(r) && F.get(r));
const tot = st(SL);
console.log(`線上組合（有前兩日資料者）${tot.n} 筆 ${fx(tot.exp)}R 淨${tot.net.toFixed(1)} 回撤${tot.dd.toFixed(1)}；放寬組合（ADX≥20、不設 p 門檻）${SW.length} 筆。前後半分界 ${new Date(mid).toISOString().slice(0, 10)}`);
console.log('判讀欄：「可用」＝線上組合子樣本與其餘樣本都 ≥30、前後半段相對其餘樣本同方向且差 ≥0.10R、放寬組合也同方向\n');
const verdicts = [];
for (const key of Object.keys(F.get(SL[0]))) {
  console.log(`── ${key} ──`);
  const vals = [...new Set(SW.map(r => F.get(r)[key]))];
  for (const v of vals) {
    const inL = SL.filter(r => F.get(r)[key] === v), outL = SL.filter(r => F.get(r)[key] !== v);
    const inW = SW.filter(r => F.get(r)[key] === v), outW = SW.filter(r => F.get(r)[key] !== v);
    const h = (a, lo) => a.filter(r => lo ? r.t < mid : r.t >= mid);
    const dA = st(h(inL, 1)).exp - st(h(outL, 1)).exp, dB = st(h(inL, 0)).exp - st(h(outL, 0)).exp, dW = st(inW).exp - st(outW).exp;
    const ok = inL.length >= 30 && outL.length >= 30 && Math.sign(dA) === Math.sign(dB) && Math.min(Math.abs(dA), Math.abs(dB)) >= 0.10 && Math.sign(dW) === Math.sign(dA);
    if (ok) verdicts.push({ key, v, dA, dB, dW, n: inL.length });
    console.log(`  ${v.padEnd(22)} 線上 ${g(st(inL))}｜前半 ${g(st(h(inL, 1)))}｜後半 ${g(st(h(inL, 0)))}｜相對其餘 ${fx(dA)}／${fx(dB)}｜放寬 ${g(st(inW))} 差${fx(dW)}${ok ? (dA > 0 ? '　✅ 可用（優勢）' : '　⛔ 可用（劣勢）') : ''}`);
  }
}
console.log('\n══ 可用特徵 ══');
if (!verdicts.length) console.log('（無）');
for (const z of verdicts) console.log(`${z.key}＝${z.v}：${z.n} 筆，前半 ${fx(z.dA)}R、後半 ${fx(z.dB)}R、放寬 ${fx(z.dW)}R`);
// 把劣勢特徵當硬門／軟門套到線上組合看整體
const bad = verdicts.filter(z => z.dA < 0);
if (bad.length) {
  console.log('\n══ 套用劣勢特徵（不建）後的線上組合 ══');
  const L = (a, lab) => { const A0 = a.filter(r => r.t < mid), B0 = a.filter(r => r.t >= mid); const s = st(a), sa = st(A0), sb = st(B0); console.log(`${lab.padEnd(30)} ${s.n} 筆 勝${s.wr.toFixed(1)}% ${fx(s.exp)}R 淨${s.net.toFixed(1)} 回撤${s.dd.toFixed(1)}｜前半 ${fx(sa.exp)}R 淨${sa.net.toFixed(1)} 回撤${sa.dd.toFixed(1)}｜後半 ${fx(sb.exp)}R 淨${sb.net.toFixed(1)} 回撤${sb.dd.toFixed(1)}`); };
  L(SL, '線上（不變）');
  for (const z of bad) L(SL.filter(r => F.get(r)[z.key] !== z.v), `排除 ${z.v}`);
  L(SL.filter(r => bad.every(z => F.get(r)[z.key] !== z.v)), '全部劣勢都排除');
}

// ══ 穩健度：三等分時段、參數敏感度、縮倉 vs 不建 ══
const T = SL.map(r => r.t).sort((a, b) => a - b), t13 = T[T.length / 3 | 0], t23 = T[2 * T.length / 3 | 0];
const thirds = a => [a.filter(r => r.t < t13), a.filter(r => r.t >= t13 && r.t < t23), a.filter(r => r.t >= t23)];
console.log(`\n══ 三等分時段（分界 ${new Date(t13).toISOString().slice(0, 10)}、${new Date(t23).toISOString().slice(0, 10)}）：特徵子樣本 vs 其餘 ══`);
const CHK = [['pocMig', 'POC 持平'], ['lvlNode', '突破位在 LVN'], ['backTail', '前日逆向極值有尾部(接手)'], ['trendDay', '前日順向趨勢日'], ['pocMig', 'POC 順向遷移'], ['extreme', '前日順向極值有尾部']];
for (const [k, v] of CHK) { const [a, b2, c] = thirds(SL); const row = [a, b2, c].map(x => { const i = st(x.filter(r => F.get(r)[k] === v)), o = st(x.filter(r => F.get(r)[k] !== v)); return `${i.n}筆 ${fx(i.exp)} vs ${fx(o.exp)}`; });
  console.log(`${v.padEnd(22)} ${row.join('｜')}`); }
// 參數敏感度：LVN 門檻 × 複合分佈視窗
console.log('\n══ LVN 參數敏感度（線上組合；突破位所在量能 < 門檻×POC 視為 LVN）══');
for (const win of [48, 72, 120]) for (const thr of [0.2, 0.25, 0.3]) {
  const isL = r => { const b = r.x.b, iS = bsearch(b, r.ts - H); const C = profile(b.slice(Math.max(0, iS - win + 1), iS + 1), 40); return C ? C.volAt(r.x.fill) < thr : false; };
  const inn = SL.filter(isL), out = SL.filter(r => !isL(r)); const h = (a, lo) => a.filter(r => lo ? r.t < mid : r.t >= mid);
  console.log(`視窗 ${String(win).padStart(3)}h 門檻 ${thr}：LVN ${g(st(inn))}（前半 ${fx(st(h(inn, 1)).exp)}、後半 ${fx(st(h(inn, 0)).exp)}）｜其餘 ${g(st(out))}（前半 ${fx(st(h(out, 1)).exp)}、後半 ${fx(st(h(out, 0)).exp)}）`); }
console.log('\n══ POC 持平門檻敏感度（|前日 POC − 前兩日 POC| < x×ATR）══');
for (const x of [0.3, 0.5, 0.75, 1.0]) {
  const flat = r => { const b = r.x.b, A = r.x.A, day0 = Math.floor(r.ts / DAY) * DAY, iS = bsearch(b, r.ts - H);
    const sess = k => b.filter((q, i) => i <= iS && q[0] >= day0 - k * DAY && q[0] < day0 - (k - 1) * DAY); const P1 = profile(sess(1)), P2 = profile(sess(2)); return P1 && P2 && Math.abs(P1.poc - P2.poc) < x * A; };
  const inn = SL.filter(flat), out = SL.filter(r => !flat(r)); const h = (a, lo) => a.filter(r => lo ? r.t < mid : r.t >= mid);
  console.log(`x=${x}：持平 ${g(st(inn))}（前半 ${fx(st(h(inn, 1)).exp)}、後半 ${fx(st(h(inn, 0)).exp)}）｜其餘 ${g(st(out))}`); }
// 縮倉（×0.5）vs 不建，以「R × 倉位」計
console.log('\n══ 套用方式比較（線上組合；R 以倉位加權）══');
const stW = (a, w) => { let eq = 0, pk = 0, dd = 0; for (const r of a) { eq += r.r * w(r); pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } return { net: eq, dd, n: a.length }; };
const W = (lab, w) => { const [a, b2, c] = thirds(SL); const s = stW(SL, w); console.log(`${lab.padEnd(34)} 淨${s.net.toFixed(1)} 回撤${s.dd.toFixed(1)} 淨/回撤 ${(s.net / s.dd).toFixed(2)}｜三段淨 ${[a, b2, c].map(x => stW(x, w).net.toFixed(1)).join(' / ')}｜三段回撤 ${[a, b2, c].map(x => stW(x, w).dd.toFixed(1)).join(' / ')}`); };
const isF = (r, k, v) => F.get(r)[k] === v;
W('線上（不變）', () => 1);
W('LVN ×0.5', r => isF(r, 'lvlNode', '突破位在 LVN') ? 0.5 : 1);
W('LVN 不建', r => isF(r, 'lvlNode', '突破位在 LVN') ? 0 : 1);
W('POC 持平 ×0.5', r => isF(r, 'pocMig', 'POC 持平') ? 0.5 : 1);
W('POC 持平 不建', r => isF(r, 'pocMig', 'POC 持平') ? 0 : 1);
W('逆向尾部 ×0.5', r => isF(r, 'backTail', '前日逆向極值有尾部(接手)') ? 0.5 : 1);
W('LVN ×0.5＋POC 持平 ×0.5', r => (isF(r, 'lvlNode', '突破位在 LVN') ? 0.5 : 1) * (isF(r, 'pocMig', 'POC 持平') ? 0.5 : 1));
W('LVN ×0.5＋POC 持平 不建', r => isF(r, 'pocMig', 'POC 持平') ? 0 : (isF(r, 'lvlNode', '突破位在 LVN') ? 0.5 : 1));
W('三項都 ×0.5（相乘）', r => (isF(r, 'lvlNode', '突破位在 LVN') ? 0.5 : 1) * (isF(r, 'pocMig', 'POC 持平') ? 0.5 : 1) * (isF(r, 'backTail', '前日逆向極值有尾部(接手)') ? 0.5 : 1));
// 多空分開看 LVN／POC 持平（避免只是多空比例造成）
console.log('\n══ 多空分開 ══');
for (const isLong of [true, false]) { const S = SL.filter(r => r.isLong === isLong);
  for (const [k, v] of [['lvlNode', '突破位在 LVN'], ['pocMig', 'POC 持平']]) { const i = st(S.filter(r => F.get(r)[k] === v)), o = st(S.filter(r => F.get(r)[k] !== v)); console.log(`${isLong ? '做多' : '做空'} ${v.padEnd(14)} ${g(i)} vs 其餘 ${g(o)}`); } }
export { feats, profile };
