# 回測（開發用，不部署）

- 資料在 `backtest-data` 分支：`data/okx_{1H,15m,5m,4H,1D}.json`（OKX USDT 永續）、`data/chips.json`（資金費率／多空人數比／持倉量）。
  抓取腳本 `scripts/fetch_okx.mjs`、`scripts/fetch_okx_chips.mjs` 在同一分支，push 腳本即由 GitHub Actions 重抓並提交。
- 執行：把 `data/` 下載到本機後 `node backtest/bt2.mjs ./data`（過濾／出場／快速單）、`node backtest/bt3.mjs ./data`（機率模型／新進場／市場寬度）、`node backtest/bt4.mjs ./data`（模型穩健性、1H 突破三段與變體）。
- 報告：`docs/回測報告-2026-10-02.md`；原始輸出 `backtest/結果-2026-10-02.txt`。
- `bt8.mjs`（2026-12-14）：忠實重放現行快速單（6 模式、5m、學習止損、保本／停滯／移動停利），加過濾、改結構、搬 15m、突破停損單（含實盤成交規則 liveFill）。原始輸出 `結果-2026-12-14-快速單.txt`。
- ⚠️ 成交假設修正（2026-12-14）：bt2～bt7 的突破停損單一律以「觸發價」成交，即使成交棒開盤已在觸發位之外（＝用過去較好的價格買進）。`bt4.mjs` 現可用環境變數 `BT_FILL=trig|open|live` 切換：`open` 開盤已穿過以開盤價成交、`live` 實盤規則（突破棒收在觸發位內側、成交棒開在內側才成交）。舊的 +0.28R 在 `open`／`live` 下都轉負，見報告第五十六節。
- `bt9.mjs`（2026-12-14）：一般單候選模型全部用誠實成交重驗（1H 突破停損單、突破後回踩限價、EMA20 回踩、RSI 反彈、4H 唐奇安）、實盤版回踩（≤3%、4R、飛越取消）、舊機率模型門檻在誠實成交下的效果。原始輸出 `結果-2026-12-14-一般單180天.txt`。
- `bt10.mjs`（2026-12-15）：籌碼面（資金費率、多空人數比、持倉量）對 1H 突破回踩的預測力，籌碼值取成交前 1 小時。`chips.json` 自 12/15 起每 3 天累積（main 的 chips-accumulate workflow），並多了 `topPos`（大戶持倉多空比）、`taker`（主動買賣量）。原始輸出 `結果-2026-12-15-籌碼面.txt`。
