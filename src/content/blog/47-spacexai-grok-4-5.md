---
title: "Grok 4.5 是什麼？SpaceXAI 程式開發模型的能力、評測與導入判斷"
mobileLead: "Grok 4.5 是 SpaceXAI 為程式開發與 Agent 工作推出的模型。API 支援 50 萬 Token 的上下文、可調推理、工具呼叫與結構化輸出。"
description: "根據 SpaceXAI 官方發布與模型文件，釐清 Grok 4.5 的 API 規格、程式開發評測、可用管道，以及團隊導入前應自行驗證的限制。"
pubDate: 2026-07-10
updatedDate: 2026-08-09
tldr:
  - "Grok 4.5 是為程式開發與 AI 助理設計的模型，API 支援 50 萬個 token 的上下文、可調整的推理強度、工具呼叫與結構化輸出。"
  - "xAI 公布了評測結果和 token 用量。導入前，請用團隊的程式庫、執行環境和權限設定重測，算出完成一項任務的總成本。"
audience:
  - "評估 Coding Agent 模型的軟體工程師與平台團隊"
  - "負責模型選型、成本與風險治理的技術主管"
category: "Industry Pulse"
tags: ["AI Agent", "Machine Learning", "Cursor", "Developer Tools"]
kind: "article"
showToc: true
image: "/blog/47-spacexai-grok-4-5/title_image.webp"
---

截至 2026 年 8 月 9 日，**Grok 4.5 是 SpaceXAI 已正式發布的模型**。[官方發布](https://x.ai/news/grok-4-5)列出三種主要用途，分別是寫程式、自主執行任務和處理知識工作。[開發者文件](https://docs.x.ai/developers/grok-4-5)則列出模型識別碼 `grok-4.5`，可透過 Responses API 與 Chat Completions 使用。

如果把團隊現有的程式助理換成 Grok 4.5，工程師會少花多少時間修正程式碼？官方評測能幫你挑出值得試的任務，至於品質、延遲、成本與風險有沒有改善，還得用團隊自己的環境實測。

> **花花的一句話**
>
> 先挑幾個團隊修過的 bug，看看 Grok 4.5 能不能在相同權限下通過原本的測試。

## 在哪裡能用？費用怎麼算？

SpaceXAI 公開文件給出的規格與價格如下：

| 面向 | 截至 2026-08-09 的官方資訊 | 導入時的意義 |
| --- | --- | --- |
| API | model ID `grok-4.5`；Responses API、Chat Completions | 可先用相容於 OpenAI API 的用戶端試跑 |
| 輸入與輸出 | 文字與圖片輸入、文字輸出；上下文長度為 50 萬個 token | 處理大型程式庫時，仍得挑出與任務有關的檔案 |
| 推理與工具 | 推理強度分低、中、高三級，支援函式呼叫、網頁搜尋、X 搜尋與程式碼執行 | 工具權限與沙盒設定會直接影響成敗與風險 |
| 知識與即時性 | 知識截止日為 2026-02-01；查即時資訊需啟用搜尋工具 | 不應把模型記憶當作最新套件或安全公告來源 |
| 價格 | 每百萬個 token 的費用為輸入 US\$2、快取輸入 US\$0.30、輸出 US\$6 | 應計算完整任務的重試、工具回傳內容與上下文壓縮成本 |
| 產品介面 | xAI API、Grok Build、Cursor 所有方案與 Office 增益集 | 各管道的權限、資料政策與延遲可能不同 |

官方以 **“trained alongside Cursor”** 描述 Grok 4.5 的訓練過程，但沒有進一步說明資料交換、訓練責任或共同開發範圍。因此，把這句延伸成「由 SpaceXAI 與 Cursor 共同訓練」會超出目前公開證據。

## xAI 公開了哪些訓練細節？

xAI 揭露 Grok 4.5 使用數萬張 NVIDIA GB300 GPU 訓練，資料涵蓋程式設計、科學、工程與數學，並經過去重、品質評分與領域篩選。強化學習階段包含數十萬個多步驟軟體工程與技術任務，由自動評分程式與模型提供回饋。採用非同步訓練後，即使 Agent 還在執行長任務，其他訓練工作也能繼續。

公開資料沒有列出參數量、網路架構、訓練資料的完整配比或安全訓練細節。評估寫程式的能力時，除了模型訓練，也要考慮每次推理可用的資源、工具介面和執行框架。

對長任務而言，模型文件另外建議使用 `prompt_cache_key` 讓同一對話較穩定地命中快取，並在 Agent 反覆執行多輪後壓縮上下文。這也呼應 Bloss0m 的[長任務 Harness 設計](/blog/10-effective-harnesses-for-long-running-agents/)：即使上下文很長，若沒記下進度、設好測試和復原點，Agent 還是可能偏離任務目標。

## 怎麼看這五項評測？

xAI 發布頁列出五組程式工程評測：

| 評測 | Grok 4.5 官方公布結果 | 應如何解讀 |
| --- | ---: | --- |
| DeepSWE 1.0 | 62.0% | 各家供應商使用自己的測試框架，執行環境有差異 |
| DeepSWE 1.1 | 53% | 由 Datacurve 以 mini-swe-agent 框架執行 |
| SWE Marathon | 29.0% pass@1 | 可觀察長任務的表現，仍需用自己的程式庫複驗 |
| Terminal Bench 2.1 | 83.3% | 測的是受控終端任務，無法保證在正式環境中操作也安全 |
| SWE Bench Pro | 解決率 64.7% | 可比較模型表現，結果未必適用於其他程式語言或程式庫 |

xAI 還表示，服務速度約為每秒 80 個 token。在 SWE Bench Pro 上，Grok 4.5 平均輸出 15,954 個 token，約為 Opus 4.8（max）平均輸出量（67,020 個）的 24%。能省下多少錢？還得把推理設定、執行框架、重試策略、快取和工具回傳的內容一起算進去。

再看分數，xAI 自己公布的圖表裡，DeepSWE 1.0、DeepSWE 1.1、Terminal Bench 2.1 和 SWE Bench Pro 都有其他模型拿到更高分。

> **花花的工程提醒**
>
> 比較前先記下各模型的版本和推理強度，統一執行框架、工具權限與重試上限。除了成功率和 token 單價，也要算出每次成功完成任務的總成本。

## 導入前應做的四個工程決策

### 1. 用自己的工作負載建立驗收集

至少要測試修正錯誤、跨檔案修改、補寫測試、遷移相依套件與失敗復原。除了通過率，也要記錄多餘的程式碼改動、測試可信度、人工修正時間與回復舊版的次數。可搭配[Agent 寫程式的 Self-Scaffolding：Ornith 1.0 的訓練與評測邊界](/blog/69-ornith-1-0-self-scaffolding-llm/)設計可重複執行的測試。

### 2. 分開量測模型成本與 Agent 成本

分別記錄一般輸入、快取輸入和輸出的 token 數，再記下搜尋與程式碼執行工具的使用量、總耗時和重試次數。即使上下文能容納 50 萬個 token，也沒必要每次都用滿。讓每次請求開頭的內容保持一致，才有機會重用快取。

### 3. 先設工具權限，再追求成功率

程式模型能執行 shell 指令、搜尋或存取外部系統時，預設只授予必要權限。將密鑰隔離，限制網路與檔案存取範圍，並要求高風險指令先經人工核准。更多控制措施請參閱 [AI Agent 架構、評測與企業落地指南](/blog/64-ai-agent-guide/)。

### 4. 決定版本與變更政策

`grok-4.5-latest` 適合接受持續更新的探索環境；需要可重播結果的 CI 或受管制流程，應向供應商確認能否指定某一天的版本、版本何時停用，以及停用後有什麼替代方案。模型名稱相同也不保證後端行為永遠不變。

## 實務判斷

Grok 4.5 的 API、定價和評測資料已足以讓團隊考慮試用。建議先拿幾個相同的問題，在同一套框架下比較它和現有模型。兩邊使用相同的權限、測試和計費方式，再看哪個模型能縮短完成時間、減少人工修正。

## 主要來源

- [SpaceXAI：Introducing Grok 4.5](https://x.ai/news/grok-4-5)
- [SpaceXAI 開發者文件：Grok 4.5](https://docs.x.ai/developers/models/grok-4.5)
- [SpaceXAI model detail：`grok-4.5`](https://docs.x.ai/developers/models/grok-4.5)
- [SpaceXAI 官方 Grok Build repository](https://github.com/xai-org/grok-build)
