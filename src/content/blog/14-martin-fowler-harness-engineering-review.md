---
title: "Harness Engineering 解釋：Birgitta Böckeler 的 AI 寫碼工作流"
description: "Agent 一再犯同樣的錯，該補文件還是加測試？用 Birgitta Böckeler 的分類，找出團隊在哪一步缺少指引或檢查。"

pubDate: 2026-05-29
updatedDate: 2026-12-12
reviewedDate: 2026-12-12
tldr:
  - "指引讓 Agent 動手前知道規則，檢查工具則在修改後指出哪裡不符合要求。"
  - "Agent 寫的測試即使全部通過，也可能和程式碼一起誤解需求。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","架構模式","Anthropic"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 11
image: "/blog/14-martin-fowler-harness-engineering-review/title_image.webp"
showToc: true
---
假設團隊規定介面層不能直接查資料庫，Agent 卻一再寫出這種程式碼。該把規則寫進 `AGENTS.md`，還是加一項架構測試？

Birgitta Böckeler 在 2026 年 4 月的 [Harness Engineering](https://martinfowler.com/articles/harness-engineering.html) 裡把這兩種做法分開看。前者在動手前給指引（guide），後者在改完後檢查結果（sensor）。團隊能自行加上的程式、設定和執行規則，就是她討論的 **outer harness**。產品內建的系統提示詞、檢索和任務分派機制則不在這篇文章的討論範圍內。

> **花花的一句話**
>
> 喵～寫清楚哪條路不能走，也要告訴我走錯時該往哪裡繞呀！
>
> **花花的工程提醒**
>
> 試著讓測試失敗一次。光看錯誤訊息，Agent 能找到違規的位置和正確的寫法嗎？

## 為什麼指引和檢查都需要？

即使收到同一個要求，模型每次產生的程式也可能不同。它也未必知道團隊為什麼把資料存取集中在特定模組。外層的控制機制有兩個目的：提高一次做對的機率，以及讓 Agent 在送審前就有機會修正錯誤。

如果只有檢查，Agent 可能每次都要等測試失敗，才發現介面層不能直接查資料庫。如果只有文件，違規時又可能沒人發現。

兩者搭配時，連錯誤訊息都可以是下一步的指引。例如：「這個畫面直接查詢了資料庫。請改用專案的訂單服務，範例見訂單查詢頁。」這就是 Böckeler 所說的正向提示詞注入。

### 原文中的對照範例

| 方向 | 計算／推論 | 實作範例 |
|------|------------|----------|
| 編碼慣例 | 前饋 · 推論 | AGENTS.md、Skills |
| 新專案啟動 | 前饋 · 兩者 | Skill 說明 + bootstrap script |
| 程式碼修改 | 前饋 · 計算 | OpenRewrite 等 code mod 工具 |
| 模組邊界 | 回饋 · 計算 | pre-commit / hook 跑 ArchUnit |
| 審查方式 | 回饋 · 推論 | 「如何 review」類 Skill |

## 核心框架二：Computational 與 Inferential

| 執行類型 | 特性 | 典型工具 |
|----------|------|----------|
| **Computational** | 決定性、快、CPU | 測試、linter、型別檢查、結構分析 |
| **Inferential** | 語意、慢、貴、非決定 | AI code review、LLM-as-judge |

- **前饋**可混搭：Skill 寫慣例（推論）+ 一鍵 bootstrap（計算）。
- **回饋**上：計算式適合**每次變更**都跑；推論式適合任務清楚、且你願意接受機率性結果時補語意判斷。

Böckeler 引用 **Ashby 必要多樣性定律**的直覺：控制器的複雜度必須匹配被控系統；對 Agent 而言，意味著不能只用一種感測器打天下。

## 同一個錯誤反覆出現時，先改哪裡？

先看 Agent 動手前有沒有拿到正確指引，再看出錯後能不能及時察覺。這就是 Böckeler 所說的 steering loop。工程師也可以請 Agent 協助補強這兩處，例如從現有程式碼整理操作範例，或把模組引用規則寫成結構測試。

## 應該在哪個時間點檢查？

- **提交前**：先跑速度快的 linter、基本測試，必要時請 Agent 快速審查。
- **整合後**：再執行耗時的突變測試，或需要通盤了解整個專案的程式碼審查。
- **定期檢查**：找出沒人再用的程式碼、測試沒涵蓋的部分，以及相依套件的漏洞。
- **正式環境**：留意服務是否達到 SLO、日誌有沒有異常，也可請模型抽查回覆品質。

若每個 PR 都得等所有模型審查完成，時間和費用很快就會累積。先按出錯的影響決定哪些檢查非得在合併前通過，哪些可以排到稍後。

## 三種檢查目標

### 1. 程式碼容易維護嗎？

這類檢查最成熟。Böckeler 比較了傳統工具和模型各能發現哪些問題。

| 失敗模式 | Computational 感測器 | Inferential 感測器 | 備註 |
|----------|---------------------|-------------------|------|
| 重複碼、高複雜度、缺測試、架構漂移、風格違規 | 可靠捕捉 | — | 便宜、成熟 |
| 語意重複、冗餘測試、暴力修補、過度工程 | 部分 | 可部分、貴且不穩 | 不適合每次 commit 都跑 |
| 誤診問題、過度功能、誤解需求 | — | 偶爾 | **若人類沒定義清楚要什麼，無法保證正確性** |

最後一列最容易被忽略。如果團隊自己也不確定使用者需要什麼，測試再多也答不了這個問題。

### 2. 架構能否滿足實際需求？

演化式架構裡的適應度函數（fitness functions）可以用來檢查系統有沒有持續達到要求。例如，先在 Skill 寫清楚效能目標和日誌規範，改完後再跑效能測試，並檢查日誌是否足以追查錯誤。

### 3. 實際行為符合需求嗎？

假設需求是「訪客可以看訂單，但不能更改」，Agent 卻把它理解成「訪客可以編輯」。如果它照這個理解寫程式和測試，測試全部通過也可能代表功能做錯了。

Böckeler 提到 Thoughtworks 試過由人先確認測試資料和預期結果（approved fixtures）。這對某些專案有效，但未必適合所有領域。也可以對照 [OpenAI 的專案規則](/blog/11-harness-engineering/)和 [Anthropic 的功能清單與瀏覽器測試](/blog/10-effective-harnesses-for-long-running-agents/)，看看哪些驗收條件仍需要人判斷。

## 為什麼舊專案比較難加上檢查？

新專案一開始就可以挑選方便驗證的工具。強型別語言有型別檢查器，模組分工清楚就能用 ArchUnit 檢查相依關係，Spring 等框架則能替 Agent 處理一部分實作細節。

舊專案可能連模組之間該怎麼分工都還沒釐清。即使從共用範本開始，日後範本更新，已經建立的服務也未必會跟著更新。若指引要靠模型解讀，同一條指令每次執行的結果還可能不同，回歸測試就更難做。

## 哪些決定還得靠人？

工程師看到一個 300 行的函式，可能會想起以前除錯花了多久，也知道團隊願意為哪個期限暫時接受這筆技術債。Agent 光讀程式碼，很難知道某個寫法是多年習慣，還是改了就會破壞相容性的約定。把共通規則寫下來，人才有時間處理這些取捨。

## 其他團隊怎麼做？

- **OpenAI** 用自訂 linter 和結構測試檢查分層規則，再定期清理偏離規範的程式碼。
- **Stripe Minions** 在推送前挑選相關的檢查工具執行，讓 Agent 能早點修正問題。
- **Thoughtworks** 把 Agent 和自訂 linter 搭配使用，檢查 API 品質。

## 與 OpenAI、LangChain 如何並讀

| 維度 | OpenAI 11 | Böckeler 14 | LangChain 15 |
|------|-----------|-----------|--------------|
| 問句 | 百萬行 agentic repo 怎麼治理？ | 如何設計信任與控制？ | Harness 由哪些 primitive 組成？ |
| 關鍵詞 | AGENTS.md、分層、GC、merge 文化 | guides、sensors、regulation 類型 | 檔案、bash、沙箱、compaction |
| 仍待解決的問題 | 人類注意力 | behaviour harness、harness 品質度量 | 行為驗證仍靠測試堆疊 |

## 仍待釐清的問題（研究與工具機會）

Böckeler 刻意留開放問題，供團隊與工具商對齊：

1. Harness 變大後，guides 與 sensors **如何保持一致、避免互相矛盾**？
2. 感測器**從不觸發**——代表品質好，還是偵測不足？
3. Agent 在指令與回饋衝突時如何做**權衡**？
4. 能否像 coverage / mutation 一樣，評估 **harness 本身的覆蓋與品質**？
5. 前饋與回饋散落在 IDE、pre-commit、CI、執行時——是否需要**統一配置與推理**的平台？

## 啟示與建議：團隊可用的盤點步驟

若你本週只能做一件事，建議做 **Harness 盤點表**（不必一次做完）：

1. 列出最近 10 次 Agent **重複犯的同類錯誤** → 每項對應要加 guide 還是 sensor。
2. 標記每個控制是 **computational** 還是 **inferential** → 推論類禁止預設「每 commit 必跑」。
3. 把感測器畫在**時間軸**上：pre-commit、CI、夜間、生產監控。
4. 單獨開一欄 **behaviour**：目前「完成定義」與「驗證」是什麼？是否過度依賴 AI 自寫測試？
5. 每季回顧：除了修改提示詞，我們還改善了哪些指引和檢查？

回到開頭的例子。要知道調整有沒有效，先讓 Agent 再做一次同類功能，檢查它能否直接選對模組。再刻意放進一行違規的查詢，確認測試確實會失敗。這兩次檢查分別驗證了指引和感測器。

## 系列導讀

- [Harness Engineering 閱讀地圖](/blog/13-harness-engineering-reading-map/)
- [LangChain Harness 解剖](/blog/15-langchain-agent-harness-anatomy/) · [Hashimoto 六階段](/blog/16-mitchell-hashimoto-harness-origin/)

原文出處：
**Birgitta Böckeler（2026）. Harness engineering for coding agent users.**
網址：[martinfowler.com](https://martinfowler.com/articles/harness-engineering.html)
