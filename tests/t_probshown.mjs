import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-16：預測勝率誠實回測校準（bt14：誠實成交＋回踩專用出場下兩桶實際勝率 ≈ 71.6%）
   ① 無實倉資料：btProbShown(0.69) ≈ 0.717、(0.62) ≈ 0.718，來源寫「誠實回測校準」
   ② 倉位軟門／高勝率門檻用的 btProbCalibrated 在無實倉時仍＝模型值（不改門檻語意）
   ③ 實倉 ≥20 筆：收縮中心改為回測實際值（30 筆全贏 ≥65% 桶 → (30＋20×71.6%)/50）
   ④ Telegram 訊號行顯示「預測勝率 xx%（誠實回測校準…；模型原值 yy%）」 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof btProbShown === 'function', { timeout: 15000 });
const r = await p.evaluate(() => {
  localStorage.setItem('csp_trade_log', '[]'); _tlogRaw = null; _tlogArr = null; try { invalidateLearnCache(); } catch (e) {} _btCalibCache = null;
  const a = btProbShown(0.69), m = btProbShown(0.62), raw = btProbCalibrated(0.69);
  const now = Date.now(); const main = [];
  for (let i = 0; i < 30; i++) { const ts = now - i * 3600e3; main.push({ id: 'w' + i, symbol: 'X/USDT', direction: 'long', status: 'closed', timestamp: ts, entryTime: ts, exitTime: ts + 60e3, entry: 100, sl: 99, tp1: 101, exitPrice: 101, pnlR: 1, outcome: 'tp1', btProb: 0.689 }); }
  localStorage.setItem('csp_trade_log', JSON.stringify(main)); _tlogRaw = null; _tlogArr = null; try { invalidateLearnCache(); } catch (e) {} _btCalibCache = null;
  const live = btProbCalibrated(0.689);
  return { a, m, raw, live };
});
const src = (await import('node:fs')).readFileSync('/home/user/123/js/app.js', 'utf8');
const ok = [
  ['① 無實倉：69% → 約 72%、62% → 約 72%', Math.abs(r.a.pc - 0.717) < 0.002 && Math.abs(r.m.pc - 0.718) < 0.002 && /誠實回測校準/.test(r.a.src) && r.a.live === false],
  ['② 門檻用的校準值無實倉時＝模型值', r.raw.applied === false && r.raw.pc === 0.69],
  ['③ 實倉 30 筆全贏：收縮中心為回測 71.6%', r.live.applied && Math.abs(r.live.pc - (1 * 30 + 20 * 0.716) / 50) < 0.002],
  ['④ 訊號行改顯示校準後勝率＋模型原值', /📈 預測勝率：<b>\$\{Math\.round\(_sh\.pc \* 100\)\}%<\/b>（\$\{_sh\.src\}；模型原值/.test(src)],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
