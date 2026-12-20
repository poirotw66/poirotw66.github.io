---
title: "Portfolio Opening Bell Agent（開盤投資組合助理）"
description: "把持股、即時行情和新聞放在一起看。選一檔股票查看走勢和損益，或在開盤前產生整份投資組合的摘要。"
pubDate: 2026-03-13
updatedDate: 2026-10-23
tldr:
  - "輸入持股數量和平均買入價，系統會依照最新報價計算損益。"
  - "Yahoo Finance · Gemini · SerpAPI · Vite + React · Express"
  - "將投資人實際持股、即時行情與新聞脈絡整合成結構化開盤報告與決策儀表盤，協助在開盤前快速掌握風險與機會。"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: aigc
subtitle: "Yahoo Finance · Gemini · SerpAPI · Vite + React · Express"
repoUrl: "https://github.com/poirotw66/Portfolio-Opening-Bell-Agent"
metrics:
  - "即時行情 + 技術指標 + 新聞整合"
  - "單股決策儀表盤"
  - "投資組合開盤報告與帳務總覽"
impact: "將投資人實際持股、即時行情與新聞脈絡整合成結構化開盤報告與決策儀表盤，協助在開盤前快速掌握風險與機會。"
image: "/projects/protfolio-agnet/screenshot-profile.webp"
---


## 概述

**線上 Demo**：[`portfolio-opening-bell-agent.onrender.com`](https://portfolio-opening-bell-agent.onrender.com/)

- **分析中心**：輸入投資組合或單一標的，一鍵產生開盤報告或單股決策儀表盤。
- **持股損益**：根據持股數量、平均買入價和市價計算損益與報酬率，並將這些資料納入分析。
- **決策儀表盤（單股）**：趨勢狀態、均線與乖離、買／賣／觀望建議、風險點、支撐壓力、成交量等，以結構化卡片與圖表呈現。
- **投資組合開盤報告**：針對多檔持股的 AI 開盤摘要，含新聞與市場脈動。
- **即時行情庫存**：以您儲存的投資組合為基礎，顯示各標的即時價、漲跌、與均價比較。
- **帳務總覽**：投資組合總成本、總市值、損益與報酬率，並以圓餅圖呈現部位占比。
- **歷史報告**：儲存單股／組合報告，支援檢視、下載 PDF、匯出 ZIP。
- **個人設定**：維護投資組合（代號、股數、均價）、投資策略（成長／價值／平衡）；系統設定可自訂 Gemini API Key。

## 介面預覽

以下以實際畫面與 PDF 範例對應各功能區塊，方便快速理解整體流程。

### 分析中心

分析中心首頁提供投資組合總覽與分析入口，並以圖卡呈現各種分析模式。

![股票配置視圖](/projects/protfolio-agnet/screenshot-profile.webp)

投資組合單檔報告與單股指南
<img src="/projects/protfolio-agnet/screenshot-analysis-home.webp" alt="分析中心首頁" style="max-width: 720px; width: 50%; height: auto; display: block; margin: 0 auto;" width="408" height="824" loading="lazy" decoding="async" />

### 單股決策儀表盤

單股決策儀表盤聚焦單一標的，整合技術指標、新聞與部位資訊，輸出結構化建議。

![單股決策儀表盤](/projects/protfolio-agnet/screenshot-decision-dashboard.webp)

[查看完整單股決策儀表板 PDF 範例（Apple）](https://github.com/poirotw66/Portfolio-Opening-Bell-Agent/blob/main/example/20260313_single-stock_Apple.pdf)

### 投資組合開盤報告

投資組合開盤報告集中呈現多檔持股的當日風險與機會，搭配市場脈動與新聞摘要。

![投資組合開盤報告](/projects/protfolio-agnet/screenshot-portfolio-report.webp)

[查看完整投資組合開盤報告 PDF 範例](https://github.com/poirotw66/Portfolio-Opening-Bell-Agent/blob/main/example/20260313_portfolio.md)

### 即時行情與帳務

即時行情與帳務區塊結合看盤與帳務資訊，包含個股損益、報酬率與部位占比。

即時行情
![即時行情庫存](/projects/protfolio-agnet/screenshot-market-grid.webp)

帳務總覽
![帳務總覽與部位占比](/projects/protfolio-agnet/screenshot-portfolio-summary.webp)

## 本地執行（Run Locally）

**環境需求：** Node.js

1. 安裝依賴：

   ```bash
   npm install
   ```

2. 建立 `.env.local` 並設定：

   ```bash
   VITE_GEMINI_API_KEY=<your_gemini_api_key>
   ```

3. 啟動開發伺服器：

   ```bash
   npm run dev
   ```

亦可於應用內「系統設定」中填入自訂 Gemini API Key，無需寫入 `.env.local`。

## 技術架構與資料流

### 資料來源與 API 整合

- **行情與技術指標（股票現狀）**  
  後端使用 **Yahoo Finance（yahoo-finance2）** 取得即時與歷史資料，供 AI 分析「股票現狀」：
  - **即時報價**：`quote(ticker)` — 現價、漲跌、漲跌幅、成交量、市值。
  - **歷史 K 線**：近 60 日日線，用於計算 **SMA20**、**RSI(14)**、**近一個月報酬率**，並產出價格走勢圖資料。
  - **大盤情境**：`/api/market-context` 取得 NASDAQ (^IXIC)、S&P 500 (^GSPC) 指數漲跌幅，作為市場氛圍脈絡。

- **最新消息**  
  新聞有兩個來源。系統會依照是否設定 SerpAPI 金鑰選用其中一個，再交給 Gemini 摘要。
  - **SERP API（SerpAPI）**：若在系統設定中填入 Serp API Key，後端會以 Google 新聞搜尋（`engine=google&tbm=nws`）取得各標的最新相關新聞（每標的最多 3 筆），再連同行情一併送入 Gemini 做摘要與風險提示。
  - **Yahoo Finance 新聞**：未設定 Serp API Key 時，改以 `yahooFinance.search(ticker, { newsCount: 3 })` 取得該標的新聞，同樣彙整後交給 Gemini。

- **AI 分析（Gemini）**  
  - **單股決策儀表盤**：提示詞包含即時報價、SMA20、RSI、近月績效、新聞和大盤走勢，也可以加入個人持股。系統指令列出進場條件、趨勢、籌碼和買點的判斷規則，要求模型使用繁體中文，避免臆測或重複。系統用 `responseSchema` 指定 JSON 欄位，方便前端顯示趨勢、買賣建議、風險和支撐壓力位。
  - **投資組合開盤報告**：對多檔持股並行拉取行情與新聞，再呼叫 Gemini 產出開盤摘要與建議。
  - API Key 可來自 `VITE_GEMINI_API_KEY` 或應用內「系統設定」的自訂 Key；模型可選（例如 `gemini-3-flash-preview`）。

### 後端與前端分工

- **後端（Express）**：`/api/market-data`（行情 + 技術指標）、`/api/news`（SerpAPI 或 Yahoo 新聞）、`/api/market-context`（大盤）；集中處理 Yahoo 與 SerpAPI 呼叫，前端僅傳 tickers 與可選的 `serpApiKey`。
- **前端**：Vite + React，依序或並行呼叫上述 API，再將結果與使用者部位一併送入 Gemini 服務（例如 `geminiService.ts`），並負責儀表盤與報告的展示、儲存與 PDF 匯出。

## 延伸閱讀

- [綜合物業管理系統](/projects/property-management-system/)：比較不同業務資料的儀表板、歷史紀錄與狀態保存方式。

比較 [LINE Chatbot 的任務路由](/projects/agentic-ai-platform/)，看看另一個系統如何分派新聞與查詢工作。
