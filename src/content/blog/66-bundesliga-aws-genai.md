---
title: "德甲怎麼用 AWS 做多語文字直播、寫賽後報告？"
description: "從文字直播、賽後報告到歷史影像標記，看看德甲編輯團隊怎麼運用 AWS 的生成式 AI，以及哪些工作仍需人工審核。"
pubDate: 2026-07-21
updatedDate: 2026-07-21
tldr:
  - "德甲聯賽球迷突破 10 億，借助 AWS 技術實現觀賽體驗全球化與現代化。"
  - "「Bundesliga Match Facts」提供深度數據分析，獲 9 成國際球迷認可。"
  - "運用 Amazon Bedrock 等生成式 AI 服務實現賽後報告自動化與智慧元數據標籤。"
  - "「AI Live Ticker」等多語言自動在地化工具，讓全球球迷零時差投入賽事。"
audience:
  - "關注體育科技、數位轉型及生成式 AI 應用的開發者與產業專家"
  - "對足球產業與球迷互動科技感興趣的讀者"
category: "Industry Pulse"
tags: ["Generative AI", "AWS", "Sports Tech", "德甲聯賽", "數位轉型"]
kind: "article"
showToc: true
image: "/blog/66-bundesliga-aws-genai/title_image.webp"
---
終場哨聲一響，編輯就能用整場比賽的文字直播紀錄和統計資料，產出一份賽後報告初稿。記者可以把省下來的時間拿去訪問球員、追查關鍵攻防。

這是德甲聯賽（Bundesliga）和 AWS 合作的項目之一。球迷在手機上讀到的圖文摘要和多語文字直播，也用到了生成式 AI。

**原文出處：** [DFL Deutsche Fußball Liga and Amazon Web Services Expand Partnership](https://press.aboutamazon.com/2024/3/dfl-deutsche-fussball-liga-and-amazon-web-services-expand-partnership-to-further-drive-innovation-across-bundesliga-and-bundesliga-2)（About Amazon）

> **花花的一句話**
>
> 這個案例的重點不是用 AI 增加內容數量，而是把賽事資料、在地化與編輯流程串成可重複運作的內容供應鏈。

## 一、全球逾 10 億球迷怎麼追比賽？

德甲數位部門 DFL Digital 的一位主管回憶，2012 年加入團隊時，能為德甲工作就像圓了兒時的足球夢。他當時就相信，數位服務會改變球迷追比賽的方式。

如今德甲在全球已有超過 10 億球迷。除了看轉播，球迷還能在官方 App 讀取個人化的賽事內容。

## 二、Bundesliga Match Facts：將冰冷數據化為賽事故事

在德甲與 AWS 的合作中，「Bundesliga Match Facts (德甲賽事數據)」是最受球迷歡迎的創新功能之一。

球評和記者可以引用這些統計，解釋場上的關鍵變化。根據合作方公布的資料，**超過九成的國際球迷表示，Bundesliga Match Facts 讓比賽更好看**。

## 三、自動化內容產製：釋放媒體團隊潛力

生成式 AI 對德甲最大的貢獻之一，在於大幅革新了內容製作的流程，讓團隊能在有限的資源下實現大規模的內容創新：

### 1. Bundesliga Stories
透過 Amazon Bedrock 和 Amazon Rekognition 等服務，德甲能將長篇的比賽文章自動轉化為適合行動裝置閱讀的圖文簡報（Slides）。這種現代化的閱讀格式，顯著提升了球迷在應用程式上的停留時間。

### 2. 賽後報告一鍵生成
結合現場的文字直播記錄與比賽統計數據，編輯團隊現在只需一鍵，即可利用生成式 AI 自動產出賽後報告初稿。這項功能大幅節省了手動撰寫的時間，讓記者能將精力集中在更具深度的分析與球員訪談上。

### 3. 智慧元數據生成 (IGM)
德甲聯賽擁有多達數 PB（Petabyte）等級的歷史影像檔案。運用多模態 AI，系統能自動為這些龐大的影像資源建立精準標籤，使其變得易於搜尋與重新利用，為日常的媒體製作與精華剪輯提供了強力的支援。

## 四、AI Live Ticker 與在地化：打破語言與地域界限

為了進一步拉近足球與全球每一位球迷的距離，德甲聯賽積極導入自動化在地化工具，並推出了「AI Live Ticker (AI 即時文字直播)」。

AI Live Ticker 能以多種語言即時更新賽況，也會依照發布平台的讀者調整語氣。編輯團隊因此能在比賽進行中，更快準備好不同語言的版本。

## 五、工程判讀：自動化內容仍需要編輯邊界

生成式 AI 能加快初稿、標籤與多語言版本的產製，但不能取代新聞判斷。正式導入時，團隊仍應保留資料來源追溯、敏感事件升級、品牌語氣校對與人工發布的關卡；尤其在即時賽事與跨語言情境中，錯誤會隨自動化速度一併放大。

對媒體團隊而言，較穩健的做法是先把 AI 放在可驗證、可回退的工作環節，例如摘要初稿、素材標籤與翻譯建議，再逐步擴大到面向讀者的即時內容。

## 六、延伸閱讀

- [AI Agent 完整指南：從架構到生產環境](/blog/64-ai-agent-guide/)
- [企業 RAG 實戰指南：從檢索設計到評估](/blog/65-enterprise-rag-guide/)

## 七、參考資料

- [德甲聯賽結盟 AWS 生成式 AI 締造全球化觀賽體驗 (unwire.hk)](https://unwire.hk/2026/05/17/bundesliga-aws-generative-ai-football-fans/genai-and-cloud/)
- [DFL Deutsche Fußball Liga and Amazon Web Services Expand Partnership (About Amazon)](https://press.aboutamazon.com/2024/3/dfl-deutsche-fussball-liga-and-amazon-web-services-expand-partnership-to-further-drive-innovation-across-bundesliga-and-bundesliga-2)

> **花花的工程提醒**
>
> 對外發布前，請把「是否可自動發布」與「是否可由 AI 生成」拆成兩個決策；具時效、法律或品牌風險的內容，應保留人工審核與完整版本紀錄。
