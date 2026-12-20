---
title: "Phil Schmid：2026 年 Agent Harness 為何比模型排行榜更重要"
description: "第 100 次呼叫工具時，Agent 還記得最初的要求嗎？Phil Schmid 用這個問題說明怎麼評估長任務，以及換模型後哪些步驟可以省下來。"

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "用同一套工具和任務比較模型，找出 Agent 從哪一步開始偏離要求。"
  - "保留失敗紀錄，換模型時重跑測試，確認原本的補救措施是否仍有必要。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","OpenAI","Evaluation"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 15
image: "/blog/18-phil-schmid-agent-harness-2026/title_image.webp"
showToc: true
---
兩個模型在排行榜上只差 **1%**，交給它們一項要花一小時的工作，結果也會這麼接近嗎？

Phil Schmid 在 2026 年 1 月的文章裡提出一個觀察。模型可能一兩次就答對一道難題，卻在第 50 或第 100 次呼叫工具時，忘了最初的限制、漏掉中間結論，甚至又試了一次早已失敗的方法。他把長時間維持工作品質的能力稱為**耐久性（durability）**。

> **花花的一句話**
>
> 喵～第一步走對了，走到第一百步還記得要去哪裡嗎？
>
> **花花的工程提醒**
>
> 除了看最後有沒有完成，也記下第一次違反指令發生在哪一步。下次換模型時，才能比較它有沒有在同一個地方出錯。

## Agent Harness 和框架有什麼不同？

Schmid 把管理長時間任務的工具和執行環境統稱為 Agent Harness。他用電腦的運作方式說明各部分怎麼配合。

### 電腦類比（原文核心比喻）

| 元件 | 類比 | 職責 |
|------|------|------|
| Model | CPU | 原始算力 |
| Context Window | RAM | 有限、易失的工作記憶 |
| **Harness** | **Operating System** | 整理上下文、執行啟動指令、管理工具呼叫 |
| Agent（你的邏輯） | Application | 跑在 OS 上的應用 |

框架（例如 LangChain）提供呼叫工具、串接步驟和執行迴圈的基本元件。Harness 則已替你安排一部分流程，例如怎麼壓縮舊對話、把工作狀態存成檔案，或將獨立任務分給子 Agent。Schmid 舉的例子包括 Claude Code、Claude Agent SDK 和 LangChain DeepAgents。

## 怎麼比較不同模型在長任務上的表現？

AIMO 和 SWE-Bench 等評測已經把模型、工具和執行環境一起納入考量。Schmid 認為，還得進一步追查多輪操作之後發生了什麼。[LangChain 的評測案例](/blog/15-langchain-agent-harness-anatomy/)顯示，換一套 Harness，排名就可能改變。[Carlini 的編譯器實驗](/blog/17-anthropic-parallel-c-compiler-agents/)則示範了怎麼跨近兩千次工作階段持續檢驗成果。

穩定的測試環境有三個用途。

1. **比較模型**。固定工具、任務和限制，只換模型，觀察使用者實際能完成哪些事。
2. **重用測過的流程**。把已經驗證過的工具和設定提供給其他開發者，減少重做的工作。
3. **逐次改善（hill climbing）**。保留執行步驟和評分。改動一項設定後，重跑同一批失敗案例，看看表現是否改善。

## 換了模型，哪些步驟可以拿掉？

Rich Sutton 在〈The Bitter Lesson〉裡指出，長期來看，能善用更多算力的通用方法，往往勝過依賴大量手寫規則的系統。Schmid 列出幾個重新設計 Agent 的例子。

| 案例（原文） | 含義 |
|--------------|------|
| **Manus** | 六個月內 **重構 harness 五次**，移除僵化假設 |
| **LangChain Open Deep Research** | 一年內架構改 **三次** |
| **Vercel** | 砍掉 **80%** agent tools → 步驟更少、token 更少、更快 |

2024 年得靠多段程式串起來的任務，到了 2026 年，模型或許讀完一份完整提示就能處理。這和 [Hashimoto 逐步補充專案規則](/blog/16-mitchell-hashimoto-harness-origin/)並不矛盾。團隊仍然需要記下重要約定，同時讓過時的補救措施容易移除。

## 一次失敗怎麼變成下一輪測試？

Schmid 預期，團隊會把長任務的執行紀錄用在後續訓練。尤其是到了第 100 步才出錯的案例，單看最後一則回答，很難還原當時漏掉了哪項要求。

他的建議是先提供用途單純、結果可靠的工具，讓模型規劃步驟，另外設定權限、重試次數和驗收方式。把這些機制分開實作，未來才方便單獨測試和移除。

## 與本系列其他文的對照

| 文章 | Schmid 18 補上的視角 |
|------|---------------------|
| [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) | 怎麼查出 Agent 從哪一步開始偏離要求 |
| [LangChain 15](/blog/15-langchain-agent-harness-anatomy/) | Harness 元件地圖；Schmid 解釋為何要投資 OS 層 |
| [OpenAI 11](/blog/11-harness-engineering/) | 組織級 harness；Schmid 談評測與產品化 |
| [HumanLayer 21](/blog/21-humanlayer-skill-issue-harness/) | 工具設定如何隨模型版本調整 |

## 團隊可以先試什麼？

挑一項需要呼叫工具 50 次以上的實際工作，記下原始要求、每次操作和最後結果。每季選一項為舊模型加上的補救措施，暫時停用，再重跑同一批任務。確認結果仍然正確，且時間或成本確實降低，再決定是否移除。

## 系列導讀

- [閱讀地圖 13](/blog/13-harness-engineering-reading-map/)
- [17 平行 Agent 編譯器](/blog/17-anthropic-parallel-c-compiler-agents/) · [19 Parallel.ai 科普](/blog/19-parallel-ai-what-is-agent-harness/)

原文出處：
**Phil Schmid（2026）. The importance of Agent Harness in 2026.**
來源：[Phil Schmid：The importance of Agent Harness in 2026](https://www.philschmid.de/agent-harness-2026)
