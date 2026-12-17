// bt15（2026-12-17）：一般單（1H 突破回踩）整條流程在「新出場＋嚴格成交」下重新優化
// 用法：node backtest/bt15.mjs <dataDir>
// 出場固定為線上 H1RT_EXIT_PLAN（止損 1.3×ATR、0.4R 出 30%、止損到成本、尾倉 4R、不追蹤），成交棒止盈只認收盤。
// ① 飛越取消門檻：掛單未成交、價格先往有利方向走多遠就取消（舊回測＝1R；線上 12/16 後變成止盈一＝0.4R×1.3ATR ≈ 0.52ATR）
//    另看「建單當下現價已超過飛越門檻」是否該直接不建
// ② 掛單有效時間（突破後幾根內回踩才算）
// ③ 掛單期間 15 分鐘轉弱就取消（線上「趨勢反轉／評分跌破 50 連 2 輪取消」的近似）：被取消的那些單本來表現如何
// ④ 進場層門檻（順 BTC 日線、4H ADX、高勝率門檻、突破延伸、離現價距離、突破回看根數）：逐項放寬／收緊
// 所有結論都要求前後半段同方向。
process.env.BT9_LIB = '1';
const { probOf, al } = await import('./bt9.mjs');
const { D, FEE_RT, okSym, atr, ema, rsi, hhv, llv, TFMS, ctxFor, mkHtf } = await import('./btlib.mjs');
const SYMS = Object.keys(D['1H']).filter(okSym);
const NEW = { sl: 1.3, t1: 0.4, f1: 0.3, L1: 0, t3: 4, hold: 72 };

function sim(b, k, isLong, e, A, o = NEW) {
  const d = isLong ? 1 : -1, risk = Math.max(o.sl * A, 0.01 * e); let sl = e - d * risk;
  const P = R => e + d * risk * R; let left = 1, r = 0, s1 = false; const fee = FEE_RT * e / risk;
  for (let i = k; i < Math.min(b.length, k + o.hold); i++) {
    let h = b[i][2], l = b[i][3];
    if (isLong ? l <= sl : h >= sl) return r + left * d * (sl - e) / risk - fee;
    if (i === k) { if (isLong) h = b[i][4]; else l = b[i][4]; }
    if (!s1 && (isLong ? h >= P(o.t1) : l <= P(o.t1))) { s1 = true; r += o.f1 * o.t1; left -= o.f1; sl = P(o.L1); }
    if (s1 && (isLong ? h >= P(o.t3) : l <= P(o.t3))) return r + left * o.t3 - fee;
  }
  const c = b[Math.min(b.length - 1, k + o.hold - 1)][4]; return r + left * d * (c - e) / risk - fee;
}

// 15m 轉弱代理：成交前出現連 2 根 15m 收盤「逆向」——(a) 收在 EMA20 另一側且 EMA20 已穿 EMA50；(b) RSI14 逆向 <45（多）／>55（空）
const _m15 = {};
function m15(sym) {
  if (_m15[sym]) return _m15[sym]; const b = D['15m'][sym]; if (!b || b.length < 200) return (_m15[sym] = null);
  const cl = b.map(x => x[4]); return (_m15[sym] = { b, e20: ema(cl, 20), e50: ema(cl, 50), r: rsi(b), q: mkHtf(b) });
}
function rev15(sym, isLong, t0, lvl) {
  // 從突破棒收盤後第一根 15m 起，到「觸及突破位的那根 15m」之前（該根之前收盤的才看得到）
  const m = m15(sym); if (!m) return null; const i0 = m.q(t0, TFMS['15m']); if (i0 < 60 || i0 + 1 >= m.b.length) return null;
  let a = 0, bb = 0, ra = false, rb = false, n = 0;
  for (let i = i0 + 1; i < Math.min(m.b.length, i0 + 1 + 24 * 4); i++) {
    if (isLong ? m.b[i][3] <= lvl : m.b[i][2] >= lvl) break;
    n++; const c = m.b[i][4];
    const wa = isLong ? (c < m.e20[i] && m.e20[i] < m.e50[i]) : (c > m.e20[i] && m.e20[i] > m.e50[i]);
    const wb = isLong ? m.r[i] < 45 : m.r[i] > 55;
    a = wa ? a + 1 : 0; bb = wb ? bb + 1 : 0; if (a >= 2) ra = true; if (bb >= 2) rb = true;
  }
  return { ra, rb, n };
}

// 產生所有「突破後回踩成交」的單（等待上限 24 根、不套飛越），記下成交前的最大有利延伸，飛越門檻事後套
function gen(look = 12) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['1H'][sym], A = atr(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 6) continue; if (isLong ? !c.h4Up : !c.h4Dn) continue;
        const lvl = isLong ? hhv(b, i, look) : llv(b, i, look);
        if (!(isLong ? b[i][4] > lvl && b[i][4] > b[i][1] : b[i][4] < lvl && b[i][4] < b[i][1])) continue; last[key] = i;
        const dist = Math.abs(b[i][4] - lvl) / b[i][4]; if (dist > 0.05) continue;
        const R = Math.max(A[i], 0.01 * lvl), s = isLong ? 1 : -1;
        let k = -1, pre = 0;                         // pre＝成交前（突破棒之後、成交棒之前）最大有利延伸 ÷ R
        for (let j = i + 1; j <= Math.min(b.length - 1, i + 24); j++) {
          if (isLong ? b[j][3] <= lvl : b[j][2] >= lvl) { k = j; break; }
          pre = Math.max(pre, s * ((isLong ? b[j][2] : b[j][3]) - lvl) / R);
        }
        if (k < 0) continue;
        const fill = isLong ? Math.min(lvl, b[k][1]) : Math.max(lvl, b[k][1]);
        if (isLong ? fill <= lvl - A[i] : fill >= lvl + A[i]) continue;
        const ts = b[i][0] + TFMS['1H'];
        const row = { sym, isLong, c, t: b[k][0], ts, wait: k - i, pre, ext0: s * (b[i][4] - lvl) / A[i], ext0R: s * (b[i][4] - lvl) / R, dist,
          r: sim(b, k, isLong, fill, A[i]), x: { b, k, fill, A: A[i] } };
        row.rv = rev15(sym, isLong, ts, lvl);
        out.push(row);
      }
    }
  }
  for (const r of out) { r.p = probOf(r); r.hot = r.isLong ? r.c.h1Rsi >= 65 : r.c.h1Rsi <= 35; }
  return out.sort((a, b) => a.t - b.t);
}

const ALL = gen(12);
const mid = ALL[ALL.length >> 1].t;
const st = a => { const n = a.length; if (!n) return { n: 0, wr: NaN, exp: NaN, net: 0, dd: 0 }; let eq = 0, pk = 0, dd = 0; for (const x of a) { eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); }
  return { n, wr: a.filter(x => x.r > 0.001).length / n * 100, exp: eq / n, net: eq, dd }; };
const fx = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(3) : '  -  ';
const f = s => `${String(s.n).padStart(4)} 筆 勝${s.wr.toFixed(1)}% ${fx(s.exp)}R 淨${s.net.toFixed(1)} 回撤${s.dd.toFixed(1)}`;
const L = (a, lab) => { const A0 = a.filter(r => r.t < mid), B0 = a.filter(r => r.t >= mid); console.log(`${lab.padEnd(34)} ${f(st(a))}　｜前半 ${f(st(A0))}｜後半 ${f(st(B0))}`); };

// 線上組合（12/16 後）：順 BTC 日線＋4H ADX≥20＋高勝率門檻＋延伸 ≥0.14、距離 ≤3%、等待 ≤12、飛越 1R（舊回測口徑）
const GATE = r => al(r) && r.c.adx4 >= 20 && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03;
const WAIT = 12;
const flyOk = (r, F, atCreate = false) => r.pre < F && (!atCreate || r.ext0R < F);
console.log(`資料：${SYMS.length} 幣；全部回踩成交 ${ALL.length} 筆（等待 ≤24、距離 ≤5%），前後半分界 ${new Date(mid).toISOString().slice(0, 10)}\n`);
const LIVE = ALL.filter(r => GATE(r) && r.wait <= WAIT);

console.log('══ ① 飛越取消門檻（線上組合；R＝max(1×ATR, 1%)）══');
for (const F of [0.52 / 1.0, 0.75, 1.0, 1.5, 2.0, 99]) L(LIVE.filter(r => flyOk(r, F)), `飛越 ${F === 99 ? '不取消' : F.toFixed(2) + 'R'}`);
console.log('　建單當下（突破棒收盤）已超過門檻者也不建：');
for (const F of [0.52, 1.0, 1.5, 2.0]) L(LIVE.filter(r => flyOk(r, F, true)), `　飛越 ${F.toFixed(2)}R＋建單時檢查`);
L(LIVE.filter(r => r.pre < 1 && r.pre >= 0.52), '　被 0.52R 誤殺、1R 內的單');
L(LIVE.filter(r => r.ext0R >= 0.52 && r.pre < 1), '　其中建單當下已超過 0.52R 的');

console.log('\n══ ② 掛單有效時間（線上組合、飛越 1R）══');
const B1 = ALL.filter(r => GATE(r) && flyOk(r, 1));
for (const w of [3, 6, 8, 12, 18, 24]) L(B1.filter(r => r.wait <= w), `突破後 ≤${w} 根回踩`);
L(B1.filter(r => r.wait > 12), '　13～24 根才回踩的');

console.log('\n══ ③ 掛單期間 15m 轉弱（15m 資料覆蓋期內，線上組合、飛越 1R、≤12 根）══');
{ const S = B1.filter(r => r.wait <= 12 && r.rv); const m2 = S[S.length >> 1].t;
  const L2 = (a, lab) => console.log(`${lab.padEnd(34)} ${f(st(a))}　｜前半 ${f(st(a.filter(r => r.t < m2)))}｜後半 ${f(st(a.filter(r => r.t >= m2)))}`);
  L2(S, '全部（15m 覆蓋期）'); console.log(`　成交前經過的 15m 根數：中位數 ${[...S].map(r => r.rv.n).sort((a, b) => a - b)[S.length >> 1]}，≥2 根的 ${S.filter(r => r.rv.n >= 2).length} 筆`);
  L2(S.filter(r => r.rv.ra), '　成交前 15m 趨勢轉逆（會被取消）'); L2(S.filter(r => !r.rv.ra), '　沒轉逆（保留）');
  L2(S.filter(r => r.rv.rb), '　成交前 15m RSI 轉逆（會被取消）'); L2(S.filter(r => !r.rv.rb), '　沒轉逆（保留）'); }

console.log('\n══ ④ 進場層門檻（飛越 1R、≤12 根；逐項放寬／收緊，其餘維持線上）══');
const base = r => r.wait <= 12 && flyOk(r, 1);
const V = [
  ['線上組合', r => GATE(r)],
  ['拿掉順 BTC 日線', r => r.c.adx4 >= 20 && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03],
  ['拿掉 4H ADX≥20', r => al(r) && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03],
  ['4H ADX≥22', r => GATE(r) && r.c.adx4 >= 22],
  ['4H ADX≥25', r => GATE(r) && r.c.adx4 >= 25],
  ['4H ADX≥28', r => GATE(r) && r.c.adx4 >= 28],
  ['4H ADX≥30', r => GATE(r) && r.c.adx4 >= 30],
  ['4H ADX≥25＋拿掉高勝率門檻', r => al(r) && r.c.adx4 >= 25 && r.ext0 >= 0.14 && r.dist <= 0.03],
  ['4H ADX≥25＋高勝率門檻 p≥0.60', r => al(r) && r.c.adx4 >= 25 && (r.p >= 0.60 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03],
  ['拿掉高勝率門檻', r => al(r) && r.c.adx4 >= 20 && r.ext0 >= 0.14 && r.dist <= 0.03],
  ['高勝率門檻 p≥0.60', r => al(r) && r.c.adx4 >= 20 && (r.p >= 0.60 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.03],
  ['拿掉延伸 ≥0.14', r => al(r) && r.c.adx4 >= 20 && (r.p >= 0.65 || r.hot) && r.dist <= 0.03],
  ['延伸 ≥0.25', r => GATE(r) && r.ext0 >= 0.25],
  ['距離 ≤2%', r => GATE(r) && r.dist <= 0.02],
  ['距離 ≤5%', r => al(r) && r.c.adx4 >= 20 && (r.p >= 0.65 || r.hot) && r.ext0 >= 0.14 && r.dist <= 0.05],
];
for (const [lab, g] of V) L(ALL.filter(r => base(r) && g(r)), lab);
{ const A20 = gen(20).filter(r => base(r) && GATE(r)); const m = A20[A20.length >> 1].t;
  console.log(`突破回看 20 根（線上組合）`.padEnd(34) + ` ${f(st(A20))}　｜前半 ${f(st(A20.filter(r => r.t < m)))}｜後半 ${f(st(A20.filter(r => r.t >= m)))}`); }

console.log('\n══ 多空分開（線上組合、飛越 1R、≤12 根）══');
{ const S = ALL.filter(r => base(r) && GATE(r)); L(S.filter(r => r.isLong), '做多'); L(S.filter(r => !r.isLong), '做空'); }
{ console.log('\n══ 4H ADX≥25 逐月／多空（飛越 1R＋建單時檢查）══'); const mo = r => new Date(r.t).toISOString().slice(0, 7);
  const S0 = ALL.filter(r => GATE(r) && r.wait <= 12 && flyOk(r, 1, true)), S1 = S0.filter(r => r.c.adx4 >= 25);
  for (const m of [...new Set(S0.map(mo))]) { const a = st(S0.filter(r => mo(r) === m)), b2 = st(S1.filter(r => mo(r) === m)); console.log(`${m}　ADX≥20 ${a.n} 筆 ${fx(a.exp)}R 淨${a.net.toFixed(1)}｜ADX≥25 ${b2.n} 筆 ${fx(b2.exp)}R 淨${b2.net.toFixed(1)}`); }
  L(S0, 'ADX≥20（1R＋建單檢查）'); L(S1, 'ADX≥25（1R＋建單檢查）'); L(S1.filter(r => r.isLong), '　做多'); L(S1.filter(r => !r.isLong), '　做空');
  L(S0.filter(r => r.c.adx4 < 25), '　被 ADX≥25 擋掉的（20～25）'); }
console.log('\n══ 逐月（線上組合；飛越 0.52R 建單時檢查｜飛越 1R）══');
{ const mo = r => new Date(r.t).toISOString().slice(0, 7); const S = ALL.filter(r => GATE(r) && r.wait <= 12);
  for (const m of [...new Set(S.map(mo))]) { const x = S.filter(r => mo(r) === m); const a = st(x.filter(r => flyOk(r, 0.52, true))), b2 = st(x.filter(r => flyOk(r, 1)));
    console.log(`${m}　${a.n} 筆 ${fx(a.exp)}R 淨${a.net.toFixed(1)}｜${b2.n} 筆 ${fx(b2.exp)}R 淨${b2.net.toFixed(1)}`); } }
export { ALL, GATE, sim, flyOk, mid, st };
