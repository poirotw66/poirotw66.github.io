---
title: "Parallel.ai 解釋 Agent Harness：從收到要求到交接成果的五個步驟"
description: "以查訂單為例，看看模型如何呼叫工具、取得最新資料、核對結果和保存進度，並分清 Harness、任務編排器和開發框架各自負責什麼。"

pubDate: 2026-05-29
updatedDate: 2026-12-12
reviewedDate: 2026-12-12
tldr:
  - "任務編排器決定下一步，Harness 提供執行所需的工具與資料，並記錄結果。"
  - "考慮換模型之前，先查出 Agent 在哪一步漏了資料、用錯工具或沒檢查結果。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","RAG"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 16
image: "/blog/19-parallel-ai-what-is-agent-harness/title_image.webp"
showToc: true
---
客戶問「我的訂單出貨了嗎？」模型可以寫出一封語氣親切的回覆，但如果沒查過訂單，就無法知道包裹現在在哪裡。這時候換一個更會寫信的模型，問題還是在。

Parallel.ai 把協助模型完成任務的整套軟體稱為 **Agent Harness**。它負責準備資料、呼叫工具、檢查結果，也負責把進度存下來，讓下一輪能接著做。

> **花花的一句話**
>
> 喵～你說罐頭寄出了，能讓我看看物流紀錄嗎？
>
> **花花的工程提醒**
>
> 回覆有誤時，先查系統有沒有真的呼叫訂單 API，再看模型收到哪筆結果。這兩步就能幫你分辨問題出在查詢還是回答。

## 誰決定下一步，誰負責執行？

| 角色 | 查訂單時負責什麼？ |
| --- | --- |
| 模型（Model） | 讀懂問題，判斷需要哪些資料，根據結果撰寫回覆。 |
| 任務編排器（Orchestrator） | 決定何時呼叫模型、是否需要再查一次，或何時結束。 |
| 執行環境（Harness） | 準備訂單資料、執行工具、保留查詢結果，並檢查回答是否符合要求。 |

這些分工在長任務裡特別重要。對話空間有限，任務中途也可能換人或換模型。系統可以把舊對話壓成摘要，將詳細紀錄另存成檔案，需要時再從知識庫找回相關資料。[Anthropic 的交接案例](/blog/10-effective-harnesses-for-long-running-agents/)就用 `claude-progress.txt` 記下上一輪做了什麼。

## 用五個步驟查一筆訂單

```mermaid
flowchart LR
  A[意圖擷取] --> B[工具執行]
  B --> C[Context 編譯]
  C --> D[驗證迭代]
  D --> E[完成與交接]
  E --> A
```

1. **確認目標**。客戶想知道是否已出貨。若沒有訂單編號，先請對方補充。
2. **呼叫工具**。模型提出查詢要求，Harness 呼叫訂單 API，再把回傳的資料交給模型。
3. **整理上下文**。保留本次查詢需要的訂單編號、狀態和時間。過去的聊天內容可以摘要，完整紀錄則另外保存。
4. **核對結果**。檢查回傳的訂單是否正確、狀態能否支持「已出貨」的說法。Parallel 提醒，先讓主要 Agent 做能明確驗證的檢查，再評估是否需要額外的審查角色。
5. **回覆並交接**。保存結果和還沒處理完的問題。若下次要轉交客服，接手的人可以看到先前查過什麼。

這五步都不需要改動模型權重。關鍵是分清楚哪些資訊只在這次呼叫時需要，哪些要留到任務結束，哪些值得放進跨任務使用的知識庫。

## 每個任務需要的工具都一樣嗎？

查訂單需要資料庫或 API，寫程式可能需要沙箱、檔案系統和單元測試。做長期研究則得考慮怎麼拆任務、保存進度，以及何時從外部資料庫找回先前的結果。

Parallel 引用的[模組化 Harness 研究](https://arxiv.org/abs/2507.11633)在遊戲中測試感知、記憶與推理模組。整體表現提升，各模組的貢獻卻隨任務改變。長程解謎仰賴記憶，畫面雜訊多的遊戲更需要感知能力。這些結果無法直接推論到寫程式的 Agent。

## 常見工具各自扮演什麼角色？

| 名稱 | Harness 角色 |
|------|----------------|
| **Claude Agent SDK** | Anthropic 稱 general-purpose harness；含 compaction |
| **LangChain DeepAgents** | 預設 prompt、規劃、虛擬檔案系統；「開箱 OS」 |
| **AutoGPT、Copilot X、Cursor** | 內建基本的工具與任務管理功能 |
| **LM Evaluation Harness** | ⚠️ **評測 harness**，與 agent harness 不同語境 |

### 這些元件怎麼分工？

LangChain、LlamaIndex 這類框架提供串接工具和建立 Agent 迴圈的元件。Harness 把元件組合成可以直接執行的環境，並提供預設設定。例如 DeepAgents 就建在 LangChain 上。

編排器（orchestrator）決定下一步要做什麼，例如在 ReAct 迴圈裡何時再次呼叫模型。Harness 則準備好這一步需要的提示詞和資料，執行工具並處理輸出。設計提示詞只是其中一環，系統還要管理記憶、儲存進度。

如果把不同模型的工具語法和提示詞格式分開處理，換模型時就不必重寫整個系統，還能把簡單的步驟交給較小的模型。

## 怎麼判斷設計是否有幫助？

| 想改善的問題 | 可以試的做法 |
|------|------|
| 任務經常失敗 | 保留錯誤訊息，讓模型有機會查明原因並重試 |
| 中斷後從頭來過 | 儲存工作進度，恢復時先讀取上次的狀態 |
| 輸入太長 | 先查知識圖譜或資料庫，只把相關結果交給模型 |
| 模型缺少某種能力 | 接上影像分析、Python 或搜尋工具 |
| Agent 跳過必要步驟 | 在執行動作前由系統檢查輸入和流程 |

**這些估算有什麼限制？** Parallel.ai 估計，把部分工作交給外部資料庫或知識圖譜，能把 token 用量降到原本的 1/10 到 1/100。實際能省多少，取決於原本送進模型的資料裡，有多少可以先篩掉。比較兩套設計時，也得看篩選後是否還能正確回答。相關討論見 [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) 和 [Ignorance 20](/blog/20-ignorance-ai-harness-playbook/)。

## FAQ 精選（原文要點）

| 問題 | 簡答 |
|------|------|
| 簡單 Q&A 需要 harness 嗎？ | 不一定；一旦需要多個步驟、呼叫工具或跨對話交接，通常就需要一些配套 |
| Harness 工程 vs 傳統軟工？ | 一樣要管理狀態、測試模組，還要處理模型每次回答可能不同、編造資訊或超過 token 上限的問題 |
| 只適用文字 LLM？ | 概念可推到機器人、RL 的 environment wrapper |

## 與本系列其他文的對照

| 你想… | 讀哪篇 |
|--------|--------|
| 控制論與信任 | [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) |
| 元件與 Terminal Bench | [LangChain 15](/blog/15-langchain-agent-harness-anatomy/) |
| 組織級實戰 | [OpenAI 11](/blog/11-harness-engineering/) |
| 2026 戰略與 durability | [Schmid 18](/blog/18-phil-schmid-agent-harness-2026/) |
| 不同團隊的共同做法 | [Ignorance 20](/blog/20-ignorance-ai-harness-playbook/) |
| Coding 工具設定 | [HumanLayer 21](/blog/21-humanlayer-skill-issue-harness/) |

## 換模型之前，先測一條完整流程

拿同一筆訂單跑一次，保留每次查詢和回覆。再改一個條件，例如拿掉訂單編號，看系統能否察覺並追問。Parallel.ai 沒有提供一個能通用於所有產品的投資報酬率。要知道修改有沒有用，得用自己的案例比較錯誤率、回應時間和成本。

## 系列導讀

- [閱讀地圖 13](/blog/13-harness-engineering-reading-map/)
- [17 Anthropic 如何讓多個代理一起寫 C 編譯器](/blog/17-anthropic-parallel-c-compiler-agents/)
- [20 Ignorance.ai Playbook](/blog/20-ignorance-ai-harness-playbook/) · [21 HumanLayer](/blog/21-humanlayer-skill-issue-harness/)

原文出處：
**Parallel.ai（頁面標示 2026-11-22）. What is an agent harness?**
來源：[Parallel：What is an agent harness?](https://parallel.ai/articles/what-is-an-agent-harness)
