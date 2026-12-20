---
title: "Google ADK 2.0 怎麼處理退款流程？從工作流程圖到人工核准"
description: "用退款範例看 ADK 2.0 如何安排固定步驟、分派任務、讓模型解讀政策，以及在執行前等待人工核准。"
pubDate: 2026-07-09
updatedDate: 2026-08-09
tldr:
  - "把步驟順序、分支和錯誤處理寫進工作流程。模型判讀政策仍可能出錯，退款前要另行核對帳號、金額和核准紀錄。"
audience:
  - "評估 Google ADK 與多 Agent workflow 的 AI 工程師"
  - "需要控制流程可靠度、成本、審批與恢復語意的平台架構師"
category: "AI Engineering"
tags: ["AI Agent", "Multi-Agent", "Google Cloud", "架構模式"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 3
kind: "article"
showToc: true
image: "/blog/42-agent-development-kit-2-0/title_image.webp"
---

退款核准後要通知客戶，這個順序每次都一樣。為什麼還要讓語言模型讀完一整段對話，再猜一次該呼叫哪個工具？

Google 在 2026 年 7 月的 [Why we built ADK 2.0](https://developers.googleblog.com/en/why-we-built-adk-20/) 裡提到，讓模型反覆處理分流、排程和錯誤，除了多花 token 和等待時間，每次執行的結果也可能不同。ADK 2.0 加入 Workflow 執行環境和任務協作機制，讓工程師把固定流程寫進程式，只在需要理解文字時請模型判斷。

> **花花的一句話**
>
> 哪一步一定要先做，就直接寫進流程。遇到難懂的例外條款，再請模型幫忙讀，喵！🐾
>
> **花花的工程提醒**
>
> 即使工作流程每次都照規則分流，模型也可能把「不符合退款條件」讀成「符合」。要另外測試它的判斷，並在退款前核對授權。

## 退款流程怎麼拆成節點？

- **工具節點**呼叫 API、查資料庫或執行固定的程式邏輯。
- **單輪 Agent 節點**處理語意分類、摘要和文字生成。
- **連線與分支**根據明確條件決定下一步。
- **人工覆核（HITL）** 可以直接設成必要步驟，等人核准後才繼續。
- **任務（Task）** 讓團隊分派和追蹤可以獨立進行的工作。

Google 的退款範例把 `Workflow`、`START`、Python 函式和 `Agent(mode="single_turn")` 放在同一張流程圖裡。以下簡化版本先示範分支，尚未加入人工核准。

```python
workflow = Workflow(
    name="Refund_Workflow",
    edges=[
        (START, fetch_purchase_history, analyze_policy_agent),
        (analyze_policy_agent, route_decision,
         {True: issue_refund, False: close_ticket}),
        (issue_refund, draft_email_agent, close_ticket),
    ],
)
```

這裡由工具查詢購買紀錄和執行退款，模型解讀政策例外、草擬通知信。分支函式 `route_decision` 讀取模型的判斷，再決定退款或結案。

正式系統如果只檢查回覆裡有沒有 `true`，就可能把不完整的說明當成核准。實作時還要補上幾項檢查。

- 規定模型輸出的欄位和型別，拒絕格式錯誤或不合法的值。
- 退款前重新核對金額、帳號和政策版本。
- 使用冪等鍵（idempotency key），避免重試時重複退款。
- 超過指定門檻時等待人工核准，並規定逾時後怎麼處理。
- 在每個節點記錄輸入的雜湊值、執行結果和錯誤類別，以便追查。

## 哪些工作值得交給另一個 Agent？

ADK 2.0 的任務機制可以建立、分派、追蹤和交接工作。每次委派都要傳遞背景資料、檢查權限，還會增加等待、重試和追蹤的成本。

如果一個節點就能完成任務，先保留這個做法。遇到以下情況，再考慮拆開。

- 子任務要用不同的工具或存取權限。
- 可以單獨檢查結果，失敗時只需重跑這一步。
- 可以平行處理，且不會同時改動同一筆資料。
- 工作需要不同模型，或對成本和等待時間有不同要求。
- 需要指定不同的負責人，或保留獨立的稽核紀錄。

## 人工核准需要記錄什麼？

Workflow 可以在指定步驟停下來等人確認。要把它用在退款系統裡，團隊還得先回答五個問題。

1. 哪些動作、金額、資料類別或模型信心分數會觸發人工覆核？
2. 誰有權核准？如何確認對方的身分和角色？
3. 核准的是哪一筆操作、哪個版本？如何確保內容沒有被改動？
4. 等待期間把進度存在哪裡？核准何時過期？重新部署後還能接著處理嗎？
5. 遇到拒絕、逾時、重複通知或原始資料變動時，系統該怎麼做？

例如，核准後有人改了退款金額，系統如果只留下 `true`，就無法確認原本核准的金額是多少。核准紀錄應連同人員、操作內容、版本與期限一起保存。

## 版本和部署環境怎麼選？

截至 2026 年 8 月 9 日，Google 的 `adk-python` 儲存庫已有 2.x 穩定版。Java、Go、TypeScript 和 Kotlin 的版本與功能支援各不相同。ADK 是開源框架，除了 Gemini 和 Google Cloud，也能搭配其他模型與部署環境。

導入前先固定語言和 SDK 版本，逐一確認該版是否支援 Workflow、Task、人工覆核、評測和部署。接著選擇 Vertex AI Agent Engine、Cloud Run 或自管環境，決定工作階段、產出檔案、任務進度和追蹤紀錄存在哪裡。若使用預覽功能，還要準備升級失敗時的復原方案。

## 哪些情況值得採用 Workflow？

固定的審核流程裡，若只有幾步需要語意判斷，而且團隊需要逐步重試或追蹤，Workflow 就很適合。單次工具呼叫或以自由探索為主的任務，未必需要維護整張流程圖。如果團隊已有成熟的流程引擎，也可以先把需要模型的節點接進既有系統。

## 上線前的檢查清單

1. 標出哪些步驟依固定規則執行，哪些仰賴模型判斷。
2. 為每個 Agent 節點定義輸出格式、錯誤類型和測試題。
3. 為會改動資料的工具加入授權檢查、重複請求防護和失敗後的補救措施。
4. 測試分支、重試、逾時、取消、恢復和人工拒絕時的處理方式。
5. 量測各節點的延遲和 token 用量，追蹤任務完成率、等待人工處理的時間和重工率。
6. 先在不影響正式結果的環境重播請求，或從低風險流程分批上線。

完整 Agent 架構與評測脈絡可讀 [AI Agent 實戰指南](/blog/64-ai-agent-guide/)；安全控制面見 [企業 AI Agent 安全架構](/blog/43-enterprise-ai-agent-security/)；若要比較工具與跨 Agent protocol，可接著讀 [MCP 2026-07-28 規格](/blog/34-model-context-protocol-mcp/)。

## 官方資料

- [Google Developers Blog：Why we built ADK 2.0](https://developers.googleblog.com/en/why-we-built-adk-20/)
- [Google ADK Python repository and releases](https://github.com/google/adk-python)
- [Google ADK documentation](https://google.github.io/adk-docs/)
- [Google Developers Blog：ADK multi-agent applications](https://developers.googleblog.com/agent-development-kit-easy-to-build-multi-agent-applications/)
