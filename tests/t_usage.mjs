// 2026-12-25 連動與使用條件驗證（使用者：「網站漏洞修復檢查是否各部分有連動且正常運行」）
//  ① 前端 ↔ 真正的 api/master.js（Playwright 攔截 /api/master，交給後端模組處理，KV 用記憶體模擬）：
//     有 MASTER_KEY 時：沒金鑰接手 → 401、本裝置不會誤當主機（舊版會）、設定頁顯示金鑰不符；填對金鑰 → 接手成功；
//     心跳過期 → 自動接手帶金鑰；清除雲端資料帶金鑰；雲端存了惡意 ua → 主機狀態／持倉頁原因都不會變成 HTML
//  ② 交易可行性自檢列出：訊號主機、雲端金鑰、一般單模型、快速單模式
//  ③ bt19：1H 突破回踩跳過同向 20 分鐘間隔（同向上限仍有效）、低品質時段不縮倉、週末做多 ×0.5（與 POC 持平疊加 → 不建，警報路徑同標準）
//  ④ vercel.json 安全標頭與 Reporting-Endpoints 並存；電腦守護程式認得「iOS」裝置標籤
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const ROOT = new URL('..', import.meta.url).pathname;

// ── 後端：真正的 api/master.js，KV 用記憶體 ──
const store = {};
globalThis.fetch = async (url, opt) => { const c = JSON.parse(opt.body);
  if (c[0] === 'SET') store[c[1]] = c[2];
  if (c[0] === 'GET') return { ok: true, json: async () => ({ result: store[c[1]] || null }) };
  if (c[0] === 'DEL') { const had = c[1] in store; delete store[c[1]]; return { ok: true, json: async () => ({ result: had ? 1 : 0 }) }; }
  return { ok: true, json: async () => ({ result: 'OK' }) }; };
process.env.KV_REST_API_URL = 'https://kv.test'; process.env.KV_REST_API_TOKEN = 't'; process.env.MASTER_KEY = 'k3y-for-test-only';
const handler = require(ROOT + 'api/master.js');
const KEY = 'csp:signal_master';
const calls = [];

const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.route('**/api/master*', async route => {
  const rq = route.request(); const h = rq.headers();
  const res = { code: 200, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.body = x; return this; }, end() { return this; } };
  await handler({ method: rq.method(), headers: h, body: rq.postData() || undefined }, res);
  calls.push({ m: rq.method(), key: h['x-master-key'] || null, code: res.code });
  await route.fulfill({ status: res.code, contentType: 'application/json', body: JSON.stringify(res.body) });
});
await p.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof refreshCloudMaster === 'function' && typeof claimSignalMaster === 'function', { timeout: 20000 });
await p.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });

// ① a：另一台裝置是有效主機；本裝置沒金鑰
store[KEY] = JSON.stringify({ id: 'otherDevice123', ts: Date.now(), ua: 'Windows · Chrome' });
const a = await p.evaluate(async () => {
  saveSettings({ signalMaster: true, cloudSync: true, cloudKey: '' }); _lastInteractAt = Date.now();
  await refreshCloudMaster();
  const before = { ok: _cloudOk, master: isSignalMaster() };
  await claimSignalMaster();
  const st = document.getElementById('signal-master-status'); renderSignalMasterStatus();
  return { before, after: { ok: _cloudOk, master: isSignalMaster(), keyBad: _cloudKeyBad, warn: (st?.textContent || '').includes('雲端寫入金鑰不符') } };
});
if (!a.before.ok || a.before.master) throw new Error('另一台是主機時本裝置不應發送：' + JSON.stringify(a));
if (a.after.master || !a.after.ok || !a.after.keyBad || !a.after.warn) throw new Error('金鑰不符接手：不應誤當主機、雲端狀態不變、要顯示警告：' + JSON.stringify(a));
if (JSON.parse(store[KEY]).id !== 'otherDevice123') throw new Error('401 不應改動雲端主機');
console.log('✓ 金鑰不符時按「設為訊號主機」→ 401：雲端主機不變、本裝置不會誤當主機（舊版會在 30 秒內與真主機重複發送）、設定頁紅字提示');

// ① b：填對金鑰 → 接手
const bb = await p.evaluate(async () => { saveSettings({ cloudKey: 'k3y-for-test-only' }); await claimSignalMaster(); return { master: isSignalMaster(), keyBad: _cloudKeyBad, id: _TAB_ID }; });
const saved = JSON.parse(store[KEY]);
if (!bb.master || bb.keyBad || saved.id !== bb.id || /[<>]/.test(saved.ua) || !saved.ua.includes('·')) throw new Error('填對金鑰應接手成功：' + JSON.stringify([bb, saved]));
console.log(`✓ 填對金鑰 → 接手成功（雲端存 id＝本分頁、ua「${saved.ua}」）`);

// ① c：主機心跳過期 → 自動接手（帶金鑰）
store[KEY] = JSON.stringify({ id: 'deadHost999', ts: Date.now() - 60 * 60e3, ua: 'Mac · Safari' });
const c = await p.evaluate(async () => { _masterBeatAt = 0; await refreshCloudMaster(); return { master: isSignalMaster(), id: _TAB_ID }; });
const lastPost = calls.filter(x => x.m === 'POST').pop();
if (!c.master || JSON.parse(store[KEY]).id !== c.id || lastPost.key !== 'k3y-for-test-only' || lastPost.code !== 200) throw new Error('過期應自動接手並帶金鑰：' + JSON.stringify([c, lastPost]));
console.log('✓ 主機心跳過期 → 自動接手，POST 帶 x-master-key，後端 200');

// ① d：雲端存了惡意 ua（修正前寫入）→ 讀出清洗；持倉頁「為何沒發送」原因不含 HTML
store[KEY] = JSON.stringify({ id: 'evilDevice42', ts: Date.now(), ua: '<img src=x onerror="window.__pwn=1">' });
const d = await p.evaluate(async () => { window.__pwn = 0; await refreshCloudMaster(); const br = signalMasterBlockReason(); renderSignalMasterStatus();
  await new Promise(r => setTimeout(r, 200)); return { why: br && br.why, pwn: window.__pwn, imgs: document.querySelectorAll('#signal-master-status img').length, master: isSignalMaster() }; });
if (!d.why || /[<>]/.test(d.why) || d.pwn || d.imgs || d.master) throw new Error('惡意 ua 應被清洗：' + JSON.stringify(d));
console.log(`✓ 雲端惡意 ua → 後端讀出清洗＋前端入口再洗＋顯示跳脫；持倉頁原因「${d.why.slice(0, 40)}…」`);

// ① e：清除雲端資料（帶金鑰）
const e = await p.evaluate(async () => { const r = await clearCloudMasterData(); return r; });
const lastDel = calls.filter(x => x.m === 'DELETE').pop();
if (!e.ok || store[KEY] || lastDel.key !== 'k3y-for-test-only' || lastDel.code !== 200) throw new Error('清除雲端應帶金鑰並成功：' + JSON.stringify([e, lastDel]));
console.log('✓ 清除雲端資料 → DELETE 帶金鑰、後端 200、KV 已清空');

// ② 交易可行性自檢
const f = await p.evaluate(() => { saveSettings({ cloudSync: true }); _cloudKeyBad = true; const r1 = tradeFeasibility(); _cloudKeyBad = false; const r2 = tradeFeasibility();
  const names = o => [...o.blocking, ...o.warnings, ...o.ok].map(x => x.name);
  return { n1: names(r1), blk1: r1.blocking.map(x => x.name), n2: names(r2), model: [...r2.ok].find(x => x.name === '一般單模型')?.detail || '', rr: (r2.structural?.regimes || []).find(x => x.label.includes('1H 突破回踩')) }; });
for (const k of ['訊號主機', '一般單模型', '快速單', '一般單價格來源']) if (!f.n2.includes(k)) throw new Error('自檢缺「' + k + '」：' + JSON.stringify(f.n2));
if (!f.blk1.includes('雲端寫入金鑰') || !f.model.includes('POC 持平') || !f.model.includes('週末做多') || !f.rr || !(f.rr.blend > 2.5)) throw new Error('自檢內容錯：' + JSON.stringify(f));
console.log(`✓ 交易可行性自檢：新增訊號主機／雲端金鑰／價格來源／一般單模型／快速單；R/R 表加入線上 1H 突破回踩（加權 ${f.rr.blend}R）`);

// ③ 同向間隔、時段、週末做多
const MK = `(s, score) => ({
  symbol: s, price: '100', score, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
  ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, width: 7 },
  signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57, h4Adx: 30,
  dayStruct: { dir: 'up', hh: true, hl: true, lastHigh: 110, lastLow: 94, r2: 0.7, pivots: 6 }, h4Struct: { dir: 'up', hh: true, hl: true, lastHigh: 108, lastLow: 96, r2: 0.6, pivots: 5 },
  struct15: { dir: 'up', pivots: 5 }, nakedK: { tags: ['多頭吞噬'], bullEngulf: true }, wickSupports: [97.5, 96.8], wickResistances: [105.2, 107.5],
  h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: Date.now() + 8 * 3600e3 }, h1Atr: 0.9,
  derivData: { fundingRate: -0.0003, takerBuySell: 1.12, topLongRatio: 0.58, openInterest: 5e7 } })`;
const g = await p.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const SAT = Date.UTC(2026, 11, 26, 10), FRI = Date.UTC(2026, 11, 25, 10);
  const _realCal = (isL, now) => { const d = new Date(now).getUTCDay(); return (isL && (d === 0 || d === 6)) ? [{ reason: '週末做多', mult: MAIN_WKEND_LONG_MULT }] : []; };
  const run = async ({ prior = [], kz = 'high', day = FRI, mp = null } = {}) => {
    const now = Date.now();
    isSignalMaster = () => true; computeKillZone = () => ({ quality: kz, zone: 'x', label: 'x' });
    mainCalendarSoft = (isL) => _realCal(isL, day);
    getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
    getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
    _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
    localStorage.setItem(TRADE_LOG_KEY, JSON.stringify(prior)); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
    _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0;
    const btc = mkCoin('BTC/USDT', 62); _btcD1Dir = 'bull';
    const al = mkCoin('UC/USDT', 74); al.change24h = 4.5; if (mp) al.h1Rt.mp = mp;
    state.data = [btc, al]; for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
    updateMarketContext(state.data); _rsRank = { 'UC/USDT': 70 }; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
    delete _tradeSetupCache['UC/USDT'];
    await recordSignalsFromScan(state.data);
    const fn = JSON.parse(localStorage.getItem('csp_scan_funnel') || '{}'); const t = loadTradeLog().find(x => x.symbol === 'UC/USDT' && x.status === 'pending');
    return { built: !!t, mult: t?.softMult, gates: t?.softGates || [], rej: Object.keys(fn.rejects || {}).filter(k => /同方向|間隔|軟門預算|週末/.test(k)) };
  };
  const mkPrior = (n, minsAgo) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, symbol: 'Z' + i + '/USDT', direction: 'long', status: 'pending', timestamp: Date.now() - minsAgo * 60e3, entry: 1, sl: 0.9, tp1: 1.1 }));
  // 純函式：同向間隔規則
  const tl1 = mkPrior(1, 2);
  const guard = { normal: sameDirGuard(tl1, 'long', 10), cluster: sameDirGuard(tl1, 'long', 10, { clusterOk: true }), cap: sameDirGuard(mkPrior(4, 2), 'long', 10, { clusterOk: true }) };
  // 警報路徑同標準
  mainCalendarSoft = _realCal;   // 頁首把它固定成平日了，這裡還原成真正的日曆邏輯（帶入指定日期）
  const flat = { mp: { mig: 'flat' } };
  const alertSoft = { satLongFlat: mainExtraSoft(flat, true, SAT).mult, satLong: mainExtraSoft({}, true, SAT).mult, satShort: mainExtraSoft({}, false, SAT).mult, friLong: mainExtraSoft({}, true, FRI).mult };
  const flatMp = { atr: 1, migAtr: 0.1, naked: [], node: 0.5, p1: { poc: 99, vah: 99.5, val: 98.5, hi: 101, lo: 97, pocPos: 0.5, shape: 'D', dbl: false, extHi: 'norm', extLo: 'norm', tday: null } };
  return { guard, alertSoft,
    afterOne: await run({ prior: mkPrior(1, 2) }), capFull: await run({ prior: mkPrior(4, 2) }),
    lowKz: await run({ kz: 'low' }), satLong: await run({ day: SAT }), satLongFlat: await run({ day: SAT, mp: flatMp }), friFlat: await run({ day: FRI, mp: flatMp }) };
}, MK);
if (!g.guard.normal || g.guard.cluster || !g.guard.cap) throw new Error('同向規則錯：' + JSON.stringify(g.guard));
if (!g.afterOne.built) throw new Error('1H 突破回踩：2 分鐘前已有同向單仍應可建（只跳過間隔）：' + JSON.stringify(g.afterOne));
if (g.capFull.built || !g.capFull.rej.some(k => k.includes('同方向'))) throw new Error('同向活躍上限仍應有效：' + JSON.stringify(g.capFull));
if (!g.lowKz.built || g.lowKz.gates.some(x => x.includes('低品質時段'))) throw new Error('低品質時段不應縮倉：' + JSON.stringify(g.lowKz));
if (!g.satLong.built || g.satLong.mult !== 0.5 || !g.satLong.gates.some(x => x.includes('週末做多'))) throw new Error('週末做多應 ×0.5：' + JSON.stringify(g.satLong));
if (g.satLongFlat.built) throw new Error('週末做多＋POC 持平 → 0.25 應不建：' + JSON.stringify(g.satLongFlat));
if (!g.friFlat.built || g.friFlat.mult !== 0.5) throw new Error('平日 POC 持平應 ×0.5：' + JSON.stringify(g.friFlat));
if (g.alertSoft.satLongFlat >= 0.5 || g.alertSoft.satLong !== 0.5 || g.alertSoft.satShort !== 1 || g.alertSoft.friLong !== 1) throw new Error('警報路徑軟門錯：' + JSON.stringify(g.alertSoft));
console.log('✓ bt19：同向 20 分鐘間隔對 1H 突破回踩不再擋（上限 4 仍擋）；低品質時段不縮倉；週六做多 ×0.5、做空不變；週末做多＋POC 持平 → 0.25 不建；警報路徑同標準');

// ④ 設定檔
const vj = JSON.parse(fs.readFileSync(ROOT + 'vercel.json', 'utf8'));
const all = vj.headers.find(h => h.source === '/(.*)'), root = vj.headers.find(h => h.source === '/');
const ks = (all?.headers || []).map(h => h.key);
for (const k of ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Content-Security-Policy', 'Permissions-Policy']) if (!ks.includes(k)) throw new Error('缺安全標頭 ' + k);
if (!root || !root.headers.some(h => h.key === 'Reporting-Endpoints')) throw new Error('首頁 Reporting-Endpoints 不見了（崩潰回報會斷）');
if (/script-src|default-src/.test(all.headers.find(h => h.key === 'Content-Security-Policy').value)) throw new Error('CSP 不可限制 script（頁面大量 inline 事件）');
const ps = fs.readFileSync(ROOT + 'tools/host-watchdog.ps1', 'utf8');
if (!/-match '[^']*iOS/.test(ps)) throw new Error('守護程式手機判斷應認得 iOS 標籤');
console.log('✓ vercel.json：全站 5 個安全標頭＋首頁崩潰回報標頭並存、CSP 不限制 script；守護程式認得「iOS · Safari」');

if (errs.length) throw new Error('頁面錯誤：' + errs.join(' | '));
await b.close();
console.log('ALL PASS t_usage');
