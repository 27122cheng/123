// bt10（2026-12-15）：籌碼面／大戶動向對「1H 突破回踩」（線上一般單模型，誠實成交）有沒有預測力
// 用法：node backtest/bt10.mjs <dataDir>
// 可用歷史：資金費率約 98 天；多空人數比、持倉量只有 30 天（OKX rubik 端點上限）→ 樣本小，只當方向性證據
// 防偷看：所有籌碼數值取「成交棒開盤前 1 小時」以前最後一筆
process.env.BT9_LIB = '1';
const { genRetest, line, head, probOf, al, EX } = await import('./bt9.mjs');
const { CH, mkIdx } = await import('./btlib.mjs');

const rows = genRetest({ off: 0, maxDist: 0.03, fly: true, ex: { ...EX, tp2: 4.0 } });
const _q = {};
function chips(sym, t) {
  const c = CH && CH[sym]; if (!c) return {};
  if (!_q[sym]) _q[sym] = { f: mkIdx(c.funding.map(x => x[0])), l: mkIdx(c.lsRatio.map(x => x[0])), o: mkIdx(c.oi.map(x => x[0])) };
  const q = _q[sym], out = {};
  const fi = q.f(t, 0); if (fi >= 0 && t - c.funding[fi][0] < 9 * 3600e3) { out.fund = c.funding[fi][1]; if (fi >= 3) out.fund3 = (c.funding[fi][1] + c.funding[fi - 1][1] + c.funding[fi - 2][1]) / 3; }
  const li = q.l(t, 3600e3); if (li >= 24 && t - c.lsRatio[li][0] < 3 * 3600e3) { out.ls = c.lsRatio[li][1]; out.lsChg = c.lsRatio[li][1] - c.lsRatio[li - 24][1]; }
  const oi = q.o(t, 3600e3); if (oi >= 24 && t - c.oi[oi][0] < 3 * 3600e3) out.oiChg = c.oi[oi][1] / c.oi[oi - 24][1] - 1;
  return out;
}
for (const r of rows) {
  const ch = chips(r.sym, r.t - 3600e3); const s = r.isLong ? 1 : -1;
  r.fund = ch.fund; r.fund3 = ch.fund3;
  r.fundDir = ch.fund != null ? s * ch.fund : null;           // >0＝同方向的人在付費（擁擠）
  r.lsDir = ch.ls > 0 ? (r.isLong ? ch.ls : 1 / ch.ls) : null; // >1＝帳戶多數站在同一邊（散戶同向）
  r.lsChgDir = ch.lsChg != null ? s * ch.lsChg : null;
  r.oiChg = ch.oiChg;
  r.p = probOf(r); r.hot = r.isLong ? r.c.h1Rsi >= 65 : r.c.h1Rsi <= 35;
}
const gated = r => al(r) && r.c.adx4 >= 20 && (r.p >= 0.65 || r.hot);
const show = (set, title) => {
  console.log(`══ ${title} ══`); head();
  const has = k => set.filter(r => r[k] != null);
  const F = has('fundDir');
  console.log(line(F, `有資金費率的樣本`));
  console.log(line(F.filter(r => r.fundDir > 0.0001), '　同向擁擠：同方向付費 >0.01%/8h'));
  console.log(line(F.filter(r => r.fundDir > 0 && r.fundDir <= 0.0001), '　同向付費 0～0.01%'));
  console.log(line(F.filter(r => r.fundDir <= 0), '　反向付費（逆勢者擁擠／我方收費）'));
  const L = has('lsDir');
  console.log(line(L, `有多空人數比的樣本（30 天）`));
  console.log(line(L.filter(r => r.lsDir < 1), '　人數比反向（現行 ×0.7）'));
  console.log(line(L.filter(r => r.lsDir >= 1 && r.lsDir < 2), '　人數比同向 1～2'));
  console.log(line(L.filter(r => r.lsDir >= 2), '　人數比同向 ≥2（散戶一面倒）'));
  console.log(line(L.filter(r => r.lsChgDir > 0), '　24h 人數比往同向增加'));
  console.log(line(L.filter(r => r.lsChgDir <= 0), '　24h 人數比往反向移動'));
  const O = has('oiChg');
  console.log(line(O.filter(r => r.oiChg > 0.03), '　持倉量 24h +3% 以上（新錢進場）'));
  console.log(line(O.filter(r => r.oiChg >= -0.03 && r.oiChg <= 0.03), '　持倉量 24h ±3%'));
  console.log(line(O.filter(r => r.oiChg < -0.03), '　持倉量 24h −3% 以下（平倉／去槓桿）'));
  console.log('');
};
show(rows, '1H 突破回踩（全部）');
show(rows.filter(gated), '1H 突破回踩（線上閘門後：順 BTC 日線＋ADX≥20＋高勝率門檻）');

// ── 資金費率 × 多空分開（「反向付費」那桶幾乎全是空單，需拆開看）──
for (const [set, tt] of [[rows, '全部'], [rows.filter(gated), '閘門後']]) {
  console.log(`══ 資金費率 × 多空分開（${tt}）══`); head();
  for (const side of [true, false]) {
    const S = set.filter(r => r.isLong === side && r.fund != null); const n = side ? '多' : '空';
    console.log(line(S, `${n} 全部（有費率）`));
    console.log(line(S.filter(r => r.fundDir > 0.0001), `${n}｜我方付費 >0.01%（同向擁擠）`));
    console.log(line(S.filter(r => r.fundDir > 0 && r.fundDir <= 0.0001), `${n}｜我方付費 0～0.01%`));
    console.log(line(S.filter(r => r.fundDir <= 0), `${n}｜我方收費（對手擁擠）`));
  }
  console.log('');
}
// ── 多空人數比的分布：幾乎永遠 >1 → 用 >1／<1 判斷「同向／反向」等於判斷多空方向 ──
{ const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }; let all = [];
  console.log('══ 多空人數比分布（30 天）══');
  for (const s of Object.keys(CH)) { const v = CH[s].lsRatio.map(x => x[1]); if (!v.length) continue; all = all.concat(v); console.log(`${s.padEnd(10)} 中位 ${med(v).toFixed(2)}　最小 ${Math.min(...v).toFixed(2)}　<1 的比例 ${(v.filter(x => x < 1).length / v.length * 100).toFixed(0)}%`); }
  console.log(`全部 ${all.length} 小時 <1 的比例 ${(all.filter(x => x < 1).length / all.length * 100).toFixed(1)}%\n`); }
// ── 相對全市場中位數的人數比，與分層門檻裡 ls 因子的三種寫法 ──
{ const syms = Object.keys(CH).filter(s => CH[s].lsRatio.length); const Q = {}; for (const s of syms) Q[s] = mkIdx(CH[s].lsRatio.map(x => x[0]));
  const lsAt = (s, t) => { const i = Q[s] ? Q[s](t, 3600e3) : -1; return i >= 0 && t - CH[s].lsRatio[i][0] < 3 * 3600e3 ? CH[s].lsRatio[i][1] : null; };
  const medAt = t => { const v = syms.map(s => lsAt(s, t)).filter(x => x > 0).sort((a, b) => a - b); return v.length >= 8 ? v[Math.floor(v.length / 2)] : null; };
  const lg = p => Math.log(p / (1 - p)), sg = z => 1 / (1 + Math.exp(-z)); const S = [];
  for (const r of rows) { const t = r.t - 3600e3; const ls = lsAt(r.sym, t), md = medAt(t); if (!(ls > 0 && md > 0)) continue;
    const raw = Math.max(-1, Math.min(1, r.isLong ? ls - 1 : 1 - ls)), rel = Math.max(-1, Math.min(1, (r.isLong ? 1 : -1) * Math.log(ls / md) * 2));
    const z0 = lg(r.p) - 0.222 * raw; r.pZero = sg(z0); r.pRel = sg(z0 + 0.222 * rel); r.rel = ls / md; S.push(r); }
  const base = S.filter(r => al(r) && r.c.adx4 >= 20);
  console.log(`══ 多空人數比相對全市場（有資料 ${S.length} 筆，硬門後 ${base.length} 筆）══`); head();
  console.log(line(base, '硬門後（不分層）'));
  console.log(line(base.filter(r => r.p >= 0.65 || r.hot), '分層｜ls 舊式（絕對值＝多空方向）'));
  console.log(line(base.filter(r => r.pZero >= 0.65 || r.hot), '分層｜ls 歸零'));
  console.log(line(base.filter(r => r.pRel >= 0.65 || r.hot), '分層｜ls 相對全市場（12/15 上線）'));
  console.log(line(S.filter(r => (r.isLong ? r.rel > 1.15 : r.rel < 0.87)), '全部｜散戶相對擁擠在我方'));
  console.log(line(S.filter(r => (r.isLong ? r.rel < 0.87 : r.rel > 1.15)), '全部｜散戶相對擁擠在對手方'));
  console.log(line(S.filter(r => r.rel >= 0.87 && r.rel <= 1.15), '全部｜與市場相近')); }
