---
title: "19 個子流程，誰來決定怎麼回覆 LINE？"
mobileLead: "主流程選任務，子流程產生結果，最後由共用的 Result Adapter 整理訊息。新增一種任務時，不用再寫一遍 LINE 分段邏輯。"
description: "用 LINE 與 n8n 的新聞、查證和文件問答案例，拆開意圖路由、工作執行與訊息交付的責任。"
pubDate: 2026-12-12
decisionNumber: 2
tldr:
  - "路由決定交給誰，子流程負責完成工作。"
  - "回覆格式集中處理，也集中了承擔格式錯誤的風險。"
audience:
  - "需要評估實作取捨的工程師"
category: "AI Engineering"
tags: ["AI Agent","Architecture Patterns","Enterprise AI"]
cluster: "ai-agent"
clusterRole: "case"
clusterOrder: 61
kind: "article"
showToc: true
image: "/projects/agentic-ai-platform/title_image.webp"
imageAlt: "LINE 工作流專案示意"
---

## 一則新聞摘要為什麼要知道 LINE 的限制？

假設讀者貼了一段新聞，請機器人「幫我整理」或「幫我查證」。同一段文字可能交給兩個不同流程，最後卻都要回到同一個聊天室。若兩個流程各自切段，修改一次訊息長度就需要找出兩套邏輯。

在 [LINE 與 n8n 平台](/projects/agentic-ai-platform/) 裡，這個問題擴大到 19 個子流程。把所有分支塞在一張流程圖裡，起步時方便追蹤，新增任務時卻要同時顧及入口、工具與回覆。

## 把會一起變動的規則放在一起

主流程收下訊息，由 Gemini 判斷意圖，再分派工作。子流程各自處理文件檢索、新聞或查證等任務。回來的結果交給 Result Adapter 整理，長文最多拆成五則訊息。這是這套工作流採用的輸出限制。

舉個驗收方式。如果把新聞摘要換成更長的版本，我希望只需要檢查摘要品質與共用分段結果。反過來，調整回覆格式時，查證步驟不應跟著改寫。可以用[工作流示意](/projects/agentic-ai-platform/#case-explorer)對照交接點。

## 格式統一後，還會在哪裡出錯？

共用轉接器讓一個格式錯誤可能影響多個任務。我會準備三種輸入來檢查它：短答案、超過分段上限的長文，以及找不到可用結果的空回覆。尤其是空回覆，不能只看流程顯示成功，必須看使用者最後收到什麼。

19 是可分開維護的子流程數量。要知道路由準不準，還需要一批事先標好預期任務的訊息，逐一比對實際分派結果。
