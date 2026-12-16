// bt12（2026-12-16）：「1H 突破回踩」還有哪些地方能提高勝率／準確度——全部誠實成交、前後半段樣本外檢驗
// 用法：node backtest/bt12.mjs <dataDir>
// ① 下單當下就知道的特徵（突破棒實體、突破延伸、量比、波動率、RSI、ADX、強弱排名、寬度、BTC 1H、自身日線、時段）分三等份，
//    只有「前半段與後半段同方向」的才算數
// ② 掛單有效時間（回踩要多快才算數）
// ③ 出場結構（止盈一位置、出場比例、鎖利、止盈二、持有上限、止損寬度）：前半段挑、後半段驗
// ④ 用誠實成交重新訓練勝率模型（前 60% 訓練、後 40% 測），和現行 BT_PROB_MODEL 比排序能力（AUC、四分位）
process.env.BT9_LIB = '1';
const { line, head, probOf, al } = await import('./bt9.mjs');
const { D, FEE_RT, okSym, atr, hhv, llv, TFMS, simulate, ctxFor, rsRank, breadth, mkHtf } = await import('./btlib.mjs');

const SYMS = Object.keys(D['1H']).filter(okSym);
const LIVE = { slMult: 1.0, slFloor: 0.01, tp1: 1.0, tp2: 4.0, hold: 72, p1: 0.5, lock: 0.3 };
const run = (x, o) => { const risk = Math.max(o.slMult * x.A, o.slFloor * x.fill); const sl = x.isLong ? x.fill - risk : x.fill + risk;
  return simulate(x.b, x.k, x.isLong, x.fill, sl, o.tp1, o.tp2, o.hold, FEE_RT * x.fill / risk, o.p1, o.lock); };

// ── 產生訊號（與 bt9 genRetest 實盤版相同：限價在突破位、離現價 ≤3%、未回踩先飛越止盈一就取消），多記下單當下的特徵 ──
function gen({ maxWait = 12 } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['1H'][sym], A = atr(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    const btcQ = mkHtf(D['1H']['BTC/USDT']);
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 6) continue; if (isLong ? !c.h4Up : !c.h4Dn) continue;
        const lvl = isLong ? hhv(b, i, 12) : llv(b, i, 12);
        if (!(isLong ? b[i][4] > lvl && b[i][4] > b[i][1] : b[i][4] < lvl && b[i][4] < b[i][1])) continue; last[key] = i;
        const lim = lvl; if (isLong ? b[i][4] <= lim : b[i][4] >= lim) continue;
        if (Math.abs(b[i][4] - lim) / b[i][4] > 0.03) continue;
        const inval = isLong ? lvl - A[i] : lvl + A[i]; const R = Math.max(A[i], 0.01 * lim);
        const flyPx = isLong ? lim + R : lim - R; let k = -1;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + maxWait); j++) {
          if (isLong ? b[j][3] <= lim : b[j][2] >= lim) { k = j; break; }
          if (isLong ? b[j][2] >= flyPx : b[j][3] <= flyPx) break;
        }
        if (k < 0) continue;
        const fill = isLong ? Math.min(lim, b[k][1]) : Math.max(lim, b[k][1]);
        if (isLong ? fill <= inval : fill >= inval) continue;
        const x = { b, k, isLong, fill, A: A[i] }; const r = run(x, LIVE); if (!r) continue;
        const s = isLong ? 1 : -1, t = b[k][0], ts = b[i][0] + TFMS['1H'];
        let vs = 0; for (let m = i - 20; m < i; m++) vs += b[m][5] || 0;
        const rv = rsRank(ts)[sym], bt = D['1H']['BTC/USDT'], bi = btcQ(ts, TFMS['1H']);
        const f = {
          wait: k - i,                                           // 幾根才回踩（成交時才知道，用來決定掛單有效時間）
          body: Math.abs(b[i][4] - b[i][1]) / A[i],              // 突破棒實體 ÷ ATR
          ext: s * (b[i][4] - lvl) / A[i],                       // 收盤突破多遠 ÷ ATR（＝限價離現價）
          volR: vs > 0 ? (b[i][5] || 0) / (vs / 20) : null,      // 突破棒量 ÷ 前 20 根均量
          atrPct: A[i] / b[i][4] * 100,                          // 波動率 %
          rsiAl: isLong ? c.h1Rsi : 100 - c.h1Rsi,               // 順向 RSI
          adx4: c.adx4,
          rsAl: rv != null ? (isLong ? rv : 100 - rv) : null,    // 順向強弱排名（0～100）
          brAl: isLong ? breadth(ts) : 1 - breadth(ts),          // 順向市場寬度
          btc1h: s * (bi > 24 ? bt[bi][4] / bt[bi - 24][4] - 1 : 0) * 100,   // BTC 24h 漲跌順向 %
          dAl: isLong ? (c.dUp ? 1 : c.dDn ? -1 : 0) : (c.dDn ? 1 : c.dUp ? -1 : 0),   // 自身日線順向
          hour: new Date(ts).getUTCHours(),
        };
        out.push({ ...r, t, isLong, c, sym, x, f });
      }
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
const ALL = gen();
const base = ALL.filter(r => al(r) && r.c.adx4 >= 20);           // 線上硬門
for (const r of base) { r.p = probOf(r); r.hot = r.isLong ? r.c.h1Rsi >= 65 : r.c.h1Rsi <= 35; }
const gated = base.filter(r => r.p >= 0.65 || r.hot);
const mid = base[base.length >> 1].t;
const exp = a => a.length ? a.reduce((s, r) => s + r.r, 0) / a.length : NaN;
const wr = a => a.length ? a.filter(r => r.r > 0).length / a.length * 100 : NaN;
const fx = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(3) : '  -  ';
console.log(`1H 突破回踩：全部 ${ALL.length} 筆，線上硬門後 ${base.length} 筆（前後半段分界 ${new Date(mid).toISOString().slice(0, 10)}），高勝率門檻後 ${gated.length} 筆`);
console.log(`硬門後 勝率 ${wr(base).toFixed(1)}% 期望 ${fx(exp(base))}R｜門檻後 勝率 ${wr(gated).toFixed(1)}% 期望 ${fx(exp(gated))}R\n`);

// ── ① 特徵三等份（硬門後），標出前後半段一致的 ──
console.log('══ ① 下單當下特徵（硬門後三等份；低／中／高 的期望R，括號＝前半｜後半；✔＝兩半段高低順序一致且差 ≥0.08R）══');
const feats = ['body', 'ext', 'volR', 'atrPct', 'rsiAl', 'adx4', 'rsAl', 'brAl', 'btc1h', 'wait'];
for (const k of feats) {
  const X = base.filter(r => r.f[k] != null && Number.isFinite(r.f[k])); const v = X.map(r => r.f[k]).sort((a, b) => a - b);
  const a = v[v.length / 3 | 0], b2 = v[2 * v.length / 3 | 0];
  const g = [X.filter(r => r.f[k] < a), X.filter(r => r.f[k] >= a && r.f[k] < b2), X.filter(r => r.f[k] >= b2)];
  const h = s => [s.filter(r => r.t < mid), s.filter(r => r.t >= mid)];
  const d1 = exp(h(g[2])[0]) - exp(h(g[0])[0]), d2 = exp(h(g[2])[1]) - exp(h(g[0])[1]);
  const ok = Math.sign(d1) === Math.sign(d2) && Math.abs(d1) >= 0.08 && Math.abs(d2) >= 0.08;
  console.log(`${k.padEnd(7)} 切點 ${a.toFixed(2)}/${b2.toFixed(2)}　` + g.map((s, n) => `${['低', '中', '高'][n]} ${s.length} 筆 勝${wr(s).toFixed(0)}% ${fx(exp(s))}（${fx(exp(h(s)[0]))}｜${fx(exp(h(s)[1]))}）`).join('　') + (ok ? '　✔' : ''));
}
{ console.log('\n自身日線順向（硬門後）：'); for (const v of [1, 0, -1]) { const s = base.filter(r => r.f.dAl === v); console.log(`　${['逆日線', '日線盤整', '順日線'][v + 1]} ${s.length} 筆 勝${wr(s).toFixed(0)}% ${fx(exp(s))}（${fx(exp(s.filter(r => r.t < mid)))}｜${fx(exp(s.filter(r => r.t >= mid)))}）`); } }
{ console.log('時段（UTC，硬門後）：'); for (const [n, f] of [['00-08 亞洲', h => h < 8], ['08-13 歐洲', h => h >= 8 && h < 13], ['13-21 美洲', h => h >= 13 && h < 21], ['21-24 收盤', h => h >= 21]]) { const s = base.filter(r => f(r.f.hour)); console.log(`　${n} ${s.length} 筆 勝${wr(s).toFixed(0)}% ${fx(exp(s))}（${fx(exp(s.filter(r => r.t < mid)))}｜${fx(exp(s.filter(r => r.t >= mid)))}）`); } }

// ── ② 掛單有效時間 ──
console.log('\n══ ② 掛單有效時間（硬門後；線上＝突破後約 12 根）══'); head();
for (const w of [2, 3, 4, 6, 8, 12]) { const s = base.filter(r => r.f.wait <= w); console.log(line(s, `突破後 ${w} 根內回踩才成交`)); }
console.log(line(base.filter(r => r.f.wait > 6), '　（只看 7～12 根才回踩的）'));

// ── ③ 出場結構：前半段挑前 5 名，後半段驗 ──
console.log('\n══ ③ 出場結構（硬門後；前半段排名→後半段驗；現行＝止盈一 1R 出 50%、鎖 +0.3R、止盈二 4R、72 根、止損 1×ATR）══');
const grid = [];
for (const slMult of [0.8, 1.0, 1.3]) for (const tp1 of [0.6, 0.8, 1.0, 1.3]) for (const p1 of [0.5, 0.7, 1.0]) for (const lock of [0, 0.3])
  for (const tp2 of (p1 >= 1 ? [tp1] : [2.5, 4.0])) for (const hold of [24, 72]) { if (p1 >= 1 && lock) continue; grid.push({ slMult, slFloor: 0.01, tp1, p1, lock, tp2, hold }); }
const evalO = (o, set) => { const rs = set.map(r => run(r.x, o)).filter(Boolean).map(z => z.r); const n = rs.length; const m = rs.reduce((a, b) => a + b, 0) / n;
  let eq = 0, pk = 0, dd = 0; for (const v of rs) { eq += v; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); }
  return { n, wr: rs.filter(v => v > 0).length / n * 100, exp: m, dd }; };
const H1 = base.filter(r => r.t < mid), H2 = base.filter(r => r.t >= mid);
const tag = o => `止損${o.slMult}ATR 止盈一${o.tp1}R 出${o.p1 * 100}% 鎖${o.lock} 止盈二${o.tp2}R ${o.hold}根`;
const res = grid.map(o => ({ o, a: evalO(o, H1), b: evalO(o, H2) }));
const cur = res.find(z => z.o.slMult === 1 && z.o.tp1 === 1 && z.o.p1 === 0.5 && z.o.lock === 0.3 && z.o.tp2 === 4 && z.o.hold === 72);
const pr = (z, l) => console.log(`${l.padEnd(4)} ${tag(z.o).padEnd(40)} 前半 勝${z.a.wr.toFixed(0)}% ${fx(z.a.exp)}R　後半 勝${z.b.wr.toFixed(0)}% ${fx(z.b.exp)}R 回撤${z.b.dd.toFixed(1)}`);
pr(cur, '現行');
console.log('— 前半段期望值前 5 名 —'); [...res].sort((x, y) => y.a.exp - x.a.exp).slice(0, 5).forEach(z => pr(z, ''));
console.log('— 前半段勝率前 5 名（期望值 >0 者）—'); [...res].filter(z => z.a.exp > 0).sort((x, y) => y.a.wr - x.a.wr).slice(0, 5).forEach(z => pr(z, ''));
console.log(`後半段：網格 ${res.length} 組中期望值勝過現行的有 ${res.filter(z => z.b.exp > cur.b.exp).length} 組；前半段前 5 名在後半段的平均 ${fx(exp([...res].sort((x, y) => y.a.exp - x.a.exp).slice(0, 5).map(z => ({ r: z.b.exp }))))}R`);

// ── ④ 誠實成交重訓勝率模型（只用下單當下就知道的特徵）──
console.log('\n══ ④ 勝率模型：現行 BT_PROB_MODEL vs 誠實成交重訓（前 60% 訓練、後 40% 測試，硬門後）══');
const fv = r => { const f = r.f; return [
  r.c.btcDUp === r.isLong ? 1 : 0, Math.min(60, f.adx4) / 60, (f.rsiAl - 50) / 50, f.rsAl != null ? (f.rsAl - 50) / 50 : 0,
  Math.min(1, f.atrPct / 2), f.brAl - 0.5, Math.min(3, f.body) / 3, Math.min(3, f.ext) / 3, f.volR != null ? Math.min(4, f.volR) / 4 : 0.25,
  Math.max(-1, Math.min(1, f.btc1h / 5)), f.dAl ]; };
const FN = ['順BTC日線', 'ADX4H', '順向RSI', '強弱排名', '波動率', '寬度', '突破實體', '突破延伸', '量比', 'BTC24h', '自身日線'];
const cut = base[Math.floor(base.length * 0.6)].t, TR = base.filter(r => r.t < cut), TE = base.filter(r => r.t >= cut);
const sg = z => 1 / (1 + Math.exp(-z));
function fit(rows, l2 = 1.0, it = 3000, lr = 0.1) {   // 標籤＝這筆賺錢（r>0）；L2 正則化，避免小樣本過擬合
  const X = rows.map(fv), y = rows.map(r => r.r > 0 ? 1 : 0), d = X[0].length; let w = new Array(d).fill(0), b = 0;
  for (let n = 0; n < it; n++) { const gw = new Array(d).fill(0); let gb = 0;
    for (let i = 0; i < X.length; i++) { const p = sg(b + X[i].reduce((s, v, j) => s + v * w[j], 0)) - y[i]; gb += p; for (let j = 0; j < d; j++) gw[j] += p * X[i][j]; }
    b -= lr * gb / X.length; for (let j = 0; j < d; j++) w[j] -= lr * (gw[j] / X.length + l2 * w[j] / X.length); }
  return { w, b, p: r => sg(b + fv(r).reduce((s, v, j) => s + v * w[j], 0)) };
}
const auc = (rows, pf) => { const P = rows.filter(r => r.r > 0).map(pf), N = rows.filter(r => r.r <= 0).map(pf); let s = 0; for (const a of P) for (const c of N) s += a > c ? 1 : a === c ? 0.5 : 0; return s / (P.length * N.length); };
const quart = (rows, pf, l) => { const s = [...rows].sort((a, b) => pf(a) - pf(b)); const q = n => s.slice(Math.floor(s.length * n / 4), Math.floor(s.length * (n + 1) / 4));
  console.log(`${l}：四分位（低→高） ` + [0, 1, 2, 3].map(n => `勝${wr(q(n)).toFixed(0)}% ${fx(exp(q(n)))}`).join('　') + `　AUC ${auc(rows, pf).toFixed(3)}`); };
const M = fit(TR);
console.log(`訓練 ${TR.length} 筆（至 ${new Date(cut).toISOString().slice(0, 10)}）、測試 ${TE.length} 筆`);
console.log('重訓權重：' + FN.map((n, j) => `${n} ${M.w[j] >= 0 ? '+' : ''}${M.w[j].toFixed(2)}`).join('　') + `　截距 ${M.b.toFixed(2)}`);
quart(TE, r => r.p, '測試段｜現行模型');
quart(TE, M.p, '測試段｜重訓模型');
quart(TE, r => (r.p >= 0.65 || r.hot) ? 1 : 0, '測試段｜現行高勝率門檻（0/1）');
{ const th = [...TR].map(M.p).sort((a, b) => a - b)[Math.floor(TR.length * (1 - gated.length / base.length))];
  const g1 = TE.filter(r => r.p >= 0.65 || r.hot), g2 = TE.filter(r => M.p(r) >= th);
  console.log(`同樣通過率下：現行門檻 ${g1.length} 筆 勝${wr(g1).toFixed(1)}% ${fx(exp(g1))}R　重訓門檻（p≥${th.toFixed(3)}）${g2.length} 筆 勝${wr(g2).toFixed(1)}% ${fx(exp(g2))}R`); }
// 單變量：各特徵在訓練／測試段與獲利的相關（看哪些真的有排序力）
{ const corr = (rows, j) => { const xs = rows.map(r => fv(r)[j]), ys = rows.map(r => r.r); const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; };
  console.log('各特徵與 R 的相關（訓練｜測試；同號且 |r|≥0.04 標 ✔）：' + FN.map((n, j) => { const a = corr(TR, j), b = corr(TE, j); return `${n} ${a.toFixed(3)}｜${b.toFixed(3)}${Math.sign(a) === Math.sign(b) && Math.abs(a) >= 0.04 && Math.abs(b) >= 0.04 ? '✔' : ''}`; }).join('　')); }

// ── ⑤ 候選改動的組合驗證（高勝率門檻後＝線上實際會發的單）──
console.log('\n══ ⑤ 候選改動（高勝率門檻後；三分段＋前後半）══'); head();
const EXT = 0.14, BR = 0.74;
console.log(line(gated, '現行（門檻後）'));
for (const e of [0.1, 0.14, 0.2, 0.3]) console.log(line(gated.filter(r => r.f.ext >= e), `　突破收盤離突破位 ≥${e} ATR`));
console.log(line(gated.filter(r => r.f.ext < EXT), `　　被擋掉的（<${EXT} ATR）`));
console.log(line(gated.filter(r => r.f.brAl >= BR), `　順向寬度 ≥${BR}`));
console.log(line(gated.filter(r => r.f.rsiAl >= 61), '　順向 RSI ≥61'));
console.log(line(gated.filter(r => r.f.ext >= EXT && r.f.brAl >= BR), `　突破 ≥${EXT} ATR ＋ 寬度 ≥${BR}`));
const ALT = { slMult: 1.3, slFloor: 0.01, tp1: 0.6, tp2: 4.0, hold: 72, p1: 0.5, lock: 0.3 };
const withEx = (set, o) => set.map(r => { const z = run(r.x, o); return z ? { ...r, r: z.r } : null; }).filter(Boolean);
console.log(line(withEx(gated, ALT), '出場改：止損 1.3ATR、止盈一 0.6R 出 50%、鎖 +0.3R、止盈二 4R'));
console.log(line(withEx(gated.filter(r => r.f.ext >= EXT), ALT), `　＋突破 ≥${EXT} ATR`));
// 逐月
{ const mo = r => new Date(r.t).toISOString().slice(0, 7); const ms = [...new Set(gated.map(mo))];
  const A0 = gated, A1 = gated.filter(r => r.f.ext >= EXT), A2 = withEx(gated, ALT), A3 = withEx(A1, ALT);
  console.log('\n逐月 期望R／勝率（現行｜突破≥0.14｜出場改｜兩者）');
  for (const m of ms) console.log(m + '　' + [A0, A1, A2, A3].map(s => { const x = s.filter(r => mo(r) === m); return `${x.length} 筆 ${fx(exp(x))} ${wr(x).toFixed(0)}%`; }).join('｜')); }

// ── ⑥ 預測勝率校準先驗（硬門＋突破延伸 ≥0.14，即 12/16 後線上實際會建的單）──
{ const S = base.filter(r => r.f.ext >= EXT); const m2 = S[S.length >> 1].t;
  console.log(`\n══ ⑥ 校準先驗（硬門＋延伸 ≥${EXT}，${S.length} 筆）══`);
  for (const [lab, lo, hi] of [['<55%', 0, 0.55], ['55～65%', 0.55, 0.65], ['≥65%', 0.65, 1.01]]) {
    const s = S.filter(r => r.p >= lo && r.p < hi); if (!s.length) { console.log(`${lab} 0 筆`); continue; }
    console.log(`${lab} ${s.length} 筆　模型平均 ${(s.reduce((a, r) => a + r.p, 0) / s.length * 100).toFixed(1)}%　實際勝率 ${wr(s).toFixed(1)}%（前半 ${wr(s.filter(r => r.t < m2)).toFixed(1)}%｜後半 ${wr(s.filter(r => r.t >= m2)).toFixed(1)}%）　期望 ${fx(exp(s))}R`); }
  const g = S.filter(r => r.p >= 0.65 || r.hot); console.log(`門檻通過 ${g.length} 筆：模型平均 ${(g.reduce((a, r) => a + r.p, 0) / g.length * 100).toFixed(1)}%、實際 ${wr(g).toFixed(1)}%`); }
export { ALL, base, gated, run, EXT };
