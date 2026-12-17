// bt16（2026-12-17）：快速單現行 6 模式（bt8 忠實重放）換成一般單的高勝率出場（0.4R 出 30%、保本、不追蹤），以及搬到 15m
// 用法：node backtest/bt16.mjs <dataDir>（市價下一根開盤成交，沒有限價成交棒偏差）
const _l = console.log; console.log = () => {}; const M = await import('./bt8.mjs'); console.log = _l;
const { backtest } = M;
const st = a => { const n = a.length; let eq = 0, pk = 0, dd = 0; const s = [...a].sort((x, y) => x.t - y.t); for (const x of s) { eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } return `${n} 筆 勝${(a.filter(x => x.r > 0.001).length / n * 100).toFixed(1)}% ${(eq / n).toFixed(3)}R 淨${eq.toFixed(0)} DD${dd.toFixed(0)}`; };
const half = a => { const s = [...a].sort((x, y) => x.t - y.t); const m = s[s.length >> 1].t; return [s.filter(x => x.t < m), s.filter(x => x.t >= m)]; };
const V = [
  ['現行', {}],
  ['高勝率出場 0.4R/30%/保本/尾2R/60分', { tp1R: 0.4, rTp1R: 0.4, tp1Frac: 0.3, lockR: 0, giveR: 99, beStop: false, stallMin: 0, tp2R: 2, rTp2R: 2 }],
  ['高勝率出場 0.4R/30%/保本/尾4R/180分', { tp1R: 0.4, rTp1R: 0.4, tp1Frac: 0.3, lockR: 0, giveR: 99, beStop: false, stallMin: 0, tp2R: 4, rTp2R: 4, maxHoldMin: 180, hardMin: 180 }],
  ['0.6R/50%/保本/尾2R', { tp1R: 0.6, rTp1R: 0.6, tp1Frac: 0.5, lockR: 0, giveR: 99, beStop: false, stallMin: 0, tp2R: 2, rTp2R: 2 }],
  ['15m 高勝率出場 0.4R/30%/尾4R/9h', { tf: '15m', tp1R: 0.4, rTp1R: 0.4, tp1Frac: 0.3, lockR: 0, giveR: 99, beStop: false, stallMin: 0, tp2R: 4, rTp2R: 4, maxHoldMin: 540, hardMin: 540 }],
];
for (const [l, c] of V) { const r = backtest(c); const [a, b] = half(r); console.log(l.padEnd(36), st(r), '｜', st(a), '｜', st(b)); }
