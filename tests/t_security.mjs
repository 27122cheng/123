// 2026-12-25 漏洞修正與缺陷修正驗證：
//  ① /api/master：id 白名單、ua 去 HTML、MASTER_KEY 寫入金鑰（401）、讀出舊惡意資料時清洗
//  ② /api/report：欄位限型別長度、超大 body 截斷
//  ③ 前端：主機狀態的 ua／雲端原因跳脫顯示；寫入帶 x-master-key；經濟數據公布值角括號換全形
//  ④ 一般單掃描：優勢組合探路／實驗軟門不再因 setup 暫時性死區（TDZ）而失效
//  ⑤ computeFullRisk 不再讀不存在的全域 todayBiasData／weeklyBiasData
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ROOT = new URL('..', import.meta.url).pathname;

// ══ ① api/master ══
const store = {}; let lastCmd = null;
globalThis.fetch = async (url, opt) => { const c = JSON.parse(opt.body); lastCmd = c; if (c[0] === 'SET') store[c[1]] = c[2]; if (c[0] === 'GET') return { ok: true, json: async () => ({ result: store[c[1]] || null }) }; if (c[0] === 'DEL') { const had = c[1] in store; delete store[c[1]]; return { ok: true, json: async () => ({ result: had ? 1 : 0 }) }; } return { ok: true, json: async () => ({ result: 'OK' }) }; };
const mkRes = () => { const r = { code: 0, body: null, headers: {} }; r.setHeader = (k, v) => { r.headers[k] = v; }; r.status = c => { r.code = c; return r; }; r.json = b => { r.body = b; return r; }; r.end = () => r; return r; };
const loadMaster = (key) => { process.env.KV_REST_API_URL = 'https://kv.test'; process.env.KV_REST_API_TOKEN = 't'; if (key) process.env.MASTER_KEY = key; else delete process.env.MASTER_KEY; const p = require.resolve(ROOT + 'api/master.js'); delete require.cache[p]; return require(p); };
{
  const h = loadMaster('');
  let r = mkRes(); await h({ method: 'POST', headers: {}, body: { id: '<img src=x>', ua: 'x' } }, r);
  if (r.code !== 400) throw new Error('非法 id 應 400：' + JSON.stringify(r));
  r = mkRes(); await h({ method: 'POST', headers: {}, body: { id: 'abc123xyz', ua: '<img src=x onerror=alert(1)>"Win"' + 'A'.repeat(300) } }, r);
  const saved = JSON.parse(store['csp:signal_master']);
  if (r.code !== 200 || /[<>"]/.test(saved.ua) || saved.ua.length > 80 || saved.id !== 'abc123xyz') throw new Error('ua 應清洗截斷：' + JSON.stringify(saved));
  store['csp:signal_master'] = JSON.stringify({ id: 'abc123xyz', ts: 1, ua: '<svg onload=alert(1)>' });   // 修正前就被寫入的惡意資料
  r = mkRes(); await h({ method: 'GET', headers: {} }, r);
  if (/[<>]/.test(r.body.master.ua) || r.body.keyRequired !== false) throw new Error('GET 讀出舊資料也要清洗：' + JSON.stringify(r.body));
  store['csp:signal_master'] = JSON.stringify({ id: 'bad id!', ts: 1, ua: 'x' });
  r = mkRes(); await h({ method: 'GET', headers: {} }, r);
  if (r.body.master !== null) throw new Error('非法 id 的舊資料應視為無主機：' + JSON.stringify(r.body));
  r = mkRes(); await h({ method: 'PUT', headers: {} }, r); if (r.code !== 405) throw new Error('PUT 應 405');
  const hk = loadMaster('s3cret-key');
  r = mkRes(); await hk({ method: 'POST', headers: {}, body: { id: 'abc123xyz', ua: 'x' } }, r); if (r.code !== 401) throw new Error('沒帶金鑰應 401：' + r.code);
  r = mkRes(); await hk({ method: 'POST', headers: { 'x-master-key': 'wrong-key!' }, body: { id: 'abc123xyz', ua: 'x' } }, r); if (r.code !== 401) throw new Error('錯金鑰應 401');
  r = mkRes(); await hk({ method: 'DELETE', headers: {} }, r); if (r.code !== 401) throw new Error('DELETE 沒金鑰應 401');
  r = mkRes(); await hk({ method: 'POST', headers: { 'x-master-key': 's3cret-key' }, body: JSON.stringify({ id: 'abc123xyz', ua: 'Mac' }) }, r); if (r.code !== 200 || !r.body.keyRequired) throw new Error('正確金鑰應 200');
  r = mkRes(); await hk({ method: 'GET', headers: {} }, r); if (r.code !== 200 || r.body.master.ua !== 'Mac') throw new Error('GET 不需金鑰');
  delete process.env.MASTER_KEY;
  console.log('✓ /api/master：非法 id → 400、ua 去 HTML 截 80 字、舊惡意資料讀出即清洗；設 MASTER_KEY 後 POST/DELETE 無金鑰或錯金鑰 → 401，GET 照常');
}
// ══ ② api/report ══
{
  const p = require.resolve(ROOT + 'api/report.js'); delete require.cache[p]; const h = require(p); const _cl = console.log; console.log = () => {};
  let r = mkRes(); await h({ method: 'POST', headers: { 'user-agent': 'x' }, body: [{ type: 'crash'.repeat(50), url: 'u'.repeat(900), age: 'NaN', body: { reason: 'oom', junk: 'z'.repeat(5000) } }] }, r);
  r = mkRes(); await h({ method: 'GET', headers: {}, query: {} }, r);
  console.log = _cl; const s = JSON.stringify(r.body);
  if (s.length > 2000 || !/oom/.test(s) || /z{100}/.test(s)) throw new Error('report 應截斷：' + s.slice(0, 300));
  console.log(`✓ /api/report：type／url 截長、超過 2KB 的 body 只留 reason（回應 ${s.length} 字元）`);
}

// ══ ③④⑤ 前端 ══
const b = await chromium.launch(); const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e.message)));
await pg.goto('http://127.0.0.1:8765/index.html?safe=1', { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof recordSignalsFromScan === 'function' && typeof renderSignalMasterStatus === 'function', { timeout: 20000 });
await pg.evaluate(() => { try { mainCalendarSoft = () => []; } catch (e) {} });   // 週末做多軟門（bt19）依執行當天而定 → 測試固定為平日
const fe = await pg.evaluate(async () => {
  const out = {};
  window.__pwn = 0;
  saveSettings({ signalMaster: true, cloudSync: true });
  _cloudOk = true; _cloudMaster = { id: 'otherdevice1', ts: Date.now(), ua: '<img src=x onerror="window.__pwn=1">' };
  renderSignalMasterStatus();
  let el = document.getElementById('signal-master-status');
  out.uaImg = el ? el.querySelectorAll('img').length : -1; out.uaText = el ? el.textContent.includes('<img') : false;
  _cloudOk = false; _cloudMaster = null; _cloudReason = '<img src=y onerror="window.__pwn=2">';
  renderSignalMasterStatus(); el = document.getElementById('signal-master-status');
  out.reasonImg = el ? el.querySelectorAll('img').length : -1;
  await new Promise(r => setTimeout(r, 300)); out.pwn = window.__pwn;
  _cloudKeyBad = true; renderSignalMasterStatus(); out.keyWarn = (document.getElementById('signal-master-status')?.textContent || '').includes('雲端寫入金鑰不符'); _cloudKeyBad = false;
  // 寫入金鑰標頭
  saveSettings({ cloudKey: '' }); out.noKey = JSON.stringify(_masterKeyHeader());
  saveSettings({ cloudKey: 'abc' }); out.key = _masterKeyHeader()['x-master-key']; saveSettings({ cloudKey: '' });
  // 經濟數據公布值
  setEconActualValue('FOMC', '2026-12-25', '📰 <img src=z onerror=alert(1)> rate & hold');
  out.econ = getEconActualValue('FOMC', '2026-12-25');
  localStorage.setItem('econ_actual_CPI_2026-12-25', '<b onmouseover=x>old</b>');   // 修正前留下的快取
  out.econOld = getEconActualValue('CPI', '2026-12-25');
  // ⑤ computeFullRisk：沒傳 flipRisks／isRangeMode 不再丟 ReferenceError（以前被 try 吞掉）
  let thrown = null; const _origErr = console.error;
  try { const rr = computeFullRisk({ symbol: 'X/USDT', weeklySignal: 'bull', dailySignal: 'bull' }, { conf: 70, rr1: 2 }, true); out.riskOk = !!rr; out.riskKeys = JSON.stringify(rr).match(/f7_events|f8_range/g) || []; } catch (e) { thrown = e.message; }
  out.riskThrow = thrown;
  return out;
});
if (fe.uaImg !== 0 || !fe.uaText || fe.reasonImg !== 0 || fe.pwn !== 0) throw new Error('主機狀態應跳脫：' + JSON.stringify(fe));
if (fe.noKey !== '{}' || fe.key !== 'abc' || !fe.keyWarn) throw new Error('寫入金鑰標頭錯：' + JSON.stringify(fe));
if (/[<>]/.test(fe.econ) || !fe.econ.includes('＜img') || /[<>]/.test(fe.econOld)) throw new Error('公布值應換全形：' + JSON.stringify(fe));
if (fe.riskThrow || !fe.riskOk || fe.riskKeys.length) throw new Error('computeFullRisk：' + JSON.stringify([fe.riskThrow, fe.riskKeys]));
console.log(`✓ 前端：惡意 ua／雲端原因顯示成文字（0 個 <img>、未執行）；有金鑰才帶 x-master-key、401 時設定頁顯示金鑰不符；公布值 → 「${fe.econ.slice(0, 30)}」、舊快取也清洗；computeFullRisk 不再讀不存在的全域`);

// ④ TDZ：ADX 低於門檻時探路應被呼叫（以前 setup 在 TDZ，探路函式從沒被叫到）
const MK = `(s, score) => ({
  symbol: s, price: '100', score, rsi: 60, adx: 28, atr: 1.6, change24h: 2.5, volume: 3e8, volumeStrength: '高', macdHist: 0.35, momentum: 6, trend: '看漲',
  ema20: '99.2', ema50: '98', ema200: '93', bb: { upper: 103.5, lower: 96.5, mid: 100, width: 7 },
  signal15m: 'bull', h1Signal: 'bull', h4Signal: 'bull', dailySignal: 'bull', weeklySignal: 'bull', h4SwingHigh: 108, h4SwingLow: 96.2, h4Rsi: 58, h1Rsi: 57,
  dayStruct: { dir: 'up', hh: true, hl: true, lastHigh: 110, lastLow: 94, r2: 0.7, pivots: 6 }, h4Struct: { dir: 'up', hh: true, hl: true, lastHigh: 108, lastLow: 96, r2: 0.6, pivots: 5 },
  struct15: { dir: 'up', pivots: 5 }, nakedK: { tags: ['多頭吞噬'], bullEngulf: true }, wickSupports: [97.5, 96.8], wickResistances: [105.2, 107.5],
  h1Rt: { dir: 'bull', lvl: 99.4, atr: 0.9, expiresAt: Date.now() + 8 * 3600e3 }, h1Atr: 0.9,
  derivData: { fundingRate: -0.0003, takerBuySell: 1.12, topLongRatio: 0.58, openInterest: 5e7 } })`;
const tdz = await pg.evaluate(async (mk) => {
  const mkCoin = (0, eval)('(' + mk + ')');
  const run = async (adx, probeRet) => {
    const now = Date.now(); let called = 0, keys = null, softCalled = 0;
    isSignalMaster = () => true; computeKillZone = () => ({ quality: 'high', zone: 'x', label: 'x' });
    getAdaptiveGates = () => ({ minConf: 65, minSq: 12, minRR: minRequiredRR(), relaxed: false, label: '' });
    getUpcomingEconEvents = () => []; getTodayEconEvents = () => []; _evBlkCache = null; _evBlkCacheTs = 0; condBlockCheck = () => null;
    _macroCache = { fg: { value: '58' }, btcDominance: 50, marketCapChange: 1.5 }; _macroCacheAt = now;
    localStorage.setItem(TRADE_LOG_KEY, '[]'); localStorage.removeItem('csp_scan_funnel'); localStorage.removeItem(SIGNAL_LEDGER_KEY); localStorage.removeItem(CANCEL_COOLDOWN_KEY);
    _tlogRaw = null; _tlogArr = null; invalidateLearnCache?.(); _sigEvCache = {}; _sigEvCacheTs = 0; _condCache = null; _condCacheTs = 0;
    expEdgeProbe = (k) => { called++; keys = k; return probeRet; };
    expMainSoft = (k) => { softCalled++; return { mult: 1, why: [] }; };
    const btc = mkCoin('BTC/USDT', 62); _btcD1Dir = 'bull';
    const al = mkCoin('TZ/USDT', 74); al.change24h = 4.5; al.h4Adx = adx;
    state.data = [btc, al]; for (const c of state.data) _scanFetchCache[c.symbol] = { ts: now, deriv: c.derivData, whale: null };
    updateMarketContext(state.data); _rsRank = { 'TZ/USDT': 70 }; _regimeCache = { at: Date.now(), key: 'bull_hv', dir: 'bull', vol: 'hv', label: '趨勢多/高波動' };
    await recordSignalsFromScan(state.data);
    const t = loadTradeLog().find(x => x.symbol === 'TZ/USDT' && x.status === 'pending');
    return { called, softCalled, hasTag: !!(keys && keys.some(k => /h1retest|entry|tag|mode/i.test(k))), built: !!t, mult: t?.softMult, probe: t?.edgeProbe || null };
  };
  return { low: await run(22, null), lowProbe: await run(22, { k: 'a&b', l: '測試組合', n: 80, wr: 0.6, avgR: 0.3 }), high: await run(30, null) };
}, MK);
if (tdz.low.called < 1 || tdz.low.built) throw new Error('ADX 22 應呼叫探路且（無優勢組合時）不建：' + JSON.stringify(tdz));
if (!tdz.lowProbe.built || tdz.lowProbe.probe !== 'a&b' || !(tdz.lowProbe.mult <= 0.5 + 1e-9)) throw new Error('探路命中應半倉放行並標記：' + JSON.stringify(tdz));
if (tdz.high.softCalled < 1 || !tdz.high.built) throw new Error('實驗軟門應被呼叫：' + JSON.stringify(tdz));
console.log(`✓ TDZ 修正：ADX 22 → 探路被呼叫 ${tdz.low.called} 次（以前 0 次）、無組合不建；命中組合 → 建單 ×${tdz.lowProbe.mult} 標記 ${tdz.lowProbe.probe}；ADX 30 → 實驗軟門被呼叫並建單`);
if (errs.length) throw new Error('頁面錯誤：' + errs.join(' | '));
await b.close();
console.log('ALL PASS t_security');
