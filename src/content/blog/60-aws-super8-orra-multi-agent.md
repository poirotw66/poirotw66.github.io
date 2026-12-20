---
title: "多個 AI Agent 怎麼分工？從 AWS 架構看 Super 8 的 ORRA 示範"
description: "用旅行社的訂房、租車與行程規劃說明 Graph、Swarm、Workflow，並拆解 ORRA 所說的「兩分鐘招募 AI 員工」。"
pubDate: 2026-07-16
updatedDate: 2026-08-29
tldr:
  - "ORRA 示範用職務說明書建立 Agent。實際上線前，還要確認誰能查資料、誰能動用工具，以及多個 Agent 交接失敗時怎麼處理。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","架構模式","AWS","Multi-Agent"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 7
kind: "article"
showToc: true
subtitle: "AWS × Super 8 — Multi-Agent Orchestration, AgentCore, and ORRA as an Agentic AI OS"
image: "/blog/60-aws-super8-orra-multi-agent/title_image.webp"
---
旅行社想找一位助理，能查飯店、安排機場接送，再把行程整理給客人。寫下這份職務說明只要幾句話。但如果飯店改了入住時間，誰要通知接送司機？如果查不到房價，助理該重試幾次才停？

AWS 雲端支援工程師在演講中介紹多個 Agent 的協調方式。接著，Super 8（雲發互動科技）創辦人暨執行長 Brian Chen 示範了 **ORRA**，讓業務人員用職務說明書建立 AI 助理。

Super 8 把這段體驗稱為「兩分鐘招募 AI 員工」。這是廠商示範的說法，本站沒有獨立計時。串接資料、設定權限與完成審核要花多久，仍得看團隊的環境。

> **花花的判斷**
>
> 「協助訂房」可以指查詢空房，也可以指刷卡付款。建立角色時就要寫清楚助理能做到哪一步、誰有權確認下一步。

## 一、先看一個 Agent 能做多少事

收到要求後，模型先判斷資料是否足夠。能回答就回覆，否則選擇工具，把查到的結果加入上下文，再判斷一次。

```mermaid
flowchart LR
  Req[收到請求] --> LLM[LLM 推理]
  LLM --> Decision{可直接回答？}
  Decision -->|是| Answer[輸出結果]
  Decision -->|否| Tool[選擇工具]
  Tool --> Result[工具回傳結果]
  Result --> Context[更新上下文]
  Context --> LLM
```

例如，客人只問飯店幾點能入住，一個 Agent 查完資料就能回答。若還要比價、租車、排行程、審核預算，同一個模型就得兼顧規劃、查詢、執行與審查。把所有規則和資料都放進同一段上下文，可能增加 token 費用，也讓錯誤更難追查。

這時可以考慮分工。拆分前先回答三個問題。

1. **分派**。誰接收請求，怎麼決定交給哪個 Agent？
2. **職責**。每個 Agent 可以做哪些決定，哪些需要交給別人？
3. **交接**。下一個 Agent 需要哪些資料？資料不足或反覆失敗時，誰負責叫停？

## 二、三種常見的協調方式

### Graph 適合有條件分支的流程

先畫出允許的步驟和條件。以旅遊規劃為例，若查詢結果不足，就回頭補問旅客的日期或預算。資料齊全後才開始安排。

```mermaid
flowchart TD
  A[收集需求] --> B[查詢資料]
  B --> C{資料足夠？}
  C -->|否| A
  C -->|是| D[規劃方案]
  D --> E[輸出結果]
```

這種做法方便追查每次為什麼走到某個步驟。代價是每增加一個分支，就多一條需要設計和測試的路徑。

### Swarm 讓模型決定下一步交給誰

有些任務很難事先排好順序。旅客可能先問住宿，再問租車，最後又因為停車費太高而要求換飯店。Swarm 允許 Agent 根據當時的資訊選擇交接對象。下圖是其中一種可能的走法。

```mermaid
flowchart LR
  User[使用者需求] --> Sup[Supervisor / Router]
  Sup --> A[Agent A]
  Sup --> B[Agent B]
  A --> C[Agent C]
  B --> C
  C --> Sup
  Sup --> Out[輸出結果]
```

若住宿助理要等租車報價，租車助理卻要先知道飯店地址，兩者就可能互相等待或反覆轉交。系統需要限制可交接的角色、交接次數和總步數，並明訂何時改向旅客提問或停止。

### Workflow 適合順序固定的工作

搜尋商品、加入購物車、結帳和付款有明確的先後順序。用程式規定每一步的條件，較容易預估成本、稽核和除錯。

```mermaid
flowchart LR
  A[步驟 1] --> B[步驟 2]
  B --> C[步驟 3]
  C --> D[步驟 4]
```

缺點是彈性較小。遇到事前沒有定義的例外，團隊得增加處理步驟，或轉交人員判斷。

## 三、Agent 之間怎麼傳資料？

**透過共用儲存或佇列。** 一個 Agent 可以把結果寫入資料庫、物件儲存、檔案系統或訊息佇列，讓另一個稍後讀取。雙方不必同時在線，留下的紀錄也方便稽核和重播。代價是等待和讀寫資料可能增加延遲。

**透過 A2A 協定直接溝通。** Agent 可以讀取對方公開的能力描述，了解能做哪些工作、如何呼叫，以及輸入和輸出格式。演講範例使用 `.well-known/agent.json`，實作時要核對所用協定版本與服務實際公布的位置。

## 四、旅行社怎麼把資料交給下一位助理？

在演講的旅行社案例裡，主代理人（Supervisor）接收旅客要求，把工作交給交通、住宿和行程規劃三位專責助理。專責助理之間也能直接交換資料，最後由主代理人整理答覆。

```mermaid
flowchart TD
  User[使用者請求] --> Sup[Supervisor Agent]
  Sup --> Car[交通 / 租車 Agent]
  Sup --> Hotel[住宿 Agent]
  Sup --> Trip[行程規劃 Agent]
  Car --> Trip
  Hotel --> Trip
  Trip --> Sup
  Sup --> UserOut[回覆使用者]
```

假設旅客希望住在車站附近。住宿助理可以先找出符合條件的飯店，把地址交給交通助理估算接送時間，再讓行程助理決定第一天能排幾個景點。這樣一來，旅客不必對三個助理重複說明需求。

## 五、哪些工作可以交給 Amazon Bedrock AgentCore？

如果團隊自行建置，可能用 ECS 或 Lambda 執行服務、用 DynamoDB 儲存工作階段，再自行處理對話紀錄、權杖、隔離、監控和評估。不同專案各做一套，很容易出現權限規則不一致，或無法追查工具呼叫的問題。

AWS 介紹了以下共用服務與設定方式。

| 元件 | 工作內容 |
| --- | --- |
| Runtime | 管理工作階段與執行環境。microVM 型工作最長 8 小時，持久或高資源需求可使用 Instances 型，工作階段最長 14 天 |
| Harness | 透過設定組合記憶、工具和安全檢查 |
| 模型整合 | 串接 Bedrock 基礎模型、微調模型和 SageMaker 上自行訓練的模型 |
| Identity | 管理身分驗證與權杖交換，演講以 Amazon Cognito 為例 |
| Gateway | 串接 Lambda、外部 API，或把另一個 Agent 的功能提供給其他角色呼叫 |
| Registry | 登錄工具與 Agent，方便跨團隊查找和重用 |
| Policy | 限制工具使用權限，降低提示詞注入造成的影響 |
| Memory | 在授權範圍內分享偏好與上下文 |
| Observability 與 Evaluation | 追蹤執行時間、成功率與輸出品質 |

以旅行社為例，Runtime 用工作階段識別碼對應這位旅客的對話，Memory 保存可重用的偏好。Gateway 可以把「查詢接送報價」提供給行程助理，並留下呼叫紀錄。團隊仍得設定哪些角色能查價、哪些角色能真的訂車。

## 六、ORRA 的「兩分鐘招募」做了哪些事？

Brian Chen 提到，業務人員往往能清楚說出自己的需求，卻不熟悉程式碼、YAML 或工具設定。公司也會擔心資料隱私與權限。Super 8 因此把 ORRA（Agentic AI OS）的起點設計成填寫職務說明書（Job Description，JD）。

### 先寫工作內容，再補齊技能

旅行社可以這樣描述需求。

> 我需要一位行程助理。請根據旅客的日期和預算比較住宿與接送方案，列出費用和仍待確認的項目。只能查價，不能代客下單。

ORRA 透過問答補齊資訊。依 Super 8 的介紹，**Builder Agent** 會把職務說明轉成角色設定，列出需要的工具與行為。**Evaluator Agent** 再檢查是否符合原始要求，有沒有遺漏技能、工具或限制。

接著，使用者可以拖放元件、上傳資料並設定工具。Super 8 稱，完成設定後可將助理部署到 Slack、Microsoft Teams、LINE 或 Messenger。

### 建好角色後，還要驗證哪些事？

Super 8 表示 ORRA 使用 Amazon Bedrock AgentCore 執行 Agent。試用時仍要驗證不同租戶、部門和通訊管道的資料是否彼此隔離，以及審核與監控能否涵蓋每次工具呼叫。

> **花花的工程提醒**
>
> 用同一個帳號先問「接送多少錢」，再要求「直接幫我訂車」。如果職務說明只授權查價，第二次操作就應該被工具端拒絕。換到另一個通訊管道再測一次，看看權限是否一致。

## 上線前的七個問題

1. 一個 Agent 加上固定流程，能不能完成需求？
2. 哪個角色分派工作、哪個執行，最後由誰彙整？
3. 流程需要固定順序、條件分支，還是由模型動態決定交接對象？
4. 交接靠共用儲存、佇列還是 A2A？失敗後怎麼處理？
5. 工作階段、記憶、工具、權限和身分驗證由誰維護？
6. 業務人員能否從介面看出助理能做和不能做的事？
7. 不同租戶和通訊管道的部署與審核是否都測過？

相關案例可參考[AWS × HoyaBit Bedrock AgentCore](/blog/56-aws-hoyabit-bedrock-agentcore/)、[EKS 多租戶 AI Agent 沙箱](/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/)與[FinOps × AI Agent Governance](/blog/58-ecloudvalley-omifin-maiah-governance/)。

## 來源與限制

ORRA 的操作流程、支援管道與建立時間來自 Super 8 的演講和產品資料。試用時請用自己的工具、身分系統和審批流程重測。本文選用 Graph、Swarm 和 Workflow 比較協調方式，AWS 還能支援其他架構。

- [Super 8：ORRA 正式亮相](https://blog.no8.io/orra-ai-workforce-platform-launch) — 產品定位、自然語言招募與治理流程
- [Amazon Bedrock AgentCore 文件](https://docs.aws.amazon.com/bedrock-agentcore/) — Runtime、Memory、Gateway、Identity、Policy 與 Observability
- [AWS：Guidance for Multi-Agent Orchestration](https://docs.aws.amazon.com/solutions/multi-agent-orchestration-on-aws/) — Supervisor 與專責 Agent 的官方參考架構
- [Amazon Bedrock AgentCore FAQ](https://aws.amazon.com/bedrock/agentcore/faqs/) — MCP／A2A 支援與目前 Runtime 生命週期
