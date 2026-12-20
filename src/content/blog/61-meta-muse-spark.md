---
title: "Meta Muse Spark 從初代到 1.2：多模態推理、平行 Agent 和 API 有哪些變化？"
description: "整理 Meta 公開的 Muse Spark 各版本差異，從初代的多模態推理與平行 Agent，到 1.1 開放 API 預覽、1.2 強化程式開發功能。"
pubDate: 2026-07-08
updatedDate: 2026-08-29
tldr:
  - "初代 Muse Spark 支援原生多模態、工具使用與視覺思維鏈，也能讓多個 Agent 同時推理。"
  - "Meta 沒有公開 MCTS、PRM、DPO 或固定 Planner／Actor／Verifier 路由；這些不能寫成已證實實作。"
  - "1.1 加強工具使用和電腦操作能力，並開放 API 公開預覽。1.2 進一步強化程式開發功能，搭配 Muse Code 使用。"
audience:
  - "追蹤前沿模型與 Agent 平台演進的工程師及產品團隊"
  - "需要區分模型公告、vendor benchmark 與工程推論的讀者"
category: "Industry Pulse"
tags: ["AI", "Meta", "多模態", "AI Agent"]
kind: "article"
showToc: true
image: "/blog/61-meta-muse-spark/title_image.webp"
---
Meta 在 2026 年 4 月推出 Muse Spark，這是 Meta Superintelligence Labs 的第一個 Muse 模型。幾個月後，1.1 和 1.2 陸續登場。初代展示的平行推理、後來開放的 API 和 Muse Code 分別在哪一版推出？開發者當時能用哪些功能？

以下依 Meta 的公告整理各版本提供的功能、使用管道與官方評測。至於內部如何安排多個 Agent 分工，Meta 只公開了部分細節。

> **花花的一句話**
>
> 看到「Muse Spark 支援某項功能」時，先確認是哪一版，再看你用的 App 或 API 能不能使用。

## 初代 Muse Spark 公開了什麼

[Meta 的初代公告](https://ai.meta.com/blog/introducing-muse-spark-msl/)將 Muse Spark 描述為原生多模態推理模型，能使用工具、透過視覺思維鏈（visual chain of thought）推理，並協調多個 Agent 分工。公開示例包含視覺定位、互動式標註，以及由多個 Agent 平行推理的 Contemplating mode。

Meta 公布的 Contemplating 模式成績在 Humanity's Last Exam 為 58%，在 FrontierScience Research 為 38%。這兩項分數只反映 Meta 的測試條件。要估計團隊實際能達到的準確率或投資報酬，還得用自己的任務驗證。

Meta 也說明了三個提升模型表現的方向。

1. **預訓練**。調整模型架構、最佳化方法和資料整理流程，希望用同樣的訓練算力取得更好的表現。
2. **強化學習**。隨著訓練步數增加，同時追蹤模型在訓練資料和未參與訓練的測試資料上的成績。
3. **推論時的運算**。對過長的思考時間加以懲罰，控制 token 用量，同時讓多個 Agent 平行推理，增加可用的運算量。

公開內容沒有說 Contemplating mode 使用 MCTS 加 PRM，也沒有揭露固定的 Planner／Actor／Verifier 路由。將這些常見模式套進產品，只能算架構假說，不能寫成 Meta 已證實的實作。

## 健康資料：公開的是資料整理，不是 RLHF 配方

Meta 表示曾與超過 1,000 名醫師合作整理資料，使健康回答更完整、符合事實，並展示營養資訊與運動肌群等互動輸出。公告沒有說這 1,000 人直接參與 RLHF，也沒有公開 DPO、CGM 個人化建議或 3D 肌肉模型的訓練配方。

因此比較準確的結論是：Meta 把健康列為重要應用與資料投資領域，但這不足以證明模型可替代臨床判斷，也不足以重建其 post-training pipeline。

> **花花的工程提醒**
>
> 「與專家合作整理資料」不等於「已公開 RLHF／DPO 流程」；在醫療情境還要另外驗證資料時效、地區適用性、引用、拒答與升級真人的機制。

## 初代、1.1 和 1.2 各開放了哪些功能？

| 版本 | 官方重點 | 存取狀態與判讀 |
| --- | --- | --- |
| 初代 Muse Spark | 多模態、工具使用、視覺思維鏈、平行 Agent | 可在 meta.ai 和 Meta AI App 使用，初期 API 只提供私人預覽 |
| Muse Spark 1.1 | 工具使用、電腦操作、程式開發、百萬 token 上下文、Meta Model API | [2026 年 7 月公告](https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/)宣布開放 API 公開預覽 |
| Muse Spark 1.2 | 程式開發能力與 Muse Code | [Meta 開發者入口](https://developer.meta.com/ai/)主推 1.2 和 Muse Code |

例如，評估 1.2 能否處理團隊的程式開發任務，光看初代的測試成績就不夠。串接前還得重新確認模型 ID、價格、支援地區與預覽條款。

## 對工程團隊的實際意義

評估 Muse Spark 時，我會先測兩件事。

- **平行 Agent 是否真的降低端到端延遲**：要把排程、重複工作與彙整成本一起量測。
- **讀圖和操作電腦時，出了錯能不能重現？** 測試應涵蓋看錯畫面、工具執行失敗、長流程中遺失進度和越權操作。

正式採用前，至少固定模型版本、保存評測資料集、記錄 reasoning 與工具成本，並為高風險動作設人工確認。想建立完整 Agent 評估框架，可先看[AI Agent 實戰指南](/blog/64-ai-agent-guide/)；若要改善 coding agent 的長流程可靠性，可接著讀[長時間 Agent 的 Harness 設計](/blog/10-effective-harnesses-for-long-running-agents/)。

## 主要來源

- [Meta：Introducing Muse Spark](https://ai.meta.com/blog/introducing-muse-spark-msl/)
- [Meta：Introducing Muse Spark 1.1](https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/)
- [Meta AI for developers](https://developer.meta.com/ai/)
