// bt13（2026-12-16）：① 預測勝率在誠實成交下準不準（校準）② 把一般單有效的「突破後回踩限價」搬到快速單（15m／5m，OKX）
// 用法：node backtest/bt13.mjs <dataDir>
// 快速單：限價掛在突破位＝掛單成交（maker），手續費用 OKX 掛單 0.02%＋吃單出場 0.05%＝來回 0.07%；另列 0.1% 對照
process.env.BT9_LIB = '1';
const { genRetest, line, head, probOf, al, EX } = await import('./bt9.mjs');
const { D, okSym, atr, hhv, llv, TFMS, simulate, ctxFor, stats } = await import('./btlib.mjs');

const fx = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(3) : '-';
const exp = a => a.length ? a.reduce((s, r) => s + r.r, 0) / a.length : NaN;
const wr = a => a.length ? a.filter(r => r.r > 0).length / a.length * 100 : NaN;

// ── ① 校準：BT_PROB_MODEL 的 p 對誠實成交 1H 突破回踩的實際勝率 ──
{
  const rows = genRetest({ off: 0, maxDist: 0.03, fly: true, ex: { ...EX, tp2: 4.0 } }).filter(r => al(r) && r.c.adx4 >= 20).sort((a, b) => a.t - b.t);
  for (const r of rows) { r.p = probOf(r); r.hot = r.isLong ? r.c.h1Rsi >= 65 : r.c.h1Rsi <= 35; }
  const mid = rows[rows.length >> 1].t;
  console.log(`══ ① 預測勝率校準（1H 突破回踩、線上硬門後 ${rows.length} 筆；勝＝這筆 R>0）══`);
  console.log('桶\t筆數\t模型平均\t實際勝率\t前半 實際\t後半 實際\t期望R');
  for (const [lab, lo, hi] of [['<55%', 0, 0.55], ['55～65%', 0.55, 0.65], ['≥65%', 0.65, 1.01]]) {
    const s = rows.filter(r => r.p >= lo && r.p < hi); if (!s.length) { console.log(`${lab}\t0`); continue; }
    const mp = s.reduce((a, r) => a + r.p, 0) / s.length;
    console.log(`${lab}\t${s.length}\t${(mp * 100).toFixed(1)}%\t${wr(s).toFixed(1)}%\t${wr(s.filter(r => r.t < mid)).toFixed(1)}%\t${wr(s.filter(r => r.t >= mid)).toFixed(1)}%\t${fx(exp(s))}`);
  }
  const g = rows.filter(r => r.p >= 0.65 || r.hot);
  const mp = g.reduce((a, r) => a + r.p, 0) / g.length;
  const lg = x => Math.log(x / (1 - x));
  console.log(`高勝率門檻通過 ${g.length} 筆：模型平均 ${(mp * 100).toFixed(1)}%、實際 ${wr(g).toFixed(1)}%；全體 logit 偏移 ${(lg(wr(rows) / 100) - lg(rows.reduce((a, r) => a + r.p, 0) / rows.length)).toFixed(3)}\n`);
}

// ── ② 快速單：突破後回踩限價（15m／5m）──
const SYMS = Object.keys(D['1H']).filter(okSym);
function gen(tf, { look = 24, maxWait = 8, slMult = 1.0, slFloor = 0.005, tp1 = 1.0, tp2 = 2.5, hold = 48, p1 = 0.5, lock = 0.3, fee = 0.0007, maxDist = 0.015 } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D[tf] && D[tf][sym]; if (!b || b.length < 300) continue;
    const A = atr(b), ctx = ctxFor(sym), last = { 1: -100, 0: -100 };
    for (let i = 60; i < b.length - 5; i++) {
      const c = ctx(b[i][0] + TFMS[tf]); if (!c.ok) continue;
      for (const isLong of [true, false]) {
        const key = +isLong; if (i - last[key] < 6) continue;
        const lvl = isLong ? hhv(b, i, look) : llv(b, i, look);
        if (!(isLong ? b[i][4] > lvl && b[i][4] > b[i][1] : b[i][4] < lvl && b[i][4] < b[i][1])) continue; last[key] = i;
        const ext = (isLong ? b[i][4] - lvl : lvl - b[i][4]) / A[i];
        if (Math.abs(b[i][4] - lvl) / b[i][4] > maxDist) continue;
        const R = Math.max(slMult * A[i], slFloor * lvl), flyPx = isLong ? lvl + tp1 * R : lvl - tp1 * R; let k = -1;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + maxWait); j++) {
          if (isLong ? b[j][3] <= lvl : b[j][2] >= lvl) { k = j; break; }
          if (isLong ? b[j][2] >= flyPx : b[j][3] <= flyPx) break;
        }
        if (k < 0) continue;
        const fill = isLong ? Math.min(lvl, b[k][1]) : Math.max(lvl, b[k][1]);
        const risk = Math.max(slMult * A[i], slFloor * fill), sl = isLong ? fill - risk : fill + risk;
        const r = simulate(b, k, isLong, fill, sl, tp1, tp2, hold, fee * fill / risk, p1, lock, !process.env.BT_LOOSE); if (!r) continue;   // 成交棒止盈只認收盤
        out.push({ ...r, t: b[k][0], isLong, c, sym, ext, feeR: fee * fill / risk });
      }
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
const al1 = r => r.isLong ? r.c.h1Up : r.c.h1Dn, al4 = r => r.isLong ? r.c.h4Up : r.c.h4Dn;
const half = s => { const m = s.length ? s[s.length >> 1].t : 0; return [s.filter(r => r.t < m), s.filter(r => r.t >= m)]; };
const row = (s, lab) => { const [a, b] = half(s); const st = stats(s, lab); const fr = s.length ? s.reduce((x, r) => x + r.feeR, 0) / s.length : NaN;
  return `${lab}\t${s.length}\t${wr(s).toFixed(1)}%\t${fx(exp(s))}\t${st.pf ?? '-'}\t${st.maxDD ?? '-'}\t${fx(exp(a))}\t${fx(exp(b))}\t${fr.toFixed(3)}`; };
const H = '方案\t筆數\t勝率\t期望R\t獲利因子\t最大回撤R\t前半\t後半\t平均手續費R';
for (const tf of ['15m', '5m']) {
  const days = Math.round((D[tf]['BTC/USDT'].at(-1)[0] - D[tf]['BTC/USDT'][0][0]) / 864e5);
  console.log(`══ ② 快速單｜${tf} 突破後回踩限價（${days} 天，限價＝突破位、止損 max(1×ATR, 0.5%)、止盈一 1R 出 50%、鎖 +0.3R、止盈二 2.5R）══`);
  console.log(H);
  const base = gen(tf);
  const f = (s, lab) => console.log(row(s, lab));
  f(base, '全部（手續費 0.07%）');
  f(base.filter(al4), '　4H 同向');
  f(base.filter(al1), '　1H 同向');
  f(base.filter(r => al1(r) && al4(r)), '　1H＋4H 同向');
  f(base.filter(r => al1(r) && al4(r) && al(r)), '　1H＋4H 同向＋順 BTC 日線');
  f(base.filter(r => al1(r) && al4(r) && al(r) && r.ext >= 0.14), '　　＋突破延伸 ≥0.14 ATR');
  f(base.filter(r => al1(r) && al4(r) && al(r) && r.ext >= 0.3), '　　＋突破延伸 ≥0.3 ATR');
  const wide = gen(tf, { slFloor: 0.008 });
  f(wide.filter(r => al1(r) && al4(r) && al(r)), '止損下限 0.8%｜1H＋4H＋BTC 日線');
  const lk = gen(tf, { look: 48 });
  f(lk.filter(r => al1(r) && al4(r) && al(r)), '回看 48 根｜1H＋4H＋BTC 日線');
  const t1 = gen(tf, { fee: 0.001 });
  f(t1.filter(r => al1(r) && al4(r) && al(r)), '對照：手續費 0.1%｜1H＋4H＋BTC 日線');
  console.log('');
}

// ── ③ 15m 回踩候選的組合（1H＋4H 同向＋順 BTC 日線）──
console.log('══ ③ 15m 回踩組合（1H＋4H 同向＋順 BTC 日線）══'); console.log(H);
const F = r => al1(r) && al4(r) && al(r);
for (const [o, lab] of [[{ slFloor: 0.008 }, '止損下限 0.8%'], [{ slFloor: 0.008, tp2: 4 }, '止損下限 0.8%、止盈二 4R'], [{ slFloor: 0.008, hold: 96 }, '止損下限 0.8%、持有 96 根'], [{ slFloor: 0.008, slMult: 1.3 }, '止損 1.3ATR／下限 0.8%'], [{ slFloor: 0.01 }, '止損下限 1%']]) {
  const s = gen('15m', o).filter(F);
  console.log(row(s, lab));
  console.log(row(s.filter(r => r.ext >= 0.14), '　＋延伸 ≥0.14'));
  console.log(row(s.filter(r => r.ext >= 0.3), '　＋延伸 ≥0.3'));
}
{ const s = gen('15m', { slFloor: 0.008 }).filter(r => F(r) && r.ext >= 0.3); const mo = r => new Date(r.t).toISOString().slice(0, 7);
  console.log('\n逐月（止損下限 0.8%＋延伸 ≥0.3）：' + [...new Set(s.map(mo))].map(m => { const x = s.filter(r => mo(r) === m); return `${m} ${x.length} 筆 ${fx(exp(x))}`; }).join('　'));
  const per = {}; for (const r of s) (per[r.sym] = per[r.sym] || []).push(r);
  console.log('逐幣：' + Object.entries(per).map(([k, v]) => `${k.replace('/USDT', '')} ${v.length}/${fx(exp(v))}`).join('　')); }

// ── ④ 15m 回踩換成一般單新出場（止盈一 0.4R 出 30%、保本、尾倉 4R）──
console.log('\n══ ④ 15m 回踩＋一般單新出場（成交棒止盈只認收盤；1H＋4H＋BTC 日線）══'); console.log(H);
for (const [o, lab] of [[{ slMult: 1.3, slFloor: 0.008, tp1: 0.4, p1: 0.3, lock: 0, tp2: 4 }, '止損 1.3ATR／0.8%｜0.4R 出 30% 保本｜4R'],
  [{ slMult: 1.3, slFloor: 0.01, tp1: 0.4, p1: 0.3, lock: 0, tp2: 4 }, '止損 1.3ATR／1%｜0.4R 出 30% 保本｜4R'],
  [{ slMult: 1.6, slFloor: 0.01, tp1: 0.4, p1: 0.3, lock: 0, tp2: 4 }, '止損 1.6ATR／1%｜0.4R 出 30% 保本｜4R'],
  [{ slMult: 1.3, slFloor: 0.01, tp1: 0.6, p1: 0.3, lock: 0, tp2: 4 }, '止損 1.3ATR／1%｜0.6R 出 30% 保本｜4R']]) {
  const s = gen('15m', o).filter(F);
  console.log(row(s, lab)); console.log(row(s.filter(r => r.ext >= 0.3), '　＋延伸 ≥0.3'));
}
