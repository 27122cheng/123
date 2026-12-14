import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 2026-12-14：快速單「先證明、再發送」
   ① 樣本不足 → 觀察；② 30 筆整體負期望 → 觀察；③ 整體正但最近 20 筆負 → 觀察；④ 整體正、最近也正 → 實發
   ⑤ 觀察單 sendScalpTelegram 完全不送出（攔 fetch）；實發單照送 */
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof scalpModeLive === 'function' && typeof saveScalpLog === 'function', { timeout: 15000 });
const r = await p.evaluate(async () => {
  const mk = (mode, rs) => rs.map((x, i) => ({ id: `${mode}-${i}-${Math.random()}`, symbol: 'X/USDT', mode, status: 'closed', direction: 'long', pnlR: x, outcome: x > 0 ? 'tp1' : 'sl', exitTime: 1e12 + i * 6e4, timestamp: 1e12 + i * 6e4 }));
  const rows = [
    ...mk('retest', Array(12).fill(0.5)),                                   // 樣本不足
    ...mk('trap', [...Array(15).fill(0.6), ...Array(15).fill(-0.8)]),       // 整體負
    ...mk('pullback', [...Array(20).fill(1.2), ...Array(20).fill(-0.2)]),  // 整體正、最近 20 筆負
    ...mk('vwapRev', [...Array(15).fill(-0.5), ...Array(20).fill(0.6)]),   // 整體正、最近也正
  ];
  saveScalpLog(rows);
  const o = {}; for (const m of ['retest', 'trap', 'pullback', 'vwapRev']) o[m] = scalpModeLive(m);
  // ⑤ Telegram 攔截
  const sent = []; const of = window.fetch; window.fetch = (u, opt) => { if (String(u).includes('api.telegram.org')) { sent.push(u); return Promise.resolve(new Response('{"ok":true}')); } return of(u, opt); };
  saveSettings({ notifScalp: true, tgToken2: 'x:y', tgChatId2: '1' });
  const t = { symbol: 'X/USDT', direction: 'long', entry: 1, sl: 0.98, tp1: 1.02, tp2: 1.04, mode: 'trap', note: 'n' };
  sendScalpTelegram({ ...t, paper: true }, 'open'); sendScalpTelegram({ ...t, paper: true }, 'close');
  await new Promise(r => setTimeout(r, 50)); const paperSent = sent.length;
  sendScalpTelegram({ ...t, paper: false }, 'open'); await new Promise(r => setTimeout(r, 50));
  window.fetch = of;
  let chips = ''; try { chips = _scalpModePanel(); } catch(e) { chips = 'ERR ' + e.message; }
  return { o, paperSent, liveSent: sent.length - paperSent, chipObs: chips.includes('觀察'), chipLive: chips.includes('實發') };
});
const ok = [
  ['① 樣本不足 → 觀察', r.o.retest.live === false && /12\/30/.test(r.o.retest.why)],
  ['② 整體負 → 觀察', r.o.trap.live === false && r.o.trap.exp < 0],
  ['③ 最近 20 筆負 → 觀察', r.o.pullback.live === false && r.o.pullback.exp > 0 && r.o.pullback.recent < 0],
  ['④ 整體正＋最近正 → 實發', r.o.vwapRev.live === true],
  ['⑤ 觀察單不發 Telegram、實發單照發', r.paperSent === 0 && r.liveSent === 1],
  ['⑥ 面板顯示 實發／觀察', r.chipObs && r.chipLive],
  ['無頁面錯誤', errs.length === 0],
];
for (const [n, v] of ok) console.log(v ? 'PASS' : 'FAIL', n);
if (!ok.every(x => x[1])) console.log(JSON.stringify(r, null, 1), errs);
await b.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
