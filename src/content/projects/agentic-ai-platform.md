---
title: "LINE Chatbot · n8n 工作流平台"
description: "基於 n8n 建構的 LINE Chatbot，以 Google Gemini 分析用戶輸入並智能路由至 19 個子流程，涵蓋 RAG、事實查證、新聞、圖像生成與網頁爬取。"
pubDate: 2025-01-01
updatedDate: 2026-11-16
tldr:
  - "以 n8n 建構的 LINE Chatbot 平台，透過 Gemini 語意路由分派多元 AI 任務"
  - "主流程專注於 Webhook 與意圖分流，19 個子流程各自獨立維護（RAG、查證、新聞、圖像等）"
  - "建立統一 Result Adapter 與長文分段機制，符合 LINE Messaging API 訊息契約"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: flagship
featuredOrder: 1
subtitle: "n8n · Google Gemini · LINE Messaging API · 多代理路由"
metrics:
  - "1 主流程 + 19 子流程"
  - "Google Gemini"
  - "RAG · FACT · 圖像 · 新聞"
impact: "1 個主流程模組化路由至 19 個獨立子流程（RAG、查證、圖像、新聞）"
image: "/projects/agentic-ai-platform/title_image.webp"

---


## Context（情境）

同一個 LINE 帳號，可能上一則收到「這份文件說的服務要怎麼部署？」，下一則就有人要查新聞、畫圖。使用者只要對著同一個聊天室說話，背後的系統卻得先判斷該把訊息交給誰。

## Challenge（痛點）

- 若每種需求各建一個 Bot，維護與體驗分散；若單一流程處理所有類型，邏輯龐大難以擴充。
- 需以 AI 辨識意圖並路由至正確子流程，且回覆需符合 LINE 顯示（長文分段最多 5 則等）。

## Solution（架構＋做法）

主流程先請 **Google Gemini** 判斷使用者想做什麼，再由 n8n 把工作交給對應的子流程。查文件、核對消息、看股價、生成圖片和讀網頁各有自己的處理方式。最後由主流程整理結果，長文最多分成 5 則 LINE 訊息送出。

### 架構概覽

**主流程 [MAIN] LINE CHATBOT**：接收 LINE Webhook → 呼叫 Gemini 分析訊息 → 依內容類型路由至子流程 → 彙整 AI 回應 → 分段發送回 LINE。

**19 個子流程模組** 分為：
- **AI 代理類**：1399 RAG、MCP RAG、RAG Pipeline、ITR、FACT、CB、DR
- **資訊處理類**：NEWS、News Agent Scrape、STOCK
- **圖像處理類**：IMAGE Generator、Food Image、Image Editing、Image Module
- **網頁處理類**：WEB、LINE CHATBOT Crawl
- **工具支援類**：SUBS Module、Database Query Tool、FACT linebot 流程

```text
LINE Webhook → [MAIN] LINE CHATBOT (Gemini 意圖分析) → 路由 dispatch
    ├── RAG (知識庫檢索)
    ├── FACT (事實查證)
    ├── NEWS / STOCK (即時資訊)
    ├── IMAGE (圖像生成與編輯)
    └── WEB / CRAWL (網頁萃取)
    → Result Adapter 正規化 → 長文分段 (≤ 5 則) → LINE Reply API
```

### 代表路徑分析：技術文件查詢 (RAG)

以使用者詢問「這份文件裡的服務要怎麼部署？」為例：
1. **Webhook 接收**：主流程接收 LINE POST 請求並抽取使用者文字與 `replyToken`。
2. **意圖判斷**：Gemini 分析文字語意，判定為 `TECH` / `RAG` 類別，回傳標準化 dispatch payload。
3. **子流程執行**：觸發 `1399 RAG` 子流程，向後端知識庫發送查詢並等待結果。
4. **結果轉接與分段**：透過 `Result Adapter` 將回傳文字格式化為繁體中文、500 字以內摘要，若文字過長自動切分為最多 5 則 LINE 訊息 Bubble，送出回覆。

### 如何處理異常，以及我負責的部分

- **已實作之防護**：
  - 外部 API 呼叫逾時保護與降級文字回覆。
  - LINE Webhook Token 一次性校驗，避免重複處理。
  - 憑證管理：API tokens 全數移出程式碼並以環境變數注入。
- **待正式環境補足項目**：
  - 跨模組分散式 Tracing（目前依賴 n8n 內建 Execution log）。
  - 自動重試指數退避（Exponential Backoff）與熔斷器。
  - 人工客服接手流程（Human-in-the-loop fallback）。
- **我負責的部分**：我設計了 n8n 工作流程，定義如何依使用者意圖分流，將各項功能拆成子流程，並串接 LINE Messaging API。Google Gemini、Jina 等服務則透過第三方 API 使用。

即使把執行紀錄存到獨立的追蹤系統，仍要分開設定讀寫權限、記下誰寫入資料，並決定紀錄保留多久、寫入失敗時怎麼處理。[LLM Agent 執行軌跡竄改研究](/paper-reading/77-llm-agents-can-easily-tamper-with-traces/)用實驗說明了為什麼要限制 Agent 修改紀錄的權限。

用 [Agent 架構指南](/blog/64-ai-agent-guide/) 對照主流程的路由決策與各子流程的工作範圍。

## 工作流示意（可搭配 n8n 課程流程圖）

以下保留 n8n 工作流層級與子流程示意；獨立展示站目前無法公開存取。
### n8n 工作流 Level 1
![n8n 工作流 Level 1](/projects/n8n-course/n8n_lv1.webp)
### n8n 工作流 Level 2 範例 1
![n8n 工作流 Level 2 範例 1](/projects/n8n-course/n8n_lv2_workflow1.webp)
### n8n 工作流 Level 2 範例 2
![n8n 工作流 Level 2 範例 2](/projects/n8n-course/n8n_lv2_workflow2.webp)

## 技術棧與亮點

- **n8n** — 可視化工作流設計與執行
- **Google Gemini** — 訊息分析與回應生成
- **LINE Messaging API** — Webhook 接收與回覆
- **RAG / MCP RAG / FACT** — 知識檢索與事實查證
- **模組化** — 每項功能獨立子流程，易維護與擴充
- **GitHub Pages** — 曾用於流程圖展示；目前請參考本頁保留的圖例。

## Impact（架構成果與限制）

- **分工**：1 個主流程接收並分派訊息，19 個子流程各自處理工作。某項功能出錯時，可以先從對應的子流程查起。
- **回覆格式**：查文件和生圖的輸出不同，Result Adapter 會把它們轉成 LINE 能顯示的訊息。
- **限制**：這個專案示範如何分派任務。目前沒有大量使用者同時發送訊息時的監測數據，也沒有正式營運的 SLA 紀錄。

## Extension（可延伸方向）

- 新增訂單查詢、填寫表單和安排預約等子流程。
- 將主流程意圖分析改為可訓練或可設定的規則，降低對單一模型的依賴。
- 串接內部 API 或 CRM，從對話到業務動作一站完成。

## 相關連結

- **Repository**：原始碼未公開提供
- **展示網站**：目前無法公開存取，請參考本頁圖例。
