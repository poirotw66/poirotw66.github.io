---
title: "Ask DoorDash 如何記住顧客偏好？看懂結帳轉換率提高 24% 的實驗"
description: "DoorDash 用三種記憶協助選購，透過 MCP 呼叫工具，並把付款確認交給程式。這套購物助理怎麼測試？"
pubDate: 2026-07-14
updatedDate: 2026-08-29
tldr:
  - "DoorDash 報告，啟用記憶功能的七天實驗中，超市購物的結帳轉換率提高了 24%。這是相對增幅，還需要原始轉換率才能算出實際差距。"
audience:
  - "對 AI Engineering、實作方法與技術決策感興趣的工程師及產品團隊。"
  - "想知道產品實際能做什麼、該怎麼用的讀者。"
category: "AI Engineering"
tags: ["AI Agent","MCP","Machine Learning","Platform Engineering","Enterprise AI"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 5
kind: "article"
showToc: true
image: "/blog/51-doordash-ask-assistant-architecture/title_image.webp"
---
點拉麵時，你先說「想吃拉麵」，再補一句「加一顆溏心蛋」。助理得記得你剛才點了什麼，才知道要把蛋加在哪裡。等你說「結帳」，系統還得確認這筆交易是否能執行。

DoorDash 推出的 **Ask DoorDash** 可以幫顧客找餐廳、規劃餐點，目標是在兩分鐘內把商品放進購物車。DoorDash 公布的七天線上實驗顯示，加入記憶功能後，超市購物的**結帳轉換率提高 24%**，平均購物籃規模增加 17%，對話輪數減少 7%。在找餐廳的情境中，開放式查詢的轉換率也提高了 15%。

> **花花的一句話**
>
> 假設原本每 100 人有 25 人結帳，轉換率提高 24% 後就是 31 人。這是示例，DoorDash 的實際起點還得看原始數據。

## 1. 誰負責對話，誰負責改購物車？

![DoorDash Assistant Runtime Architecture](/blog/51-doordash-ask-assistant-architecture/doordash_runtime.webp)

*DoorDash 助理執行架構（來源為 DoorDash Engineering Blog）*

助理的執行環境（Assistant Runtime）接收顧客輸入，把任務交給相應的 Agent，並管理對話狀態。搜尋商品、推薦餐點、修改購物車、結帳和查詢歷史訂單，則透過共用的 Model Context Protocol（MCP）工具處理。

例如，模型可以呼叫 `add_item_to_cart()` 把商品放進購物車。只要工具介面不變，後端團隊就能調整購物車服務，無須跟著改寫系統提示詞。

## 2. 三種記憶各管什麼？

![DoorDash Memory Architecture](/blog/51-doordash-ask-assistant-architecture/doordash_memory.webp)

*記憶的產生、儲存與使用流程（來源為 DoorDash Engineering Blog）*

1. **長期記憶**。系統離線分析過去的消費紀錄，整理出常點的菜系或全素、無麩質等飲食偏好。
2. **對話記憶**。記住這次對話的前文，像是把剛加點的溏心蛋配到那碗拉麵上。
3. **Agent 記憶**。記下顧客主動告知的資訊。例如「我對花生過敏」可以供後續推薦和購物車檢查參考，但這筆紀錄本身無法保證餐點不含過敏原。

收到請求後，系統透過語意向量搜尋，從三種記憶中挑出相關資料，依相關程度排序後再放進提示詞。少帶入無關的紀錄，也就能減少 token 用量。

## 3. 顧客說「結帳」之後

模型先把顧客的話整理成程式能讀懂的結構化指令。接下來由程式套用交易規則、要求確認，再決定能否付款。這樣可以減少模型誤解指令時直接扣款的風險。

系統也會保留購物車與推薦結果的不同版本。如果模型誤改了商品，顧客可以回到前一步。復原購物車和取消已完成的交易是兩件事。

## 4. 每天怎麼測試超過 2,000 次？

DoorDash 讓一個模型扮演有特定飲食偏好和說話習慣的顧客，另一個模型擔任購物助理。兩者在隔離環境中對話多輪，工具則重播事先錄好的 API 回應。如此一來，團隊可以重複測試相同情境，也不會真的下單。

據 DoorDash 報告，平台每天執行超過 2,000 次自動評估，跑完一輪回歸測試的時間從 6 小時縮短到 20 分鐘。在一次模型遷移中，系統延遲降低了 35%，品質分數提高了 8 分。

> **花花的工程提醒**
>
> 餐廳與超市團隊各自開發專用的 Agent，平台團隊則共用一套執行環境、工具、記憶與測試系統。若要評估這種分工在自己的產品上有沒有用，可以分開追蹤回歸測試時間、錯誤操作次數和結帳轉換率。

## 延伸閱讀

- 先用 [AI Agent 完整指南](/blog/64-ai-agent-guide/) 補齊工具、記憶與評測的共同框架。
- 再對照 [Amazon × TapPay 的 Agentic Commerce](/blog/55-amazon-tappay-agentic-commerce/)，比較交易確認與高風險動作的控制邊界。
- 若要把 runtime、權限與觀測做成平台能力，可接著讀 [Bedrock AgentCore 的企業落地](/blog/56-aws-hoyabit-bedrock-agentcore/)。

*參考資料來源：[InfoQ - How DoorDash Built an AI Shopping Assistant That Doesn’t Rely on the LLM Alone](https://www.infoq.com/news/2026/07/doordash-ai-ask-assistant/)*
