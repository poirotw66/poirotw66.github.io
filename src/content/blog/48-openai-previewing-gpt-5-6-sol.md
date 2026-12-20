---
title: "GPT-5.6 Sol 值得多花錢嗎？比較三款模型的價格與評測"
description: "比較 GPT-5.6 Sol、Terra 與 Luna 的費率，看看長上下文加價和快取怎麼影響成本，以及哪些任務值得交給 Sol。"
pubDate: 2026-07-10
updatedDate: 2026-08-28
tldr:
  - "GPT-5.6 已在 2026 年 7 月 9 日由有限預覽轉為正式供應；Sol、Terra、Luna 是能力與成本不同的三個層級。"
  - "三款模型都能處理 105 萬個 token 的上下文，最多輸出 12.8 萬個 token。選擇模型時，還要比較長上下文加價、推理延遲與實際任務成功率。"
audience:
  - "評估 OpenAI 模型選型、Agent 工作流或 API 遷移的工程師"
  - "需要核對 GPT-5.6 成本、可用性與官方評測條件的技術決策者"
category: "Industry Pulse"
tags: ["AI Agent", "OpenAI", "Machine Learning", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/48-openai-previewing-gpt-5-6-sol/title_image.webp"
---

OpenAI 在 2026 年 6 月 26 日先向少數合作夥伴提供 GPT-5.6 有限預覽，接著在 7 月 9 日宣布整個家族正式供應。根據 [GPT-5.6 正式發布頁](https://openai.com/index/gpt-5-6/) 與 [GPT-5.6 Sol 型號文件](https://developers.openai.com/api/docs/models/gpt-5.6-sol)，Sol 現在是旗艦層級，呼叫 `gpt-5.6` 時，系統會把請求送到 `gpt-5.6-sol`；Terra 與 Luna 的差別在於，前者兼顧成本和能力，後者適合預算有限、請求量大的應用。

同樣的輸出量，Sol 的費用是 Luna 的五倍。要決定哪些請求值得交給 Sol，可以按任務類型比較三款模型的成功率、耗時與成本。

> **花花的判斷**
>
> 先想清楚每類任務做錯一次的代價，再看實測結果。某款模型在一類任務上表現最好，換個任務未必也划算。

## 已核實的產品狀態與規格

截至 2026 年 8 月 9 日，三個 API 型號皆列於官方文件，並可透過 Responses API 使用：

| 型號 | 官方定位 | 輸入／快取輸入／輸出（每百萬個 token） |
| :--- | :--- | :--- |
| `gpt-5.6-sol` | 旗艦款，別名為 `gpt-5.6` | US\$5 / US\$0.50 / US\$30 |
| `gpt-5.6-terra` | 能力與成本平衡 | US\$2.50 / US\$0.25 / US\$15 |
| `gpt-5.6-luna` | 低成本、大量請求 | US\$1 / US\$0.10 / US\$6 |

三款模型都能處理 105 萬個 token 的上下文，最多輸出 12.8 萬個 token，知識截止日為 2026 年 2 月 16 日。三者都接受文字和圖片輸入，只輸出文字，均不支援音訊與影片。若需要即時語音，請參考 Realtime 系列。

估算費用時，別漏掉兩項加價。

- 輸入超過 27.2 萬個 token 時，**整筆請求**的輸入按兩倍費率計算，輸出按 1.5 倍計算。
- 寫入快取的費率是一般輸入的 1.25 倍。讀取快取雖然便宜，能省多少仍取決於快取命中率。

## 新能力如何影響 Agent 架構

官方 [GPT-5.6 model guidance](https://developers.openai.com/api/docs/guides/latest-model) 建議在推理、呼叫工具與多輪互動時使用 Responses API。以下幾項設定會影響 Agent 的運作：

- `reasoning.effort` 支援 `none`、`low`、`medium`、`high`、`xhigh`、`max`。先測試提高推理強度能改善多少品質，再決定是否值得多等、多花 token。
- 設定 `reasoning.mode: "pro"` 即可開啟 Pro 模式，無須更換模型識別碼。推理強度可另外設定。
- Programmatic Tool Calling 讓模型在託管的執行環境中調用支援的工具，並處理各步驟的結果。
- 多代理功能（Multi-agent）仍在測試中。拆分任務平行執行後，記得檢查結果有沒有遺漏、總成本有沒有增加，以及其中一步失敗時能否復原。
- 保存推理狀態和明確指定提示詞快取，可減少重複處理相同內容的次數。團隊仍得決定狀態要保留多久，並計算寫入快取的費用。

設計模型路由規則時，要考慮任務風險、工具可能造成的變更、服務水準協議（SLA）、上下文長度和預估成本。風險高或把握不足的結果，仍需另行驗證或交由人工審核。關於工具、狀態管理和評測，還可以搭配 [AI Agent 完整指南](/blog/64-ai-agent-guide/) 閱讀。

## 如何解讀官方評測？

在 OpenAI 自行公布的評測中， GPT-5.6 Sol 在 Terminal-Bench 2.1 為 88.8%，高於頁面列出的 GPT-5.5 85.6%。Sol 在 BrowseComp 的分數為 90.4%，搭配 Ultra 時為 92.2%。這些分數反映模型在特定設定下使用工具和操作終端機的表現。實際上線後的成功率仍需另測。

長上下文數字尤其需要保守解讀。在 OpenAI MRCR v2 的長文本測試中，模型得從長達 51.2 萬到 100 萬個 token 的文本中找出八項指定資訊。在這項測試裡，發布頁列出的 Sol 分數是 73.8%，GPT-5.5 是 74%。也就是說，即使模型能接收 105 萬個 token，仍可能漏掉關鍵資訊。輸入越長，模型讀完提示詞所需的時間和費用也可能越多，還更容易受無關內容干擾。

比較時，先固定提示詞、工具、推理強度、重試上限和成功標準，再記錄下列指標。

- 任務成功率，以及答案是否附上所有必要證據。
- 回應時間的中位數（p50）、第 95 百分位數（p95）與逾時率。
- 輸入、快取輸入、推理與輸出各用了多少個 token。
- 工具呼叫次數、失敗後的復原情況，以及重試時重複執行同一操作的比例。
- 每次成功完成任務的總成本。

> **花花的工程提醒**
>
> 讓三款模型做同一批有代表性的任務。只有在 Sol 提高的成功率值得多花時間和費用時，才把該類任務交給它。

## 限制、保障措施與導入風險

GPT-5.6 仍可能答錯、用錯工具，或漏掉長文本中的證據。官方文件也提醒，即時分類器可能拒絕輸出涉及資安與生物學的內容，或在串流途中暫停數秒進行檢查。即使是合法的雙重用途研究，也可能受到影響。團隊訂定服務水準時應考慮這些延遲，並安排替代流程，讓使用者知道請求為什麼暫停或遭拒。

官方評測採用特定的執行框架、工具和推理設定。採購前，請用自己的資料、權限和實際負載重測。執行長任務時，記得定期保存進度，確保中斷後能繼續，並另外驗證結果。相關方法可參閱 [長任務代理的 Harness](/blog/10-effective-harnesses-for-long-running-agents/) 與 [Harness Engineering](/blog/11-harness-engineering/)。

## 來源

- [OpenAI：GPT-5.6 正式發布](https://openai.com/index/gpt-5-6/)（2026-07-09；供應狀態與官方評測）
- [OpenAI API：GPT-5.6 model guidance](https://developers.openai.com/api/docs/guides/latest-model)（推理、工具、遷移與防護措施）
- [OpenAI API：GPT-5.6 Sol](https://developers.openai.com/api/docs/models/gpt-5.6-sol)、[Terra](https://developers.openai.com/api/docs/models/gpt-5.6-terra)、[Luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna)（型號、上下文長度、價格與能力）
