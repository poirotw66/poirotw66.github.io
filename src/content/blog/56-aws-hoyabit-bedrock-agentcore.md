---
title: "HoyaBit 怎麼用 Bedrock AgentCore 管理語音交易與合約審查？"
description: "整理 AWS 與 HoyaBit 分享的兩種工作流程，說明 AgentCore 如何隔離工作階段、管理記憶、串接工具和追蹤權限。"
pubDate: 2026-07-16
updatedDate: 2026-08-29
tldr:
  - "語音助理預填訂單，合約審查助理整理風險。兩者都把最後決定留給人，背後共用部署、權限與監控機制。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","架構模式","MCP","AWS"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 6
kind: "article"
showToc: true
wideHeader: true
subtitle: "AWS × HoyaBit — From POC Pain Points to Production Agent Platforms on Bedrock AgentCore"
image: "/blog/56-aws-hoyabit-bedrock-agentcore/title_image.webp"
---
顧客對著手機說「我想買一顆比特幣」，交易助理可以先填好訂單，但最後按下確認的人是顧客。法務人員收到一份合約，助理能先查內規、整理風險，最後仍由法務決定如何處理。

在 AWS 與台灣虛擬資產交易所 HoyaBit 的分享中，這兩種工作有一個共同問題。當不同團隊的 Agent 都需要讀取敏感資料和操作內部工具，誰來管理授權、部署和稽核？

> **花花的一句話**
>
> 試著從一筆訂單往回查。誰提出要求、Agent 填了哪些欄位、最後誰確認？這些紀錄能幫你判斷服務是否準備好上線。

相關案例可參考[Amazon × TapPay Agentic Commerce](/blog/55-amazon-tappay-agentic-commerce/)、[EKS 多租戶 AI Agent 沙箱](/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/)與[Enterprise Agentic AI 治理](/blog/39-enterprise-agentic-ai-governance/)。

## 一、概念驗證通過後，還要測什麼？

講者回顧了 AI 助理的演進。早期由使用者複製資料、輸入問題。到了 2025 年左右，模型開始透過 MCP 伺服器等工具連接其他系統。到 2026 年，團隊已在嘗試讓 Agent 接手多步驟工作。從概念驗證（POC）走到正式上線，還要回答四個問題。

1. **效能**。使用者從提出要求到看到回應，要等多久？
2. **擴充能力**。假如一萬人同時上線，系統還能維持多個工作階段嗎？
3. **安全**。哪些工具可以讀取敏感資料？如何限制存取範圍？
4. **治理**。不同團隊如何共用身分驗證、授權與監控機制？

## 二、Amazon Bedrock AgentCore 怎麼分工？

AWS 介紹了 Agent 的執行環境、記憶管理與工具閘道，以及支援這三項功能的治理服務。

```mermaid
flowchart TB
  Dev[開發者 / 多團隊 Agent]
  Runtime[AgentCore Runtime<br/>Firecracker Session 隔離]
  Memory[AgentCore Memory<br/>短／長期記憶]
  Gateway[AgentCore Gateway<br/>工具語意篩選]
  Gov[Policy / Identity / Observability / Registry]
  Ext[ERP / DB / Lambda / 外部 API]

  Dev --> Runtime
  Runtime --> Memory
  Runtime --> Gateway --> Ext
  Runtime --> Gov
  Gateway --> Gov
```

### Runtime 隔離工作階段

AgentCore Runtime 可託管 Agent 與 MCP 伺服器，讓模型透過工具存取企業資源規劃系統（ERP）和資料庫。團隊可用 ECR 中的容器映像或 S3 上的 ZIP 檔部署，由平台建立服務端點。

AWS 文件列出兩種執行方式。

- **microVM** 使用 Firecracker 虛擬機隔離不同工作階段的運算資源、記憶體與檔案系統。可從零擴充到數千個同時執行的工作階段，單次工作最長 8 小時。
- **Instances** 適合長時間運作或需要較多資源的工作，工作階段最長 14 天。

### Memory 保存狀態與偏好

短期記憶保存本次對話與工作進度。長期記憶則在背景從對話中整理可重複使用的資訊，例如訂票時偏好靠窗座位。團隊必須事先決定哪些資訊值得保存、誰可以讀取，以及使用者要怎麼刪除紀錄。

### Gateway 幫模型找工具

Gateway 可連接外部 API 或 AWS Lambda。若後端有數百個工具，先用語意搜尋挑出與任務相關的工具，再把說明放進模型的上下文。這樣可以少花一些 token，也減少模型從相似工具中選錯的機會。

### 跨團隊的權限與監控

| 服務 | 用途 |
| --- | --- |
| Policy | 每次呼叫工具時，檢查 Agent 有沒有權限 |
| Identity | 驗證傳入請求的身分，也管理 Agent 存取外部服務所需的身分 |
| Observability | 透過 CloudWatch 或監控面板追蹤記憶存取、身分驗證與閘道操作 |
| Registry | 透過管理主控台、SDK 或 API 管理各團隊的 Agent |
| CLI | 提供部署範本，讓開發者重複使用既有設定 |

## 三、HoyaBit 怎麼決定哪些工作交給 Agent？

### 交易助理先填單，顧客確認

買賣、入金與鏈上轉帳各有不同的操作介面。HoyaBit 在 App 裡加入語音助理，讓顧客直接說明需求。以開頭的比特幣訂單為例，助理把口語要求轉成訂單欄位，**顧客確認後才送出**。這樣可以省下尋找功能的時間，也保留了人工核對的機會。

### 內部知識平台協助查找資料

員工可以用平台查法規、整理跨部門資訊和分析系統，減少工程師反覆查找文件與回答相同問題的時間。

以合約審查為例，以下流程保留了法務人員最後審核的步驟。

```mermaid
flowchart LR
  A[1. RAG 檢索內規] --> B[2. MCP 查詢內部 DB]
  B --> C[3. 網頁搜尋外部法規]
  C --> D[4. 整合分析與風險識別]
  D --> E[5. 輸出報告]
  E --> F[6. 法務最終審查]
```

助理先透過檢索增強生成（RAG）找出相關內規，再用 MCP 查詢內部資料庫，並搜尋外部法規。它把可能的風險列成報告，交給法務人員審查。

## 四、共用平台替開發團隊省下哪些工作？

| 工作 | 導入前 | 導入 AgentCore 平台後 |
| --- | --- | --- |
| 功能開發 | 同時得處理部署、工具呼叫與日誌 | 主要撰寫業務邏輯，在 YAML 中設定權限 |
| 部署 | 各自建立環境、封裝容器與維護 CI/CD | 平台執行 CI/CD、推送映像至 ECR 並建立端點 |
| 權限控管 | 各團隊自行實作檢查，規則難以統一 | 共用 Policy 和 Identity 檢查工具權限 |
| 監控與評估 | 自行串接監控，難以追查完整流程 | 共用日誌、指標與評估工具 |

HoyaBit AI 團隊負責人 Mars 建議，選模型前先畫出工作流程。規則明確的步驟可由程式處理，需要判讀文字或彙整資訊的部分再交給 Agent。先選一小段做概念驗證，記錄時間與成本的變化，再決定哪些功能值得做成共用服務。

> **花花的工程提醒**
>
> 假設合約審查從 2 小時縮短到半小時，這半小時包含法務重讀原文和修正報告的時間嗎？比較兩種流程時，要用相同的起點與終點。

## 上線前的檢查清單

1. 尖峰時段的回應時間能否達到目標？
2. 各工作階段是否彼此隔離？
3. 工具搜尋能否找出正確的工具？
4. 能否驗證請求者的身分，並逐次檢查對外操作的權限？
5. 能否從紀錄追查記憶存取、閘道與工具呼叫？
6. 涉及資金的操作是否保留人工確認？
7. 節省的工時與費用是否足以支持共用平台的維運成本？

## 來源與限制

語音交易、內部知識平台、合約審查與工時示例來自 AWS 與 HoyaBit 的分享，未經第三方驗證。AgentCore 的功能與執行時間上限依撰文時的 AWS 文件整理，可能與活動當天的版本不同。

- [Amazon Bedrock AgentCore 文件](https://docs.aws.amazon.com/bedrock-agentcore/) — Runtime、Memory、Gateway、Identity、Policy 與 Observability 的官方入口
- [Amazon Bedrock AgentCore FAQ](https://aws.amazon.com/bedrock/agentcore/faqs/) — Runtime 類型、Session 隔離、MCP／A2A 與服務能力
- [AWS Prescriptive Guidance：Operationalizing agentic AI on AWS](https://docs.aws.amazon.com/pdfs/prescriptive-guidance/latest/strategy-operationalizing-agentic-ai/strategy-operationalizing-agentic-ai.pdf) — 從 PoC 到營運的安全、觀測與治理背景
