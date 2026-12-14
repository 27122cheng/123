import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
/* 資訊卡自動補抓：載入後滿 1 分鐘仍無資料（載入中／逾時／失敗）→ 只重跑缺資料的卡；有資料就停；退避 1→2→5→10 分鐘 */
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof _dashHealTick === 'function' && typeof loadDashboardMacro === 'function', { timeout: 20000 });

// ① 常數與開頁後已排程（沙箱連不到外部 API → 大方向必然缺資料）
const r1 = await p.evaluate(async () => {
  await new Promise(r => setTimeout(r, 4000));
  return { first: DASH_HEAL.firstMs, bo: DASH_HEAL.backoffMs, armed: !!_dashHealTimer };
});
if (r1.first !== 60000 || r1.bo.join(',') !== '60000,120000,300000,600000' || !r1.armed) throw new Error('① 排程錯誤：' + JSON.stringify(r1));
console.log(`✓ ① 開頁後已排程補抓檢查（${r1.first / 1000} 秒；退避 ${r1.bo.map(x => x / 60000).join('→')} 分鐘）`);

// ② 外部全失敗：載入 → 計時到 → 自動重抓（不用按按鈕），並計次；逾時畫面的文字改成「會自動重抓」
const r2 = await p.evaluate(async () => {
  window.fetchFearGreed = async () => null; window.fetchGlobalMarket = async () => null; window.fetchCryptoNews = async () => [];
  window.ensureBriefMarketData = async () => {};
  _dashHealN = 0; DASH_HEAL.firstMs = 1200;
  let calls = 0; const orig = window.loadDashboardMacro; window.loadDashboardMacro = (o) => { calls++; return orig(o); };
  await orig();   // 一般載入（排 1.2 秒後檢查）
  await new Promise(r => setTimeout(r, 2500));
  const outlook = document.getElementById('market-outlook-body').textContent;
  _dashWidgetTimeoutNow();
  window.loadDashboardMacro = orig; DASH_HEAL.firstMs = 60000;
  return { n: _dashHealN, calls, last: _dashHealLast, noData: _dashNoDataCards(), outlook: outlook.slice(0, 200), armed: !!_dashHealTimer };
});
if (r2.n < 1 || r2.calls < 1 || !r2.last || !r2.last.cards.includes('outlook') || !r2.noData.includes('news') || !r2.armed) throw new Error('② 自動重抓錯誤：' + JSON.stringify(r2));
console.log(`✓ ② 全部失敗 → 計時到自動重抓第 ${r2.n} 次（缺：${r2.last.cards.join('、')}），之後繼續退避排程`);

// ③ 資料恢復：下一次補抓後各卡有資料 → 再檢查就歸零停止
const r3 = await p.evaluate(async () => {
  window.fetchFearGreed = async () => ({ value: '55', value_classification: 'Greed' });
  window.fetchGlobalMarket = async () => ({ btcDominance: 55, ethDominance: 12, totalMarketCap: 3e12, marketCapChange: 1.2, totalVolume: 1e11 });
  const now = Date.now();
  window.fetchCryptoNews = async () => [1, 2, 3, 4].map(i => ({ title: 'Bitcoin rallies ' + i, body: 'ETF inflows', url: 'https://example.com/' + i, source: 'T', publishedAt: now - i * 60e3 }));
  for (const s of ['BTC/USDT', 'ETH/USDT']) { _tradeSetupCache[s] = _tradeSetupCache[s] || {}; _tradeSetupCache[s].extremeRev = { direction: null, topScore: 10, bottomScore: 5 }; }
  _dashHealTick();
  await new Promise(r => setTimeout(r, 1500));
  const noData = _dashNoDataCards(), nBefore = _dashHealN;
  _dashHealTick();
  return { noData, nBefore, nAfter: _dashHealN, armed: !!_dashHealTimer, news: document.getElementById('news-body').textContent.includes('Bitcoin rallies'), newsRealAt: !!_newsRealAt };
});
if (r3.noData.length || r3.nAfter !== 0 || r3.armed || !r3.news || !r3.newsRealAt) throw new Error('③ 恢復後停止錯誤：' + JSON.stringify(r3));
console.log(`✓ ③ 資料回來 → 各卡都有資料、補抓次數歸零、不再排程`);

// ④ 新聞卡只有本地 AI 摘要（從未拿到真實新聞）也算缺資料；?cards= 停用的卡不算；精簡主機模式不補
const r4 = await p.evaluate(() => {
  const keep = _newsRealAt; _newsRealAt = 0;
  const a = _dashNoDataCards().includes('news');
  _newsRealAt = keep;
  const b = _dashNoDataCards().includes('news');
  const st = loadSettings(); const prev = st.hostMode; st.hostMode = true; saveSettings(st);
  const el = document.getElementById('market-outlook-body'); el.innerHTML = '<div class="adv-loading">x</div>';
  _dashHealN = 0; _dashHealTick(); const hostN = _dashHealN, hostArmed = !!_dashHealTimer;
  st.hostMode = prev; saveSettings(st);
  clearTimeout(_dashHealTimer); _dashHealTimer = null;
  return { a, b, hostN, hostArmed };
});
if (!r4.a || r4.b || r4.hostN !== 0 || r4.hostArmed) throw new Error('④ 判斷錯誤：' + JSON.stringify(r4));
console.log('✓ ④ 只有 AI 摘要的新聞卡算缺資料；精簡主機模式不補抓');

// ⑤ 診斷包帶 dashHeal
const r5 = await p.evaluate(() => { const s = _diagBundle(); return JSON.parse(s.replace(/^```json\n/, '').replace(/\n```$/, '')).dashHeal; });
if (!r5 || typeof r5.n !== 'number' || !Array.isArray(r5.noData)) throw new Error('⑤ 診斷包錯誤：' + JSON.stringify(r5));
console.log('✓ ⑤ 診斷包含 dashHeal：' + JSON.stringify(r5).slice(0, 120));

if (errs.length) throw new Error('頁面錯誤：' + errs.join(' | '));
console.log('ALL PASS t_dashheal');
await b.close();
