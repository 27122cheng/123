/* ============================================================
   api.js — API 集成 & 幣安實時數據引擎
   ============================================================ */

const DEFAULT_PAIRS = [
  { s: 'AAVE/USDT',      p: 100        }, { s: 'ACH/USDT',       p: 0.02       },
  { s: 'ADA/USDT',       p: 0.5        }, { s: 'AERO/USDT',      p: 1.5        },
  { s: 'ALGO/USDT',      p: 0.18       }, { s: 'APE/USDT',       p: 1.2        },
  { s: 'APT/USDT',       p: 12         }, { s: 'ARB/USDT',       p: 0.88       },
  { s: 'ARC/USDT',       p: 0.1        }, { s: 'ARPA/USDT',      p: 0.05       },
  { s: 'ATOM/USDT',      p: 8          }, { s: 'AVAX/USDT',      p: 38         },
  { s: 'AXS/USDT',       p: 7          }, { s: 'BCH/USDT',       p: 380        },
  { s: 'BEAMX/USDT',     p: 0.02       }, { s: 'BLUR/USDT',      p: 0.18       },
  { s: 'BNB/USDT',       p: 580        }, { s: 'TON/USDT',       p: 3.2        },
  { s: 'BTC/USDT',       p: 65000      }, { s: 'CAKE/USDT',      p: 2.6        },
  { s: 'CHZ/USDT',       p: 0.085      }, { s: 'COMP/USDT',      p: 55         },
  { s: 'COTI/USDT',      p: 0.08       }, { s: 'CRV/USDT',       p: 0.38       },
  { s: 'CVX/USDT',       p: 2.8        }, { s: 'DUSK/USDT',      p: 0.12       },
  { s: 'EDU/USDT',       p: 0.35       }, { s: 'EGLD/USDT',      p: 35         },
  { s: 'ENA/USDT',       p: 0.45       }, { s: 'ETC/USDT',       p: 20         },
  { s: 'ETH/USDT',       p: 3500       }, { s: 'FET/USDT',       p: 1.65       },
  { s: 'FIL/USDT',       p: 5.9        }, { s: 'FLOKI/USDT',     p: 0.000185   },
  { s: 'GALA/USDT',      p: 0.028      }, { s: 'GMX/USDT',       p: 22         },
  { s: 'GPS/USDT',       p: 0.05       }, { s: 'HBAR/USDT',      p: 0.07       },
  { s: 'HFT/USDT',       p: 0.15       }, { s: 'HMSTR/USDT',     p: 0.003      },
  { s: 'ICP/USDT',       p: 12.5       }, { s: 'IMX/USDT',       p: 1.65       },
  { s: 'INJ/USDT',       p: 24         }, { s: 'IOST/USDT',      p: 0.008      },
  { s: 'JUP/USDT',       p: 0.55       }, { s: 'KNC/USDT',       p: 0.68       },
  { s: 'LINK/USDT',      p: 14.5       }, { s: 'LQTY/USDT',      p: 1.5        },
  { s: 'LTC/USDT',       p: 82         }, { s: 'LUNC/USDT',      p: 0.00008    },
  { s: 'MANA/USDT',      p: 0.38       }, { s: 'MASK/USDT',      p: 2.5        },
  { s: 'MOVE/USDT',      p: 0.5        }, { s: 'NAV/USDT',       p: 0.1        },
  { s: 'NEO/USDT',       p: 12         }, { s: 'NOT/USDT',       p: 0.006      },
  { s: 'OGN/USDT',       p: 0.1        }, { s: 'ONE/USDT',       p: 0.015      },
  { s: 'ONDO/USDT',      p: 1.4        }, { s: 'ONT/USDT',       p: 0.21       },
  { s: 'OP/USDT',        p: 1.72       }, { s: 'ORDI/USDT',      p: 35         },
  { s: 'PARTI/USDT',     p: 0.1        }, { s: 'PEPE/USDT',      p: 0.0000088  },
  { s: 'QNT/USDT',       p: 80         }, { s: 'RSR/USDT',       p: 0.008      },
  { s: 'RUNE/USDT',      p: 8          }, { s: 'SAND/USDT',      p: 0.42       },
  { s: 'SCR/USDT',       p: 0.5        }, { s: 'SEI/USDT',       p: 0.38       },
  { s: 'SHELL/USDT',     p: 0.05       }, { s: 'SHIB/USDT',      p: 0.000025   },
  { s: 'SLP/USDT',       p: 0.003      }, { s: 'SNX/USDT',       p: 2.8        },
  { s: 'SOL/USDT',       p: 170        }, { s: 'STX/USDT',       p: 1.85       },
  { s: 'SUI/USDT',       p: 1.52       }, { s: 'T/USDT',         p: 0.05       },
  { s: 'TAO/USDT',       p: 350        }, { s: 'THE/USDT',       p: 2.0        },
  { s: 'THETA/USDT',     p: 1.65       }, { s: 'TRB/USDT',       p: 60         },
  { s: 'TURBO/USDT',     p: 0.000012   }, { s: 'TURTLE/USDT',    p: 0.02       },
  { s: 'UNI/USDT',       p: 10.2       }, { s: 'VANRY/USDT',     p: 0.05       },
  { s: 'VELODROME/USDT', p: 0.08       }, { s: 'VET/USDT',       p: 0.035      },
  { s: 'WIF/USDT',       p: 2.5        }, { s: 'XAUT/USDT',      p: 2400       },
  { s: 'XEC/USDT',       p: 0.00003    }, { s: 'XLM/USDT',       p: 0.12       },
  { s: 'XRP/USDT',       p: 0.62       }, { s: 'XTZ/USDT',       p: 0.8        },
  { s: 'YB/USDT',        p: 0.1        }, { s: 'YFI/USDT',       p: 6800       },
  { s: 'ZEC/USDT',       p: 29         }, { s: 'ZETA/USDT',      p: 0.5        },
  { s: 'ZRX/USDT',       p: 0.41       }, { s: 'ALPINE/USDT',    p: 2.5        },
];

/* ═══════════════════ 自定義幣種管理 ═══════════════════════ */
const PAIRS_KEY = 'csp_pairs';
/* 幣種表上限：OKX 行情限速 40 次/2 秒，每幣每輪約 5 個週期請求，
   100 個幣 ≈ 500 次請求 ≈ 30 秒掃完一輪，是掃描節奏與覆蓋面的平衡點。
   同步時依 24h 成交額由高到低補到此上限為止。 */
const MAX_PAIRS = 100;

function loadPairs() {
  try {
    const raw = localStorage.getItem(PAIRS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    }
  } catch {}
  return [...DEFAULT_PAIRS];
}

function savePairs(pairs) {
  localStorage.setItem(PAIRS_KEY, JSON.stringify(pairs));
}

function removePairBySymbol(symbol) {
  savePairs(loadPairs().filter(p => p.s !== symbol));
}

function resetToDefaultPairs() {
  localStorage.removeItem(PAIRS_KEY);
}

/* ---------- 偽隨機數（離線備用）---------- */
let _seed = Date.now();
function seededRand() {
  _seed = (_seed * 1664525 + 1013904223) & 0xffffffff;
  return ((_seed >>> 0) / 0xffffffff);
}
function randRange(min, max) { return min + seededRand() * (max - min); }
function randInt(min, max)   { return Math.floor(randRange(min, max + 1)); }
function pick(arr)           { return arr[randInt(0, arr.length - 1)]; }

/* ---------- 評分→趨勢 ---------- */
function scoreToTrend(score) {
  if (score >= 78) return '強勢看漲';
  if (score >= 58) return '看漲';
  if (score >= 42) return '中性';
  if (score >= 22) return '看跌';
  return '強勢看跌';
}

/* ---------- 成交量強度 ---------- */
function getVolStr(vol) {
  if (!vol) return '中';
  if (vol > 500_000_000) return '高';
  if (vol > 50_000_000)  return '中';
  return '低';
}

/* ---------- 時間框架映射 ---------- */
function tfToBinanceInterval(tf) {
  return { '5m': '5m', '15m': '15m', '1h': '1h', '4h': '4h' }[tf] || '15m';
}

/* ═══════════════════════════════════════════════════════════════
   資料鮮度登記處（每一項財經數據／新聞／籌碼／技術分析是不是即時的）
   問題：全站十幾個資料源，各自有各自的快取效期、各自的失敗降級，
   畫面上卻一律長得一樣——使用者（和我自己）沒辦法分辨眼前這個數字
   是三秒前抓的還是半小時前的殘影，更看不出某個源已經連續失敗。
   做法：每個源在成功／失敗時蓋一個時間戳，配上它「應該多新」的預期
   （fresh＝正常刷新間隔、stale＝超過就不該再拿來做決策），UI 直接
   把年齡與判定顯示出來。純被動記錄，不改變任何抓取邏輯。 */
const FEED_SPEC = {
  price:   { label: '幣價（OKX 永續即時價）',      fresh: 90e3,     stale: 5 * 60e3,   how: '每輪掃描一次請求取回全部幣種的最新成交價' },
  kline:   { label: '技術分析 K 線（幣安）',        fresh: 90e3,     stale: 6 * 60e3,   how: '依週期分層快取：15m 45 秒、1H 4 分、4H 10 分、日線 30 分、週線 3 小時' },
  deriv:   { label: '合約籌碼（費率／OI／多空比）', fresh: 7 * 60e3, stale: 25 * 60e3,  how: '幣安合約端點：開啟幣種詳情即時請求；掃描時對候選幣以 5 分鐘快取補抓' },
  oi:      { label: '未平倉量趨勢（OI 四象限）',    fresh: 6 * 60e3, stale: 25 * 60e3,  how: '掃描時逐幣輪詢並保留 90 分鐘歷史，與價格變化交叉判讀' },
  liqws:   { label: '清算流（WebSocket 實時）',     fresh: 3 * 60e3, stale: 15 * 60e3,  how: '幣安強平推送，長連線；靜默期長不一定是故障，也可能是真的沒有大額強平' },
  liqmap:  { label: '爆倉地圖',                     fresh: 7 * 60e3, stale: 30 * 60e3,  how: '開啟幣種詳情時請求，掃描時 5 分鐘快取；無公開來源時以常見槓桿反推估算並標示「估算」' },
  fp:      { label: '足跡訂單流／VWAP',             fresh: 7 * 60e3, stale: 20 * 60e3,  how: '由 1m／5m K 線的主動買賣量重建：開啟詳情即時算，掃描時對候選幣 5 分鐘快取' },
  whale:   { label: '巨鯨大單',                     fresh: 7 * 60e3, stale: 30 * 60e3,  how: '現貨大額成交 + 合約主動買賣比：開啟詳情即時請求，掃描時 5 分鐘快取' },
  global:  { label: '加密大盤（總市值／主導率）',    fresh: 10 * 60e3, stale: 60 * 60e3, how: 'CoinGecko 免費端點，本身即為分鐘級更新' },
  fg:      { label: '恐慌貪婪指數',                 fresh: 60 * 60e3, stale: 6 * 3600e3, how: 'alternative.me，來源本身每日更新一次，不可能更即時' },
  news:    { label: '新聞情緒',                     fresh: 25 * 60e3, stale: 90 * 60e3,  how: '25 分鐘快取；新聞本質是事件流，過度頻繁抓取沒有意義' },
  ext:     { label: '場外行情（期指／DXY／VIX）',    fresh: 5 * 60e3, stale: 30 * 60e3,  how: '/api/macro 代理 Yahoo／Stooq，前後端各 5 分鐘快取' },
  funding: { label: '全市場資金費率',               fresh: 16 * 60e3, stale: 45 * 60e3,  how: '幣安 premiumIndex 一個請求拿全市場，15 分鐘快取；方向確信度／快速單門檻／記分卡共用' },
  relay:   { label: '同源轉發（直連幣安／mempool 失敗時）', fresh: 10 * 60e3, stale: 6 * 3600e3, how: '瀏覽器直連幣安或 mempool 失敗時改由 /api/relay 伺服器端轉發；有「即時」代表這個網路擋直連、正在靠轉發' },
  halving: { label: '減半資訊',                     fresh: 6 * 3600e3, stale: 24 * 3600e3, how: 'mempool.space 區塊高度，日級資訊' },
  fund:    { label: '基本面（手續費／收入／TVL／市值／供給／穩定幣）', fresh: 8 * 3600e3, stale: 30 * 3600e3, how: '第一選擇三個免費來源：DefiLlama（協議手續費、收入、TVL、市值）、CoinPaprika（供給、成交額、距 ATH，單一請求全市場）、DefiLlama 穩定幣總量；CoinGecko 前 250 為市值備援、mempool.space 算力；每 6 小時更新一次（掃描後段）' },
  liqrest: { label: '清算（OKX REST 備援）',        fresh: 7 * 60e3,  stale: 30 * 60e3,  how: '幣安清算 WebSocket 不可用時，掃描對候選幣改抓 OKX 已成交強平單（public/liquidation-orders），併入同一份清算緩衝' },
  orderbook: { label: '訂單簿深度失衡',              fresh: 7 * 60e3, stale: 25 * 60e3,  how: 'OKX 前 20 檔掛單快照：開啟詳情即時請求，掃描時對候選幣 5 分鐘快取；只餵確信度投票，不進止損止盈釘點' },
};
const _feedAt = {};   // key → { at, ok, note, fail }
function feedStamp(key, ok, note) {
  const r = _feedAt[key] || (_feedAt[key] = { at: 0, okAt: 0, ok: false, note: '', fail: 0 });
  r.at = Date.now();
  r.ok = !!ok;
  if (ok) { r.okAt = r.at; r.fail = 0; } else { r.fail++; }
  if (note != null) r.note = String(note).slice(0, 60);
}
/* 逐項鮮度判定：fresh＝即時、aging＝略舊仍可用、stale＝過期不該拿來決策、none＝從未取得 */
function feedHealth() {
  const now = Date.now();
  return Object.keys(FEED_SPEC).map(k => {
    const sp = FEED_SPEC[k], r = _feedAt[k];
    if (!r || !r.okAt) return { key: k, ...sp, state: 'none', ageMs: null, fail: r ? r.fail : 0, note: r ? r.note : '' };
    const age = now - r.okAt;
    const state = age <= sp.fresh ? 'fresh' : age <= sp.stale ? 'aging' : 'stale';
    return { key: k, ...sp, state, ageMs: age, fail: r.fail, note: r.note };
  });
}
function feedAgeText(ms) {
  if (ms == null) return '尚未取得';
  const s = Math.round(ms / 1000);
  if (s < 60) return s + ' 秒前';
  const m = Math.round(s / 60);
  if (m < 60) return m + ' 分鐘前';
  const h = Math.round(m / 60);
  return h < 48 ? h + ' 小時前' : Math.round(h / 24) + ' 天前';
}

/* 1H 突破回看根數（2026-11-10）：回測「回看 12 根」952 筆、勝率 66.5%、+0.286R／筆、淨 +272R、回撤 22.8R；
   「回看 20 根」751 筆、66.2%、+0.283R、淨 +212R、回撤 17.2R。期望值相同、交易數多 27%、回撤多 5.6R——
   一般單長期無交易時這是有證據的放寬。 */
const H1_BRK_LOOKBACK = 12;
/* ---------- OKX 顯示價格快取 ---------- */
let _okxPrices = {};
let _okxVol24  = {};   // { BTCUSDT: 24h 計價幣成交額 } 供幣種表同步時依流動性排序
/* 報價健康度：K 線價格對齊 OKX 完全依賴這份即時價，一旦取得失敗會靜默
   退回幣安價（畫面看不出來、但價格就對不上 OKX）。記錄筆數與時間供 UI 檢查。 */
let _okxPricesAt = 0, _okxPricesCount = 0, _okxPricesErr = '';
function okxPriceHealth() {
  const ageMs = _okxPricesAt ? Date.now() - _okxPricesAt : Infinity;
  return { count: _okxPricesCount, at: _okxPricesAt, ageMs, err: _okxPricesErr,
           ok: _okxPricesCount > 0 && ageMs < 5 * 60 * 1000 };
}

/* OKX 永續合約行情：GET /api/v5/market/tickers?instType=SWAP
   回應 { code:"0", data:[{ instId:"BTC-USDT-SWAP", last, volCcy24h, ... }] }
   只取 USDT 本位永續（-USDT-SWAP），幣本位（-USD-SWAP）不列入。 */
async function refreshOkxPrices() {
  try {
    const r = await okxApiFetch('market/tickers', { instType: 'SWAP' }, 8000, { priority: true });
    if (!r || !r.json) { _okxPricesErr = r && r.status === 429 ? 'OKX 限速 429' : 'OKX 報價通道不可用'; feedStamp('price', false, _okxPricesErr); return; }   // 通道全部不可用（診斷已於 okxApiFetch 輸出）
    const arr = r.json?.data;
    if (!Array.isArray(arr) || !arr.length) {
      _okxPricesErr = 'OKX 行情回應為空或格式異常';
      feedStamp('price', false, '回應為空或格式異常');
      console.warn('[OKX] 行情回應格式異常');
      return;
    }
    for (const tk of arr) {
      const inst = String(tk.instId || '');
      if (!inst.endsWith('-USDT-SWAP')) continue;   // 只收 USDT 本位永續
      const px = parseFloat(tk.last);
      if (!isFinite(px) || px <= 0) continue;
      const key = inst.replace('-USDT-SWAP', 'USDT');   // BTC-USDT-SWAP → BTCUSDT
      _okxPrices[key] = px;
      // SWAP 的 volCcy24h 為「基礎幣」數量，換算成 USDT 名目額才能跨幣種比較流動性
      const vb = parseFloat(tk.volCcy24h);
      if (isFinite(vb) && vb >= 0) _okxVol24[key] = vb * px;
    }
    _okxPricesCount = Object.keys(_okxPrices).length;
    _okxPricesAt = Date.now();
    _okxPricesErr = '';
    try { if (typeof _pxBasisSample === 'function') _pxBasisSample(); } catch(_e) {}   // 與 Pionex 快照配對取基差（誰後到誰配）
    try { _bnBasisSample(); } catch(_e) {}                                               // 與幣安現貨快照配對取基差
    feedStamp('price', true, _okxPricesCount + ' 個幣種');
  } catch(e) {
    _okxPricesErr = String(e?.message || e);
    feedStamp('price', false, e?.message);
    console.warn('[OKX] 價格取得失敗:', e?.message || e);
  }
}

function toOkx(sym, binanceCur, level) {
  /* 2026-10-02 停用換算（使用者實案：WLD 訊號進場 0.567901，一分鐘後成交通知 0.560152，
     整組差 1.4%）。K 線早在 fetchKlinesSmart 就對齊 OKX 價格空間，這裡再用「OKX 報價快取
     ÷ 掃描現價」把顯示數字乘一次，等於用一份可能是幾分鐘前的報價去扭曲訊息——
     訊息上的數字跟系統追蹤的數字不一樣，是最危險的一種不一致。顯示一律以紀錄為準。 */
  return level;
}

/* ── 幣安 → OKX 價格對齊改用「基差」（2026-12-16，使用者回報「即時幣價有時不正確、快速單沒對齊 OKX」）──
   掃描的 K 線多半走幣安，再乘一個比例搬到 OKX 價位空間。舊做法比例＝「OKX 報價快取 ÷ 幣安最後收盤」：
   · OKX 報價是在「上一輪掃描結束後」才抓的（fire-and-forget），本輪對齊用的是 1～2 分鐘前的 OKX 價；
   · 抓取失敗或被限速隊列丟掉時，快取可以停在更久以前，且沒有任何新鮮度檢查。
   兩個不同時刻的價格相除，比值裡混的是「這段時間行情走了多少」——整組 K 線（現價、高低點、均線）一起被扭曲，
   現價也就等於舊的 OKX 價。和 2026-12-14 Pionex 基差是同一類錯誤，用同一個解法：
   每輪掃描開頭同時抓「幣安現貨全市場價」與「OKX 永續全市場價」，20 秒內配對取 OKX÷幣安，
   每幣保留最近 9 個樣本、30 分鐘內的中位數＝基差（兩所同幣的價差很穩定，中位數濾掉時間差雜訊）。
   對齊比例優先用基差；沒有基差時，OKX 報價須在 20 秒內才用即時比值；都沒有就不對齊並標記。 */
const BN_BASIS = { pairMs: 20e3, keep: 9, maxAgeMs: 30 * 60e3, maxDev: 0.05, freshMs: 20e3 };
const _bnBasis = {};            // { BTCUSDT: [{ r, t }] }
let _bnSpot = {}, _bnSpotAt = 0;
function _bnBasisSample(spot, at) {
  if (spot && Object.keys(spot).length) { _bnSpot = spot; _bnSpotAt = at || Date.now(); }
  if (!_bnSpotAt || !_okxPricesAt || Math.abs(_bnSpotAt - _okxPricesAt) > BN_BASIS.pairMs) return 0;
  const t = Math.max(_bnSpotAt, _okxPricesAt); let n = 0;
  for (const sym of Object.keys(_bnSpot)) {
    const b = _bnSpot[sym], o = _okxPrices[sym];
    if (!(b > 0) || !(o > 0)) continue;
    const r = o / b; if (Math.abs(r - 1) > BN_BASIS.maxDev) continue;   // 代號撞名（同代號不同幣）／異常報價
    const arr = _bnBasis[sym] || (_bnBasis[sym] = []);
    if (arr.length && arr[arr.length - 1].t === t) continue;
    arr.push({ r, t }); if (arr.length > BN_BASIS.keep) arr.shift(); n++;
  }
  return n;
}
function okxBasis(sym) {
  const arr = _bnBasis[String(sym).replace('/', '').toUpperCase()]; if (!arr) return null;
  const cut = Date.now() - BN_BASIS.maxAgeMs;
  const rs = arr.filter(x => x.t >= cut).map(x => x.r).sort((a, b) => a - b);
  if (!rs.length) return null;
  const m = rs.length >> 1; return { r: rs.length % 2 ? rs[m] : (rs[m - 1] + rs[m]) / 2, n: rs.length };
}
/* 幣安價位 → OKX 價位的比例；回傳 { k, how } 或 null（不對齊） */
function okxAlignK(sym, binanceLast) {
  const key = String(sym).replace('/', '').toUpperCase();
  const b = okxBasis(key);
  if (b && b.r > 0.9 && b.r < 1.1) return { k: b.r, how: 'basis' };
  const o = _okxPrices[key];
  if (o > 0 && binanceLast > 0 && Date.now() - _okxPricesAt <= BN_BASIS.freshMs) {
    const k = o / binanceLast; if (k > 0.9 && k < 1.1) return { k, how: 'live' };
  }
  return null;
}
function _alignRowsToOkx(symbol, rows) {
  try {
    if (!rows || !rows.length) return rows;
    const lastClose = parseFloat(rows[rows.length - 1][4]);
    if (!(lastClose > 0)) return rows;
    const a = okxAlignK(symbol, lastClose); if (!a) return rows;   // 無基差、OKX 報價也不新鮮 → 維持幣安
    const k = a.k; if (Math.abs(k - 1) < 1e-9) return rows;
    return rows.map(r => {
      const o = r.slice();
      o[1] = String(parseFloat(r[1]) * k); o[2] = String(parseFloat(r[2]) * k);
      o[3] = String(parseFloat(r[3]) * k); o[4] = String(parseFloat(r[4]) * k);
      o[7] = String((parseFloat(r[7]) || 0) * k);       // 計價幣成交額同步縮放
      return o;
    });
  } catch(_e) { return rows; }
}
/* 掃描結束後把每個幣的現價換成剛抓到的 OKX 即時價（20 秒內、與掃描價差 ≤3%）。
   K 線最後收盤是「抓 K 線那一刻」的價，一輪掃描要幾十秒，前面批次的幣到建單／監控時已經舊了；
   快速單的成交判定、一般單的 Pionex 換算都以 coin.price 為準，所以現價必須是剛抓的 OKX 價。
   原本的 K 線收盤價保留在 klinePrice。回傳更新的幣數。 */
function stampLiveOkxPrices(data) {
  if (!Array.isArray(data) || !(Date.now() - _okxPricesAt <= BN_BASIS.freshMs)) return 0;
  let n = 0;
  for (const c of data) {
    if (!c || !c.symbol) continue;
    const key = String(c.symbol).replace('/', '').toUpperCase(), o = _okxPrices[key], cur = parseFloat(c.price);
    if (!(o > 0)) { c.pxLive = false; continue; }
    if (cur > 0 && Math.abs(o / cur - 1) > 0.03) { c.pxLive = false; continue; }   // 差太多＝代號撞名或報價異常，不動
    if (c.klinePrice == null) c.klinePrice = c.price;
    const prec = _okxPrecision[key];
    c.price = prec != null ? parseFloat((+o).toFixed(prec)) : o;
    c.pxLive = true; c.pxAt = _okxPricesAt; n++;
  }
  return n;
}

/* ---------- 幣安 API 端點（依序嘗試）---------- */
const BINANCE_HOSTS = [
  'https://api.binance.com',
  'https://api1.binance.com',
  'https://api2.binance.com',
  'https://api3.binance.com',
];

/* ── 直連失敗自動改走同源轉發（2026-10-24）──────────────────────────────
   使用者主機所在網路擋掉瀏覽器直連幣安／mempool（資料鮮度頁 8 項「尚未取得」全是直連那幾個，
   走同源代理的全部正常）。這裡把每個直連 fetch 換成：先直連；失敗（網路錯誤、403/451/5xx）就打
   /api/relay?u=<網址>。同一主機連續 3 次直連失敗 → 10 分鐘內代理優先，不再每次先等直連逾時。
   400／404 視為正常回應（幣不存在），不觸發轉發。WebSocket 無法轉發（清算流在這類網路取不到，非必要）。 */
const RELAY_HOSTS = /^https:\/\/(fapi\.binance\.com|api[1-3]?\.binance\.com|data-api\.binance\.vision|mempool\.space|blockchain\.info|open-api\.coinglass\.com|api\.llama\.fi|stablecoins\.llama\.fi|api\.coinpaprika\.com|api\.coingecko\.com)\//;
const _relayPref = {};          // host → { fails, until }
let _relayLastUsed = 0, _relayUses = 0;
function relayStatus() { return { lastUsed: _relayLastUsed, uses: _relayUses, hosts: Object.keys(_relayPref).filter(h => _relayPref[h].until > Date.now()) }; }
async function relayFetch(url, opts = {}) {
  const m = RELAY_HOSTS.exec(url);
  if (!m) return fetch(url, opts);
  const host = m[1]; const pref = _relayPref[host] || (_relayPref[host] = { fails: 0, until: 0 });
  const viaRelay = async () => {
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 9500);
    try { const r = await fetch('/api/relay?u=' + encodeURIComponent(url), { cache: 'no-store', signal: ctrl.signal }); _relayLastUsed = Date.now(); _relayUses++; try { feedStamp('relay', r.ok, r.ok ? host : `${host} HTTP ${r.status}${r.status === 451 ? '（伺服器地區被幣安拒絕）' : ''}`); } catch(_e) {} return r; }
    finally { clearTimeout(tm); }
  };
  const now = Date.now();
  if (pref.until > now) { try { const r = await viaRelay(); if (r.ok || r.status === 400 || r.status === 404) return r; } catch(_e) {} }
  try {
    const r = await fetch(url, opts);
    if (r.ok || r.status === 400 || r.status === 404) { pref.fails = 0; return r; }
    throw new Error('HTTP ' + r.status);
  } catch (e) {
    pref.fails++; if (pref.fails >= 3) pref.until = Date.now() + 10 * 60e3;
    return viaRelay();
  }
}

/* ---------- 認證請求頭 ---------- */
function buildHeaders(apiKey) {
  const h = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
  if (apiKey) { h['Authorization'] = `Bearer ${apiKey}`; h['X-API-Key'] = apiKey; }
  return h;
}

/* ═══════════════════ OKX K 線引擎（優先數據源）═══════════════
   實體交易在 OKX 成交 → 用 OKX 自己的 K 棒計算進場/止損/支撐壓力
   與插針判定，和實際成交所完全一致（不再靠幣安價 × 比例換算近似）。
   OKX 公開 API 沒有的數據（合約費率/OI/多空比、aggTrades 巨鯨、
   K棒內主動買量）維持使用幣安。
   任何失敗（限速/格式/斷線）自動降級走幣安，行為等同原版。
   註：OKX 的 bar 參數大小寫有意義——分鐘小寫(1m/15m)，時/日/週/月大寫
   (1H/4H/1D/1W/1M)，且原生支援週線與月線（Pionex 時期需退回幣安）。 */
const OKX_BAR_MAP = { '1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m',
  '1h':'1H','2h':'2H','4h':'4H','6h':'6H','12h':'12H','1d':'1D','1w':'1W','1M':'1M' };
const _INTERVAL_MS = { '1m':60e3,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'2h':72e5,
  '4h':144e5,'6h':216e5,'12h':432e5,'1d':864e5,'1w':6048e5,'1M':2592e6 };
let _okxKFails = 0, _okxKDisabledUntil = 0;
let _klineSrcCount = { okx: 0, binance: 0, cache: 0 };  // 每輪掃描數據源統計

/* ── OKX 智慧通道：直連 → 同源代理 /api/okx → 放棄 ──────────
   OKX 公開 API 通常不帶 CORS 標頭，瀏覽器直連會被擋（表現為
   TypeError: Failed to fetch）。部署在 Vercel 時，同源代理由
   api/okx.js serverless function 轉發，繞過 CORS。
   通道探測結果記憶於 _okxChannel：'direct' | 'proxy' | null(未定) */
let _okxChannel = null;
let _okxDirectFails = 0;
let _okxDiagShown = false;

/* ── OKX 限速閘門（根治「只有 40 筆走 OKX」）────────────────────
   OKX 公開行情端點限速為 40 次 / 2 秒 / IP。掃描時每幣 5 個週期並發，
   數十個請求瞬間湧出 → 第 41 個起回 429 → 舊版直接熔斷 5 分鐘，
   於是每輪固定只有約 40 筆走 OKX、其餘全部退回幣安（使用者看到的症狀）。
   改為主動排隊：所有 OKX 請求間隔至少 OKX_MIN_GAP_MS，換算約 33 次/2 秒，
   留約 17% 餘裕，從源頭避免觸發 429。
   _okxNextSlot 於 await 前同步預約時槽，並發呼叫也能正確排隊不重疊。 */
const OKX_MIN_GAP_MS = 60;
/* 排隊上限：超過此秒數就不再排 OKX，該筆直接改走幣安。
   沒有上限時，一輪掃描（約 220 個 OKX 請求 × 60ms ≈ 13 秒）若超過掃描間隔，
   下一輪會疊在前一輪的隊尾上，排隊時間每輪累加（實測 13→28→43 秒…），
   數輪後每個請求都在等數十秒，表現為頁面像當掉一樣毫無回應。 */
const OKX_MAX_QUEUE_MS = 8000;
let _okxNextSlot = 0;
let _okxSkipped  = 0;      // 本輪因排隊過長而改走幣安的筆數（診斷用）
/* 回傳 false 代表隊列已滿、本筆不排 OKX（呼叫端改走幣安） */
async function _okxGate() {
  const now  = Date.now();
  if (_okxNextSlot - now > OKX_MAX_QUEUE_MS) { _okxSkipped++; return false; }
  const slot = Math.max(now, _okxNextSlot);
  _okxNextSlot = slot + OKX_MIN_GAP_MS;   // 同步預約，避免並發搶同一時槽
  const wait = slot - now;
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  return true;
}

async function okxApiFetch(path, params, timeoutMs = 8000, opts = null) {
  const qs = new URLSearchParams(params).toString();
  const candidates = [];
  // 直連連續失敗 3 次後不再嘗試（典型 CORS 封鎖），只走代理
  if (_okxChannel !== 'proxy' && _okxDirectFails < 3) {
    candidates.push({ ch: 'direct', url: `https://www.okx.com/api/v5/${path}?${qs}` });
  }
  if (_okxChannel !== 'direct') {
    candidates.push({ ch: 'proxy', url: `/api/okx?path=${encodeURIComponent(path)}&${qs}` });
  }
  for (const c of candidates) {
    try {
      // priority：全市場報價這種「一輪一次」的請求不排在 K 線隊尾（排隊 8 秒＝拿到時已是舊價），也不因隊列滿被丟掉
      if (opts && opts.priority) { _okxNextSlot = Math.max(_okxNextSlot, Date.now()) + OKX_MIN_GAP_MS; }
      else if (!await _okxGate()) return null;   // 限速隊列已滿 → 交由呼叫端改走幣安
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const r = await fetch(c.url, { signal: ctrl.signal });
      clearTimeout(t);
      if (r.status === 429) {
        // 仍被限速：把後續時槽整體往後推 1 秒讓速率自然降下來，不再長時間熔斷
        _okxNextSlot = Math.max(_okxNextSlot, Date.now() + 1000);
        return { status: 429, json: null };
      }
      if (!r.ok) { if (c.ch === 'direct') _okxDirectFails++; continue; }
      const j = await r.json().catch(() => null);
      // OKX 統一回應格式 { code:"0", msg:"", data:[...] }；code 非 "0" 即為業務錯誤
      if (!j || j.data === undefined) {
        if (c.ch === 'direct') _okxDirectFails++;
        continue;  // 404 頁面 / 非 JSON（代理不存在等）→ 換下一通道
      }
      if (String(j.code) !== '0') {
        console.warn(`[OKX] API 錯誤 code=${j.code} msg=${j.msg || ''}`);
        return { status: 200, json: null };
      }
      if (_okxChannel !== c.ch) {
        _okxChannel = c.ch;
        console.info(`[OKX] 數據通道：${c.ch === 'direct' ? '直連' : '同源代理 /api/okx'}`);
        try { if (typeof showToast === 'function' && !_okxDiagShown) { _okxDiagShown = true; showToast(`✅ OKX 數據源已啟用（${c.ch === 'direct' ? '直連' : '代理'}）`, 'success'); } } catch(_t) {}
      }
      return { status: 200, json: j };
    } catch (e) {
      if (c.ch === 'direct') _okxDirectFails++;  // CORS 擋下即落此處
    }
  }
  if (!_okxDiagShown && _okxDirectFails >= 3) {
    _okxDiagShown = true;
    console.warn('[OKX] 直連被擋（CORS）且同源代理不可用。部署到 Vercel 後 /api/okx 代理會自動生效；目前自動改用幣安。');
    try { if (typeof showToast === 'function') showToast('ℹ️ OKX 不可直連（CORS），已自動改用幣安數據。部署 Vercel 代理後將自動切換', 'info'); } catch(_t) {}
  }
  return null;
}

/* OKX 現貨 K 線：GET /api/v5/market/candles?instId=BTC-USDT&bar=15m&limit=300
   回應 data 為「新→舊」倒序陣列，每筆 [ts,o,h,l,vol,volCcy,volCcyQuote,confirm]
   （ts=開盤毫秒字串）。單次上限 300 根，超過需改走 history-candles。 */
const OKX_MAX_LIMIT = 300;
async function fetchOkxKlines(symbol, interval, limit = 220) {
  const bar = OKX_BAR_MAP[interval];
  if (!bar) return null;                             // 不支援的週期 → 幣安
  if (Date.now() < _okxKDisabledUntil) return null;  // 熔斷中 → 幣安
  const instId = toOkxInstId(symbol);                // BTCUSDT → BTC-USDT
  if (!instId) return null;
  try {
    const r = await okxApiFetch('market/candles',
      { instId, bar, limit: Math.min(OKX_MAX_LIMIT, limit) });
    if (!r) throw new Error('unreachable');
    if (r.status === 429) {
      // 限速閘門已把速率壓在額度內；偶發 429 只讓「這一筆」退回幣安，
      // 不再熔斷 5 分鐘（舊行為會讓整輪掃描剩下的幣全部退回幣安）
      return null;
    }
    const arr = r.json?.data;
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const ms = _INTERVAL_MS[interval] || 6e4;
    const rows = [];
    for (const k of arr) {
      if (!Array.isArray(k) || k.length < 6) return null;   // 格式不符 → 幣安
      const t0 = parseFloat(k[0]);
      const o  = parseFloat(k[1]);
      const h  = parseFloat(k[2]);
      const l  = parseFloat(k[3]);
      const c  = parseFloat(k[4]);
      const v  = parseFloat(k[5]) || 0;                     // 基礎幣成交量
      if (!isFinite(t0) || !isFinite(o) || !isFinite(h) || !isFinite(l) || !isFinite(c) || c <= 0) return null;
      // volCcyQuote(k[7]) 為計價幣成交額；缺值時以 v*c 估算
      const qv = parseFloat(k[7]);
      const quoteVol = isFinite(qv) && qv > 0 ? qv : v * c;
      // 對齊幣安陣列格式 [openTime,o,h,l,c,vol,closeTime,quoteVol,trades,takerBuyBase,takerBuyQuote,ignore]
      // [9] 主動買量 OKX K線無此欄位，以 v/2 佔位——需要真實 taker 買量的足跡圖不走 OKX
      rows.push([t0, String(o), String(h), String(l), String(c), String(v),
                 t0 + ms - 1, String(quoteVol), 0, String(v / 2), String(quoteVol / 2), '0']);
    }
    rows.sort((a, b) => a[0] - b[0]);   // OKX 回傳新→舊，統一轉為舊→新（同幣安）
    _okxKFails = 0;
    return rows.slice(-limit);
  } catch (e) {
    if (++_okxKFails >= 8) {  // 連續失敗（斷線等）→ 熔斷 10 分鐘
      _okxKDisabledUntil = Date.now() + 10 * 60 * 1000;
      _okxKFails = 0;
      console.warn('[OKX] K線連續失敗，10 分鐘內改走幣安');
    }
    return null;
  }
}

/* ── 交易對格式轉換：BTCUSDT / BTC/USDT → BTC-USDT（OKX instId）────
   只處理 USDT 計價（本系統清單皆為 USDT 交易對）。 */
function toOkxInstId(symbol) {
  const s = String(symbol || '').replace('/', '').toUpperCase();
  if (!s.endsWith('USDT') || s.length <= 4) return null;
  return s.slice(0, -4) + '-USDT-SWAP';   // USDT 本位永續合約（實際交易市場）
}

/* ── OKX 可交易合約幣種表 + 價格精度（public/instruments，6 小時快取）──
   幣種清單只收「有合約交易」的幣：instType=SWAP 且 USDT 本位永續
   （instId 形如 BTC-USDT-SWAP）。只有現貨、沒有合約的幣無法開倉做空／
   用槓桿，列入清單只是浪費掃描額度。
   用途：① 沒有合約的幣直接走幣安，不浪費失敗請求
        ② 顯示價格依合約的報價精度（由 tickSz 推導）修整小數位
        ③ 設定頁標示「OKX 無合約」並提供一鍵移除
   只收 state==='live'（暫停/下架/交割中的不算）。 */
let _okxSymbolSet = null;      // Set('BTCUSDT', ...)
let _okxPrecision = {};        // { BTCUSDT: 2, ... } 報價小數位
let _okxSymbolsAt = 0;

/* tickSz("0.001") → 小數位數 3；("1") → 0；科學記號亦支援 */
function _tickSzToDecimals(tickSz) {
  const t = String(tickSz || '');
  if (!t) return null;
  if (t.includes('e') || t.includes('E')) {
    const n = Number(t);
    if (!isFinite(n) || n <= 0) return null;
    return Math.max(0, Math.ceil(-Math.log10(n)));
  }
  const dot = t.indexOf('.');
  if (dot < 0) return 0;
  return t.length - dot - 1;
}

async function fetchOkxSymbolSet() {
  if (_okxSymbolSet && Date.now() - _okxSymbolsAt < 6 * 3600 * 1000) return _okxSymbolSet;
  try {
    const r = await okxApiFetch('public/instruments', { instType: 'SWAP' });
    const arr = r?.json?.data;
    if (Array.isArray(arr) && arr.length > 0) {
      const set = new Set();
      const prec = {};
      for (const it of arr) {
        if (it.state && it.state !== 'live') continue;      // 非交易中不算上架
        const inst = String(it.instId || '');
        if (!inst.endsWith('-USDT-SWAP')) continue;         // 只收 USDT 本位永續合約
        const sym = inst.replace('-USDT-SWAP', 'USDT');     // BTC-USDT-SWAP → BTCUSDT
        set.add(sym);
        const d = _tickSzToDecimals(it.tickSz);
        if (d != null && d >= 0 && d <= 12) prec[sym] = d;
      }
      if (set.size > 0) {
        _okxSymbolSet = set;
        _okxPrecision = prec;
        _okxSymbolsAt = Date.now();
        console.info(`[OKX] 合約幣種表已更新：${set.size} 個 USDT 本位永續合約`);
      }
    }
  } catch (_e) {}
  return _okxSymbolSet;
}

/* 智慧路由：OKX 優先（與實際交易所一致），不支援/未上架/失敗 → 幣安
   trackKey：傳入 'BTC/USDT' 時記錄該幣主數據源（供 UI 逐幣標示） */
let _klineSrcBySymbol = {};       // { 'BTC/USDT': 'okx'|'binance' }
/* ── K 線快取（大幅降低每輪重複請求）──────────────────────────
   問題：每 15 秒一輪掃描，每幣要 5 個週期，日線/週線在一輪之間根本不會變，
   卻每輪都重抓 → 請求量爆炸、頁面卡在載入畫面。
   解法：依週期長度給快取效期——短週期效期短（不影響即時偵測），
   高階週期效期長（1 小時內日線不可能變出新意義）。 */
const _KLINE_TTL = { '1m':15e3, '3m':30e3, '5m':30e3, '15m':45e3, '30m':90e3,
  '1h':24e4, '2h':6e5, '4h':6e5, '6h':12e5, '12h':12e5, '1d':18e5, '1w':108e5, '1M':216e5 };
const _klineCache = new Map();   // key: sym|interval|limit → { ts, rows }
function _klineCacheGet(key, interval) {
  const hit = _klineCache.get(key);
  if (!hit) return null;
  const ttl = _KLINE_TTL[interval] || 3e4;
  if (Date.now() - hit.ts > ttl) { _klineCache.delete(key); return null; }
  return hit.rows;
}
function _klineCacheSet(key, rows) {
  if (!rows || !rows.length) return;
  /* 上限保護（2026-10-14 收緊）：每筆 220 根 K 棒約 40KB，舊上限 2000 筆＝80MB 才清；
     且過期項目只在被讀到時才刪，不常用的週期會一直占著。改為：超過 600 筆先掃掉過期項，
     仍超過就刪最舊的一半（Map 保留插入順序）。 */
  if (_klineCache.size > 600) {
    const now = Date.now();
    for (const [k, v] of _klineCache) { const iv = k.split('|')[1]; if (now - v.ts > (_KLINE_TTL[iv] || 3e4)) _klineCache.delete(k); }
    if (_klineCache.size > 600) { let n = Math.floor(_klineCache.size / 2); for (const k of _klineCache.keys()) { if (n-- <= 0) break; _klineCache.delete(k); } }
  }
  _klineCache.set(key, { ts: Date.now(), rows });
}

/* ── 資料源分工：分析走幣安、確切幣價與成交判定走 OKX ──────────────
   趨勢／動能／結構這類判斷看的是形態與比例，兩所價差 <0.1% 不影響結論，
   且幣安限速寬鬆 → 掃描分析一律走幣安。
   真正需要「OKX 確切價格」的只有三件事：
     ① 顯示與比較用的即時幣價 → refreshOkxPrices() 一個請求拿回全部幣種
     ② 進場／止盈／止損價位   → 以幣安結構算出後，用即時價比例換算為 OKX 價
     ③ 有沒有入場（成交判定） → fetchKlinesExec() 取 OKX 1m K 棒逐棒驗證，
        僅對「已有掛單／持倉」的少數幣執行
   效果：每輪 OKX K 線請求由約 220 筆降到只剩活躍單的數筆，限速隊列不再
   塞爆（先前頁面卡死的主因），同時價格精度保留在真正需要的地方。 */
const OKX_PRECISION_INTERVALS = new Set();   // 掃描分析不再佔用 OKX 額度

/* 執行面專用：強制 OKX 優先（成交判定／插針驗證），失敗才退幣安。
   只給「已有掛單或持倉」的幣使用，數量少，不會壓垮限速。 */
async function fetchKlinesExec(symbol, interval, limit = 30) {
  const ck = `${symbol}|EXEC|${interval}|${limit}`;
  const hit = _klineCacheGet(ck, interval);
  if (hit) { _klineSrcCount.cache++; return hit; }
  if (!_okxSymbolSet || _okxSymbolSet.has(symbol)) {
    const k = await fetchOkxKlines(symbol, interval, limit);
    if (k && k.length) { _klineCacheSet(ck, k); _klineSrcCount.okx++; return k; }
  }
  // 退回幣安時也要搬到 OKX 價位空間（2026-12-16 前直接回傳幣安價：快速單的進場／止損會落在幣安價位）
  const b = _alignRowsToOkx(symbol, await fetchKlines(symbol, interval, limit));
  if (b && b.length) { _klineCacheSet(ck, b); _klineSrcCount.binance++; }
  return b;
}

/* 幣安結構價位 → OKX 價位換算（以同一時刻的兩所即時價比例縮放）。
   levels 為要換算的欄位；比率偏離 ±10% 視為資料異常，原樣不動以策安全。 */
function toOkxLevels(symbol, binanceRefPrice, obj, fields) {
  try {
    const ref = parseFloat(binanceRefPrice) || 0;
    if (!ref) return false;
    const a = okxAlignK(symbol, ref); if (!a) return false;
    const k = a.k;
    for (const f of fields) {
      const v = parseFloat(obj[f]);
      if (isFinite(v) && v > 0) obj[f] = v * k;
    }
    return true;
  } catch(_e) { return false; }
}

async function fetchKlinesSmart(symbol, interval, limit = 220, trackKey = null) {
  const _ck = `${symbol}|${interval}|${limit}`;
  const _cached = _klineCacheGet(_ck, interval);
  if (_cached) {
    _klineSrcCount.cache++;   // 快取命中也要計數，否則徽章數字對不起來
    if (trackKey && _klineSrcBySymbol[trackKey] == null) _klineSrcBySymbol[trackKey] = 'cache';
    return _cached;
  }
  /* ── 幣安 K 線對齊到 OKX 價格空間 ───────────────────────────
     分析改走幣安後，價格、指標、結構位、進場/止損全都是「幣安價格尺度」，
     與使用者實際下單的 OKX 報價對不上（使用者回報：價格沒有對齊 OKX）。
     解法：取回幣安 K 線後，以「OKX 即時價 ÷ 幣安最後收盤」為比例整體縮放
     OHLC——最後一根收盤會恰好等於 OKX 現價，下游一切自然落在 OKX 價格空間，
     不需要在每個使用點各自換算（也就不會有換算遺漏或重複換算）。
     _okxPrices 由一個 tickers 請求取回全部幣種，成本極低。
     比例偏離 ±10% 視為資料異常，原樣不動以策安全。 */
  const _alignToOkx = (rows) => _alignRowsToOkx(symbol, rows);   // 見 okxAlignK（基差優先，2026-12-16）
  const _fin = (rows, src) => {
    if (rows) {
      const out = (src === 'binance') ? _alignToOkx(rows) : rows;
      _klineCacheSet(_ck, out);
      _klineSrcCount[src]++;
      if (trackKey) _klineSrcBySymbol[trackKey] = src;
      feedStamp('kline', true, src + ' ' + interval);
      return out;
    }
    feedStamp('kline', false, symbol + ' ' + interval + ' 無資料');
    return rows;
  };
  // 已知 OKX 未上架 → 直接幣安（OKX 抓不到，不浪費請求）
  if (_okxSymbolSet && !_okxSymbolSet.has(symbol)) {
    return _fin(await fetchKlines(symbol, interval, limit), 'binance');
  }
  // 非交易關鍵週期 → 優先幣安（限速寬鬆）；但幣種表已與 OKX 同步，清單中會有
  // 「OKX 有、幣安沒有」的幣（例如 XMU），這類幣幣安會回 null → 必須退回 OKX，
  // 否則該幣完全沒有 1H 以上資料，趨勢判斷全部失效。
  if (!OKX_PRECISION_INTERVALS.has(interval)) {
    const bh = await fetchKlines(symbol, interval, limit);
    if (bh && bh.length) return _fin(bh, 'binance');
    return _fin(await fetchOkxKlines(symbol, interval, limit), 'okx');
  }
  const p = await fetchOkxKlines(symbol, interval, limit);
  if (p && p.length >= Math.min(30, limit)) return _fin(p, 'okx');
  return _fin(await fetchKlines(symbol, interval, limit), 'binance');
}

/* ═══════════════════ 幣安 K 線引擎 ═══════════════════════ */

/* 獲取單個幣對的 K 線數據（依序嘗試多個端點）*/
async function fetchKlines(symbol, interval, limit = 220) {
  for (const host of BINANCE_HOSTS) {
    const url = `${host}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await relayFetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 400) return null; // 交易對不存在，不再重試
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (e.name === 'AbortError') continue; // 超時換端點重試
    }
  }
  return null;
}

/* 一次性批量獲取所有現貨即時價格（作為 kline 失敗時的備用）*/
/* ── 幣安現貨幣種表（2026-10-29）──────────────────────────────────────
   清單裡有 OKX 獨有的代幣化股票（SOXL／SNDK／MU／SKHYNIX…），幣安沒有這些交易對；批量請求
   ticker/price?symbols=[…] 只要有一個不存在，幣安就整批回 400「Invalid symbol」——鮮度頁的
   「同源轉發 api3.binance.com HTTP 400」就是它，現貨價與 24h 成交額因此整輪拿不到。
   做法：先拿一次全市場 ticker/price（不帶 symbols，約 150KB，6 小時快取）建立幣安幣種表，
   批量請求只帶幣安有的幣；表拿不到時退回「全市場請求 + 本地過濾」。 */
let _binanceSpotSet = null, _binanceSpotAt = 0;
async function _binanceSymbolSet() {
  if (_binanceSpotSet && Date.now() - _binanceSpotAt < 6 * 3600 * 1000) return _binanceSpotSet;
  for (const host of BINANCE_HOSTS) {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
      const res = await relayFetch(`${host}/api/v3/ticker/price`, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) continue;
      const list = await res.json();
      if (!Array.isArray(list) || list.length < 100) continue;
      _binanceSpotSet = new Set(list.map(x => x.symbol)); _binanceSpotAt = Date.now();
      return _binanceSpotSet;
    } catch(_e) { continue; }
  }
  return null;
}
function _binanceBatchSyms(set) {
  const all = loadPairs().map(p => p.s.replace('/', ''));
  return set ? all.filter(s => set.has(s)) : all;
}
async function fetchAllSpotPrices() {
  const set = await _binanceSymbolSet();
  const syms = JSON.stringify(_binanceBatchSyms(set));
  if (syms === '[]') return {};
  for (const host of BINANCE_HOSTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await relayFetch(
        `${host}/api/v3/ticker/price?symbols=${encodeURIComponent(syms)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json();
      const map = {};
      list.forEach(t => { map[t.symbol] = parseFloat(t.price); });
      return map;
    } catch { continue; }
  }
  return {};
}

/* 幣安 24h 成交額批量查詢（成交量強度分類維持幣安口徑）
   OKX 是小所，成交量遠小於幣安；量能分類（高/中/低）與巨鯨門檻
   都以幣安流動性校準，K 線改用 OKX 後，24h 成交額仍取幣安數值 */
async function fetchAll24hQuoteVols() {
  const set = await _binanceSymbolSet();
  const syms = JSON.stringify(_binanceBatchSyms(set));
  if (syms === '[]') return {};
  for (const host of BINANCE_HOSTS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const res = await relayFetch(
        `${host}/api/v3/ticker/24hr?symbols=${encodeURIComponent(syms)}&type=MINI`,
        { signal: ctrl.signal }
      );
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json();
      const map = {};
      list.forEach(tk => { map[tk.symbol] = parseFloat(tk.quoteVolume); });
      return map;
    } catch { continue; }
  }
  return {};
}

/* 並行批次獲取所有交易對 K 線，並即時計算技術指標 */
/* 開頁期間的細粒度軌跡（只在開頁軌跡尚未走到 done 時寫；app.js 未載入時靜默） */
function _bootStep(name) {
  try { if (typeof _bootMark === 'function' && typeof _bootActive === 'function' && _bootActive()) _bootMark(name); } catch(_e) {}
}
async function fetchAllFromBinance(timeframe) {
  const interval  = tfToBinanceInterval(timeframe);
  /* 2026-11-01：主機分頁被結束的時間點一律落在 K 線抓取的等待期（最後標記永遠是某一批最後一個幣），
     也就是每批 20 幣 × 5 週期＝100 個併發請求湧出的那一刻。程序以正常結束碼消失、無崩潰紀錄，
     符合安全軟體對「可疑網路活動」結束程序的行為。一律改每批 8 幣（40 個併發，OKX 另有 60ms 限速閘門），
     批次之間多等 200ms，把尖峰壓平；一輪掃描從 5 批變 13 批，約多 2～3 秒。 */
  // 2026-11-07：守護頁或守護程式重開的主機（網址帶 revived／from）第一輪掃描更輕：每批 4 幣、間隔 300ms——重開的主機常在開頁幾秒就死（機器記憶體緊），先活下來再說
  const _revivedBoot = /[?&](revived|from)=/.test(location.search);
  const batchSize = _revivedBoot ? 4 : 8;
  _klineSrcCount = { okx: 0, binance: 0, cache: 0 };
  _okxSkipped = 0;

  /* 先批量獲取所有現貨即時價格，作為 kline 失敗時的精確備用；
     同時更新 OKX 上架幣種表（未上架的幣直接走幣安，價格精度對齊 OKX） */
  if (typeof updateScanProgress === 'function') updateScanProgress(0);
  _bootStep('現貨價/幣種表');
  // OKX 全市場報價與幣安現貨價同時抓（2026-12-16）：本輪 K 線對齊要用「這一刻」的基差，不是上一輪結束後的舊 OKX 價
  let _spotAt = 0;
  const [spotPrices, quoteVols24] = await Promise.all([
    fetchAllSpotPrices().then(m => { _spotAt = Date.now(); return m; }), fetchAll24hQuoteVols(), fetchOkxSymbolSet().catch(() => null),
    (typeof refreshOkxPrices === 'function' ? refreshOkxPrices().catch(() => null) : null),
  ]);
  try { _bnBasisSample(spotPrices, _spotAt); } catch(_e) {}

  /* ── 清單自動同步 OKX 官方幣種表（每月一次；設定頁可手動觸發）──
     實體交易在 OKX：清單只保留官方上架的幣（含未來下架自動清除）。
     防呆：官方表需 ≥50 個交易對才可信；同步後至少剩 10 個幣才執行，
     避免半殘回應誤刪整份清單。OKX 不可用時不動作（維持原清單）。 */
  try {
    const _syncKey  = 'csp_okx_sync_at';
    const _lastSync = parseInt(localStorage.getItem(_syncKey)) || 0;
    if (_okxSymbolSet && _okxSymbolSet.size >= 50
        && Date.now() - _lastSync > 30 * 24 * 3600 * 1000) {
      const _all  = loadPairs();
      const _keep = _all.filter(p => _okxSymbolSet.has(p.s.replace('/', '')));
      if (_keep.length < _all.length && _keep.length >= 10) {
        const _removed = _all.filter(p => !_okxSymbolSet.has(p.s.replace('/', '')));
        savePairs(_keep);
        _removed.forEach(p => { try { if (typeof purgeSymbolData === 'function') purgeSymbolData(p.s); } catch(_e) {} });
        console.info(`[OKX月度同步] 自動移除 ${_removed.length} 個未上架幣種：${_removed.map(p => p.s.replace('/USDT', '')).join('、')}`);
        try { if (typeof showToast === 'function') showToast(`✂ 月度同步：移除 ${_removed.length} 個 OKX 未上架幣種`, 'info'); } catch(_t) {}
        try { if (typeof renderPairsList === 'function') renderPairsList(); } catch(_r) {}
      }
      localStorage.setItem(_syncKey, String(Date.now()));  // 無論有無移除都記錄本次同步
    }
  } catch(_syncE) {}

  const pairs   = loadPairs();
  const results = new Array(pairs.length).fill(null);

  for (let i = 0; i < pairs.length; i += batchSize) {
    const batch = pairs.slice(i, i + batchSize);
    _bootStep(`抓取 ${i + 1}-${Math.min(i + batchSize, pairs.length)}/${pairs.length}`);

    const batchResults = await Promise.allSettled(
      batch.map(pair => {
        const sym = pair.s.replace('/', '');
        // 5 timeframes in parallel: 15m(primary), 1D, 1W, 4H, 1H
        // 價格類 K 線 OKX 優先（與實際成交所一致）
        return Promise.allSettled([
          fetchKlinesSmart(sym, interval, 220, pair.s),  // 主時框記錄逐幣數據源
          fetchKlinesSmart(sym, '1d', 100),
          fetchKlinesSmart(sym, '1w', 52),
          fetchKlinesSmart(sym, '4h', 100),
          fetchKlinesSmart(sym, '1h', 100),
        ]);
      })
    );
    _bootStep(`分析 ${i + 1}-${Math.min(i + batchSize, pairs.length)}`);

    batchResults.forEach((r, j) => {
      const idx  = i + j;
      const pair = pairs[idx];
      const sym  = pair.s.replace('/', '');
      // 逐幣凍結麵包屑：分析途中主執行緒卡死（Chrome「網頁無回應」），下次開頁就知道是哪個幣的哪批資料
      try { if (typeof _stepMark === 'function') _stepMark('K線分析 ' + pair.s); } catch(_e) {}
      // r.value 是三個 SettledResult；r.status 永遠 'fulfilled'（allSettled 不 reject）
      const settled  = r.status === 'fulfilled' ? r.value : [];
      const mainRaw  = settled[0]?.status === 'fulfilled' ? settled[0].value : null;
      const dayRaw   = settled[1]?.status === 'fulfilled' ? settled[1].value : null;
      const wkRaw    = settled[2]?.status === 'fulfilled' ? settled[2].value : null;
      const h4Raw    = settled[3]?.status === 'fulfilled' ? settled[3].value : null;
      const h1Raw    = settled[4]?.status === 'fulfilled' ? settled[4].value : null;
      const analysed = mainRaw ? analyzeKlines(pair.s, mainRaw) : null;
      const sig15m   = mainRaw && mainRaw.length >= 30 ? analyzeTimeframeSignal(mainRaw) : null;
      const daySig   = dayRaw  && dayRaw.length  >= 30 ? analyzeTimeframeSignal(dayRaw)  : null;
      const wkSig    = wkRaw   && wkRaw.length   >= 30 ? analyzeTimeframeSignal(wkRaw)   : null;
      const h4Sig    = h4Raw   && h4Raw.length   >= 30 ? analyzeTimeframeSignal(h4Raw)   : null;
      const h1Sig    = h1Raw   && h1Raw.length   >= 30 ? analyzeTimeframeSignal(h1Raw)   : null;

      if (analysed) {
        // 24h 成交額以幣安為準（量能分類口徑不變）；幣安批量失敗時退回 K 線估算
        const _bQV = quoteVols24[sym];
        const _volFinal = (_bQV != null && isFinite(_bQV)) ? Math.round(_bQV) : analysed.volume;
        // 數據源標記 + 價格小數位對齊 OKX 報價精度（quotePrecision）
        const _src  = _klineSrcBySymbol[pair.s] || 'binance';
        const _prec = _okxPrecision[sym];
        // K 線已於 fetchKlinesSmart 對齊 OKX 價格空間，故一律套用 OKX 報價精度
        const _pxFinal = (_prec != null)
          ? parseFloat((+analysed.price).toFixed(_prec)) : analysed.price;
        results[idx] = {
          ...analysed,
          price:          _pxFinal,
          dataSrc:        _src,
          onOkx:       _okxSymbolSet ? _okxSymbolSet.has(sym) : null,
          volume:         _volFinal,
          trend:          scoreToTrend(analysed.score),
          volumeStrength: getVolStr(_volFinal),
          signal15m:      sig15m?.signal    || null,
          dailySignal:    daySig?.signal    || null,
          weeklySignal:   wkSig?.signal     || null,
          h4Signal:       h4Sig?.signal     || null,
          h1Signal:       h1Sig?.signal     || null,
          h4SwingHigh:    h4Sig?.swingHigh  || null,
          h4SwingLow:     h4Sig?.swingLow   || null,
          h4Rsi:          h4Sig?.rsi        || null,
          h1Rsi:          h1Sig?.rsi        || null,
          // 4H ADX（2026-10 回測：4H ADX<20 的突破單期望值 ≈0，≥20 才有邊際；一般單建單閘門用）
          h4Adx:          (() => { try { if (!h4Raw || h4Raw.length < 30) return null; const _k = parseKlines(h4Raw); return calcADX(_k.highs, _k.lows, _k.closes, 14); } catch(_e) { return null; } })(),
          /* 1H 突破訊號（2026-10 回測：1H 收盤突破 20 根高低點、4H 同向，1,049 筆勝率 64%、+0.24R，
             三個 30 天段都為正，回撤只有 15m 突破的 1/6）。只用已收盤棒：最近 4 根已收盤棒中，
             最新一根「收盤穿過其前 20 根高/低點且實體同向」者；lvl＝被突破的高/低點，atr＝1H ATR(14)。 */
          ...(() => { try {
            if (!h1Raw || h1Raw.length < 40) return { h1Brk: null, h1Atr: null, h1Rt: null, mprof: null };
            const _k = parseKlines(h1Raw.slice(0, -1));   // 去掉形成中的最後一根
            const n = _k.closes.length; const h1Atr = calcATR(_k.highs, _k.lows, _k.closes, 14);
            let h1Brk = null;
            for (let j = n - 1; j >= n - 4 && j >= H1_BRK_LOOKBACK + 1; j--) {
              let hh = -Infinity, ll = Infinity;
              for (let q = j - H1_BRK_LOOKBACK; q < j; q++) { hh = Math.max(hh, _k.highs[q]); ll = Math.min(ll, _k.lows[q]); }
              const c = _k.closes[j], o = _k.opens[j];
              if (c > hh && c > o) { h1Brk = { dir: 'bull', lvl: hh, atr: h1Atr, t: h1Raw[j][0], age: n - 1 - j }; break; }
              if (c < ll && c < o) { h1Brk = { dir: 'bear', lvl: ll, atr: h1Atr, t: h1Raw[j][0], age: n - 1 - j }; break; }
            }
            // 突破後若價格已越過觸發位（lvl±0.05ATR），停損單早已成交，這個訊號對現在掛單沒有意義
            if (h1Brk) { const later = h1Raw.slice(h1Raw.length - 1 - h1Brk.age); const trig = h1Brk.dir === 'bull' ? h1Brk.lvl + 0.05 * h1Atr : h1Brk.lvl - 0.05 * h1Atr;
              const crossed = later.some(b => h1Brk.dir === 'bull' ? parseFloat(b[2]) >= trig : parseFloat(b[3]) <= trig);
              if (crossed) h1Brk = { ...h1Brk, crossed: true }; }
            /* 1H 突破回踩（2026-12-14，backtest/bt9.mjs）：177 天 19 幣，用實際拿得到的成交價重驗——
               「突破後追價的停損單」−0.08R（2,803 筆、7 個月 6 個月為負）；改成「突破確認後在被突破的
               高/低點掛限價、等回踩」+0.08R（2,324 筆），順 BTC 日線 +0.11R、獲利因子 1.25，逐月全部勝過追價。
               取最近 12 根已收盤棒內最新一次突破；之後（含形成中那根）從未回到突破位＝限價仍未成交才有效。
               expiresAt＝突破棒收盤後 12 小時（回測的等待窗）。 */
            let h1Rt = null;
            for (let j = n - 1; j >= n - 12 && j >= H1_BRK_LOOKBACK + 1; j--) {
              let hh = -Infinity, ll = Infinity;
              for (let q = j - H1_BRK_LOOKBACK; q < j; q++) { hh = Math.max(hh, _k.highs[q]); ll = Math.min(ll, _k.lows[q]); }
              const c = _k.closes[j], o = _k.opens[j];
              const dir = c > hh && c > o ? 'bull' : c < ll && c < o ? 'bear' : null; if (!dir) continue;
              const lvl = dir === 'bull' ? hh : ll;
              const after = h1Raw.slice(j + 1);   // 突破棒之後（含形成中）
              const touched = after.some(b => dir === 'bull' ? parseFloat(b[3]) <= lvl : parseFloat(b[2]) >= lvl);
              // ext＝突破棒收盤離突破位幾個 ATR（2026-12-16 bt12：<0.14 ATR 的「勉強收過」回踩單 +0.01R，≥0.14 為 +0.16R）
              if (!touched) h1Rt = { dir, lvl, atr: h1Atr, ext: h1Atr > 0 ? +((dir === 'bull' ? c - lvl : lvl - c) / h1Atr).toFixed(3) : null,
                t: h1Raw[j][0], age: n - 1 - j, expiresAt: h1Raw[j][0] + 13 * 3600e3 };
              break;   // 只看最新一次突破；它已被回踩過就不往前找舊的
            }
            // 市場輪廓（2026-12-25，bt18）：以突破棒收盤為基準時間，與回測同口徑；另算一份「現在」的給詳情頁／建議用
            if (h1Rt) { try { h1Rt.mp = computeMarketProfile(h1Raw, h1Atr, h1Rt.t + 3600e3, h1Rt.lvl); } catch(_e) {} }
            let mprof = null; try { const _lastClosed = +h1Raw[h1Raw.length - 1][0]; mprof = computeMarketProfile(h1Raw, h1Atr, _lastClosed, _k.closes[n - 1]); } catch(_e) {}
            return { h1Brk, h1Atr, h1Rt, mprof };
          } catch(_e) { return { h1Brk: null, h1Atr: null, h1Rt: null, mprof: null }; } })(),
          h4Struct:       h4Sig?.struct     || null,   // 4H 擺動結構（HH/HL、BOS、CHoCH）
          dayStruct:      daySig?.struct    || null,   // 日線擺動結構
        };
      } else {
        // K 線失敗的備援價：新鮮 OKX 報價 → 幣安現貨×基差 → 幣安現貨 → 清單價
        const _bb = okxBasis(sym);
        const fallbackPrice = (_okxPrices[sym] > 0 && Date.now() - _okxPricesAt <= BN_BASIS.freshMs) ? _okxPrices[sym]
          : (spotPrices[sym] && _bb) ? spotPrices[sym] * _bb.r : (spotPrices[sym] || pair.p);
        results[idx] = {
          dataSrc: 'binance',
          onOkx: _okxSymbolSet ? _okxSymbolSet.has(sym) : null,
          symbol: pair.s, trend: '中性', score: 50,
          price:  numPrice(fallbackPrice),
          rsi: 50, adx: 20,
          ema20:  numPrice(fallbackPrice * 0.99),
          ema50:  numPrice(fallbackPrice * 0.97),
          ema200: numPrice(fallbackPrice * 0.90),
          volume: 0, volumeStrength: '中',
          momentum: 0, strength: 20, macdHist: 0, change24h: 0,
          signal15m: null, dailySignal: null, weeklySignal: null,
          h4Signal: null, h1Signal: null,
          h4SwingHigh: null, h4SwingLow: null, h4Rsi: null, h1Rsi: null,
        };
      }
    });

    /* 通知進度（若 app.js 已定義 updateScanProgress） */
    const pct = Math.min(Math.round(((i + batchSize) / pairs.length) * 100), 100);
    // 每批 20 個幣的同步分析做完先讓出主執行緒（弱機器上 5 批連著跑會變成一塊長任務）
    await new Promise(r => setTimeout(r, 0));
    if (typeof updateScanProgress === 'function') updateScanProgress(pct);

    /* 批次間短暫停頓，避免觸發幣安限速 */
    if (i + batchSize < pairs.length) await new Promise(r => setTimeout(r, _revivedBoot ? 300 : 200));
  }

  try { if (typeof _stepMark === 'function') _stepMark('K線分析完成'); } catch(_e) {}
  if (_okxSkipped > 0) {
    console.warn(`[OKX] 本輪 ${_okxSkipped} 筆因限速隊列已滿（>${OKX_MAX_QUEUE_MS / 1000}s）改走幣安；`
      + `幣種數過多時屬正常，可於設定頁減少幣種以提高 OKX 覆蓋率`);
  }
  if (_klineSrcCount.okx || _klineSrcCount.binance) {
    console.info(`[數據源] K線 OKX ${_klineSrcCount.okx} 筆 / 幣安 ${_klineSrcCount.binance} 筆`);
  }
  return results;
}

/* ─── 本地 API 數據補全 ─────────────────────────────────── */
function enrichData(raw) {
  return raw.map(item => {
    const price = item.price || 0;
    const score = item.score ?? 50;
    const rsi   = item.rsi   ?? 50;
    const adx   = item.adx   ?? 20;
    const trend = item.trend  ? mapTrendZh(item.trend) : scoreToTrend(score);
    return {
      symbol: item.symbol, trend, score, price, rsi, adx,
      volume:         item.volume         || 0,
      volumeStrength: item.volumeStrength ? mapVolZh(item.volumeStrength) : getVolStr(item.volume),
      ema20:  item.ema20  || numPrice(price * 0.99),
      ema50:  item.ema50  || numPrice(price * 0.97),
      ema200: item.ema200 || numPrice(price * 0.90),
      momentum: item.momentum ?? parseFloat((rsi - 50).toFixed(1)),
      strength: item.strength ?? Math.round(adx),
      macdHist: item.macdHist ?? 0,
      change24h: item.change24h ?? 0,
      atr:             item.atr             ?? null,
      wickSupports:    item.wickSupports     ?? [],
      wickResistances: item.wickResistances  ?? [],
      signal15m:       item.signal15m         ?? null,
      dailySignal:     item.dailySignal       ?? null,
      weeklySignal:    item.weeklySignal      ?? null,
      h4Signal:        item.h4Signal          ?? null,
      h1Signal:        item.h1Signal          ?? null,
      h4SwingHigh:     item.h4SwingHigh       ?? null,
      h4SwingLow:      item.h4SwingLow        ?? null,
      h4Rsi:           item.h4Rsi             ?? null,
      h1Rsi:           item.h1Rsi             ?? null,
      h4Adx:           item.h4Adx             ?? null,
      h1Brk:           item.h1Brk             ?? null,
      h1Rt:            item.h1Rt              ?? null,
      mprof:           item.mprof             ?? null,
      h1Atr:           item.h1Atr             ?? null,
      bb:              item.bb                ?? null,
      nakedK:          item.nakedK            ?? null,
      struct15:        item.struct15          ?? null,
      h4Struct:        item.h4Struct          ?? null,
      dayStruct:       item.dayStruct         ?? null,
      patterns:        item.patterns          ?? null,
      strictTrend:     item.strictTrend       ?? null,
      dataSrc:         item.dataSrc           ?? null,
      onOkx:        item.onOkx          ?? null,
    };
  });
}

function mapTrendZh(t) {
  return { 'Strong Bullish':'強勢看漲','Bullish':'看漲','Neutral':'中性','Bearish':'看跌','Strong Bearish':'強勢看跌' }[t] || t;
}
function mapVolZh(v) {
  return { 'High':'高','Medium':'中','Low':'低' }[v] || v;
}

/* ─── 純離線備用（無網路時）──────────────────────────────── */
function generateMockData() {
  _seed = 987654321;
  return loadPairs().map(pair => {
    const priceVar = 0.96 + seededRand() * 0.08;
    const price    = pair.p * priceVar;
    const score    = randInt(5, 95);
    const rsi      = parseFloat(randRange(18, 78).toFixed(1));
    const adx      = parseFloat(randRange(8, 52).toFixed(1));
    return {
      symbol: pair.s, trend: scoreToTrend(score), score,
      price:  numPrice(price), rsi, adx,
      ema20:  numPrice(price * (0.978 + seededRand() * 0.044)),
      ema50:  numPrice(price * (0.945 + seededRand() * 0.11)),
      ema200: numPrice(price * (0.82  + seededRand() * 0.36)),
      volume: randInt(1_000_000, 2_000_000_000),
      volumeStrength: pick(['高','中','低']),
      momentum: parseFloat((rsi - 50).toFixed(1)),
      strength: Math.round(adx), macdHist: 0,
    };
  });
}

/* ⚠️ 2026-08-25 改名修復：本函式原名 fmtPrice，與 app.js 的顯示用
   fmtPrice（回傳 "$1,234.56" 字串）同名。app.js 後載入，函式宣告覆蓋
   全域——本檔所有呼叫點實際跑到的是字串版，price/ema 欄位被塞成
   "$0.045" 之類的字串，下游 parseFloat("$…") 一律 NaN，K 線抓取失敗的
   降級幣種因此整個壞掉（價格顯示 --、所有以 ema 計算的因子失效）。
   改名 numPrice 明確表達「回傳數字」的語意，衝突解除。 */
function numPrice(p) {
  if (p >= 1000)  return parseFloat(p.toFixed(2));
  if (p >= 1)     return parseFloat(p.toFixed(4));
  if (p >= 0.001) return parseFloat(p.toFixed(6));
  return parseFloat(p.toFixed(8));
}

/* ═══════════════════ 多週期 & 情緒數據 ══════════════════ */

/* 衍生品合約數據（幣安 Futures API，替代 CoinGlass）*/
async function fetchDerivativesData(symbol) {
  const sym = symbol.replace('/', '');
  const base = 'https://fapi.binance.com';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const [frR, oiR, lsR, topR, tkR] = await Promise.allSettled([
      relayFetch(`${base}/fapi/v1/fundingRate?symbol=${sym}&limit=1`, { signal: ctrl.signal }).then(r => r.ok ? r.json() : null),
      relayFetch(`${base}/fapi/v1/openInterest?symbol=${sym}`, { signal: ctrl.signal }).then(r => r.ok ? r.json() : null),
      relayFetch(`${base}/futures/data/globalLongShortAccountRatio?symbol=${sym}&period=5m&limit=2`, { signal: ctrl.signal }).then(r => r.ok ? r.json() : null),
      relayFetch(`${base}/futures/data/topLongShortAccountRatio?symbol=${sym}&period=5m&limit=2`, { signal: ctrl.signal }).then(r => r.ok ? r.json() : null),
      relayFetch(`${base}/futures/data/takerlongshortRatio?symbol=${sym}&period=5m&limit=2`, { signal: ctrl.signal }).then(r => r.ok ? r.json() : null),
    ]);
    clearTimeout(t);

    const frRaw = frR.status === 'fulfilled' && Array.isArray(frR.value) ? parseFloat(frR.value[0]?.fundingRate) : null;
    const fr    = (frRaw != null && !isNaN(frRaw)) ? frRaw : null;
    const oi    = oiR.status === 'fulfilled' && oiR.value?.openInterest  ? parseFloat(oiR.value.openInterest) : null;
    const ls    = lsR.status === 'fulfilled' && Array.isArray(lsR.value)  ? lsR.value[0] : null;
    const top   = topR.status === 'fulfilled' && Array.isArray(topR.value) ? topR.value[0] : null;
    const taker = tkR.status === 'fulfilled' && Array.isArray(tkR.value)  ? tkR.value[0] : null;

    if (fr === null && oi === null) {
      // 幣安拿不到（這個網路擋直連、轉發也失敗，或幣安沒有這個合約）→ 改用 OKX 公開端點（實際成交所，資料同樣公開免金鑰）
      const okx = await _okxDerivativesData(symbol);
      if (okx) { feedStamp('deriv', true, symbol + '（OKX）'); return okx; }
      feedStamp('deriv', false, symbol + ' 無合約數據'); return null;
    }

    feedStamp('deriv', true, symbol);
    return {
      fundingRate:      fr,
      openInterest:     oi ?? 0,
      longRatio:        ls  ? parseFloat(ls.longAccount)       : null,
      shortRatio:       ls  ? parseFloat(ls.shortAccount)      : null,
      lsRatio:          ls  ? parseFloat(ls.longShortRatio)    : null,
      topLongRatio:     top ? parseFloat(top.longAccount)      : null,
      topShortRatio:    top ? parseFloat(top.shortAccount)     : null,
      topLSRatio:       top ? parseFloat(top.longShortRatio)   : null,
      takerBuySell:     taker ? parseFloat(taker.buySellRatio) : null,
    };
  } catch { feedStamp('deriv', false); return null; }
}

/* ── OKX 公開衍生品端點備援（2026-10-30）──────────────────────────────
   使用者主機所在網路擋幣安直連，伺服器轉發又受地區與批量限制；OKX 透過 /api/okx 一直正常。
   OKX 也提供免金鑰的費率、未平倉量、多空人數比、主動買賣量，欄位對齊幣安版的回傳形狀，下游不用改。
   多空比與主動買賣量是「幣別」口徑（ccy），小幣可能沒有資料，缺的欄位給 null。 */
const _okxTopCache = {};   // 大戶持倉多空比快取（每幣 15 分鐘）
function _okxInst(symbol) { const ccy = String(symbol).replace('/USDT', '').replace('USDT', ''); return { ccy, inst: ccy + '-USDT-SWAP' }; }
async function _okxDerivativesData(symbol) {
  try {
    const { ccy, inst } = _okxInst(symbol);
    const q = (path, params) => okxApiFetch(path, params).then(r => (r && r.json && Array.isArray(r.json.data)) ? r.json.data : null).catch(() => null);
    const [fr, oi, ls, tk] = await Promise.all([
      q('public/funding-rate', { instId: inst }),
      q('public/open-interest', { instType: 'SWAP', instId: inst }),
      q('rubik/stat/contracts/long-short-account-ratio', { ccy, period: '5m' }),
      q('rubik/stat/taker-volume', { ccy, instType: 'CONTRACTS', period: '5m' }),
    ]);
    const frV = fr && fr[0] ? parseFloat(fr[0].fundingRate) : NaN;
    const oiV = oi && oi[0] ? parseFloat(oi[0].oiCcy || oi[0].oi) : NaN;
    if (!isFinite(frV) && !isFinite(oiV)) return null;
    /* 大戶持倉多空比（2026-12-15）：幣安被擋時 topLongRatio 一直是 null——「大戶動向」在這個網路下等於沒有資料。
       OKX 的「前 5% 持倉帳戶多空持倉比」（以持倉量加權，比人數比更接近大戶真實部位）；變化慢，每幣 15 分鐘抓一次。 */
    let topR = null;
    try {
      const c = _okxTopCache[inst];
      if (c && Date.now() - c.at < 15 * 60e3) topR = c.v;
      else {
        const top = await q('rubik/stat/contracts/long-short-position-ratio-contract-top-trader', { instId: inst, period: '5m', limit: '1' });
        const r = top && top[0] ? parseFloat(Array.isArray(top[0]) ? top[0][1] : (top[0].longShortPosRatio ?? top[0].ratio)) : NaN;
        topR = isFinite(r) && r > 0 ? r : null;
        _okxTopCache[inst] = { at: Date.now(), v: topR };
      }
    } catch(_e) {}
    // 多空人數比：[[ts, ratio]]，ratio = 多方人數／空方人數 → 換算成幣安的 longAccount／shortAccount 比例
    let lsRatio = null, longRatio = null, shortRatio = null;
    if (ls && ls[0] && isFinite(parseFloat(ls[0][1]))) { lsRatio = parseFloat(ls[0][1]); longRatio = +(lsRatio / (1 + lsRatio)).toFixed(4); shortRatio = +(1 - longRatio).toFixed(4); }
    // 主動買賣量：[[ts, sellVol, buyVol]] 取最近 6 筆（30 分鐘）
    let takerBuySell = null;
    if (tk && tk.length) { let b = 0, sl = 0; for (const row of tk.slice(0, 6)) { sl += parseFloat(row[1]) || 0; b += parseFloat(row[2]) || 0; } if (sl > 0) takerBuySell = +(b / sl).toFixed(4); }
    return {
      fundingRate: isFinite(frV) ? frV : null, openInterest: isFinite(oiV) ? oiV : 0,
      longRatio, shortRatio, lsRatio, takerBuySell, src: 'okx',
      topLongRatio: topR ? +(topR / (1 + topR)).toFixed(4) : null, topShortRatio: topR ? +(1 / (1 + topR)).toFixed(4) : null, topLSRatio: topR, topSrc: topR ? 'okx-top5%-position' : null,
    };
  } catch(_e) { return null; }
}
/* 全市場費率的 OKX 備援：OKX 沒有一次拿全市場的端點，改抓清單前 40 個幣（限速閘門排隊，約 2.5 秒）；15 分鐘一次成本可忽略 */
async function _okxFundingMap(symbols) {
  const map = {};
  await Promise.all(symbols.slice(0, 40).map(async s => {
    try { const r = await okxApiFetch('public/funding-rate', { instId: _okxInst(s).inst }); const v = r && r.json && r.json.data && r.json.data[0] ? parseFloat(r.json.data[0].fundingRate) : NaN; if (isFinite(v)) map[s] = v; } catch(_e) {}
  }));
  return map;
}

/* 獲取單幣多時間框架 K 線並分析 */
async function fetchMTFKlines(symbol) {
  const base = symbol.replace('/', '');
  // 長線單判斷：日線 + 週線 OR 月線同向才觸發；月線加入供進一步確認
  const tfs  = ['15m', '1h', '4h', '1d', '1w', '1M'];
  const out  = {};

  await Promise.allSettled(tfs.map(async tf => {
    const limit = tf === '1w' ? 60 : tf === '1M' ? 24 : 100;
    const minBars = tf === '1w' ? 8 : tf === '1M' ? 6 : 30;
    // OKX 原生支援週線(1W)/月線(1M)，全週期一律 OKX 優先、失敗自動降級幣安
    const raw = await fetchKlinesSmart(base, tf, limit);
    if (raw && raw.length >= minBars) {
      out[tf] = {
        signal:    analyzeTimeframeSignal(raw),
        orderFlow: analyzeOrderFlow(raw),
        volAI:     tf === '1h' ? analyzeVolumeAI(raw) : undefined,
        vp:        (tf === '1h' || tf === '4h') ? computeVolumeProfile(raw) : undefined,
        traps:     (tf === '1h' || tf === '15m') ? detectTrapPatterns(raw) : undefined,
        bb:        (tf === '1h' || tf === '15m') ? computeBBSignal(raw)    : undefined,
        raw:       (tf === '1h' || tf === '4h')  ? raw.slice(-60)          : undefined,
      };
    }
  }));

  return out;
}

/* ── 巨鯨行為模式分析 ─────────────────────────────────────── */
function analyzeWhalePattern(whale) {
  if (!whale || whale.total === 0) return null;
  const { buyPct, bigBuyCount, bigSellCount, netFlow } = whale;
  const sellPct = 100 - buyPct;

  let pattern, strength, label, color;
  if (buyPct > 70 && bigBuyCount >= 3) {
    pattern = 'accumulation'; strength = Math.min(95, Math.round(buyPct * 0.9));
    label = `強力吸籌`; color = 'var(--bull)';
  } else if (sellPct > 70 && bigSellCount >= 3) {
    pattern = 'distribution'; strength = Math.min(95, Math.round(sellPct * 0.9));
    label = `主動出貨`; color = 'var(--bear)';
  } else if (buyPct > 58 && bigBuyCount >= 2) {
    pattern = 'light_buy'; strength = Math.round(buyPct * 0.7);
    label = `溫和吸籌`; color = 'var(--bull)';
  } else if (sellPct > 58 && bigSellCount >= 2) {
    pattern = 'light_sell'; strength = Math.round(sellPct * 0.7);
    label = `溫和出貨`; color = 'var(--bear)';
  } else {
    pattern = 'neutral'; strength = 50;
    label = `多空均衡`; color = 'var(--text3)';
  }

  return { pattern, strength, label, color, buyPct, sellPct: parseFloat(sellPct.toFixed(1)), bigBuyCount, bigSellCount, netFlow };
}

/* ── 加密宏觀同源代理（/api/crypto）的共用取用層 ────────────────────
   加密大盤與恐慌貪婪原本由瀏覽器直連。CoinGecko 免費端點依來源 IP 限速，
   而掃描每輪都在請求，踩到 429 之後會長時間拿不到資料——使用者實例：
   這兩項在資料鮮度頁停在「15 小時前 · 過期」，同時間幣價／K 線都是秒級
   新鮮。改成優先走伺服器端代理（一個 IP、5 分鐘快取、所有裝置共用），
   直連保留為備援：代理不可用（例如本機開檔測試）時行為與以前完全相同。 */
let _cgProxy = { at: 0, body: null };
async function _cryptoMacroProxy() {
  if (_cgProxy.body && Date.now() - _cgProxy.at < 60e3) return _cgProxy.body;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    const r = await fetch('/api/crypto', { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || j.ok !== true) return null;
    _cgProxy = { at: Date.now(), body: j };
    return j;
  } catch { return null; }
}

/* 恐慌貪婪指數 (alternative.me；優先同源代理) */
async function fetchFearGreed() {
  try {
    const px = await _cryptoMacroProxy();
    if (px && px.fg) { feedStamp('fg', true, '同源代理'); return px.fg; }
  } catch(_e) {}
  try {
    const ctrl = new AbortController();
    const t    = setTimeout(() => ctrl.abort(), 5000);
    const res  = await fetch('https://api.alternative.me/fng/?limit=1', { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) throw new Error();
    const _fgv = (await res.json()).data[0];
    feedStamp('fg', !!_fgv, '直連');
    return _fgv;
  } catch { feedStamp('fg', false); return null; }
}


/* ── 全球加密貨幣市場數據（CoinGecko 免費）──────────────────── */
async function fetchGlobalMarket() {
  try {
    const px = await _cryptoMacroProxy();
    if (px && px.global) { feedStamp('global', true, '同源代理'); return px.global; }
  } catch(_e) {}
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch('https://api.coingecko.com/api/v3/global', { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) { feedStamp('global', false, 'HTTP ' + res.status); return null; }
    const { data } = await res.json();
    feedStamp('global', true);
    return {
      btcDominance:   parseFloat((data.market_cap_percentage?.btc || 0).toFixed(1)),
      ethDominance:   parseFloat((data.market_cap_percentage?.eth || 0).toFixed(1)),
      totalMarketCap: data.total_market_cap?.usd || null,
      marketCapChange: parseFloat((data.market_cap_change_percentage_24h_usd || 0).toFixed(2)),
      totalVolume:    data.total_volume?.usd || null,
      activeCryptos:  data.active_cryptocurrencies || null,
    };
  } catch { feedStamp('global', false); return null; }
}

/* ── 比特幣區塊高度（mempool.space，用於計算減半倒數）──────── */
async function fetchHalvingInfo() {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    let res = await relayFetch('https://mempool.space/api/blocks/tip/height', { signal: ctrl.signal });
    if (!res.ok) res = await relayFetch('https://blockchain.info/q/getblockcount', { signal: ctrl.signal });   // 備援來源（同樣只是區塊高度）
    clearTimeout(t);
    if (!res.ok) { feedStamp('halving', false, 'HTTP ' + res.status); return null; }
    const height = parseInt(await res.text());
    if (!isFinite(height) || height < 800000) { feedStamp('halving', false, '高度異常'); return null; }
    const nextHalving  = Math.ceil(height / 210000) * 210000;
    const blocksLeft   = nextHalving - height;
    const daysLeft     = Math.round(blocksLeft * 10 / 1440);
    const halvingCount = Math.floor(height / 210000) + 1;
    const reward       = 3.125 / Math.pow(2, halvingCount - 4); // 從第4次減半後計算
    feedStamp('halving', true);
    return { height, nextHalving, blocksLeft, daysLeft, halvingCount };
  } catch { feedStamp('halving', false); return null; }
}

/* ── Telegram Bot 通知（直接從瀏覽器呼叫，不需後端）────────── */
/* ── Telegram 發送 ──────────────────────────────────────────────
   以 parse_mode: 'HTML' 送出，因此訊息裡任何未跳脫的 < > & 都會讓 Telegram
   回 400，整則訊息無聲消失。原本的實作只 `return res.ok`，呼叫端一律忽略，
   所以「某類訊息從來收不到」這件事完全沒有線索——實際發生過的症狀就是
   進場訊號收不到、結束訊號正常（進場訊息多帶了風控建議、部位理由、學習
   理由、多週期說明四個動態欄位，中獎機率高得多）。

   三道防線：
     ① 超過 Telegram 的 4096 字元上限先截斷
     ② HTML 解析失敗時，去掉標籤改以純文字重送——寧可少了粗體，
        也不要整則訊息消失
     ③ 失敗原因寫進 console，不再無聲無息 */
const TG_MAX_LEN = 4000;   // 官方上限 4096，留餘裕給截斷提示
async function sendTelegramMessage(token, chatId, text) {
  if (!token || !chatId) return false;
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  let body = String(text ?? '');
  if (body.length > TG_MAX_LEN) body = body.slice(0, TG_MAX_LEN) + '\n…（訊息過長已截斷）';
  const post = (payload) => { const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 15000);   // 15 秒期限：Telegram 掛住不能拖住呼叫端
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ chat_id: chatId, disable_web_page_preview: true }, payload)),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(tm)); };
  try {
    const res = await post({ text: body, parse_mode: 'HTML' });
    if (res.ok) return true;
    let info = '';
    try { const j = await res.json(); info = (j && j.description) || ''; } catch (_e) {}
    console.warn(`[telegram] 傳送失敗 ${res.status}：${info || '(無描述)'}`);
    // 400 幾乎都是 HTML 解析問題（未跳脫的 < > & 或標籤不成對）→ 純文字重送
    if (res.status === 400) {
      const plain = body.replace(/<[^>]*>/g, '');
      const res2 = await post({ text: plain });
      if (res2.ok) { console.warn('[telegram] 已改以純文字重送成功（原訊息 HTML 有問題）'); return true; }
      let info2 = '';
      try { const j2 = await res2.json(); info2 = (j2 && j2.description) || ''; } catch (_e) {}
      console.warn(`[telegram] 純文字重送仍失敗 ${res2.status}：${info2 || '(無描述)'}`);
    }
    return false;
  } catch (e) { console.warn('[telegram] 傳送例外', e); return false; }
}
/* 供訊息組裝時跳脫動態內容——模板自己的 <b> 標籤不經過這裡 */
function tgEsc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}


/* buildTelegramText 已移至 app.js（單一定義來源）。
   此處原有的舊版重複定義已刪除——兩份同名函式會互相覆蓋，
   修改到失效的那份不會有任何效果，是維護陷阱。 */
/* ── 交易建議取消通知（原始信號夠強，但扣分後低於推薦門檻，且尚未入場）── */
function buildWeakenedSignalText(coin, direction, setup, siteUrl = '') {
  const isLong  = direction === 'long';
  const icon    = isLong ? '▲' : '▼';
  const dirTx   = isLong ? '做多（Long）' : '做空（Short）';
  const sym     = coin.symbol.replace('/USDT','').replace('USDT','');
  const time    = new Date().toLocaleString('zh-TW', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
  const rawConf = setup.rawConf ?? Math.min(90, coin.score ?? 60);
  const finalConf = setup.conf ?? 0;
  const totalDrop = rawConf - finalConf;

  let msg = `🚫 <b>交易建議已取消</b>\n\n`;
  msg += `${icon} <b>${dirTx}：${coin.symbol}</b>\n`;
  msg += `📶 信心度：<b>${rawConf}%</b> → 降至 <b>${finalConf}%</b>（扣 -${totalDrop}%${finalConf < 65 ? '，未達推薦門檻' : ''}）\n\n`;

  // 逐項取消原因
  const deducts = [];
  if (setup.hardAdxPenalty > 0)
    deducts.push(`ADX 過低 -${setup.hardAdxPenalty}%`);
  if (setup.macroOpposePenalty > 0) {
    const detail = (setup.macroReasons || []).slice(0, 2).join('、');
    deducts.push(`宏觀環境逆風 -${setup.macroOpposePenalty}%${detail ? `（${detail}）` : ''}`);
  }
  if ((setup.aiTrendReasons || []).length) {
    setup.aiTrendReasons.forEach(r => deducts.push(r));
  } else if (setup.aiTrendPenalty > 0) {
    deducts.push(`AI 趨勢預測逆向 -${setup.aiTrendPenalty}%`);
  }
  if (setup.learnPenalty > 0) {
    // 顯示記憶嚴重度；實際扣分有上限（見上方信心度變化），避免「嚴重度 52% 但風控分卻 75」的誤會
    deducts.push(`止損歷史記憶觸發（嚴重度 ${setup.learnPenalty}，實扣分以上方信心度變化為準）`);
    (setup.learnWarn || []).slice(0, 2).forEach(w => deducts.push(`  ↳ ${w.slice(0, 55)}`));
  }

  if (deducts.length) {
    msg += `📋 <b>取消原因</b>\n`;
    deducts.forEach(d => { msg += `  • ${d}\n`; });
    msg += `\n`;
  }

  msg += `⏰ ${time}\n`;
  msg += `#${sym} #${isLong ? 'long' : 'short'} #取消`;
  if (siteUrl) {
    msg += `\n\n🔗 <a href="${siteUrl}">查看 ${sym} 詳細分析 →</a>`;
  }
  return msg;
}

/* ── 巨鯨偵測（大額現貨成交，不顯示，僅用於多空分析）────────── */
async function _fetchSpotWhaleTrades(sym) {
  for (const host of BINANCE_HOSTS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 7000);
      const res = await relayFetch(`${host}/api/v3/aggTrades?symbol=${sym}&limit=1000`, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const trades = await res.json();
      if (!Array.isArray(trades) || trades.length === 0) return null;

      const price = parseFloat(trades[trades.length - 1]?.p) || 1;
      // 動態門檻：依幣價決定「巨鯨」最低成交額（放寬以確保有資料）
      const threshold = price > 10000 ? 150000
        : price > 1000 ? 40000
        : price > 10   ? 10000
        : 2000;

      let buyVol = 0, sellVol = 0, bigBuyCount = 0, bigSellCount = 0;
      let bigBuyWeightedPrice = 0, bigSellWeightedPrice = 0;
      for (const tr of trades) {
        const p   = parseFloat(tr.p);
        const val = p * parseFloat(tr.q);
        if (val < threshold) continue;
        // m=true 表示主動賣出（maker 是買方），m=false 表示主動買入
        if (!tr.m) { buyVol += val; bigBuyCount++;  bigBuyWeightedPrice  += p * val; }
        else        { sellVol += val; bigSellCount++; bigSellWeightedPrice += p * val; }
      }

      const total  = buyVol + sellVol;
      if (total === 0) return null;
      const buyPct = buyVol / total * 100;
      const bias   = buyPct > 60 ? 'bull' : buyPct < 40 ? 'bear' : 'neutral';
      // 大單加權均價（掛單价格参考）
      const bigBuyAvgPrice  = buyVol  > 0 ? bigBuyWeightedPrice  / buyVol  : 0;
      const bigSellAvgPrice = sellVol > 0 ? bigSellWeightedPrice / sellVol : 0;
      return {
        buyVol, sellVol, total,
        buyPct:      parseFloat(buyPct.toFixed(1)),
        netFlow:     buyVol - sellVol,
        bias,
        bigBuyCount, bigSellCount,
        bigBuyAvgPrice:  parseFloat(bigBuyAvgPrice.toFixed(6)),
        bigSellAvgPrice: parseFloat(bigSellAvgPrice.toFixed(6)),
        threshold,
      };
    } catch { continue; }
  }
  return null;
}

async function _fetchFuturesWhaleData(sym) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    // 使用 allSettled 確保任一端點失敗不影響另一個
    const [takerSettled, oiSettled] = await Promise.allSettled([
      relayFetch(`https://fapi.binance.com/futures/data/takerBuySellVol?symbol=${sym}&period=5m&limit=24`, { signal: ctrl.signal }),
      relayFetch(`https://fapi.binance.com/futures/data/openInterestHist?symbol=${sym}&period=5m&limit=24`, { signal: ctrl.signal }),
    ]);
    clearTimeout(t);

    let takerBuyPct = null, takerSellPct = null, takerBias = null, takerBuyVol = null, takerSellVol = null;
    if (takerSettled.status === 'fulfilled' && takerSettled.value.ok) {
      try {
        const takerData = await takerSettled.value.json();
        if (Array.isArray(takerData) && takerData.length > 0) {
          let totalBuyVol = 0, totalSellVol = 0;
          for (const rec of takerData) {
            totalBuyVol  += parseFloat(rec.buyVol)  || 0;
            totalSellVol += parseFloat(rec.sellVol) || 0;
          }
          const totalVol = totalBuyVol + totalSellVol;
          if (totalVol > 0) {
            const buyPctNum = totalBuyVol / totalVol * 100;
            takerBuyPct  = buyPctNum.toFixed(1);
            takerSellPct = (100 - buyPctNum).toFixed(1);
            takerBias    = buyPctNum > 55 ? 'bull' : buyPctNum < 45 ? 'bear' : 'neutral';
            takerBuyVol  = totalBuyVol;
            takerSellVol = totalSellVol;
          }
        }
      } catch { /* json parse 失敗，忽略 */ }
    }

    let oiChange = null, oiTrend = null, oiCurrent = null;
    if (oiSettled.status === 'fulfilled' && oiSettled.value.ok) {
      try {
        const oiData = await oiSettled.value.json();
        if (Array.isArray(oiData) && oiData.length >= 2) {
          const firstOI = parseFloat(oiData[0].sumOpenInterest) || 0;
          const lastOI  = parseFloat(oiData[oiData.length - 1].sumOpenInterest) || 0;
          oiCurrent = lastOI;
          if (firstOI > 0) {
            const changePct = (lastOI - firstOI) / firstOI * 100;
            oiChange = parseFloat(changePct.toFixed(2));
            oiTrend  = changePct > 0.5 ? 'increasing' : changePct < -0.5 ? 'decreasing' : 'stable';
          }
        }
      } catch { /* json parse 失敗，忽略 */ }
    }

    if (takerBuyPct === null && oiChange === null) return null;

    return {
      takerBuyPct,
      takerSellPct,
      takerBias,
      takerBuyVol,
      takerSellVol,
      oiChange,
      oiTrend,
      oiCurrent,
    };
  } catch {
    return null;
  }
}

async function fetchWhaleTrades(symbol) {
  const sym = symbol.replace('/', '').replace('USDT', '') + 'USDT';

  // Run spot aggTrades and futures data in parallel
  const [spotResult, futuresWhale] = await Promise.all([
    _fetchSpotWhaleTrades(sym),
    _fetchFuturesWhaleData(sym),
  ]);

  if (!spotResult && !futuresWhale) { feedStamp('whale', false, symbol); return null; }
  feedStamp('whale', true, symbol);

  // If only futures data available (no spot whale trades), create minimal base
  const base = spotResult || {
    buyVol: 0, sellVol: 0, total: 0,
    buyPct: futuresWhale ? parseFloat(futuresWhale.takerBuyPct) : 50,
    netFlow: 0,
    bias: futuresWhale?.takerBias || 'neutral',
    bigBuyCount: 0, bigSellCount: 0, threshold: 0,
  };

  return { ...base, futuresWhale };
}

/* ═══════════════════ 市場足跡圖數據 ══════════════════════ */
async function fetchFootprintData(symbol) {
  const base = symbol.replace('/', '').replace('USDT', '') + 'USDT';
  // 雙時框並行：5m（主交易邏輯）+ 1m（快進快出信號專用）
  let [raw5m, raw1m] = await Promise.all([
    fetchKlines(base, '5m', 60).catch(() => null),   // 5小時 5m K棒 → 主邏輯（deltaDir、POC、VWAP、吸籌）
    fetchKlines(base, '1m', 120).catch(() => null),  // 2小時 1m K棒 → 快進快出信號偵測專用
  ]);
  /* 2026-11-05 備援：幣安 K 線（含主動買量欄位）拿不到時，用 OKX 最近 500 筆成交重建 5m／1m 分桶。
     成交量大的幣 500 筆只覆蓋幾分鐘，桶數不足仍會失敗；小幣可覆蓋數小時。誠實標註來源。 */
  let _fpSrc = 'binance';
  if (!raw5m || raw5m.length < 10) {
    const alt = await _okxTradesKlines(symbol).catch(() => null);
    if (alt && alt.k5.length >= 10) { raw5m = alt.k5; raw1m = alt.k1; _fpSrc = `okx-trades(${alt.n})`; }
  }
  if (!raw5m || raw5m.length < 10) { feedStamp('fp', false, symbol + ' K 線不足（幣安不可用且 OKX 成交筆數不足以分桶）'); return null; }
  try {
    // ── 通用 K棒處理（供兩個時框共用）──
    const processRaw = raw => raw.map(bar => {
      const ts     = parseFloat(bar[0]);
      const open   = parseFloat(bar[1]);
      const high   = parseFloat(bar[2]);
      const low    = parseFloat(bar[3]);
      const close  = parseFloat(bar[4]);
      const vol    = parseFloat(bar[5]);
      const buyVol = parseFloat(bar[9]);  // takerBuyBaseAssetVolume
      const sellVol = Math.max(0, vol - buyVol);
      const delta   = buyVol - sellVol;
      return { ts, open, high, low, close, buyVol, sellVol, total: vol, delta,
               priceChange: close - open, buyRatio: vol > 0 ? buyVol / vol : 0.5 };
    });

    // ── 5m 主邏輯計算（雜訊少，適合1H/4H交易決策）──
    const candles5m       = processRaw(raw5m);
    const priceVolMap     = new Map();
    let _vwapPV = 0, _vwapV = 0, _totalBuyVol = 0, _totalSellVol = 0;

    candles5m.forEach(c => {
      const tp = (c.high + c.low + c.close) / 3;
      _vwapPV += tp * c.total;
      _vwapV  += c.total;
      _totalBuyVol  += c.buyVol;
      _totalSellVol += c.sellVol;
      const pLvl = parseFloat(c.close.toPrecision(4));
      if (!priceVolMap.has(pLvl)) priceVolMap.set(pLvl, { price: pLvl, buyVol: 0, sellVol: 0 });
      const lv = priceVolMap.get(pLvl);
      lv.buyVol  += c.buyVol;
      lv.sellVol += c.sellVol;
    });

    let cum = 0;
    const cumDeltas = candles5m.map(c => { cum += c.delta; return cum; });
    const nc = cumDeltas.length;
    // 累積 Delta 有正負號，不能用「×1.02」百分比比較（負值時門檻反而變低，
    // 賣壓加重會被誤判成 bull）。改用差值對規模的比例判斷。
    const _dRef   = nc >= 3 ? cumDeltas[Math.floor(nc / 3)] : 0;
    const _dLast  = nc > 0 ? cumDeltas[nc - 1] : 0;
    const _dScale = Math.max(Math.abs(_dLast), Math.abs(_dRef), 1e-9);
    const deltaDir = nc < 3 ? 'neutral'
      : (_dLast - _dRef) >  _dScale * 0.02 ? 'bull'
      : (_dLast - _dRef) < -_dScale * 0.02 ? 'bear' : 'neutral';

    const recentDelta = candles5m.slice(-5).reduce((s, c) => s + c.delta, 0);
    const firstClose  = candles5m[0]?.close || 0;
    const lastClose   = candles5m[candles5m.length-1]?.close || firstClose;
    const priceDir    = lastClose > firstClose * 1.002 ? 'bull'
                      : lastClose < firstClose * 0.998 ? 'bear' : 'neutral';
    const deltaDiv    = priceDir !== 'neutral' && deltaDir !== 'neutral' && priceDir !== deltaDir;

    const priceVols      = [...priceVolMap.values()]
      .map(lv => ({ ...lv, total: lv.buyVol + lv.sellVol, delta: lv.buyVol - lv.sellVol }))
      .sort((a, b) => b.total - a.total);
    const poc            = priceVols[0]?.price || lastClose;
    const lastFew        = candles5m.slice(-4);
    const absorption     = lastFew.length >= 3
      && lastFew.filter(c => c.priceChange < 0).length >= 2
      && lastFew.reduce((s, c) => s + c.delta, 0) > 0;
    const sorted         = [...priceVols].filter(l => l.total > 0);
    const highBuyLevels  = [...sorted].sort((a, b) => b.delta - a.delta).slice(0, 5);
    const highSellLevels = [...sorted].sort((a, b) => a.delta - b.delta).slice(0, 5);
    const vwap           = _vwapV > 0 ? _vwapPV / _vwapV : lastClose;
    const totalVol       = _totalBuyVol + _totalSellVol;
    const takerBuyRatio  = totalVol > 0 ? _totalBuyVol / totalVol : 0.5;

    // 5m 微結構（雜訊較少，1m 噪音不會影響主訊號）
    let _altCount5m = 0;
    for (let i = 1; i < candles5m.length; i++) {
      if ((candles5m[i].delta >= 0) !== (candles5m[i-1].delta >= 0)) _altCount5m++;
    }
    const bidAskBounceScore    = candles5m.length > 1 ? Math.round(_altCount5m / (candles5m.length-1) * 100) : 0;
    const microstructureQuality = Math.max(0, 100 - bidAskBounceScore);

    // ── 1m 快進快出信號（只用於 scalpSignal，不影響主邏輯）──
    const candles1m   = (raw1m && raw1m.length >= 20) ? processRaw(raw1m) : null;
    const scalpSignal = (candles1m && typeof detectScalpSignal === 'function')
      ? detectScalpSignal(candles1m, lastClose, vwap, poc) : null;

    feedStamp('fp', true, symbol + (_fpSrc !== 'binance' ? '（' + _fpSrc + '）' : ''));
    return {
      candles:            candles5m.slice(-20),   // 5m K棒供足跡面板顯示
      cumulativeDelta:    cum,
      deltaDir, recentDelta, priceDir, deltaDiv,
      poc, vwap, bidAskBounceScore, microstructureQuality, takerBuyRatio,
      priceVols:          priceVols.slice(0, 20),
      highBuyLevels, highSellLevels,
      absorption, lastClose,
      scalpSignal,        // 來自 1m 資料，主邏輯不受影響
    };
  } catch { feedStamp('fp', false); return null; }
}

/* ═══════════════════ 爆倉地圖 API ══════════════════════ */
async function fetchLiquidationMap(symbol) {
  const base = symbol.replace('/USDT', '').replace('USDT', '');
  // Try CoinGlass public API
  try {
    const url = `https://open-api.coinglass.com/public/v2/liquidation_chart?symbol=${base}&time_type=m5`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await relayFetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (json && json.data) {
        const longLiqs  = [];
        const shortLiqs = [];
        if (Array.isArray(json.data.longLiquidationData)) {
          json.data.longLiquidationData.forEach(d => {
            if (d.price && d.amount) longLiqs.push({ price: parseFloat(d.price), strength: parseFloat(d.amount) });
          });
        }
        if (Array.isArray(json.data.shortLiquidationData)) {
          json.data.shortLiquidationData.forEach(d => {
            if (d.price && d.amount) shortLiqs.push({ price: parseFloat(d.price), strength: parseFloat(d.amount) });
          });
        }
        if (longLiqs.length || shortLiqs.length) {
          feedStamp('liqmap', true, 'coinglass');
          return { longLiqs, shortLiqs, rawData: json.data, source: 'coinglass' };
        }
      }
    }
  } catch (_e) { /* fallback to estimated */ }

  // Fallback: generate estimated liquidation levels from common leverage multiples
  // Returns source='estimated' with leverages array; app.js will compute prices using current price
  feedStamp('liqmap', true, '估算（無公開來源）');
  return { longLiqs: null, shortLiqs: null, rawData: null, source: 'estimated', leverages: [3, 5, 10, 20, 50, 100] };
}

/* ═══════════════════ 訂單簿深度失衡（2026-08-24）══════════════════
   OKX 永續合約訂單簿快照：GET /api/v5/market/books?instId=...&sz=20
   回應 data[0] = { asks:[[px,sz,liqOrders,numOrders],...], bids:[[...]], ts }
   （sz 為合約張數，OKX 由高到低/低到高各自排序，越靠前越貼近現價）。

   這是即時掛單意圖，跟其他資料源（K 線、費率、OI）性質不同——它反映的是
   「現在這一刻誰願意在哪個價位接單」，K 線只能告訴你「已經成交過」的事。
   兩個指標：
   ① imbalance：前 N 檔買賣量的不對稱比例，>0 買方掛單較厚
   ② wall：任一檔掛單量遠超其餘檔位中位數（≥3 倍）視為「牆」——常被當成
      支撐/壓力的參考，但牆會撤單，不能當成結構釘點，只能當成輔助證據
      （因此只餵給確信度的證據投票，不進 computeSimpleSetup 的止損止盈）。 */
async function fetchOrderBookImbalance(symbol) {
  const instId = toOkxInstId(symbol);
  if (!instId) { feedStamp('orderbook', false, '非 USDT 永續合約'); return null; }
  try {
    const r = await okxApiFetch('market/books', { instId, sz: 20 }, 6000);
    if (!r || !r.json) { feedStamp('orderbook', false, 'API 不可用'); return null; }
    const book = r.json.data && r.json.data[0];
    if (!book || !Array.isArray(book.asks) || !Array.isArray(book.bids) || !book.asks.length || !book.bids.length) {
      feedStamp('orderbook', false, '回應為空');
      return null;
    }
    const sumSz = levels => levels.reduce((s, l) => s + (parseFloat(l[1]) || 0), 0);
    const bidVol = sumSz(book.bids), askVol = sumSz(book.asks);
    if (!(bidVol + askVol > 0)) { feedStamp('orderbook', false, '掛單量為零'); return null; }
    const imbalance = (bidVol - askVol) / (bidVol + askVol);   // -1（賣壓）~ +1（買壓）
    const findWall = (levels, side) => {
      const szs = levels.map(l => parseFloat(l[1]) || 0).filter(v => v > 0);
      if (szs.length < 5) return null;
      const sorted = [...szs].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      if (!(median > 0)) return null;
      let best = null;
      levels.forEach(l => {
        const sz = parseFloat(l[1]) || 0, px = parseFloat(l[0]) || 0;
        if (sz >= median * 3 && px > 0 && (!best || sz > best.size)) best = { price: px, size: sz, side };
      });
      return best;
    };
    feedStamp('orderbook', true, symbol);
    return {
      bidVol: +bidVol.toFixed(2), askVol: +askVol.toFixed(2),
      imbalance: +imbalance.toFixed(3),
      bidWall: findWall(book.bids, 'bid'), askWall: findWall(book.asks, 'ask'),
      ts: parseFloat(book.ts) || Date.now(),
    };
  } catch (_e) { feedStamp('orderbook', false, '例外：' + _e.message); return null; }
}

/* ═══════════════════ 主數據獲取函數 ══════════════════════ */
async function fetchMarketData(timeframe = '15m') {
  const settings = loadSettings();
  const url      = (settings.apiUrl || 'http://127.0.0.1:8000') + '/scan';
  const apiKey   = settings.apiKey  || '';

  /* 1. 優先嘗試本地 API */
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, { signal: controller.signal, headers: buildHeaders(apiKey) });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json) || json.length === 0) throw new Error('空響應');
    console.info('[掃描專家] 使用本地 API 數據');
    return { data: enrichData(json), source: 'api' };
  } catch (err) {
    console.warn('[掃描專家] 本地 API 不可用，切換至幣安 K 線實時分析：', err.message);
  }

  /* 2. 幣安 K 線 + 即時技術指標計算 */
  try {
    const data = await fetchAllFromBinance(timeframe);
    console.info('[掃描專家] 幣安實時 K 線分析完成');
    return { data, source: 'binance' };
  } catch (err) {
    console.warn('[掃描專家] 幣安 K 線獲取失敗，使用離線演示數據：', err.message);
    return { data: generateMockData(), source: 'mock' };
  }
}

/* ═══════════════════ 設置存儲 ═══════════════════════════ */
const SETTINGS_KEY = 'csp_settings';

const DEFAULT_SETTINGS = {
  timeframe:       '15m',
  refreshInterval: 60,
  darkMode:        true,
  reversals:       true,
  sound:           false,
  apiUrl:          'http://127.0.0.1:8000',
  apiKey:          '',  // 勿在前端源碼寫死金鑰（公開部署等於公開金鑰），請於設定頁填入
  bullThreshold:   60,
  bearThreshold:   40,
  notifBrowser:    false,
  notifTelegram:   false,
  tgToken:         '',
  tgChatId:        '',
  notifBullScore:  65,
  notifBearScore:  35,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch { return { ...DEFAULT_SETTINGS }; }
}

function saveSettings(patch) {
  const next = { ...loadSettings(), ...patch };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  return next;
}

/* ── Pionex 現貨報價（一般單價格對齊）────────────────────────────
   一般單在 Pionex 執行時，進場／止損／止盈與監控用的現價改用 Pionex 報價。
   走同源代理 /api/pionex（伺服器端 10 秒快取），前端再快取 10 秒；
   失敗時回傳空表，呼叫端自動退回 OKX 價位（不會因此少單）。 */
let _pionexPx = { at: 0, prices: {}, perp: {} };
async function fetchPionexPrices() {
  if (Date.now() - _pionexPx.at < 10e3 && (Object.keys(_pionexPx.prices).length || Object.keys(_pionexPx.perp).length)) return _pionexPx.prices;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    const r = await fetch('/api/pionex', { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const nS = j && j.prices ? Object.keys(j.prices).length : 0, nP = j && j.perp ? Object.keys(j.perp).length : 0;
    if (j && j.ok && (nS || nP)) {
      // 報價真正的取樣時間：伺服器端抓取時間（可能是 10 秒快取），與本機時鐘差太多就用收到的時間
      const _cn = Date.now(), _sa = parseFloat(j.at);
      const snapAt = (isFinite(_sa) && _sa <= _cn + 5e3 && _sa >= _cn - 30e3) ? _sa : _cn;
      _pionexPx = { at: _cn, snapAt, prices: j.prices || {}, perp: j.perp || {}, sample: j.sample || null, err: j.err || null };
      try { _pxBasisSample(); } catch(_e) {}
      try { feedStamp('pionex', true, `同源代理（現貨 ${nS}／合約 ${nP}）`); } catch(_e) {}
    } else { _pionexPx.err = (j && j.err) || { spot: 'empty', perp: 'empty' }; _pionexPx.sample = (j && j.sample) || null; try { feedStamp('pionex', false, JSON.stringify(j && j.err)); } catch(_e) {} }
  } catch(e) { _pionexPx.err = { spot: String(e && e.message), perp: String(e && e.message) }; try { feedStamp('pionex', false, e && e.message); } catch(_e) {} }
  return _pionexPx.prices;
}
/* kind='perp' 優先取合約報價，沒有該幣的合約 ticker 時退回現貨（回傳 {px, kind, age}；age＝報價取樣距今毫秒） */
function pionexQuote(symbol, kind) {
  if (Date.now() - _pionexPx.at > 5 * 60e3) return null;   // 5 分鐘內的報價才算有效
  const age = Date.now() - (_pionexPx.snapAt || _pionexPx.at);
  if (kind === 'perp') { const v = _pionexPx.perp[symbol]; if (isFinite(v) && v > 0) return { px: v, kind: 'perp', age }; }
  const v = _pionexPx.prices[symbol];
  return (isFinite(v) && v > 0) ? { px: v, kind: 'spot', age } : null;
}
function pionexPrice(symbol, kind) { const q = pionexQuote(symbol, kind); return q ? q.px : null; }

/* ── Pionex／OKX 基差（2026-12-14，使用者回報「一般單有些跟 Pionex 實際合約價格偏差」）──
   一般單的結構價位（突破位、止損、止盈）都在 OKX 價位空間算出，再乘「Pionex ÷ 參考價」換到 Pionex。
   舊做法用「這一刻的 Pionex 報價 ÷ 掃描現價」：Pionex 報價可以是 5 分鐘內任何一份（抓取失敗時沿用舊的）、
   掃描現價又是幾十秒前分批抓的——兩個不同時間的價格相除，比值裡混進的是「這段時間行情走了多少」，
   整組價位跟著偏。跟 2026-10-02 WLD 那次（舊報價快取扭曲訊息 1.4%）是同一類錯誤。
   改為：每次拿到 Pionex 快照，就跟 20 秒內的 OKX 永續快照配對取比值（兩邊都是全市場 ticker、同一時刻），
   每幣保留最近 9 個樣本、30 分鐘內的中位數＝基差。交易所間同幣種的基差很穩定，中位數把時間差雜訊濾掉。 */
const PX_BASIS = { pairMs: 20e3, keep: 9, maxAgeMs: 30 * 60e3, minN: 3, maxDev: 0.03 };
const _pxBasis = { perp: {}, spot: {} };
function _pxBasisSample() {
  const pAt = _pionexPx.snapAt || _pionexPx.at, oAt = (typeof _okxPricesAt !== 'undefined') ? _okxPricesAt : 0;
  if (!pAt || !oAt || Math.abs(pAt - oAt) > PX_BASIS.pairMs) return 0;
  let n = 0; const t = Math.max(pAt, oAt);
  for (const kind of ['perp', 'spot']) {
    const tbl = kind === 'perp' ? _pionexPx.perp : _pionexPx.prices;
    for (const sym of Object.keys(tbl || {})) {
      const p = tbl[sym], o = _okxPrices[sym.replace('/', '')];
      if (!(p > 0) || !(o > 0)) continue;
      const r = p / o; if (Math.abs(r - 1) > PX_BASIS.maxDev) continue;   // 代號撞名／異常報價
      const arr = _pxBasis[kind][sym] || (_pxBasis[kind][sym] = []);
      if (arr.length && arr[arr.length - 1].t === t) continue;
      arr.push({ r, t }); if (arr.length > PX_BASIS.keep) arr.shift(); n++;
    }
  }
  return n;
}
/* 該幣的 Pionex÷OKX 基差（中位數）；樣本不足回 null */
function pionexBasis(symbol, kind) {
  const arr = (_pxBasis[kind] || {})[symbol]; if (!arr) return null;
  const cut = Date.now() - PX_BASIS.maxAgeMs;
  const rs = arr.filter(x => x.t >= cut).map(x => x.r).sort((a, b) => a - b);
  if (rs.length < PX_BASIS.minN) return null;
  const m = rs.length >> 1; const r = rs.length % 2 ? rs[m] : (rs[m - 1] + rs[m]) / 2;
  return { r, n: rs.length, spread: rs[rs.length - 1] - rs[0] };
}

/* ── 真實加密貨幣新聞抓取（RSS via rss2json + CoinGecko fallback）── */
let _cryptoNewsCache = null;
let _cryptoNewsFetchAt = 0;

async function fetchCryptoNews() {
  const TTL = 10 * 60 * 1000; // 10 分鐘快取（與伺服器端快取同步）
  if (_cryptoNewsCache && Date.now() - _cryptoNewsFetchAt < TTL) return _cryptoNewsCache;

  const RSS_SOURCES = [
    { url: 'https://cointelegraph.com/rss',                             name: 'CoinTelegraph' },
    { url: 'https://www.coindesk.com/arc/outboundfeeds/rss/',           name: 'CoinDesk'      },
    { url: 'https://decrypt.co/feed',                                   name: 'Decrypt'       },
    { url: 'https://thedefiant.io/api/feed',                            name: 'The Defiant'   },
    { url: 'https://bitcoinmagazine.com/.rss/full/',                    name: 'Bitcoin Mag'   },
  ];

  const strip = html => (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 250);

  // 同源代理優先（伺服器端直抓 RSS、10 分鐘共用快取）：不吃第三方轉換服務的額度與失效
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    const r = await fetch('/api/news', { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (r.ok) {
      const j = await r.json();
      if (j && j.ok && Array.isArray(j.items) && j.items.length >= 3) {
        const items = j.items.map(it => ({ title: String(it.title || '').trim(), body: strip(it.body || ''),
          url: it.url || '', source: it.source || 'RSS', publishedAt: isFinite(it.publishedAt) ? it.publishedAt : null }))
          .filter(it => it.title.length > 10);
        if (items.length >= 3) {
          _cryptoNewsCache = items; _cryptoNewsFetchAt = Date.now();
          feedStamp('news', true, '同源代理');
          return items;
        }
      }
    }
  } catch(e) { console.warn('[fetchCryptoNews] 同源代理失敗:', e?.message); }

  for (const src of RSS_SOURCES) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(src.url)}&count=10`;
      const r = await fetch(apiUrl, { signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) continue;
      const j = await r.json();
      if (j.status !== 'ok' || !Array.isArray(j.items) || j.items.length === 0) continue;
      const items = j.items.slice(0, 8).map(item => ({
        title:       (item.title || '').trim(),
        body:        strip(item.description || item.content || ''),
        url:         item.link  || '',
        source:      src.name,
        publishedAt: item.pubDate ? new Date(item.pubDate).getTime() : null,
      })).filter(it => it.title.length > 10);
      if (items.length < 3) continue;
      _cryptoNewsCache  = items;
      _cryptoNewsFetchAt = Date.now();
      feedStamp('news', true, src.name);
      console.log(`[fetchCryptoNews] 取得 ${items.length} 則來自 ${src.name}`);
      return items;
    } catch(e) {
      console.warn(`[fetchCryptoNews] ${src.name} 失敗:`, e?.message);
    }
  }

  // 最終 fallback：CoinGecko news
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch('https://api.coingecko.com/api/v3/news?per_page=12', { signal: ctrl.signal });
    clearTimeout(t);
    if (r.ok) {
      const j = await r.json();
      const arr = Array.isArray(j) ? j : (j.data || []);
      if (arr.length > 0) {
        const items = arr.slice(0, 8).map(it => ({
          title:       (it.title || '').trim(),
          body:        strip(it.description || ''),
          url:         it.url  || '',
          source:      it.news_site || 'CoinGecko',
          publishedAt: it.created_at ? new Date(it.created_at).getTime() : null,
        })).filter(it => it.title.length > 10);
        if (items.length >= 3) {
          _cryptoNewsCache  = items;
          _cryptoNewsFetchAt = Date.now();
          feedStamp('news', true, 'CoinGecko');
          return items;
        }
      }
    }
  } catch(e) {
    console.warn('[fetchCryptoNews] CoinGecko fallback 失敗:', e?.message);
  }

  feedStamp('news', false, '所有來源皆失敗');
  return null;
}

/* ═══════════════════ OKX 成交→K 線分桶（足跡備援）＋ OKX 清算 REST 備援（2026-11-05）═══════════════════ */
async function _okxTradesKlines(symbol) {
  const instId = toOkxInstId(symbol); if (!instId) return null;
  const r = await okxApiFetch('market/trades', { instId, limit: 500 }, 8000);
  const d = r && r.json && r.json.data; if (!Array.isArray(d) || d.length < 50) return null;
  const toK = bucketMs => {
    const m = new Map();
    for (const t of d) {
      const ts = +t.ts, px = +t.px, sz = +t.sz; if (!(ts > 0 && px > 0 && sz > 0)) continue;
      const k = Math.floor(ts / bucketMs) * bucketMs;
      let b = m.get(k); if (!b) { b = { ts: k, o: px, h: px, l: px, c: px, v: 0, buy: 0, first: ts, last: ts }; m.set(k, b); }
      if (ts < b.first) { b.first = ts; b.o = px; } if (ts >= b.last) { b.last = ts; b.c = px; }
      if (px > b.h) b.h = px; if (px < b.l) b.l = px; b.v += sz; if (t.side === 'buy') b.buy += sz;
    }
    // 幣安 K 線欄位順序：[openTime, o, h, l, c, vol, closeTime, quoteVol, n, takerBuyBase, takerBuyQuote, ignore]
    return [...m.values()].sort((a, b) => a.ts - b.ts).map(b => [b.ts, b.o, b.h, b.l, b.c, b.v, b.ts + bucketMs - 1, b.v * b.c, 0, b.buy, b.buy * b.c, 0]);
  };
  return { k5: toK(300e3), k1: toK(60e3), n: d.length };
}
let _okxCtValMap = null, _okxCtValAt = 0;
async function _okxCtVal(instId) {
  try {
    if (!_okxCtValMap || Date.now() - _okxCtValAt > 12 * 3600e3) {
      const r = await okxApiFetch('public/instruments', { instType: 'SWAP' }, 10000);
      const d = r && r.json && r.json.data; if (!Array.isArray(d) || !d.length) return null;
      _okxCtValMap = {}; for (const i of d) _okxCtValMap[i.instId] = parseFloat(i.ctVal) || null; _okxCtValAt = Date.now();
    }
    return _okxCtValMap[instId] || null;
  } catch (_e) { return null; }
}
/* 回傳與幣安清算緩衝相同形狀：[{ t, sym, side('long'|'short' 被清算方), usd }] */
async function okxLiqFetch(symbol) {
  const instId = toOkxInstId(symbol); if (!instId) return [];
  const uly = instId.replace(/-SWAP$/, '');
  const r = await okxApiFetch('public/liquidation-orders', { instType: 'SWAP', uly, state: 'filled', limit: 100 }, 8000);
  const d = r && r.json && r.json.data;
  if (!Array.isArray(d)) { feedStamp('liqrest', false, symbol + '（無回應）'); return []; }
  const ctVal = await _okxCtVal(instId);
  const out = [];
  for (const g of d) for (const x of (Array.isArray(g.details) ? g.details : [])) {
    const px = parseFloat(x.bkPx), sz = parseFloat(x.sz), ts = parseFloat(x.ts);
    if (!(px > 0 && sz > 0 && ts > 0)) continue;
    const usd = ctVal ? px * sz * ctVal : (isFinite(parseFloat(x.bkLoss)) ? Math.abs(parseFloat(x.bkLoss)) * 20 : px * sz);   // 無 ctVal 時以保證金虧損×20 粗估名目
    out.push({ t: ts, sym: symbol, side: x.posSide === 'long' ? 'long' : 'short', usd, src: 'okx' });
  }
  feedStamp('liqrest', true, `${symbol} ${out.length} 筆`);
  return out;
}

/* ═══════════════════ 基本面（2026-11-05）═══════════════════
   加密貨幣沒有財報與本益比，但有可直接對應的東西：協議手續費與收入（營收）、鎖倉量 TVL、流通／總量（未解鎖籌碼）、
   成交額／市值（流動性）、距歷史高點、場內穩定幣總量（資金面）。全部用免費、不需金鑰的來源，第一選擇三個：
     ① DefiLlama /protocols（symbol、市值、TVL、gecko_id）＋ /overview/fees（dailyFees／dailyRevenue 的 24h／7d／30d 與月變化）
     ② CoinPaprika /tickers?quotes=USD（單一請求全市場：市值、成交額、流通／總量／上限、7d／30d 變化、距 ATH）
     ③ DefiLlama 穩定幣總量（場內資金 7d／30d 變化）
   備援：CoinGecko coins/markets 前 250（市值、FDV、供給、距 ATH），mempool.space 算力。
   直連優先（三者皆允許跨域），失敗走 /api/relay。只保留清單幣種，避免 localStorage 塞進數千筆。 */
async function _jsonT(url, ms) {
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), ms || 15000);
  try { const r = await relayFetch(url, { signal: ctrl.signal }); if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0)); return await r.json(); }
  finally { clearTimeout(timer); }
}
async function fetchFundamentalsAll(symbolSet) {
  const keep = sym => !symbolSet || symbolSet.has(sym);
  const out = { at: Date.now(), coins: {}, macro: {}, src: [], errs: [] };
  const num = v => { const n = parseFloat(v); return isFinite(n) ? n : null; };
  // ① DefiLlama protocols
  const byName = {};
  try {
    const arr = await _jsonT('https://api.llama.fi/protocols', 25000);
    if (!Array.isArray(arr)) throw new Error('非陣列');
    let n = 0;
    for (const p of arr) {
      const sym = String(p.symbol || '').toUpperCase(); if (!sym || sym === '-' || !keep(sym)) continue;
      const tvl = num(p.tvl) || 0;
      const cur = out.coins[sym] || (out.coins[sym] = { sym });
      if (cur.llamaName && (cur.tvl || 0) >= tvl) { byName[String(p.name || '').toLowerCase()] = cur; continue; }   // 同代號多個協議：取 TVL 最大
      cur.llamaName = p.name; cur.slug = p.slug || null; cur.tvl = tvl; cur.tvlChg7d = num(p.change_7d); cur.tvlChg1d = num(p.change_1d);
      cur.mcap = num(p.mcap) || cur.mcap || null; cur.category = p.category || null; cur.geckoId = p.gecko_id || cur.geckoId || null;
      byName[String(p.name || '').toLowerCase()] = cur; if (p.slug) byName[String(p.slug).toLowerCase()] = cur; n++;
    }
    out.src.push(`DefiLlama 協議 ${n}`);
  } catch (e) { out.errs.push('DefiLlama protocols：' + (e && e.message)); }
  // ② 手續費與收入
  for (const [dt, key, zh] of [['dailyFees', 'fees', '手續費'], ['dailyRevenue', 'rev', '收入']]) {
    try {
      const j = await _jsonT(`https://api.llama.fi/overview/fees?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true&dataType=${dt}`, 30000);
      const ps = j && Array.isArray(j.protocols) ? j.protocols : []; let n = 0;
      for (const p of ps) {
        const c = byName[String(p.name || '').toLowerCase()] || byName[String(p.slug || p.module || '').toLowerCase()] || byName[String(p.displayName || '').toLowerCase()];
        if (!c) continue;
        c[key + '24h'] = num(p.total24h); c[key + '7d'] = num(p.total7d); c[key + '30d'] = num(p.total30d); c[key + 'Chg1m'] = num(p.change_1m); n++;
      }
      out.src.push(`DefiLlama ${zh} ${n}`);
    } catch (e) { out.errs.push(`DefiLlama ${zh}：` + (e && e.message)); }
  }
  // ③ CoinPaprika（代號鍵、單一請求）
  let mk = 0;
  try {
    const arr = await _jsonT('https://api.coinpaprika.com/v1/tickers?quotes=USD', 30000);
    if (!Array.isArray(arr)) throw new Error('非陣列');
    for (const t of arr) {
      const sym = String(t.symbol || '').toUpperCase(); if (!sym || !keep(sym)) continue;
      const q = t.quotes && t.quotes.USD; if (!q) continue;
      const cur = out.coins[sym] || (out.coins[sym] = { sym });
      const mc = num(q.market_cap) || 0;
      if (cur.mkSrc && (cur.mcapMk || 0) >= mc) continue;   // 同代號多幣：取市值最大
      cur.mkSrc = 'paprika'; cur.mcapMk = mc; cur.name = t.name || null; cur.rank = num(t.rank);
      cur.mcap = mc || cur.mcap || null; cur.vol24 = num(q.volume_24h); cur.circ = num(t.circulating_supply); cur.total = num(t.total_supply); cur.max = num(t.max_supply);
      cur.chg7d = num(q.percent_change_7d); cur.chg30d = num(q.percent_change_30d); cur.athDist = num(q.percent_from_price_ath); cur.price = num(q.price); mk++;
    }
    out.src.push(`CoinPaprika ${mk}`);
  } catch (e) { out.errs.push('CoinPaprika：' + (e && e.message)); }
  // ④ CoinGecko 備援（前 250 市值）
  if (!mk) {
    try {
      const arr = await _jsonT('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&price_change_percentage=7d,30d', 25000);
      if (!Array.isArray(arr)) throw new Error('非陣列');
      let n = 0;
      for (const t of arr) {
        const sym = String(t.symbol || '').toUpperCase(); if (!sym || !keep(sym)) continue;
        const cur = out.coins[sym] || (out.coins[sym] = { sym });
        if (cur.mkSrc) continue;
        cur.mkSrc = 'coingecko'; cur.name = t.name || null; cur.rank = num(t.market_cap_rank); cur.mcap = num(t.market_cap) || cur.mcap || null; cur.fdv = num(t.fully_diluted_valuation);
        cur.vol24 = num(t.total_volume); cur.circ = num(t.circulating_supply); cur.total = num(t.total_supply); cur.max = num(t.max_supply);
        cur.chg7d = num(t.price_change_percentage_7d_in_currency); cur.chg30d = num(t.price_change_percentage_30d_in_currency); cur.athDist = num(t.ath_change_percentage); cur.price = num(t.current_price); n++;
      }
      out.src.push(`CoinGecko ${n}`);
    } catch (e) { out.errs.push('CoinGecko：' + (e && e.message)); }
  }
  // ⑤ 穩定幣總量（場內資金）
  try {
    const j = await _jsonT('https://stablecoins.llama.fi/stablecoins?includePrices=false', 25000);
    const pa = j && Array.isArray(j.peggedAssets) ? j.peggedAssets : [];
    let now = 0, w = 0, m = 0;
    for (const a of pa) { now += num(a.circulating && a.circulating.peggedUSD) || 0; w += num(a.circulatingPrevWeek && a.circulatingPrevWeek.peggedUSD) || 0; m += num(a.circulatingPrevMonth && a.circulatingPrevMonth.peggedUSD) || 0; }
    if (now > 0) { out.macro.stable = { usd: now, chg7d: w > 0 ? +((now / w - 1) * 100).toFixed(2) : null, chg30d: m > 0 ? +((now / m - 1) * 100).toFixed(2) : null }; out.src.push('穩定幣總量'); }
  } catch (e) { out.errs.push('穩定幣：' + (e && e.message)); }
  // ⑥ BTC 算力
  try {
    const j = await _jsonT('https://mempool.space/api/v1/mining/hashrate/3d', 15000);
    if (j && num(j.currentHashrate)) { const hs = Array.isArray(j.hashrates) ? j.hashrates : []; const first = hs.length ? num(hs[0].avgHashrate) : null; out.macro.btc = { hashrate: num(j.currentHashrate), hashChg3d: first ? +((num(j.currentHashrate) / first - 1) * 100).toFixed(2) : null, difficulty: num(j.currentDifficulty) }; out.src.push('mempool 算力'); }
  } catch (e) { out.errs.push('mempool：' + (e && e.message)); }
  for (const c of Object.values(out.coins)) delete c.mcapMk;
  const n = Object.keys(out.coins).length;
  feedStamp('fund', n > 0, n > 0 ? `${n} 個幣種（${out.src.join('、')}）${out.errs.length ? '；失敗：' + out.errs.join('；') : ''}` : (out.errs.join('；') || '無資料'));
  return out;
}
