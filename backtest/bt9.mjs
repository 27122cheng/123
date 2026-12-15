// bt9（2026-12-14）：一般單候選模型——全部用「實際拿得到的成交價」重新驗證
// 用法：node backtest/bt9.mjs <dataDir>
// 成交規則（誠實）：
//   · 停損單（突破追價）：成交價 = max(觸發價, 成交棒開盤)（開盤已穿過＝以開盤價成交，不給觸發價）＋滑價 0.05%
//   · 市價單（收盤確認後下一根進）：成交價 = 下一根開盤 ＋滑價 0.05%
//   · 限價單（等回踩）：低點觸及才成交，成交價 = min(限價, 成交棒開盤)（多單；空單鏡像），不加滑價
//   · 成交那一根就先檢查止損（同棒先算止損＝保守）
import { D, FEE_RT, okSym, ema, atr, adx, rsi, hhv, llv, TFMS, simulate, stats, print, ctxFor, rsRank, chipsAt, breadth, mkHtf } from './btlib.mjs';
const SLIP = 0.0005;
const SYMS = Object.keys(D['1H']).filter(okSym);
const t0 = Math.min(...SYMS.map(s => D['1H'][s][60][0])), t1 = Math.max(...SYMS.map(s => D['1H'][s].at(-1)[0]));
console.log(`資料：${SYMS.length} 幣、1H ${new Date(t0).toISOString().slice(0, 10)} ~ ${new Date(t1).toISOString().slice(0, 10)}（${Math.round((t1 - t0) / 864e5)} 天）`);

const thirds = rows => { const s = [...rows].sort((a, b) => a.t - b.t); const n = s.length; return [s.slice(0, n / 3 | 0), s.slice(n / 3 | 0, 2 * n / 3 | 0), s.slice(2 * n / 3 | 0)]; };
const mean = a => a.length ? +(a.reduce((x, r) => x + r.r, 0) / a.length).toFixed(3) : '-';
function line(rows, label) {
  const s = stats(rows, label); const [a, b, c] = thirds(rows);
  const L = rows.filter(r => r.isLong), S = rows.filter(r => !r.isLong);
  return [label, s.n, s.wr ?? '-', s.exp ?? '-', s.pf ?? '-', s.net ?? '-', s.maxDD ?? '-', mean(a), mean(b), mean(c), `${L.length}/${mean(L)}`, `${S.length}/${mean(S)}`].join('\t');
}
const head = () => console.log(['方案', '筆數', '勝率%', '期望R', '獲利因子', '淨R', '最大回撤R', '前1/3', '中1/3', '後1/3', '多 筆/R', '空 筆/R'].join('\t'));
const al = r => r.isLong ? r.c.btcDUp : !r.c.btcDUp;

// 共用出場：止損 max(slMult×ATR, slFloor×價)、1R 出 50% 鎖 +0.3R、2.5R、最長 hold 根
function exitRun(b, k, isLong, fill, A, o) {
  const risk = Math.max(o.slMult * A, o.slFloor * fill); const sl = isLong ? fill - risk : fill + risk;
  return simulate(b, k, isLong, fill, sl, o.tp1, o.tp2, o.hold, FEE_RT * fill / risk, o.p1, o.lock);
}
const EX = { slMult: 1.0, slFloor: 0.01, tp1: 1.0, tp2: 2.5, hold: 72, p1: 0.5, lock: 0.3 };

// ① 1H 突破停損單（一般單 h1break 原型；誠實成交）
function genBrk({ look = 12, wait = 4, ex = EX } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['1H'][sym], A = atr(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 6) continue; if (isLong ? !c.h4Up : !c.h4Dn) continue;
        const lvl = isLong ? hhv(b, i, look) : llv(b, i, look);
        if (!(isLong ? b[i][4] > lvl && b[i][4] > b[i][1] : b[i][4] < lvl && b[i][4] < b[i][1])) continue; last[key] = i;
        const trig = isLong ? lvl + 0.05 * A[i] : lvl - 0.05 * A[i]; let k = -1;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + wait); j++) if (isLong ? b[j][2] >= trig : b[j][3] <= trig) { k = j; break; }
        if (k < 0) continue;
        const px = isLong ? Math.max(trig, b[k][1]) : Math.min(trig, b[k][1]); const fill = px * (1 + (isLong ? 1 : -1) * SLIP);
        const r = exitRun(b, k, isLong, fill, A[i], ex); if (r) out.push({ ...r, t: b[k][0], isLong, c, sym });
      }
    }
  }
  return out;
}
// ② 突破後「回踩突破位」限價單：突破確認後在突破位＋0.1ATR 掛限價，等 maxWait 根；止損在突破位另一側
function genRetest({ look = 12, maxWait = 12, off = 0.1, ex = EX, maxDist = 0, fly = false } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['1H'][sym], A = atr(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 6) continue; if (isLong ? !c.h4Up : !c.h4Dn) continue;
        const lvl = isLong ? hhv(b, i, look) : llv(b, i, look);
        if (!(isLong ? b[i][4] > lvl && b[i][4] > b[i][1] : b[i][4] < lvl && b[i][4] < b[i][1])) continue; last[key] = i;
        const lim = isLong ? lvl + off * A[i] : lvl - off * A[i];
        if (isLong ? b[i][4] <= lim : b[i][4] >= lim) continue;   // 收盤已在限價內側＝沒有真正站上
        if (maxDist && Math.abs(b[i][4] - lim) / b[i][4] > maxDist) continue;   // 實盤：限價離現價超過 maxDist 不掛
        const inval = isLong ? lvl - 1.0 * A[i] : lvl + 1.0 * A[i]; let k = -1;
        // fly＝實盤的「未回踩就飛越止盈一 → 取消」：成交前價格先到 限價±1R（R＝max(ATR,1%)）就作廢
        const flyPx = isLong ? lim + Math.max(ex.slMult * A[i], ex.slFloor * lim) * ex.tp1 : lim - Math.max(ex.slMult * A[i], ex.slFloor * lim) * ex.tp1;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + maxWait); j++) {
          if (isLong ? b[j][3] <= lim : b[j][2] >= lim) { k = j; break; }
          if (fly && (isLong ? b[j][2] >= flyPx : b[j][3] <= flyPx)) break;
        }
        if (k < 0) continue;
        const fill = isLong ? Math.min(lim, b[k][1]) : Math.max(lim, b[k][1]);
        if (isLong ? fill <= inval : fill >= inval) continue;   // 開盤就跌破失效位＝不算回踩
        const r = exitRun(b, k, isLong, fill, A[i], ex); if (r) out.push({ ...r, t: b[k][0], isLong, c, sym });
      }
    }
  }
  return out;
}
// ③ 順勢回踩 EMA20 限價單：4H 同向＋1H 同向、收盤在 EMA20 之上 → EMA20 掛限價，等 maxWait 根
function genPull({ maxWait = 6, needD = false, ex = EX } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['1H'][sym], A = atr(b), e20 = ema(b.map(x => x[4]), 20), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 12) continue;
        if (isLong ? !(c.h4Up && c.h1Up) : !(c.h4Dn && c.h1Dn)) continue;
        if (needD && (isLong ? !c.dUp : !c.dDn)) continue;
        const lim = e20[i]; const dist = (b[i][4] - lim) / A[i];
        if (isLong ? !(dist > 0.3 && dist < 2.5) : !(dist < -0.3 && dist > -2.5)) continue;
        last[key] = i; let k = -1;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + maxWait); j++) if (isLong ? b[j][3] <= lim : b[j][2] >= lim) { k = j; break; }
        if (k < 0) continue;
        const fill = isLong ? Math.min(lim, b[k][1]) : Math.max(lim, b[k][1]);
        const r = exitRun(b, k, isLong, fill, A[i], ex); if (r) out.push({ ...r, t: b[k][0], isLong, c, sym });
      }
    }
  }
  return out;
}
// ④ 順勢超賣反彈（市價）：4H 同向、1H RSI 跌破 lo（做空鏡像）→ 下一根開盤進
function genDip({ lo = 30, ex = { ...EX, slMult: 1.5 } } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['1H'][sym], A = atr(b), R = rsi(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS['1H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 12) continue; if (isLong ? !c.h4Up : !c.h4Dn) continue;
        if (isLong ? !(R[i] < lo && R[i - 1] >= lo) : !(R[i] > 100 - lo && R[i - 1] <= 100 - lo)) continue;
        last[key] = i; const k = i + 1; const fill = b[k][1] * (1 + (isLong ? 1 : -1) * SLIP);
        const r = exitRun(b, k, isLong, fill, A[i], ex); if (r) out.push({ ...r, t: b[k][0], isLong, c, sym });
      }
    }
  }
  return out;
}
// ⑤ 4H 唐奇安突破（市價，下一根 4H 開盤）：日線同向；止損 1.5×4H ATR；1R/3R；最長 30 根（5 天）
function gen4h({ look = 20, ex = { slMult: 1.5, slFloor: 0.015, tp1: 1.0, tp2: 3.0, hold: 30, p1: 0.5, lock: 0.3 } } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D['4H'][sym], A = atr(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 3; i++) {
      const c = ctx(b[i][0] + TFMS['4H']); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 6) continue; if (isLong ? !c.dUp : !c.dDn) continue;
        const lvl = isLong ? hhv(b, i, look) : llv(b, i, look);
        if (!(isLong ? b[i][4] > lvl : b[i][4] < lvl)) continue; last[key] = i;
        const k = i + 1; const fill = b[k][1] * (1 + (isLong ? 1 : -1) * SLIP);
        const r = exitRun(b, k, isLong, fill, A[i], ex); if (r) out.push({ ...r, t: b[k][0], isLong, c, sym });
      }
    }
  }
  return out;
}

if (!process.env.BT9_LIB) {   // BT9_LIB=1：只當函式庫被 import（bt10 用），不跑報表
const brk = genBrk(), ret = genRetest(), pul = genPull(), dip = genDip(), h4 = gen4h();
console.log('══ 一般單候選模型（誠實成交）══'); head();
for (const [rows, l] of [[brk, '① 1H 突破停損單（h1break 原型）'], [ret, '② 突破後回踩突破位限價'], [pul, '③ 順勢回踩 1H EMA20 限價'], [dip, '④ 順勢 RSI 超賣反彈（市價）'], [h4, '⑤ 4H 唐奇安突破（市價）']]) {
  console.log(line(rows, l)); console.log(line(rows.filter(al), '　　＋順 BTC 日線')); console.log(line(rows.filter(r => al(r) && r.c.adx4 >= 20), '　　＋順 BTC 日線＋4H ADX≥20'));
}
console.log('');
console.log('══ 變體 ══'); head();
console.log(line(genRetest({ off: 0.0 }), '② 限價在突破位本身'));
console.log(line(genRetest({ off: 0.3 }), '② 限價在突破位＋0.3ATR'));
console.log(line(genRetest({ maxWait: 6 }), '② 只等 6 根'));
console.log(line(genRetest({ maxWait: 24 }), '② 等 24 根'));
console.log(line(genRetest({ ex: { ...EX, tp1: 1.5, tp2: 3, lock: 0.5 } }), '② 1.5R／3R'));
console.log(line(genRetest({ off: 0, maxDist: 0.03 }), '② 突破位本身＋距離 ≤3%（實盤版）'));
{ const lv = genRetest({ off: 0, maxDist: 0.03, ex: { ...EX, tp2: 4.0 } }); console.log(line(lv, '② 實盤版＋止盈二 4R'));
  console.log(line(lv.filter(al), '② 實盤版＋4R＋順 BTC 日線')); console.log(line(lv.filter(r => al(r) && r.c.adx4 >= 20), '② 實盤版＋4R＋順 BTC 日線＋ADX≥20'));
  const byM2 = {}; for (const r of lv) { const k = new Date(r.t).toISOString().slice(0, 7); (byM2[k] = byM2[k] || []).push(r); }
  console.log('② 實盤版逐月：' + Object.keys(byM2).sort().map(k => `${k} ${byM2[k].length}/${mean(byM2[k])}`).join('｜')); }
{ const fv = genRetest({ off: 0, maxDist: 0.03, fly: true, ex: { ...EX, tp2: 4.0 } }); console.log(line(fv, '② 實盤版＋4R＋飛越止盈一取消')); console.log(line(fv.filter(al), '② 實盤版＋4R＋飛越取消＋順 BTC 日線')); }
console.log(line(genPull({ needD: true }), '③ ＋日線同向'));
console.log(line(genPull({ maxWait: 12 }), '③ 等 12 根'));
console.log(line(genPull({ ex: { ...EX, slMult: 1.5 } }), '③ 止損 1.5ATR'));
console.log(line(genDip({ lo: 25 }), '④ RSI<25'));
console.log(line(gen4h({ look: 30 }), '⑤ 回看 30 根'));
// 月份
const byM = rows => { const m = {}; for (const r of rows) { const k = new Date(r.t).toISOString().slice(0, 7); (m[k] = m[k] || []).push(r); } return Object.keys(m).sort().map(k => `${k} ${m[k].length}/${mean(m[k])}`).join('｜'); };
console.log('');
for (const [rows, l] of [[brk, '①'], [ret, '②'], [pul, '③'], [dip, '④'], [h4, '⑤']]) console.log(`${l} 逐月（筆/期望R）：${byM(rows)}`);

}
// ── ⑦ 線上「回測機率模型」BT_PROB_MODEL（舊成交假設訓練）＋高勝率模式門檻（p≥0.65 或 1H RSI 順向過熱）在誠實成交下還有沒有用 ──
const W = { btcD: 0.098, adx4: 0.255, rsiAl: 0.335, rs: 0.093, ls: 0.222, vol: 0.476, brAl: -0.006 }, B0 = 0.050;
const _a1 = {}, _q1 = {};
function probOf(r) {
  const b = D['1H'][r.sym]; if (!_a1[r.sym]) { _a1[r.sym] = atr(b); _q1[r.sym] = mkHtf(b); }
  const i = _q1[r.sym](r.t, TFMS['1H']); const px = i >= 0 ? b[i][4] : 0;
  const btcD = r.isLong ? (r.c.btcDUp ? 1 : 0) : (r.c.btcDUp ? 0 : 1);
  const adx4 = Math.min(60, r.c.adx4 || 20) / 60; const rsiAl = ((r.isLong ? r.c.h1Rsi : 100 - r.c.h1Rsi) - 50) / 50;
  const rv = rsRank(r.t)[r.sym]; const rs = rv != null ? ((r.isLong ? rv : 100 - rv) - 50) / 50 : 0;
  const ch = chipsAt(r.sym, r.t); const lsr = ch && ch.ls; const ls = lsr > 0 ? Math.max(-1, Math.min(1, r.isLong ? lsr - 1 : 1 - lsr)) : 0;
  const vol = px > 0 ? Math.min(1, (_a1[r.sym][i] / px) / 0.02) : 0.5; const br = breadth(r.t); const brAl = r.isLong ? br - 0.5 : 0.5 - br;
  const f = { btcD, adx4, rsiAl, rs, ls, vol, brAl }; let z = B0; for (const k in W) z += W[k] * f[k]; return 1 / (1 + Math.exp(-z));
}
if (!process.env.BT9_LIB) {
console.log('');
console.log('══ ⑦ 高勝率模式門檻（舊模型）對「1H 突破回踩」還有沒有用 ══'); head();
{ const rows = genRetest({ off: 0, maxDist: 0.03, fly: true, ex: { ...EX, tp2: 4.0 } }).filter(r => al(r) && r.c.adx4 >= 20);
  for (const r of rows) { r.p = probOf(r); r.hot = r.isLong ? r.c.h1Rsi >= 65 : r.c.h1Rsi <= 35; }
  console.log(line(rows, '回踩＋順 BTC 日線＋ADX≥20（線上硬門）'));
  console.log(line(rows.filter(r => r.p >= 0.65 || r.hot), '　＋高勝率門檻通過（p≥0.65 或 RSI 過熱）'));
  console.log(line(rows.filter(r => !(r.p >= 0.65 || r.hot)), '　　被高勝率門檻擋掉的'));
  console.log(line(rows.filter(r => r.p >= 0.65), '　　p≥0.65'));
  console.log(line(rows.filter(r => r.hot), '　　RSI 順向過熱'));
  const qs = [...rows].sort((a, b) => a.p - b.p); const q = n => qs.slice(Math.floor(qs.length * n / 4), Math.floor(qs.length * (n + 1) / 4));
  for (let n = 0; n < 4; n++) console.log(line(q(n), `　　預測勝率第 ${n + 1} 四分位（p ${q(n)[0]?.p.toFixed(2)}～${q(n).at(-1)?.p.toFixed(2)}）`));
}
}
export { genBrk, genRetest, genPull, genDip, gen4h, line, head, probOf, al, EX, mean };
