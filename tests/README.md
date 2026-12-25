# 測試腳本（開發用，不部署）

前置：`python3 -m http.server 8765 --directory <repo>` 於 repo 根目錄啟動；Playwright 路徑依機器調整（腳本頂端 import）。

- `t_smoke4.mjs`：120 幣＋200 筆紀錄的廣泛煙霧測試（掃描、持倉更新、快速單、簡報、七個頁面渲染、設定存讀）
- `t_budget.mjs`：軟門預算、雙弱不建、每輪建單上限、預測成績單門檻、事件無寫死 AI 預測、環境卡風險預算
- `t_pionex.mjs`：一般單 Pionex 價位對齊（等比、±3% 退回、監控依單的價位空間、Telegram 文字）
- `t_bt.mjs`：2026-10 回測驗證閘門（逆 BTC 日線／4H ADX／多空人數比）、突破單 1R/2.5R 出場計畫、快速單設定
- `t_health.mjs`：刷新迴圈例外歸零、卡住看門狗、自我修復決策與冷卻、localStorage 裁剪、K 線快取上限
- `t_relay.mjs`：api/relay.js 白名單／轉發／快取（Node 直接呼叫 handler）
- `t_exp.mjs`：實驗整合層——統一特徵抽取、分層績效矩陣、實驗登錄判定、自動套用（快速單攔截／一般單軟門）、樣本充足度
- `t_report.mjs`：api/report.js Chrome Reporting API 崩潰回報接收（Node 直接呼叫 handler）
- `t_guard.mjs`：守護頁（guard.html）——彈出權限探測；主機心跳停 150 秒且非正常關閉 → 另開主機 ?revived= → 立即接手；unload 不重開；3 分鐘冷卻；第二個守護頁待命；彈出被封鎖 → 守護頁自己轉為主機 → 主機顯示「開啟守護頁」橫幅；主機側重開守護頁、電腦守護程式開的主機（?revived=ps…）、診斷包附 guard
- `t_research.mjs`：報表頁「🔬 交易研究」——學習成長（連續視窗勝率／R／回撤、最近窗 vs 前一窗、目前回撤、學習機制現況）、一眼結論、準確度儀表、交易研究台（篩選／排序／單筆展開）、一般單／快速單切換；分桶校準 btProbCalibrated（倒掛合併、桶 <20 不校準）
- `t_fund.mjs`：基本面層（DefiLlama 協議／手續費／收入、CoinPaprika、穩定幣、mempool；同代號取最大；只留清單幣；評分與證據；訊息／紀錄／研究特徵／登錄）、OKX 成交→K 線足跡備援、OKX 清算 REST 備援併入緩衝、交易員總覽卡
- `t_qlab.mjs`：逐模式量化實驗室（⑥ 每週結算才套用、每模式網格＋樣本外、排程輪替、覆寫只影響該模式、取消）、回測自動排程與近三次判定（合用／不合用／累積中）、實驗室頁面板
- `t_combo.mjs`：條件組合研究（兩兩交叉、Wilson 判定）、每日自動登錄假設、證實後快速單攔截（組合鍵）／一般單軟門（組合鍵）、自主模式（證實連續 7 天且 n≥50 才套用；舊版勾選框殘留的 false 視為自主）、研究台組合卡與組合篩選
- `t_boot.mjs`：開頁順序——自動安全模式一開頁就 html.lite、連續未完成計數、細粒度開頁軌跡、背景模組等 done 後才啟動
- `t_dashheal.mjs`：儀表板資訊卡自動補抓——載入後 1 分鐘仍無資料只重跑缺的卡、資料回來就停、退避排程、精簡主機模式不補、診斷包含 dashHeal
- `t_cancelfix.mjs`：一般單發送後馬上取消的修正——Pionex 基差（同時刻配對中位數、舊報價改用基差、缺報價留在 Pionex 空間）、軟門放行單記實際接受分數、確信度方向單不因建單讀數取消
- `t_scalpprove.mjs`：快速單先證明再發送——樣本不足／整體負／最近 20 筆負 → 觀察單不發 Telegram，證明正期望才實發；面板 實發／觀察 標籤
- `t_h1retest.mjs`：一般單 1H 突破回踩限價（h1retest：進場＝突破位、限價、有效期、固定 R 出場）、追價停損單停用、離現價 >3%／過期不用、Pionex 換算 h1Rt／h1Brk／h1Atr、掛單有效期
- `t_h1rtext.mjs`（2026-12-16）：1H 突破回踩的突破力度門檻——ext <0.14 ATR 不掛、≥0.14 照掛且理由寫出「收盤超出 x×ATR」、缺值不擋、常數 0.14。
- `t_livepx.mjs`（2026-12-16）：即時幣價對齊——幣安→OKX 用基差中位數（不用舊 OKX 價）、無基差且 OKX 報價不新鮮不對齊、掃描後現價換成 OKX 即時價（保留 klinePrice、差 >3% 不動）、fetchKlinesExec 退回幣安也對齊、全市場報價不受 K 線隊列影響、Pionex 模式以 OKX 即時價 × Pionex 基差換算。
- `t_pospx.mjs`（2026-12-16）：持倉頁現價與單的價位空間一致——Pionex 單用 90 秒內 Pionex 報價（否則 OKX×基差）、OKX 單用 OKX 價、不在掃描清單的幣用 OKX 全市場報價、實際渲染的現價與未實現 R。
- `t_probshown.mjs`（2026-12-16）：預測勝率誠實回測校準——無實倉時顯示回測實際勝率、門檻用的校準值不變、實倉收縮中心改為回測值、訊號行文字。
- `t_h1rtfly.mjs`（2026-12-17）：1H 突破回踩飛越門檻——flyPx＝突破位外 1R（與止盈一脫鉤）、現價已超過 1R 不掛且寫明「已飛走」、掛單過止盈一未到 flyPx 不取消、越過 flyPx 取消、舊單仍以止盈一為門檻；MAIN_H4_ADX_MIN 25。（同版 h1Rt 測試夾具的突破位由 98.6 移到 99.4，讓現價在 1R 內）
- `t_h1rtexit.mjs`（2026-12-16）：1H 突破回踩專用出場——止損 1.3×1H ATR、止盈一 0.4R 減倉 30%、止損到成本、不追蹤、4R；監控端觸及止盈一、續漲不動、回成本 be 且 pnlR > 0；其他突破單仍 1R。
- `t_chipsrel.mjs`：籌碼面改相對全市場（人數比中位數與分桶、機率模型 ls 因子不再偏多、移除多空比反向軟門、實驗層只用相對值、費率三桶）、訂單流記大戶持倉比、OKX 備援抓大戶持倉多空比（15 分鐘快取）
- `t_security.mjs`（2026-12-25）：/api/master 非法 id 400、ua 去 HTML 截 80 字、舊惡意資料讀出清洗、MASTER_KEY 設定後 POST/DELETE 無／錯金鑰 401；/api/report 欄位截斷；前端主機狀態 ua／雲端原因跳脫（0 個 <img>、不執行）、寫入帶 x-master-key、經濟公布值角括號換全形；掃描建單 TDZ 修正（ADX 偏弱時探路真的被呼叫、命中半倉並標記，實驗軟門被呼叫）；computeFullRisk 不再讀不存在的全域
- `t_mprofile.mjs`（2026-12-25）：市場輪廓——合成 1H K 線驗 P 形、POC 持平／上移（多順向、空逆向）、前日高平頂／低尾部、裸 POC、資料不足回 null；掃描建單 POC 持平 → ×0.5 並記 mp、上移 → 全額；實驗室 mp:* 特徵、封存保留 mp、Telegram 摘要（持平附倉位減半）、詳情頁輪廓卡
- `t_usage.mjs`（2026-12-25）：連動驗證——前端 refreshCloudMaster／claimSignalMaster／clearCloudMasterData 直接接真正的 api/master.js（Playwright 攔截＋記憶體 KV、設 MASTER_KEY）：金鑰不符 401 不誤當主機、填對金鑰接手、過期自動接手帶金鑰、惡意 ua 全路徑清洗、DELETE 帶金鑰；交易可行性自檢新增項目；bt19 規則（突破回踩跳過同向間隔但上限有效、低品質時段不縮倉、週末做多 ×0.5、與 POC 持平疊加不建、警報路徑同標準）；vercel.json 標頭並存；守護程式認得 iOS。另：所有會建單的測試在開頁後把 `mainCalendarSoft` 固定為平日（週末做多軟門依執行當天而定）
- `soak.mjs <分鐘>`：長時間運行壓力測試（真實刷新迴圈 3 秒一輪），輸出 heap／DOM／監聽器／timer／快取／localStorage 成長

執行：`node tests/t_smoke4.mjs`
