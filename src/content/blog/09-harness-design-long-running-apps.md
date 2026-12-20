---
title: "長時間 AI 工程的 Harness 設計：生成、評估與驗證鏈"
description: "以 Anthropic 的長時間應用實驗說明 Planner、Generator、Evaluator、QA Contract、不同模型的 Context Reset 取捨與具體成本。"
pubDate: 2026-03-30
updatedDate: 2026-10-19
tldr:
  - "Anthropic 將規劃、生成與瀏覽器驗證分工，並在實作前建立可驗收的 Sprint Contract；Evaluator 本身仍需校準。"
  - "Opus 4.5 遊戲製作器完整 Harness 約 6 小時、US$200；Opus 4.6 的另一個 DAW 任務為 US$124.70，並非只比較模型的實驗。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Harness Engineering","Evaluation","架構模式"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 6

image: "/blog/09-harness-design-long-running-apps/title_image.webp"
showToc: true
---

你請 AI 寫一款網頁遊戲，介面、API、資料庫都做好了。按下「開始」，角色卻動也不動。怎麼會漏掉這麼明顯的問題？如果驗收只檢查頁面有沒有載入，沒人試過能不能移動角色，這個版本就可能過關。

Anthropic 工程師 Prithvi Rajasekaran 在 2026 年 3 月 24 日發表的 [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps) 一文中，探討了兩個問題。前端設計好不好看，各有偏好，該怎麼評分？開發全端應用程式要花好幾個小時，又該怎麼確認每個功能都能用？作者把規格、測試工具、驗收標準和修改流程組合起來，這整套協助模型完成工作的機制就叫 Harness。

> **花花的一句話**
>
> 寫程式之前先講好：按下哪個鍵，角色該往哪裡走？做完就照著試一次。

## 一、先分清兩種失敗：長 Context 與自我評分

原文辨認兩類問題：

| 問題 | 觀察 | 不能直接歸因於 |
| --- | --- | --- |
| 長 Context 失去連貫 | 任務變長後，模型遺漏步驟或提前宣布完成（context anxiety） | 文件相似度或某個 RAG 解析器失靈 |
| 自我評估偏樂觀 | Agent 產出作品後，容易過度稱讚自己的實作 | 「只要另開一個 LLM 就一定客觀」 |

對早期 **Sonnet 4.5** 的長任務實驗，作者觀察到 compaction（將舊對話就地摘要）仍無法完全解決 Context Anxiety，因此使用 **Context Reset + 結構化 Handoff**：開始新的工作階段，透過檔案恢復必要狀態。

但在後來使用 **Opus 4.5** 的完整應用 Harness 時，作者表示這種焦慮已大幅降低，因此**改以單一連續 session 搭配自動 compaction，不再需要每輪 Context Reset**。這是**不同模型、不同實驗階段的工程取捨**，不是「所有 Agent 都應固定 Reset」的建議。

## 二、主觀美感如何變成可評估的工作？

為了讓評分者說清楚網頁哪裡好、哪裡要改，作者把設計拆成四個面向來看。

| 評估維度 | 要判定的問題 |
| --- | --- |
| Design quality | 排版、字體、色彩與畫面是否形成一致的視覺語言？ |
| Originality | 是否做出針對產品情境的設計，而非照搬常見模板？ |
| Craft | 間距、對比、字級及細節是否具有基本水準？ |
| Functionality | 使用者能否找到功能並完成實際操作？ |

Generator 產生 HTML/CSS/JS；獨立 Evaluator 使用 **Playwright MCP** 打開網頁、操作與截圖，依相同標準評分並寫下具體問題。作者以少量示例校準 Evaluator，避免只用「看起來不錯」給過高分。

該階段通常進行 **5 至 15 次迭代**，完整執行可能長達 **4 小時**。得分通常會改善，但作者也承認，不一定是最後一輪最好，且複雜度常隨迭代上升。**這些是作者觀察，不是經過大規模盲測的通用美學指標。**

## 三、全端開發的三個角色如何約定驗收方式？

早期的全端開發實驗由三個角色分工。

1. **Planner**：把 1～4 句需求擴展為產品規格，但不過早鎖死細節實作。
2. **Generator**：依規格逐個功能建置，使用 Git 保留開發狀態。
3. **Evaluator**：以 Playwright 操作前端、驗證 API 與資料庫狀態，記錄實際的功能缺口。

其中最值得借鏡的是**寫程式之前先談好驗收條件**。Generator 提出 Sprint Contract：要做的功能、使用者動作、預期結果及如何測試；Evaluator 先檢查是否符合產品規格。若不一致，雙方先修正合約，再進入實作。

例如「矩形填滿工具」：

```text
需求：拖曳矩形，所有範圍內的 tile 都應被填滿。
Action：選取填滿工具，從 (2,2) 拖曳到 (4,4)。
Expected：九個 tile 全部更新。
Evidence：Browser replay + canvas state / screenshot。
Failure：只更新拖曳起點與終點，不得標記通過。
```

這是依官方缺陷案例整理的**示意 QA Contract**，不是官方提供的原始 JSON 格式。好的測試不能只有「頁面能打開」，而要檢查使用者真正需要的互動。

## 四、做出能玩的遊戲，要多花多少時間和錢？

原文使用同一個「2D 復古遊戲製作器」提示，對照 Solo 與完整 Harness：

| 方案 | 執行時間 | 報告的模型成本 |
| --- | --- | --- |
| Solo Agent | 約 20 分鐘 | 約 US\$9 |
| 完整 Harness（Opus 4.5） | 約 6 小時 | 約 US\$200 |

作者認為完整 Harness 產出的遊戲更完整，核心遊玩功能也能執行，而 Solo 的實作在互動測試時失敗。但這是**特定任務的案例比較**，不代表「多代理一定更好」，也無法據此算出每多花一美元能改善多少品質。

最初，負責驗收的 Evaluator 也會漏測，甚至替錯誤找理由。團隊得回頭檢查它實際測了什麼、怎麼判斷，再反覆調整評分方式，才能讓它抓到問題。

## 五、模型改善後，該把 Harness 簡化嗎？

作者在 Opus 4.6 階段移除 Sprint 結構，保留 Planner 與 Evaluator，並把 QA 調整為較集中、必要時再返工的流程。以在瀏覽器中執行的數位音訊工作站（DAW）為例：

| 階段 | 報告時間 | 模型成本 |
| --- | --- | --- |
| Planner | 4.7 分鐘 | US\$0.46 |
| Build 1 → QA 1 | 2 小時 7 分＋8.8 分 | US\$71.08＋3.24 |
| Build 2 → QA 2 | 1 小時 2 分＋6.8 分 | US\$36.89＋3.09 |
| Build 3 → QA 3 | 10.9 分＋9.6 分 | US\$5.88＋4.06 |
| **總計** | **3 小時 50 分** | **US\$124.70** |

這不是 Opus 4.5 與 4.6 的嚴格控制變因實驗，因為**任務、Harness 設計與模型都改變了**，不能把 200 → 124.70 當成單純換模型省下的百分比。

DAW 的 QA 還是抓到了核心問題：時間軸上的音訊片段無法拖動、錄音按鈕沒有真的擷取麥克風、某些效果器只是數值欄位。更精簡的 Harness 仍可能需要專門的外部驗證。

## 六、團隊可以怎麼試？

先從這幾步開始：

```text
User requirement
  → Planner: 產出可審查的功能與非功能需求
  → QA Contract: 先定義 Done、反例與測試證據
  → Generator: 小步實作、保存版本
  → Independent evaluator: 操作 UI/API、執行測試
  → Gate: 不符合 → 提交缺陷；符合 → PR / 人工審核
  → Trace: 記錄時間、token、工具、失敗原因與返工
```

可以先挑**同一批 5～10 個具有代表性、可重現的任務**，對照單 Agent 與 Full Harness 的完成率、缺陷數、驗證覆蓋、成本、P95 及人工覆核時間。對金流、權限、正式資料庫等有副作用的操作，Evaluator 仍須在隔離環境與最小權限下運行。

回到開頭的遊戲。用哪一套流程開發，都得有人實際按鍵，確認角色會動。每次換模型時，重跑同一批測試，看看哪些步驟仍能抓到錯誤，哪些已經可以省下來。

## 原始來源與延伸閱讀

- [Anthropic：Harness design for long-running application development（2026-03-24）](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- [Anthropic：Effective harnesses for long-running agents](/blog/10-effective-harnesses-for-long-running-agents/)：跨 Context 的交接協定。
- [OpenAI Harness Engineering](/blog/11-harness-engineering/)：Repository 知識、可觀測性與執行規則。
- [Harness Engineering 閱讀地圖](/blog/13-harness-engineering-reading-map/)：從角色選擇閱讀順序。
