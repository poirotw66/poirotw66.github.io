---
title: "Google 的 Agentic Resource Discovery 規範：Agent 怎麼找到合適的工具？"
description: "用金融機構的客服查詢為例，說明 ARD 的目錄和登錄服務怎麼配合，以及它們和 MCP、A2A 的分工。"
pubDate: 2026-06-23
updatedDate: 2026-08-29
tldr:
  - "工具提供者在自己的網域發布目錄，Agent 可以直接讀取，也能透過登錄服務搜尋。查到工具後，還要核對來源和使用權限。"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Cloud & Platform"
tags: ["MCP","Multi-Agent","Google","AI Agent"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 2
subtitle: "從查目錄、核對來源到連線，看看 ARD、MCP 和 A2A 各負責哪一步"
image: "/blog/28-google-agentic-resource-discovery/title_image.webp"
kind: article
showToc: true
---
金融機構的客服 Agent 遇到法規問題，得請合規團隊的工具幫忙。可用的服務有好幾個，哪一個涵蓋客戶所在的地區？哪一個是合規團隊正式提供的？如果服務搬了位置，誰來更新客服程式裡的網址？

Google 於 2026 年 6 月 17 日公布的 **Agentic Resource Discovery（ARD）** 規範，讓服務提供者用一致的格式發布工具、技能和 Agent 的資訊，方便其他系統查找。這份規範由 Junjie Bu 與 Srinivas Krishnan 主導，採用 Apache 2.0 授權，並開放其他組織參與。

> **花花的一句話**
>
> 目錄能幫你找到提供法規查詢的工具，找到後還得看看是誰開的、你能不能用，喵！🐾
>
> **花花的工程提醒**
>
> 把「查得到」「來源已確認」和「允許使用」分開檢查。即使查到的是公司自己的服務，也要確認這次任務能傳送哪些資料。

## 1. 提供者怎麼公布工具，使用者怎麼查？

如果每個 Agent 都把工具網址寫死在程式裡，一個服務搬家，所有使用它的團隊就得各自修改設定。ARD 把這項工作分成兩部分。提供者維護自己的目錄（Catalog），登錄服務（Registry）則整合多份目錄供人查詢。

![ARD 架構示意圖：Catalog 與 Registry 的運作關係](/blog/28-google-agentic-resource-discovery/ard-infographics.webp)
*ARD 架構圖：左側組織在自有網域發佈 `ai-catalog.json`，Registry 爬取並建立索引，右側 Agent 透過 Registry 查詢後直接與目標服務建立連線。*

### 目錄由服務提供者維護

組織或個人開發者可以在自己的網域發布 `/.well-known/ai-catalog.json`。這份檔案可以列出有哪些工具或 Agent、適用情境、連線協定（例如 MCP、A2A 或 REST），以及核對來源所需的公開資訊。

以 `google.com/.well-known/ai-catalog.json` 為例，固定路徑讓讀取端知道去哪裡查 Google 網域發布的資訊。能確認檔案來自哪個網域，還無法回答這項服務是否適合處理特定客戶的資料。

### 登錄服務負責搜尋

如果客服 Agent 不知道該查哪個網域，可以向 Registry 搜尋。Registry 收集多個組織發布的目錄，建立索引，再依查詢條件回傳候選服務和驗證資訊。客服 Agent 可以根據地區和用途縮小範圍。

## 2. 從發布到連線的四個步驟

1. **發布。** 合規團隊把法規查詢服務寫入目錄，服務異動時更新內容。
2. **查找。** 客服 Agent 已知提供者的網域時，可以直接讀目錄。若要比較多個服務，就查詢 Registry。
3. **核對來源。** 依規範提供的簽章資訊核對服務身分，確認候選服務是否來自預期的組織。
4. **連線。** 確認有權使用後，按照目錄列出的 MCP、A2A 或 REST 等協定直接連到目標服務。

## 3. Google Cloud 的 Agent Registry 能代管哪些工作？

如果企業不想自己維運 Registry，可以評估 Google Cloud 在 Gemini Enterprise Agent Platform 提供的 **Agent Registry**。以下是文章列出的功能。

| 功能 | 說明 |
| :--- | :--- |
| **託管式發現（Hosted Discovery）** | 無需自行架設 Registry，由 Google Cloud 管理 |
| **資源治理（Resource Governance）** | 集中管控哪些 Agent 可以被發現、被誰使用 |
| **全球唯一命名空間（Globally Unique Namespace）** | 避免不同組織的 Agent 名稱衝突 |
| **出口政策執行（Egress Policy Enforcement）** | 控制 Agent 可以對外連接哪些資源 |
| **合規支援（Compliance Support）** | 透過密碼學信任清單（Cryptographic Trust Manifests）支援法規要求 |

## 4. 不同平台怎麼配合？

開放規範讓不同平台可以共用一套目錄格式。合規團隊只要維護自己的服務描述，客服和風險分析團隊就能各自用相容的工具查找。每個團隊仍要決定哪些來源可以信任、哪些資料可以送出。

![ARD 產業合作夥伴](/blog/28-google-agentic-resource-discovery/ard-logo-wall.webp)
*參與 ARD 規範開發的 Google 與產業夥伴。*

### ARD、MCP 和 A2A 怎麼分工？

ARD 協助查找服務。找到之後，若要呼叫工具，可以使用 MCP（Model Context Protocol）。若要和另一個 Agent 交換訊息、分派任務，則可以使用 A2A（Agent-to-Agent Protocol）。

```
┌─────────────────────────────────────────────┐
│          應用層：任務執行 / 業務邏輯          │
├─────────────────────────────────────────────┤
│     協議層：MCP（工具呼叫）/ A2A（Agent 通訊）│
├─────────────────────────────────────────────┤
│     發現層：ARD（能力發現 / 身份驗證）        │  ← 本文重點
├─────────────────────────────────────────────┤
│     基礎層：DNS / HTTPS / 網域所有權          │
└─────────────────────────────────────────────┘
```

## 5. 試用時先確認哪些事？

先讀規範的目錄格式、Registry API 和簽章驗證章節，再照 Quickstart 發布第一份 `ai-catalog.json`。規範和參考實作都放在 GitHub 上，遇到不清楚的欄位可以提交 Issue，或透過 Pull Request 提出修改。

以客服案例來說，我會先確認兩件事。合規團隊換了服務網址後，客服 Agent 能不能找到新位置？另一個名稱相近、卻未獲核准的服務出現在搜尋結果時，系統能不能在送出客戶資料前攔下請求？這兩個測試分別檢查了目錄更新和使用權限。

> **原文出處**：
> 本文深度解讀自 Google Developers Blog 官方發布文章：
> - [Announcing the Agentic Resource Discovery specification](https://developers.googleblog.com/announcing-the-agentic-resource-discovery-specification/) (2026/06/17)
> - 作者：Junjie Bu (Senior Staff Software Engineer) 與 Srinivas Krishnan (Distinguished Software Engineer)

## 延伸閱讀

- [MCP：模型與工具之間的標準介面](/blog/34-model-context-protocol-mcp/)補上「找到能力之後如何呼叫」的協定層。
- [AI Agent 完整指南](/blog/64-ai-agent-guide/)提供模型、工具、狀態、評測與治理的全貌。
- 若要比較更開放的跨供應商 Agent 基礎設施，可接著讀 [Cloudflare Open Agentic Internet](/blog/86-cloudflare-open-agentic-internet/)。
