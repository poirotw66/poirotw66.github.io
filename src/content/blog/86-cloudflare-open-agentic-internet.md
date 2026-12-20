---
title: "Cloudflare 發布 Open Agentic Internet 藍圖：可讀、可搜尋、可呼叫、可付費的 Agent Web 架構"
description: "網站如何讓 AI Agent 讀取內容、搜尋資料、呼叫工具並按次付費？從 Cloudflare 的提案看 Markdown for Agents、WebMCP、Web Bot Auth 與 x402 各自負責什麼。"
pubDate: 2026-08-07
updatedDate: 2026-08-07
tldr:
  - "解讀 Cloudflare 針對 AI Agent 新型訪客提出的開放網路架構：Readable、Discoverable、Callable、Payable。"
  - "剖析 WebMCP 讓網站直接暴露 JavaScript 工具鏈，以及 x402 協定打造無摩擦微支付的運作機制。"
audience:
  - "關注 AI Agent 基礎架構、MCP 協定發展與邊緣運算架構的 AI 工程師與產品團隊。"
  - "思考 AI 流量變現、Bot 治理與 Web 轉型的企業技術決策者。"
category: "Cloud & Platform"
tags: ["AI Agent", "MCP", "Platform Engineering", "Enterprise AI", "架構模式"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 4
kind: "article"
showToc: true
image: "/blog/86-cloudflare-open-agentic-internet/title_image.webp"
---

網頁瀏覽器的 `User-Agent` 請求標頭自網際網路誕生以來就一直存在，但直到 AI Agent 爆發的今天，這個詞才真正回歸字面含義：**一個代表人類使用者在網頁上自主執行任務的代理程式（User's Agent）**。

Cloudflare 的流量資料顯示，AI Bot 發出的請求中，有數十億次是在重新抓取內容未變的頁面。網站得重複支付頻寬和運算成本，Agent 也可能花費大量 Token 處理重複內容。

Cloudflare 提出的 **Open Agentic Internet** 藍圖，試著回答一個問題：網站如何讓 Agent 讀取內容、找到資源、使用功能，並按次付費？

> **花花的判斷**
>
> 傳統 Web 以廣告曝光與點擊為主要商業模式，但 Agent 讀取網頁時不看廣告，也不需要渲染 CSS。若網路缺少原生的可呼叫與可付費協定，網站主很可能只能選擇封鎖 AI 流量。Open Agentic Internet 想解決的，正是開放網站如何在 Agent 時代繼續提供服務並獲得回報。

> **花花的工程提醒**
>
> 前端與平台工程團隊應持續關注 WebMCP。過去 Agent 透過 DOM 爬取與 UI 模擬（如 Puppeteer）操作網頁，不只脆弱，也耗費 Token。WebMCP 讓前端透過 `document.modelContext` 註冊以 JSON Schema 描述的工具介面，Agent 因而可以直接呼叫原生 JavaScript 函數，減少 DOM 變動造成的錯誤與上下文負擔。

## 當 Agent 代替使用者造訪網站

例如，使用者請 Agent 查詢一間餐廳的營業時間，Agent 可能只需要讀取一小段文字，無須載入廣告、圖片或整頁樣式。

如果網站直接封鎖 Agent，等於將潛在客戶拒之門外；但如果將 Agent 視為普通爬蟲，網站主將承受高昂的頻寬與 Compute 成本，卻無法透過傳統廣告或訂閱模式獲得補償。

Cloudflare 提出的 Open Agentic Internet 旨在透過開放協定建立生態共識，將網際網路轉型為具備四大特性的 Agent 生態系：

1. **Readable（可讀性）**：讓 Agent 以最低 Token 成本與最乾淨的形式獲取內容。
2. **Discoverable（可發現性）**：讓 Agent 能結構化地搜尋資源並評估網站的可信度與能力。
3. **Callable（可呼叫性）**：讓網站將互動功能直接暴露為結構化 Tool API，不再依賴脆弱的 DOM 解析。
4. **Payable（可付費性）**：提供微支付（Micro-payments）機制，讓內容與 API 的使用能獲得即時補償。

## Open Agentic Internet 的四大技術柱石

### 1. Readable：伺服器與用戶端的文字優化

在傳統網頁中，HTML 標籤、CSS 樣式與追蹤碼佔據了回應體積的大部分。當 AI Agent 讀取這些網頁時，無效資訊會急遽污染 LLM 的 Context Window。

* **Markdown for Agents**：伺服器端可根據 Agent 請求自動回傳結構化的 Markdown 內容，省去解析 HTML 的 Token 開銷。
* **Kitesurf**：Cloudflare 推出專為 Agent 設計的極輕量無頭瀏覽器，可直接運行在 Cloudflare Workers 邊緣節點上，按需啟動並在任務結束後立即銷毀，去除任何人類 UI 的贅餘開銷。

### 2. Discoverable：Agent 搜尋與 AEO 可見度

Agent 的探索不依賴人類點擊關鍵字與瀏覽搜尋結果頁。

* **AI Search**：允許公共網站直接開放讓 Agent 進行結構化檢索的 API 介面。
* **Agent Engine Optimization (AEO)**：類似傳統的 SEO，AEO 用於量測品牌或內容在各大 AI 模型與 Agent 中的可見度與推薦權重。若網站無法被 Agent 結構化索引，在 Agentic Web 中將形同離線。

### 3. Callable：WebMCP 與 Code Mode 工具暴露

如果 Agent 靠截圖或解析 DOM 來尋找「加入購物車」或「預訂餐廳」按鈕，網站只要調整版面或更改 HTML 類別名稱，就可能讓原來的操作失效。

Cloudflare 介紹的 **WebMCP** 提供另一種做法，讓網站透過 JavaScript 在瀏覽器中註冊工具。

```javascript
document.modelContext.registerTool({
  name: "add-todo",
  description: "Add a new item to the user's active todo list",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "The todo item text" }
    },
    required: ["text"]
  },
  async execute({ text }) {
    await addTodoItemToCollection(text);
    return { content: [{ type: "text", text: `Added: "${text}"` }] };
  }
});
```

當 Agent 造訪該網頁時，可以讀取 `document.modelContext` 提供的工具清單，並在使用者目前的 session 授權下執行函數。

此外，**Code Mode** 允許 Agent 撰寫小段程式，批次呼叫 endpoint。相較於逐次用自然語言描述工具呼叫，這種方式可以減少來回傳遞與格式錯誤；實際效率與準確度仍需依任務測試。

### 4. Payable：x402 協定與微支付網關

廣告模式在 Agent Web 中失效，而按月訂閱（Seat-based model）對機器訪客而言過於僵硬。Open Agentic Internet 引入了以 **x402** 為基礎的開放微支付標準。

Agent 攜帶使用者授權的數位錢包（Wallets）與預算上限造訪網站。當讀取付費文章或呼叫高價值 API 時，伺服器可透過 **Monetization Gateway** 發出 HTTP 402 Payment Required 狀態碼，Agent 即時完成微厘等級（Fraction of a cent）的代幣交易並取得訪問權限。

| 維度 | 傳統 Human Web | Open Agentic Internet |
| :--- | :--- | :--- |
| **主要訪客** | 人類（使用瀏覽器點擊 UI） | AI Agent（自動化執行任務） |
| **內容呈現 (Readable)** | HTML / CSS / JS 渲染頁面 | Markdown for Agents / Kitesurf 邊緣擷取 |
| **互動方式 (Callable)** | 表單提交 / 點擊 DOM 按鈕 | WebMCP / Code Mode 原生 Tool 呼叫 |
| **身份認證 (Identity)** | Cookie / OAuth 帳號登入 | Web Bot Auth 簽名 / PACT 匿名無痕憑證 |
| **商業模式 (Payable)** | 蓋版廣告 / 訂閱制 / 人頭授權 | x402 微支付網關 / 按次付費代幣 |

## 身份、信任與安全治理：Web Bot Auth 與 PACT

在開放網路中，如何區分「善意授權的 Agent」與「惡意抓取的 Scraper」是安全治理的核心。Cloudflare 聯合業界標準推動兩大信任機制：

1. **Web Bot Auth**：Bot 可為 HTTP 請求加上數位簽章，讓網站驗證它的身分與所屬機構，降低單靠 `User-Agent` 字串辨識訪客的風險。
2. **PACT (Private Access Control Tokens)**：Cloudflare 與 Mozilla、Google、Microsoft 及 Shopify 合作開發的隱私優先協定。當使用者在某一信任網站登入後，網站可簽發 PACT 憑證，讓 Agent 能夠在保護使用者個人隱私的前提下，向第三方網站證明其合規身份。

## 架構實施與營運建議

對於正在進行 AI 轉型與邊緣架構規劃的團隊，建議採取以下三階段推進：

1. **短中期：開放 Markdown 存取與 AEO 檢測**
   評估重要 API 與文件頁面是否具備簡潔的 Markdown 輸出能力，並透過 AEO 工具檢視品牌在 LLM 索引中的呈現狀況。
2. **中期：試行 WebMCP 前端介面**
   針對高頻互動的 Web 應用（如 SaaS 控制台或電商購物車），嘗試使用 WebMCP 規範將核心表單邏輯封裝為標準 Tool，減少 Agent 抓取的錯誤率。
3. **長期：規劃 x402 微支付與 Bot Auth 整合**
   追蹤 x402 與 Web Bot Auth 的標準演進，逐步將被動的 WAF 阻擋策略升級為「授權付費通行」彈性控制。

## 延伸閱讀與參考資源

* [AI Agent 架構設計指南](/blog/64-ai-agent-guide/)：全面解析 Agentic 系統的控制迴圈與工具調用架構
* [Model Context Protocol (MCP) 技術演進](/blog/34-model-context-protocol-mcp/)：深入了解 MCP 協定的無狀態核心與擴充設計
* [Google Agentic Resource Discovery (ARD) 規範](/blog/28-google-agentic-resource-discovery/)：檢視分散式多 Agent 發現與連線標準
* 原文參考：Cloudflare 官方部落格 [Building an open Agentic Internet](https://blog.cloudflare.com/the-agentic-internet/)
* 支付標準：[x402 Protocol Specification](https://x402.org/)
