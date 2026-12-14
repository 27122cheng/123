// 回測 v8（2026-12-14）：快速單「現行模型」逐條重現 + 改動方案比較
// 使用者回報：快速單一直虧。問題：要改學習？加指標？刪指標？還是改成固定模型進出場？
// 重現 buildScalpSetup／scalpRunNow／持倉監控：
//   候選：順勢家族＝15m 方向（收盤對 EMA50）＋ADX≥12＋MACD 同向；回歸家族＝15m ADX≤26，兩個方向都評估
//   型態：C 回踩確認、D 假突破、F 均線回踩（順勢）；E 區間邊緣、G VWAP 回歸、H 衰竭（回歸）——優先序同現行
//   多週期：順勢＝1H 不逆向且 15m/1H 至少 1 個同向；回歸＝1H 不逆反轉方向；BTC 4H 逆向兩家族都擋、BTC 日線逆向擋順勢
//   止損：結構位 ± slMult×ATR(5m)、掃損位迴避、最小距離 1.25%（手續費守門）、風險 >2.5% 不做
//   止盈：止盈一 1R 出 60%（之後止損 +0.5R、追蹤峰值 −0.5R）、止盈二 1.8R（回歸 1.6R 或均值目標）；R/R、淨 R/R、速度、止盈 ATR 距離檢查
//   成交：下一根開盤＋0.03% 滑價；追價 >0.35R 或逆走 >0.8R 作廢；止損釘結構，止盈一不足 1R 時依實際風險重錨
//   出場：保本（浮盈 0.6R）、停滯 20 分 ±0.3R、最長 60 分（≥0.5R 延長追蹤、硬上限 180 分）；同棒先算止損（保守）
//   費用：0.05%／邊（進出場皆計，與 computeTradePnlR 同）；止損出場另加 0.02% 滑價
// 用法：node backtest/bt8.mjs <dataDir>
import { D, ema, atr, adx, rsi, mkHtf, TFMS, stats, print } from './btlib.mjs';

const SYMS = Object.keys(D['5m']).filter(s => ['15m', '1H', '4H', '1D'].every(tf => D[tf][s] && D[tf][s].length > 60) && D['5m'][s].length > 500);
const FEE = 0.0005, SLIP_IN = 0.0003, SLIP_SL = 0.0002;

function macdHist(c) { const f = ema(c, 12), s = ema(c, 26); const m = c.map((_, i) => f[i] - s[i]); const sg = ema(m, 9); return m.map((v, i) => v - sg[i]); }
function prep(bars) { const c = bars.map(b => b[4]); return { e20: ema(c, 20), e50: ema(c, 50), adx: adx(bars), rsi: rsi(bars), macd: macdHist(c), atr: atr(bars), q: mkHtf(bars) }; }

const P = {};
for (const s of SYMS) P[s] = { '15m': prep(D['15m'][s]), '1H': prep(D['1H'][s]), '4H': prep(D['4H'][s]), '1D': prep(D['1D'][s]) };
const BTC = 'BTC/USDT';
const dirOf = (pp, i) => (i < 1 ? 'neutral' : pp.e20[i] > pp.e50[i] * 1.001 ? 'bull' : pp.e20[i] < pp.e50[i] * 0.999 ? 'bear' : 'neutral');
function ctx(sym, t) {
  const p = P[sym], b = P[BTC];
  const i15 = p['15m'].q(t, TFMS['15m']), i1 = p['1H'].q(t, TFMS['1H']);
  const ib4 = b['4H'].q(t, TFMS['4H']), ibd = b['1D'].q(t, TFMS['1D']);
  if (i15 < 60 || i1 < 55 || ib4 < 55 || ibd < 55) return null;
  const b15 = D['15m'][sym][i15];
  return { scoreLong: b15[4] > p['15m'].e50[i15], adx: p['15m'].adx[i15], macd: p['15m'].macd[i15], rsi: p['15m'].rsi[i15],
    s15: dirOf(p['15m'], i15), s1h: dirOf(p['1H'], i1), btc4: dirOf(b['4H'], ib4), btcD: dirOf(b['1D'], ibd) };
}

// 每日錨定 VWAP（UTC 00:00），供 VWAP 回歸
function vwapSeries(bars) { const out = []; let day = -1, pv = 0, vv = 0; for (const b of bars) { const d = Math.floor(b[0] / 86400e3); if (d !== day) { day = d; pv = 0; vv = 0; } const tp = (b[2] + b[3] + b[4]) / 3; pv += tp * b[5]; vv += b[5]; out.push(vv > 0 ? pv / vv : b[4]); } return out; }

const BASE = {
  tf: '5m', modes: ['retest', 'trap', 'pullback', 'range', 'vwapRev', 'exhaust'],
  slMult: 0.7, minRiskPct: 0.0125, maxRiskPct: 0.025, tp1R: 1.0, tp2R: 1.8, rTp1R: 1.0, rTp2R: 1.6, tp1Frac: 0.6, lockR: 0.5, giveR: 0.5,
  beStop: true, beR: 0.6, stallMin: 20, maxHoldMin: 60, hardMin: 180, extendR: 0.5, maxTpAtr: 3.0,
  minAdx: 12, revAdxMax: 26, rsiCap: 78, revRsiHi: 68, vwapDev: 0.022,
  btcD1Trend: true, btc4: true, mtf: true,
  filter: null,      // (feat) => bool，額外過濾
  maxActive: 6, burst: 3, cooldownMin: 15,
};

function detect(bars, i, isLong, family, C, cx, vw) {
  const L = 10; if (i < L + 25) return null;
  const prev = bars.slice(i - L, i), last = bars[i], bs = bars.slice(i - L, i + 1);
  const close = last[4], open = last[1];
  const has = m => C.modes.includes(m);
  const hi = Math.max(...prev.map(b => b[2])), lo = Math.min(...prev.map(b => b[3]));
  let mode = null, level = null, revTarget = null, rangeSpan = null;
  if (family === 'trend') {
    if (has('retest')) { const older = prev.slice(0, -3), recent = prev.slice(-3); const lh = Math.max(...older.map(b => b[2])), ll = Math.min(...older.map(b => b[3]));
      if (isLong) { if (recent.some(b => b[4] > lh) && close >= lh && (close - lh) / lh <= 0.004 && last[3] >= lh * 0.999) { mode = 'retest'; level = lh; } }
      else if (recent.some(b => b[4] < ll) && close <= ll && (ll - close) / ll <= 0.004 && last[2] <= ll * 1.001) { mode = 'retest'; level = ll; } }
    if (!mode && has('trap')) { const base = prev.slice(0, -2), chk = bs.slice(-3); const bh = Math.max(...base.map(b => b[2])), bl = Math.min(...base.map(b => b[3]));
      if (!isLong) { if (chk.some(b => (b[2] - bh) / bh >= 0.0008) && close < bh) { mode = 'trap'; level = bh; } }
      else if (chk.some(b => (bl - b[3]) / bl >= 0.0008) && close > bl) { mode = 'trap'; level = bl; } }
    if (!mode && has('pullback')) { const cl = bs.map(b => b[4]); const k = 2 / 21; let e = cl[0]; const seq = [e]; for (let j = 1; j < cl.length; j++) { e = cl[j] * k + e * (1 - k); seq.push(e); }
      const en = seq[seq.length - 1], ep = seq[Math.max(0, seq.length - 5)];
      const sloped = isLong ? en > ep * 1.0005 : en < ep * 0.9995, side = isLong ? close > en : close < en;
      const touched = bs.slice(-3).some(b => isLong ? b[3] <= en * 1.0015 : b[2] >= en * 0.9985), reclaim = isLong ? close > open : close < open;
      if (sloped && side && touched && reclaim) { mode = 'pullback'; level = isLong ? Math.min(...bs.slice(-3).map(b => b[3])) : Math.max(...bs.slice(-3).map(b => b[2])); } }
  } else {
    if (has('range')) { const w = (hi - lo) / lo; if (w >= 0.028 && w <= 0.035) { const span = hi - lo, bsp = Math.max(1e-12, last[2] - last[3]);
      if (!isLong) { const wick = (last[2] - Math.max(close, open)) / bsp; if (last[2] >= hi - span * 0.18 && close >= hi - span * 0.15 && wick >= 0.5 && close < hi) { mode = 'range'; level = hi; revTarget = (hi + lo) / 2; rangeSpan = span; } }
      else { const wick = (Math.min(close, open) - last[3]) / bsp; if (last[3] <= lo + span * 0.18 && close <= lo + span * 0.15 && wick >= 0.5 && close > lo) { mode = 'range'; level = lo; revTarget = (hi + lo) / 2; rangeSpan = span; } } } }
    if (!mode && has('vwapRev')) { const v = vw[i]; const dev = (close - v) / v; if ((isLong ? dev <= -C.vwapDev : dev >= C.vwapDev) && (isLong ? close > open : close < open)) { mode = 'vwapRev'; level = isLong ? last[3] : last[2]; revTarget = v; } }
    if (!mode && has('exhaust')) { const seq = bars.slice(i - 3, i + 1); const up = !isLong; let chain = true, shrink = true;
      for (let j = 1; j < seq.length; j++) if (up ? !(seq[j][4] > seq[j - 1][4]) : !(seq[j][4] < seq[j - 1][4])) { chain = false; break; }
      if (chain) { const bd = seq.slice(1).map(b => Math.abs(b[4] - b[1])); for (let j = 1; j < bd.length; j++) if (bd[j] > bd[j - 1]) { shrink = false; break; }
        if (shrink && (up ? cx.rsi >= C.revRsiHi : cx.rsi <= 100 - C.revRsiHi)) { mode = 'exhaust'; level = up ? Math.max(...seq.map(b => b[2])) : Math.min(...seq.map(b => b[3])); } } }
  }
  if (!mode) return null;
  return { mode, level, revTarget, rangeSpan, swingLo: Math.min(...prev.slice(-6).map(b => b[3])), swingHi: Math.max(...prev.slice(-6).map(b => b[2])) };
}

function geometry(det, entry, isLong, A, C, family, lastRange) {
  let buf = A * C.slMult; if (det.mode === 'range' && det.rangeSpan > 0) buf = Math.min(buf, det.rangeSpan * 0.15);
  let sl = isLong ? det.level - buf : det.level + buf;
  const hunt = isLong ? det.swingLo : det.swingHi;
  if (Math.abs(sl - hunt) < A * 0.3) { const pu = isLong ? hunt - A * 0.35 : hunt + A * 0.35; if (isLong ? pu < sl : pu > sl) sl = pu; }
  let risk = Math.abs(entry - sl); if (!(risk > 0) || (isLong ? sl >= entry : sl <= entry)) return { why: '止損無效' };
  const minRisk = C.minRiskPct * entry; if (risk < minRisk) { sl = isLong ? entry - minRisk : entry + minRisk; risk = minRisk; }
  if (risk / entry > C.maxRiskPct) return { why: '風險超限' };
  const feeR = 2 * FEE * entry / risk, rev = family === 'revert';
  const t1 = Math.max(1.0, rev ? C.rTp1R : C.tp1R), t2 = rev ? C.rTp2R : C.tp2R;
  const tp1 = entry + (isLong ? 1 : -1) * risk * t1; let tp2 = entry + (isLong ? 1 : -1) * risk * t2;
  if (det.revTarget && (isLong ? det.revTarget < tp2 : det.revTarget > tp2)) tp2 = det.revTarget;
  const rr = Math.abs(tp2 - entry) / risk;
  if (rr < 1.5) return { why: '回歸目標太近' };
  if (isLong ? tp1 > tp2 : tp1 < tp2) return { why: '止盈一超過目標' };
  if (rr - feeR < (rev ? 1.0 : 1.3)) return { why: '扣費後賺賠比不足' };
  if (lastRange >= 2.5 * risk || lastRange / entry >= 0.015) return { why: '速度超出' };
  if (A > 0 && Math.abs(tp1 - entry) / A > C.maxTpAtr) return { why: '波動不足' };
  return { sl, tp1, tp2, risk, t1, t2 };
}

// 出場模擬（逐棒；同棒保守：先止損）
function runTrade(bars, j0, isLong, entry, g, C, barMin) {
  const dir = isLong ? 1 : -1, risk = Math.abs(entry - g.sl);
  let sl = g.sl, tp1Hit = false, be = false, peak = entry, ext = false;
  const exitR = px => dir * (px - entry) / risk;
  const fin = (px, how, j, isSl) => { const pxAdj = isSl ? px * (1 - dir * SLIP_SL) : px;
    const f = C.tp1Frac; const gross = tp1Hit ? f * g.t1 + (1 - f) * exitR(pxAdj) : exitR(pxAdj);
    const fee = (tp1Hit ? (entry + f * g.tp1 + (1 - f) * pxAdj) : (entry + pxAdj)) * FEE / risk;
    return { r: gross - fee, how, bars: j - j0 + 1, tp1Hit }; };
  for (let j = j0; j < bars.length; j++) {
    const b = bars[j], h = b[2], l = b[3], c = b[4]; const held = (j - j0 + 1) * barMin;
    if (isLong ? l <= sl : h >= sl) return fin(sl, tp1Hit ? 'trail' : be ? 'be' : 'sl', j, true);
    const hitTp2 = isLong ? h >= g.tp2 : l <= g.tp2;
    if (hitTp2) { if (!tp1Hit) { tp1Hit = true; } return fin(g.tp2, 'tp2', j, false); }
    if (!tp1Hit && (isLong ? h >= g.tp1 : l <= g.tp1)) { tp1Hit = true; const s2 = entry + dir * risk * C.lockR; if (isLong ? s2 > sl : s2 < sl) sl = s2; }
    peak = isLong ? Math.max(peak, h) : Math.min(peak, l);
    const peakR = dir * (peak - entry) / risk;
    if (C.beStop && !tp1Hit && !be && peakR >= C.beR) { if (isLong ? entry > sl : entry < sl) sl = entry; be = true; }
    if (tp1Hit) { const lock = Math.max(C.lockR, peakR - C.giveR); const tr = entry + dir * lock * risk; if (isLong ? tr > sl : tr < sl) sl = tr; }
    const rc = exitR(c);
    if (held >= C.maxHoldMin) {
      if (rc >= C.extendR && held < C.hardMin) { ext = true; const lock = Math.max(0, peakR - C.giveR); const tr = entry + dir * lock * risk; if (isLong ? tr > sl : tr < sl) sl = tr; }
      else return fin(c, 'maxhold', j, false);
    }
    if (C.stallMin && held >= C.stallMin && !tp1Hit && Math.abs(rc) < 0.3) return fin(c, 'stall', j, false);
  }
  return null;
}

function backtest(cfg) {
  const C = { ...BASE, ...cfg };
  const barMin = C.tf === '5m' ? 5 : 15;
  const sig = [];
  for (const sym of SYMS) {
    const bars = D[C.tf][sym]; const A = atr(bars); const vw = vwapSeries(bars);
    for (let i = 40; i < bars.length - 2; i++) {
      const t = bars[i][0] + TFMS[C.tf];   // 收盤時刻
      const cx = ctx(sym, t); if (!cx) continue;
      const fams = [];
      if (cx.adx >= C.minAdx && (cx.scoreLong ? cx.macd > 0 : cx.macd < 0)) fams.push(['trend', cx.scoreLong]);
      if (cx.adx <= C.revAdxMax) { if (!fams.some(f => f[1] === true)) fams.push(['revert', true]); if (!fams.some(f => f[1] === false)) fams.push(['revert', false]); }
      for (const [family, isLong] of fams) {
        if (C.mtf) {
          if (family === 'trend') { if (cx.s1h === (isLong ? 'bear' : 'bull')) continue; const n = (cx.s15 === (isLong ? 'bull' : 'bear') ? 1 : 0) + (cx.s1h === (isLong ? 'bull' : 'bear') ? 1 : 0); if (n < 1) continue; }
          else if (cx.s1h === (isLong ? 'bear' : 'bull')) continue;
        }
        if (family === 'trend' && (isLong ? cx.rsi >= C.rsiCap : cx.rsi <= 100 - C.rsiCap)) continue;
        if (C.btc4 && sym !== BTC && cx.btc4 === (isLong ? 'bear' : 'bull')) continue;
        if (C.btcD1Trend && family === 'trend' && cx.btcD === (isLong ? 'bear' : 'bull')) continue;
        const det = detect(bars, i, isLong, family, C, cx, vw); if (!det) continue;
        const entry0 = bars[i][4];
        const g0 = geometry(det, entry0, isLong, A[i], C, family, bars[i][2] - bars[i][3]); if (!g0.sl) continue;
        const feat = { sym, t, mode: det.mode, family, isLong, adx: cx.adx, rsi: cx.rsi, s1h: cx.s1h, s15: cx.s15, btcD: cx.btcD, btc4: cx.btc4,
          h: new Date(t).getUTCHours(), riskPct: g0.risk / entry0, atrPct: A[i] / entry0 };
        if (C.filter && !C.filter(feat)) continue;
        // 成交：下一根開盤＋滑價；追價／逆走作廢；止盈一不足 1R 依實際風險重錨
        const fill = bars[i + 1][1] * (1 + (isLong ? 1 : -1) * SLIP_IN);
        const moveR = (isLong ? 1 : -1) * (fill - entry0) / g0.risk;
        if (moveR > 0.35 || moveR < -0.8) continue;
        const risk = Math.abs(fill - g0.sl); if (!(risk > 0) || (isLong ? g0.sl >= fill : g0.sl <= fill)) continue;
        let g = { ...g0, risk };
        if (Math.abs(g.tp1 - fill) / risk < 1.0) { const d = isLong ? 1 : -1; let tp2 = fill + d * risk * Math.max(1.6, g.t2); if (det.revTarget && (isLong ? det.revTarget < tp2 : det.revTarget > tp2)) tp2 = det.revTarget;
          if (Math.abs(tp2 - fill) / risk < 1.5) continue; g = { ...g, tp1: fill + d * risk * g.t1, tp2 }; }
        const res = runTrade(bars, i + 1, isLong, fill, g, C, barMin); if (!res) continue;
        sig.push({ ...feat, ...res, tEnd: bars[Math.min(bars.length - 1, i + res.bars)][0] });
      }
    }
  }
  // 組合層：同幣同時一筆、冷卻、同時在市上限、每輪最多開 burst 筆
  sig.sort((a, b) => a.t - b.t);
  const open = [], lastSig = {}, out = []; const perT = {};
  for (const s of sig) {
    for (let k = open.length - 1; k >= 0; k--) if (open[k].tEnd <= s.t) open.splice(k, 1);
    if (open.some(o => o.sym === s.sym)) continue;
    const ck = s.sym + (s.isLong ? 'L' : 'S'); if (lastSig[ck] && s.t - lastSig[ck] < C.cooldownMin * 60e3) continue;
    if (open.length >= C.maxActive) continue;
    if ((perT[s.t] || 0) >= C.burst) continue;
    perT[s.t] = (perT[s.t] || 0) + 1; lastSig[ck] = s.t; open.push(s); out.push(s);
  }
  return out;
}

const T0 = Math.min(...SYMS.map(s => D['5m'][s][0][0])), T1 = Math.max(...SYMS.map(s => D['5m'][s][D['5m'][s].length - 1][0]));
const fmtD = t => new Date(t).toISOString().slice(0, 10);
console.log(`資料：${SYMS.length} 幣、5m ${fmtD(T0)} ~ ${fmtD(T1)}（${Math.round((T1 - T0) / 86400e3)} 天）`);
const months = rows => { const m = {}; for (const r of rows) { const k = new Date(r.t).toISOString().slice(0, 7); (m[k] = m[k] || []).push(r); } return Object.keys(m).sort().map(k => stats(m[k], '　' + k)); };
const thirds = rows => { const ts = rows.map(r => r.t).sort((a, b) => a - b); if (!ts.length) return [[], [], []]; const a = ts[Math.floor(ts.length / 3)], b = ts[Math.floor(ts.length * 2 / 3)]; return [rows.filter(r => r.t < a), rows.filter(r => r.t >= a && r.t < b), rows.filter(r => r.t >= b)]; };
const line = (rows, label) => { const s = stats(rows, label); const [x, y, z] = thirds(rows).map(r => stats(r, '')); return { ...s, t1: x.exp, t2: y.exp, t3: z.exp }; };
const printT = arr => { console.log(['方案', '筆數', '勝率%', '期望R', '獲利因子', '淨R', '最大回撤R', '前1/3', '中1/3', '後1/3'].join('\t')); for (const s of arr) console.log([s.label, s.n, s.wr ?? '-', s.exp ?? '-', s.pf ?? '-', s.net ?? '-', s.maxDD ?? '-', s.t1 ?? '-', s.t2 ?? '-', s.t3 ?? '-'].join('\t')); console.log(''); };

// ── ① 現行模型 ──
const live = backtest({});
console.log('══ ① 現行快速單模型（6 模式、5m、學習止損取 0.7×ATR）══');
printT([line(live, '現行全部')]);
print(months(live));
console.log('── 分模式 ──'); printT(['retest', 'trap', 'pullback', 'range', 'vwapRev', 'exhaust'].map(m => line(live.filter(r => r.mode === m), m)));
console.log('── 出場方式 ──'); { const c = {}; for (const r of live) c[r.how] = (c[r.how] || 0) + 1; const avg = {}; for (const r of live) { avg[r.how] = (avg[r.how] || 0) + r.r; } console.log(Object.keys(c).map(k => `${k} ${c[k]} 筆 平均 ${(avg[k] / c[k]).toFixed(2)}R`).join('｜')); console.log(''); }
console.log('── 多空 ──'); printT([line(live.filter(r => r.isLong), '多'), line(live.filter(r => !r.isLong), '空')]);
console.log('── 止損距離（手續費佔 R）──'); printT([line(live.filter(r => r.riskPct < 0.0135), '止損 ≈1.25%（被手續費推遠）'), line(live.filter(r => r.riskPct >= 0.0135), '止損 >1.35%（結構本身夠遠）')]);

// ── ② 加／刪指標（過濾條件）──
const F = (label, f) => line(live.filter(f), label);
console.log('══ ② 過濾條件（在現行訊號上加一條）══');
const lnny = h => (h >= 7 && h < 11) || (h >= 12 && h < 16);
printT([
  F('全部', () => true),
  F('倫敦／紐約時段', r => lnny(r.h)),
  F('非亞洲深夜（UTC 0–6 以外）', r => !(r.h >= 0 && r.h < 6)),
  F('1H 同向（順勢回歸）', r => r.s1h === (r.isLong ? 'bull' : 'bear')),
  F('順 BTC 日線', r => r.btcD === (r.isLong ? 'bull' : 'bear')),
  F('15m ADX<20', r => r.adx < 20), F('15m ADX 20–30', r => r.adx >= 20 && r.adx < 30), F('15m ADX≥30', r => r.adx >= 30),
  F('ATR(5m)≥0.4% 價格（波動夠，手續費佔比低）', r => r.atrPct >= 0.004), F('ATR(5m)<0.4%', r => r.atrPct < 0.004),
  F('止損 ≥1.35%', r => r.riskPct >= 0.0135),
]);

// ── ③ 刪模式／刪條件、出場、止損寬度 ──
console.log('══ ③ 結構性改動（重新跑整個回測）══');
const variants = [
  ['刪掉 MTF 多週期檢查', { mtf: false }], ['刪掉 BTC 4H／日線過濾', { btc4: false, btcD1Trend: false }],
  ['不保本（beStop 關）', { beStop: false }], ['無停滯出場', { stallMin: 0 }], ['最長持有 120 分', { maxHoldMin: 120 }],
  ['止盈 1.5R／2.5R', { tp1R: 1.5, tp2R: 2.5, rTp1R: 1.5, rTp2R: 2.5 }], ['單一止盈 1.5R 全出', { tp1R: 1.5, tp2R: 1.5, rTp1R: 1.5, rTp2R: 1.5, tp1Frac: 1 }],
  ['止損 1.0×ATR', { slMult: 1.0 }], ['止損 1.3×ATR', { slMult: 1.3 }], ['最小止損 0.8%（手續費佔 12%）', { minRiskPct: 0.008 }],
  ['只做假突破（trap）', { modes: ['trap'] }], ['只做回歸三模式', { modes: ['range', 'vwapRev', 'exhaust'] }], ['只做順勢三模式', { modes: ['retest', 'trap', 'pullback'] }],
];
printT([line(live, '現行'), ...variants.map(([l, c]) => line(backtest(c), l))]);

// ── ④ 改到 15m（同型態，手續費佔比降到三分之一）──
console.log('══ ④ 同一套型態改在 15m（持有時間 ×3）══');
const m15 = { tf: '15m', stallMin: 60, maxHoldMin: 180, hardMin: 540, minRiskPct: 0.0125 };
const r15 = backtest(m15);
printT([line(r15, '15m 全部'), ...['retest', 'trap', 'pullback', 'range', 'vwapRev', 'exhaust'].map(m => line(r15.filter(r => r.mode === m), '15m ' + m))]);
print(months(r15));
// ── ⑤ 固定模型候選：一般單已證實的「突破停損單」搬到 15m（同一套結構，持有短）──
//   回看 N 根高／低點，收盤突破且收在開盤之上（做空鏡像），之後 4 根內觸及「突破位 ± 0.05×ATR」才成交（停損單）；
//   止損 max(slMult×ATR, slFloor)；止盈一 1R 出 50%（止損鎖 +0.3R），止盈二 2.5R；最長 hold 根
function genBrk(tf, { look = 12, slMult = 1.0, slFloor = 0.01, hold = 24, tp1 = 1.0, tp2 = 2.5, p1 = 0.5, lock = 0.3, trendTf = '1H', btcD = true, btc4 = false, minAdx = 0, liveFill = false, wait = 4 } = {}) {
  const out = [];
  for (const sym of SYMS) {
    const b = D[tf][sym]; const A = atr(b); const lastK = { 1: -100, 0: -100 };
    const pt = P[sym][trendTf], pb = P[BTC]['1D'], pb4 = P[BTC]['4H'], p15 = P[sym]['15m'];
    for (let i = 60; i < b.length - 6; i++) {
      const t = b[i][0] + TFMS[tf];
      const it = pt.q(t, TFMS[trendTf]), ib = pb.q(t, TFMS['1D']), ib4 = pb4.q(t, TFMS['4H']), i15 = p15.q(t, TFMS['15m']);
      if (it < 55 || ib < 55 || ib4 < 55 || i15 < 30) continue;
      for (const isLong of [true, false]) {
        const key = isLong ? 1 : 0; if (i - lastK[key] < 6) continue;
        const td = dirOf(pt, it); if (td !== (isLong ? 'bull' : 'bear')) continue;
        if (btcD && sym !== BTC && dirOf(pb, ib) === (isLong ? 'bear' : 'bull')) continue;
        if (btc4 && sym !== BTC && dirOf(pb4, ib4) === (isLong ? 'bear' : 'bull')) continue;
        if (minAdx && p15.adx[i15] < minAdx) continue;
        let lvl = isLong ? -Infinity : Infinity; for (let k = i - look; k < i; k++) lvl = isLong ? Math.max(lvl, b[k][2]) : Math.min(lvl, b[k][3]);
        const brk = isLong ? b[i][4] > lvl && b[i][4] > b[i][1] : b[i][4] < lvl && b[i][4] < b[i][1]; if (!brk) continue;
        lastK[key] = i;
        const trig = isLong ? lvl + 0.05 * A[i] : lvl - 0.05 * A[i]; let k = -1;
        // liveFill＝與一般單實盤同規則：突破棒收盤仍在觸發位內側（否則 api.js 判定 crossed、不掛單）；
        // 之後某根「開在內側、盤中穿過觸發位」才在觸發價成交；開盤就已在外側＝早已穿過，不追
        if (liveFill && (isLong ? b[i][4] >= trig : b[i][4] <= trig)) continue;
        let gapSkip = false;
        for (let j = i + 1; j <= Math.min(b.length - 1, i + wait); j++) {
          if (isLong ? b[j][2] >= trig : b[j][3] <= trig) { if (liveFill && (isLong ? b[j][1] >= trig : b[j][1] <= trig)) gapSkip = true; else k = j; break; }
        }
        if (k < 0 || gapSkip) continue;
        const entry = isLong ? Math.max(trig, b[k][1]) : Math.min(trig, b[k][1]);   // 跳空開在觸發位之外 → 以開盤成交（不給觸發價）
        const fill = entry * (1 + (isLong ? 1 : -1) * SLIP_IN);
        const risk = Math.max(slMult * A[i], slFloor * fill); const sl = isLong ? fill - risk : fill + risk;
        const g = { sl, tp1: fill + (isLong ? 1 : -1) * risk * tp1, tp2: fill + (isLong ? 1 : -1) * risk * tp2, t1: tp1, t2: tp2 };
        const C = { ...BASE, tp1Frac: p1, lockR: lock, giveR: 99, beStop: false, stallMin: 0, maxHoldMin: hold * TFMS[tf] / 60e3, hardMin: hold * TFMS[tf] / 60e3, extendR: 99 };
        const r = runTrade(b, k, isLong, fill, g, C, TFMS[tf] / 60e3); if (r) out.push({ ...r, t, sym, isLong, riskPct: risk / fill, h: new Date(t).getUTCHours() });
      }
    }
  }
  return out;
}
console.log('══ ⑤ 固定模型候選：一般單的「突破停損單」搬到 15m／5m ══');
printT([
  line(genBrk('15m', {}), '15m 突破｜1H 趨勢同向＋順 BTC 日線'),
  line(genBrk('15m', { trendTf: '4H' }), '15m 突破｜4H 趨勢同向＋順 BTC 日線'),
  line(genBrk('15m', { trendTf: '4H', btc4: true }), '15m 突破｜4H 同向＋BTC 日線＋BTC 4H'),
  line(genBrk('15m', { trendTf: '4H', minAdx: 20 }), '15m 突破｜4H 同向＋BTC 日線＋15m ADX≥20'),
  line(genBrk('15m', { trendTf: '4H', look: 20 }), '15m 突破｜4H 同向｜回看 20'),
  line(genBrk('15m', { trendTf: '4H', hold: 48 }), '15m 突破｜4H 同向｜最長 12 小時'),
  line(genBrk('15m', { trendTf: '4H', slMult: 1.5 }), '15m 突破｜4H 同向｜止損 1.5×ATR'),
  line(genBrk('5m', { trendTf: '1H', hold: 36 }), '5m 突破｜1H 同向＋順 BTC 日線（3 小時）'),
]);
console.log('── 實盤成交規則（liveFill：突破棒收在觸發位內側、之後盤中穿過才成交，開盤已穿過不追）──');
printT([
  line(genBrk('15m', { liveFill: true }), '15m 突破 liveFill｜1H 同向＋BTC 日線'),
  line(genBrk('15m', { liveFill: true, trendTf: '4H' }), '15m 突破 liveFill｜4H 同向＋BTC 日線'),
  line(genBrk('15m', { liveFill: true, trendTf: '4H', minAdx: 20 }), '15m 突破 liveFill｜4H 同向＋ADX≥20'),
  line(genBrk('5m', { liveFill: true, hold: 36 }), '5m 突破 liveFill｜1H 同向＋BTC 日線'),
]);
// ── ⑥ 一般單 1H 突破模型（bt4 genH1 同參數：回看 12、4H 同向、止損 max(1ATR,1%)、1R 出 50% 鎖 0.3、2.5R、最長 72 根）──
console.log('══ ⑥ 一般單 1H 突破：舊回測成交假設 vs 實盤成交規則 ══');
{ const o = { look: 12, hold: 72, trendTf: '4H', btcD: true };
  printT([
    line(genBrk('1H', { ...o }), '1H 突破｜開盤已穿過以開盤價成交'),
    line(genBrk('1H', { ...o, liveFill: true }), '1H 突破｜實盤規則（liveFill）'),
    line(genBrk('1H', { ...o, liveFill: true, wait: 3 }), '1H 突破｜實盤規則＋只等 3 根（api.js 看最近 4 根）'),
  ]); }
export { backtest, line, printT, months, BASE, genBrk };
