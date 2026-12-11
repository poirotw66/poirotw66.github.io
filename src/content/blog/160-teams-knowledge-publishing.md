---
title: "Teams 助理還在引用舊 FAQ，該從哪裡查起？"
mobileLead: "把內容發布交給後台，對話端負責讀取。驗收時沿著編輯版本、發布結果和實際引用逐段比對，才能找出落差。"
description: "從早期 Agentic RAG 到 Teams Agent 與 Backoffice，記錄拆開對話和知識維護的理由、共用核心的代價，以及一個可重做的版本核對實驗。"
pubDate: 2026-12-12
decisionNumber: 4
tldr:
  - "後台處理知識發布與核對，Teams Agent 處理對話。"
  - "拆開程式庫後仍要驗證共用核心的版本和兩端看到的內容。"
audience:
  - "需要評估實作取捨的工程師"
category: "Enterprise AI"
tags: ["Enterprise AI","Governance","Platform Engineering"]
cluster: "ai-platform-governance"
clusterRole: "case"
clusterOrder: 63
kind: "article"
showToc: true
image: "/projects/teams-backoffice/title_image.webp"
imageAlt: "文件進入知識庫後發布與核對的流程示意"
---

## 先保留那個問錯的句子

假設申請方式從寄信改成線上填表。維護者已更新 FAQ，同事在 Teams 問「要寄到哪裡？」仍得到舊信箱。這是虛構的排查情境。第一步我會保留這句舊問法，因為它可能剛好暴露了新文件沒有覆蓋的用詞。

在早期的 [Agentic RAG](/projects/agentic-rag/) 裡，我可以從一次查詢往回看檢索結果。現在還多了一個問題：維護者剛剛改的那一版，有沒有進到對話能讀到的知識裡？

## 同一個服務維護到底，還是拆開？

把管理畫面和對話放在一起，調整一個共用欄位時可以同時修改兩端。但一項後台改動也容易牽動對話服務的驗證與交付。

目前的分工讓 [Teams Agent](/projects/teams-agent/) 接收問題、補問與回答，[Teams Backoffice](/projects/teams-backoffice/) 負責知識入口、營運介面、發布與核對。後台固定使用一個共用核心版本。這使版本差異可以追溯，也表示核心升級時要重新確認相容性。拆出程式庫本身無法證明服務切換已完成。

## 用一個改動，找出三種不同的落差

| 觀察 | 下一個檢查點 |
| --- | --- |
| 編輯器是新版，發布內容是舊版 | 確認發布工作拿到哪一版輸入 |
| 發布內容正確，檢索仍找到舊段落 | 核對讀取端實際取得的來源與版本 |
| 檢索已有新段落，回答仍提到信箱 | 比對送入回答的上下文與對話歷史 |

最後，用全新對話分別問「要寄到哪裡？」和「表單在哪裡？」，再把原本的對話重跑一次。若只有舊對話答錯，就有理由優先查對話脈絡。這份紀錄提供驗收方法，沒有把示例當成已發生的事故或正式環境的測量結果。
