---
title: "幣託如何在 Amazon EKS 上隔離多租戶 AI Agent？"
description: "從幣託 BitoClaw 案例看 Kubernetes 多租戶隔離、runc、gVisor 與 Kata 的差異，以及 KEDA 如何降低閒置成本。"
pubDate: 2026-07-15
updatedDate: 2026-08-06
tldr:
  - "幣託用 KEDA 在沒有請求時把執行個體數量降到零。員工從 Slack 喚醒 Agent 約需三分鐘，是否值得省下閒置成本，取決於使用者能等多久。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","架構模式","AWS","Kubernetes"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 3
kind: "article"
showToc: true
subtitle: "AWS × Bito Salon — Sandboxed Runtimes, Multi-tenant Isolation, and Enterprise AI Agent Platforms"
image: "/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/title_image.webp"
---
幣託員工從 Slack 喚醒 AI Agent，約三分鐘後就能開始工作。這段等待時間，換來的是沒人使用時可以釋放運算資源。但當許多員工共用同一套平台，系統怎麼防止一個人的 Agent 讀到另一個人的資料？

在這場技術交流中，AWS 解決方案架構師 HC 介紹 Kubernetes 的隔離方式，幣託集團維運經理 Michael 則說明團隊如何在 Amazon EKS 上建置 BitoClaw。相關背景可參考[Enterprise Agentic AI 治理](/blog/39-enterprise-agentic-ai-governance/)與[企業 AI Agent 安全](/blog/43-enterprise-ai-agent-security/)。

> **花花的一句話**
>
> 查內部文件和執行第三方程式碼的風險不同。先弄清楚每個 Agent 能做什麼，再選擇隔離方式。

## 1. 共用平台要管哪些事？

HC 從 OpenClaw 和 Hermes Agent 在 GitHub 上累積的星號數談起。開源工具受歡迎，企業部署時還是得回答四個問題。

1. 誰能建立、啟用和停用 Agent？
2. Agent 可以用哪些工具、讀哪些資料？事後能追查操作紀錄嗎？
3. 閒置運算資源、token 與共用基礎設施各花多少錢？
4. 如何偵測提示詞注入、惡意程式和資料外洩，並限制影響範圍？

HC 也引用 OWASP 的 LLM 應用風險清單。即使 Agent 接到不當指令，平台仍應透過執行環境、網路和資料存取限制，降低指令造成的影響。

## 2. 四種隔離方式各管一件事

| 層級 | 做法 | 用途與限制 |
| --- | --- | --- |
| 叢集 | 使用獨立的 Kubernetes 叢集 | 減少租戶相互影響的範圍，但維運成本較高。不同叢集未必使用不同實體主機 |
| 命名空間 | 依 Namespace 設定配額與角色權限（RBAC） | 可以限制資源用量和操作權限，仍可能共用節點與作業系統核心 |
| 容器 | 設定 Pod 與容器執行環境 | 隔離行程與檔案系統，共用核心的風險仍須評估 |
| API | 使用閘道、身分驗證和授權政策 | 限制誰能呼叫哪些 API，但無法單靠這層阻止惡意程式執行 |

## 3. runc、gVisor 和 Kata 怎麼選？

HC 比較了三種執行環境。以下是分享中的相對差異，實際啟動時間和記憶體用量仍需在自己的環境量測。

| 執行環境 | 隔離方式 | 啟動與記憶體成本 | 適用場合 |
| --- | --- | --- | --- |
| runc | 共用主機核心 | 啟動快、額外記憶體少 | 可信任的內部工具 |
| gVisor | 在使用者空間實作核心功能 | 介於兩者之間 | 需要降低程式直接接觸主機核心的機會 |
| Kata Containers | 用輕量虛擬機隔離 | 啟動較慢、記憶體用量較高 | 執行來源不受信任的第三方程式碼 |

可以透過 Kubernetes 的 Sandbox Controller 管理沙盒，依工作風險選擇執行環境。下圖示範一種分配方式。

```mermaid
flowchart LR
  AgentReq[Agent 工作負載]
  Ctrl[Sandbox Controller]
  Runc[runc<br/>信任工具]
  Gvisor[gVisor<br/>一般隔離]
  Kata[Kata Containers<br/>不受信任的程式碼]

  AgentReq --> Ctrl
  Ctrl -->|低風險 / 低延遲| Runc
  Ctrl -->|中風險| Gvisor
  Ctrl -->|高風險 / 第三方| Kata
```

## 4. 幣託為什麼自建 BitoClaw？

Michael 說，例行維運占用了專家的時間，解決問題需要的知識又分散在文件、群組和同事手上。交易、市場情報與內部工具各自獨立，查一次資料就得切換多個系統。

幣託還得考慮金管會監管、洗錢防制與資料保護要求。團隊評估外部 SaaS 服務的資料風險後，決定以 OpenClaw 與 Hermes 為基礎，在 EKS 上自建 **BitoClaw**，整合現貨交易和市場情報等技能。這是講者對設計考量的說明，無法據此認定平台已通過法遵審查。

| 工作 | BitoClaw 的做法 |
| --- | --- |
| 應用與部署 | 前端用 Next.js，後端用 Go（chi），透過 Argo CD 在 EKS 部署 |
| 閒置成本 | 由 HTTP 請求觸發 KEDA 擴縮，沒有請求時可將執行個體數量降到零 |
| 模型存取 | 透過 Pod Identity 存取 Amazon Bedrock，減少使用長期 API 金鑰的需要 |
| 網路與權限 | 用 NetworkPolicy 預設阻擋未授權的連線，透過 RBAC 只授予必要權限 |
| 稽核與監控 | 搭配 Grafana 和 Langfuse 這類工具追蹤模型呼叫與系統狀態 |

據 Michael 分享，首次部署約需 **20 分鐘**。之後員工透過 Slack 喚醒 Agent，約 **3 分鐘**就能使用。若是講求即時回應的前台交易服務，就得另外評估預先啟動執行個體的成本和可用性。

> **花花的工程提醒**
>
> 試用時，分別量測第一次部署、閒置後重新啟動和正常運作時的回應時間。三個數字回答的是不同問題。

## 5. 上線前的五項檢查

1. 是否依程式碼來源與任務風險選擇執行環境？
2. 叢集、命名空間、Pod 與 API 各自限制了什麼？
3. 哪些工作仍需長期金鑰，哪些能改用短期憑證？
4. 省下的閒置成本是否值得讓員工等待？喚醒後能追查每次呼叫嗎？
5. 有哪些測試和紀錄可以交給資安與法遵團隊核對資料存取範圍？

## 相關來源

| 來源 | 說明 |
| --- | --- |
| [BitoClaw Platform](https://bitoservice.com/) | 幣託 BitoClaw 官方介紹：多租戶 AI 員工工作台、EKS／KEDA 彈性擴展與企業安全隔離 |
| [OpenClaw](https://github.com/openclaw/openclaw) | 開源個人／團隊 AI Agent 專案 |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent) | Nous Research 開源 Agent 框架 |
| [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) | LLM／Agent 應用常見安全風險 |
| [Kubernetes Agent Sandbox](https://github.com/kubernetes-sigs/agent-sandbox) | Kubernetes Sandbox Controller／隔離工作負載相關專案 |
