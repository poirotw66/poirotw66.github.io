---
title: "從 Vibe Coding 到 Harness Engineering，怎麼驗收 AI 寫的程式？"
description: "讀 Google 白皮書《The New SDLC With Vibe Coding》，用付款重試的例子談規格、測試、工具權限與程式碼審查。"
pubDate: 2026-07-13
updatedDate: 2026-07-13
tldr:
  - "AI 很快就能寫出第一版。要知道它能不能上線，得先寫清楚哪些行為必須通過測試、哪些變更需要人工審查。"
audience:
  - "對 AI Engineering、實作方法與技術決策感興趣的工程師及產品團隊。"
  - "想知道產品實際能做什麼、該怎麼用的讀者。"
category: "AI Engineering"
tags: ["AI Agent","Harness Engineering","Google","Vibe Coding","Software Engineering"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 22
kind: "article"
showToc: true
image: "/blog/49-the-new-sdlc-with-vibe-coding/title_image.webp"
---
請 AI 幫付款功能加上「逾時自動重試」，它很快就能寫出一個迴圈。但如果銀行已經扣款，只是回應沒送到，再試一次會不會讓顧客付兩次錢？

這個例子說明了我讀 Google 的 [《The New SDLC With Vibe Coding》](https://www.kaggle.com/whitepaper-the-new-SDLC-with-vibe-coding) 時最在意的問題。Addy Osmani、Shubham Saboo 和 Sokratis Kartakis 在 2026 年 5 月發表這份 50 頁的白皮書，討論 AI 如何改變軟體開發生命週期（SDLC）。當 Cursor、GitHub Copilot 或 Claude Code 可以很快寫出第一版，團隊得花更多心思**定義需求、驗證結果**。

> **花花的一句話**
>
> 「付款成功」的測試跑過了，還得檢查帳上到底扣了幾次錢。

## 1. 寫得快，為什麼還是改不完？

臨時加上的重試迴圈可能跟既有的重試機制重疊，成為下一位維護者的負擔。假如測試只跑正常付款流程，這個問題就不會浮現。等到顧客回報重複扣款，團隊才發現模型沒看過另一個模組，而審查者也沒注意到兩邊都在重試。

要減少這類疏漏，得先決定讓模型看哪些檔案、能改哪些地方，以及用什麼方式判定修改合格。設計這套執行環境，就叫做 **Harness Engineering**。

## 2. 什麼時候值得多花時間設計執行環境？

白皮書把開發方式放在一道光譜上。以下是兩端的典型做法，團隊可以依風險調整。

| 比較項目 | Vibe Coding | Harness Engineering |
| --- | --- | --- |
| 開發流程 | 說明想法、試跑，把錯誤訊息貼回對話 | 先寫規格和限制，在沙盒執行後自動回報錯誤 |
| 測試 | 以手動試用為主 | 先寫測試，再讓 Agent 實作 |
| 變更範圍 | 靠開發者檢查是否改到無關檔案 | 透過沙盒與 API 權限限制可執行的操作 |
| 適用場合 | 黑客松、短期原型、個人練習 | 需要長期維護的服務、付款系統、關鍵基礎設施 |

```mermaid
graph TD
    subgraph Vibe [Vibe Coding 工作流]
        A1[自然語言 Prompt] --> B1((AI 模型))
        B1 --> C1[產生程式碼]
        C1 -.->|手動複製到專案| D1[運行測試/人工點擊]
        D1 -->|出錯| E1[把錯誤貼回給 AI]
        E1 --> B1
        D1 -->|好像會動| F1[部署上線]
    end

    subgraph Harness [Harness Engineering 工作流]
        A2[寫明規格 Spec & 系統約束] --> B2[定義自動化測試 TDD]
        B2 --> C2((AI Agent))
        C2 --> D2[沙箱隔離環境執行]
        D2 --> E2{測試與 Linter 驗證}
        E2 -->|失敗| F2[把錯誤訊息傳回 Agent]
        F2 --> C2
        E2 -->|成功| G2[人類開發者 PR 審查]
        G2 -->|Approved| H2[自動化 CI/CD 部署]
    end

    style Vibe fill:#2d131a,stroke:#ff477e,stroke-width:2px
    style Harness fill:#0d2319,stroke:#2ec4b6,stroke-width:2px
```

### 維護成本何時超過前期投入？

第一個月，做原型通常比先建沙盒、寫規則和補測試快。到了第二至第六個月，功能越多，人工除錯、清理廢棄程式碼和修復誤改的時間也可能越長。

文中比較成本時，以第三至第四個月為交叉點，之後兩種做法的維運與修復成本可能相差 3 到 10 倍。這組估算不能直接套用到每個專案。團隊可以按月記錄建置和維護測試的工時，再跟人工除錯和返工的時間比較。

## 3. Agent = Model + Harness

模型負責提出修改，執行框架（Harness）負責提供資料、限制操作並回報結果。「模型占一成、框架占九成」可以理解為提醒團隊別只顧著選模型。這個比例沒有交代如何量測，無法用來推算某個模型的能力。

```mermaid
block-beta
  columns 3
  
  space
  Instructions["1. 指令與約束 (.cursorrules / AGENTS.md)"]
  space
  
  MCP["2. 工具箱 (MCP Server, APIs, DB)"]
  LLM(("LLM"))
  Sandbox["3. 安全沙箱 (Docker, V8 isolation)"]
  
  space
  Observability["4. 可觀測性與反饋 (Linter, Trace Logs)"]
  space

  Instructions --> LLM
  LLM <--> MCP
  LLM --> Sandbox
  Observability --> LLM
```

### 專案規則

把架構與語言限制寫進 `AGENTS.md` 或 `.cursorrules`。例如，控制器不能直接查資料庫，TypeScript 要開啟嚴格模式並禁止使用 `any`。下面是一份範例。寫下規則後，能自動檢查的項目也要加入持續整合（CI）流程。

```markdown
# Agent Execution Guardrails & Standards

## Architectural Boundaries
- Strict separation of concerns: Controller -> Service -> Repository.
- DO NOT access DB models directly from HTTP routes.

## Code Style & Safety
- TypeScript strict mode enabled. `any` is strictly prohibited.
- All async calls must include try-catch blocks with explicit logging.
- Memory mutation is forbidden; return immutable states.

## Verification Requirements
- Every new feature MUST include unit tests under `tests/unit/`.
- Run `npm run test` & `npm run lint` before returning output.
```

### 工具與權限

可以用 Model Context Protocol（MCP）提供 `read_file`、`run_test` 等工具。若只需讀檔和測試，就在 API 閘道限制可呼叫的工具，避免開放任意 shell 指令。MCP 本身不會替你設定權限。

### 隔離執行環境

在 Docker 容器或 WebAssembly 沙盒中編譯和測試，限制檔案及網路存取。付款測試使用模擬服務，避免接觸正式環境的金鑰與帳戶。

### 自動回報錯誤

測試失敗時，讓框架把標準錯誤輸出、靜態檢查結果與編譯紀錄送回 Agent。比起只說「測試失敗」，「預期扣款一次，實際扣款兩次」更能指出下一步該查什麼。

## 4. 開發時間怎麼分配？

下圖示意時間分配可能怎麼改變。實際比例取決於專案規模、測試基礎和需求複雜度。

```mermaid
gantt
    title 傳統 SDLC vs AI-Era Harness SDLC 時間分配對比
    dateFormat  X
    axisFormat %d
    
    section 傳統 SDLC
    需求與系統設計          :active, des1, 0, 30
    編碼與實作 (Writing)   :crit, des2, 30, 70
    測試與品質驗證 (QA)    :des3, 70, 90
    部署與運維             :des4, 90, 100
    
    section Harness SDLC
    需求設計與規格定義 (Spec) :active, a1, 0, 45
    AI 自動化實作 (AI Coding) :crit, a2, 45, 55
    測試工程與沙箱驗證 (TDD)  :a3, 55, 85
    審查與自動化部署          :a4, 85, 100
```

1. **需求與設計**。先寫清楚付款成功、付款失敗與結果未知時，系統各該怎麼做。
2. **實作**。Agent 可以先產生程式骨架，開發者再檢查是否沿用了既有機制。
3. **測試與驗證**。除了正常流程，也要模擬回應遺失，檢查重試後的帳務結果。
4. **部署與維運**。透過 Agent 閘道記錄外部 API 呼叫，保留變更紀錄，出錯時才查得到原因。

## 5. 工程師可以練習的三項能力

- **選擇上下文**。找出付款介面、現有重試邏輯與相關測試。需要時透過 MCP 伺服器查 API 文件，避免無關內容淹沒關鍵資訊。
- **用測試表達規格**。先寫出單元測試，用斷言指定預期行為，再交給 Agent 實作。這就是測試驅動開發（TDD）的一種用法。
- **設計模組介面**。明確指定由哪個服務負責重試，其他模組只透過約定好的介面取得結果。這樣即使只改一個服務，也能檢查變更會不會波及其他服務。

## 6. 團隊可以從哪裡開始？

```mermaid
flowchart LR
    Step1[1. 寫下專案規則] --> Step2[2. 設定合併條件]
    Step2 --> Step3[3. 建立安全 Docker 沙箱]
    Step3 --> Step4[4. 接入 MCP 監控與工具]
```

1. 在專案根目錄寫下目錄結構、可用套件與禁用的操作，例如禁止使用 `eval`，或規定一律透過共用函式呼叫 `fetch`。
2. 在 CI 設定合併條件。要求行為變更附上測試，並檢查覆蓋率是否下降。
3. 在隔離環境裡執行生成的程式碼，檢查它能讀寫哪些資料。
4. 接上所需的 MCP 工具，記錄每次呼叫，讓審查者能追查變更。

> **花花的工程提醒**
>
> 從團隊真的遇過的一次錯誤開始。把它重現成一個會失敗的測試，再確認修正後能通過。下次改到同一段程式時，這個測試就能派上用場。

### 延伸閱讀

* [Claude 5 時代的 Context Engineering 實戰指南](/blog/71-context-engineering-claude-5/)
* [多 Agent 怎麼協調：TAKT 的 YAML 工作流](/blog/70-takt-agent-coordination-topology/)

## 參考資料

- **Google 白皮書原文**: Addy Osmani, Shubham Saboo, Sokratis Kartakis (May 2026). "The New SDLC With Vibe Coding". [https://www.kaggle.com/whitepaper-the-new-SDLC-with-vibe-coding](https://www.kaggle.com/whitepaper-the-new-SDLC-with-vibe-coding)
- **作者資訊**: Addy Osmani (Google Engineering Lead), Shubham Saboo (Head of Developer Relations), Sokratis Kartakis (Google Cloud AI).
- **Google Cloud / Vertex AI 白皮書資源**: [Google Cloud AI Architecture Whitepapers](https://cloud.google.com/vertex-ai)
