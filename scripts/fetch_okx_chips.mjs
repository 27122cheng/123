// 籌碼面資料抓取（在 GitHub Actions 執行）：資金費率歷史、多空人數比、持倉量、大戶持倉多空比、主動買賣量
// 來源：OKX 公開端點；每個幣各一份，寫到 data/chips.json
// 2026-12-15：改成「累積」——OKX rubik 端點只回最近約 30 天，舊版每次覆蓋，歷史永遠只有 30 天，
//   籌碼因子永遠驗證不了。現在讀入舊檔、按時間戳合併去重；排程每 3 天跑一次（窗口重疊），歷史會一直長。
import fs from 'node:fs';
const SYMS = ['BTC','ETH','SOL','BNB','XRP','DOGE','ADA','AVAX','LINK','DOT','LTC','ATOM','NEAR','APT','ARB','OP','SUI','WLD','PEPE','TON'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 5; i++) {
    try { const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (r.status === 429) { await sleep(1500); continue; }
      const j = await r.json(); if (j && j.code === '0') return j.data || [];
      await sleep(400);
    } catch (e) { await sleep(600); }
  }
  return [];
}
// 資金費率歷史：newest-first，after= 往回翻（8h 一筆，300 筆 ≈ 100 天）
async function funding(inst) {
  const out = []; let after = '';
  while (out.length < 300) {
    const d = await get(`https://www.okx.com/api/v5/public/funding-rate-history?instId=${inst}&limit=100${after ? '&after=' + after : ''}`);
    if (!d.length) break;
    for (const c of d) out.push([+c.fundingTime, +c.realizedRate || +c.fundingRate]);
    after = d[d.length - 1].fundingTime; await sleep(120);
    if (d.length < 100) break;
  }
  return out.sort((a, b) => a[0] - b[0]);
}
// 多空人數比（1H）、持倉量＋成交量（1H）：rubik 端點，begin/end 毫秒，最多回 ~30 天
async function rubik(path, ccy, period = '1H', extra = '') {
  const end = Date.now(), begin = end - 30 * 86400e3;
  const d = await get(`https://www.okx.com/api/v5/rubik/stat/${path}?ccy=${ccy}&period=${period}&begin=${begin}&end=${end}${extra}`);
  await sleep(150);
  return d.map(r => r.map(Number)).sort((a, b) => a[0] - b[0]);
}
// 大戶（前 5% 持倉帳戶）多空持倉比（1H）：以 instId 查，單次最多 100 筆 → 用 end 往回翻，最多 8 頁（≈33 天）
async function topTrader(inst) {
  const seen = new Map(); let end = '';
  for (let pg = 0; pg < 8; pg++) {
    const d = await get(`https://www.okx.com/api/v5/rubik/stat/contracts/long-short-position-ratio-contract-top-trader?instId=${inst}&period=1H&limit=100${end ? '&end=' + end : ''}`);
    await sleep(250);
    if (!d.length) break;
    let oldest = Infinity, added = 0;
    for (const r of d) { const row = Array.isArray(r) ? r.map(Number) : [+r.ts, +(r.longShortPosRatio ?? r.ratio)]; if (!(row[0] > 0) || !isFinite(row[1])) continue; if (!seen.has(row[0])) { seen.set(row[0], row); added++; } oldest = Math.min(oldest, row[0]); }
    if (!added || !isFinite(oldest)) break;
    end = String(oldest - 1);
  }
  return [...seen.values()].sort((a, b) => a[0] - b[0]);
}
// 合併：舊檔＋新抓，按時間戳去重（新值覆蓋舊值）
const merge = (a, b) => { const m = new Map(); for (const r of a || []) m.set(r[0], r); for (const r of b || []) m.set(r[0], r); return [...m.values()].sort((x, y) => x[0] - y[0]); };
fs.mkdirSync('data', { recursive: true });
let prev = {}; try { prev = JSON.parse(fs.readFileSync('data/chips.json', 'utf8')); } catch (e) {}
const all = {};
for (const s of SYMS) {
  const k = s + '/USDT', p = prev[k] || {}, inst = `${s}-USDT-SWAP`;
  const cur = {
    funding: await funding(inst),                                                     // [ts, rate]
    lsRatio: await rubik('contracts/long-short-account-ratio', s),                    // [ts, ratio]
    oi: await rubik('contracts/open-interest-volume', s),                             // [ts, oi, vol]
    topPos: await topTrader(inst),                                                    // [ts, 大戶多空持倉比]
    taker: await rubik('taker-volume', s, '1H', '&instType=CONTRACTS'),               // [ts, sellVol, buyVol]
  };
  all[k] = {};
  for (const f of Object.keys(cur)) all[k][f] = merge(p[f], cur[f]);
  console.log(s, Object.entries(all[k]).map(([f, v]) => `${f} ${v.length}${v.length ? '（' + new Date(v[0][0]).toISOString().slice(0, 10) + '～）' : ''}`).join('｜'));
}
fs.writeFileSync('data/chips.json', JSON.stringify(all));
