---
title: "Ignorance.ai 如何看 OpenAI、Stripe 和 OpenClaw 的 Harness 工程實務"
description: "Charlie Guo 比較三個團隊如何分派 Agent 的工作、規範程式架構，並讓工具在檢查失敗時告訴 Agent 該怎麼修。"
pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "每次 Agent 卡住，都值得檢查開發環境少了哪些工具、規則或回饋。把修正方式寫進檢查流程，下次就能少花點時間盯進度。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","架構模式","Codex"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 17
image: "/blog/20-ignorance-ai-harness-playbook/title_image.webp"
showToc: true
---
一個人怎麼同時照看十個寫程式的 Agent？在 Stripe，工程師又怎麼敢把任務丟進 Slack，等 Agent 開了 PR 才回來看？

2026 年 2 月，Charlie Guo 在 Ignorance.ai 比較了 OpenClaw、OpenAI 和 Stripe 的做法。三者能承受的風險差很多，工程師卻都得一邊安排工作，一邊改善 Agent 使用的工具和開發環境。後者就是這個系列談的 **Harness Engineering**。

本文是[閱讀地圖 13](/blog/13-harness-engineering-reading-map/)第二階段的第 9 篇。讀過 [OpenAI 11](/blog/11-harness-engineering/) 和 [Hashimoto 16](/blog/16-mitchell-hashimoto-harness-origin/) 後，可以用這三個案例看看哪些做法也適合自己的團隊。

> **花花的一句話**
>
> 每次都得提醒 Agent 同一件事？讓工具在它犯錯時就提醒它吧，喵！🐾
>
> **花花的工程提醒**
>
> 先請 Agent 寫下計畫，確認改動範圍後再動手。審查時發現反覆出現的問題，就把規則寫進 AGENTS.md 或自動檢查。

原文出處：
**Ignorance.ai（2026）. The Emerging "Harness Engineering" Playbook.**
來源：[Ignorance.ai：The Emerging Harness Engineering Playbook](https://www.ignorance.ai/p/the-emerging-harness-engineering)

## 團隊怎麼分工？

Guo 以前談的是個人怎麼從用 Copilot 補全程式碼，一路走到讓多個 Agent 在背景同時工作。這次他注意到，整個團隊都開始調整分工。據 Greg Brockman 轉述，OpenAI 有些工程師過去只把單元測試交給 Codex，後來連大部分程式、維運和除錯工作也交給了 Agent。

以下是 Guo 引述的數字。各團隊統計的單位和期間不同，適合用來了解工作規模，無法直接比較生產力。

| 案例 | 工作量 | 人怎麼參與 |
|---|---|---|
| Peter Steinberger／OpenClaw | 曾在一個月內提交超過 6,600 次，平常同時跑 5 到 10 個 Agent | 親自決定架構，有些改動不逐行讀完就發布 |
| OpenAI 內部產品 | 起初有 3 位工程師，5 個月內由 Agent 寫出約百萬行程式碼，平均每人每天約 3.5 個 PR | 工程師刻意不手寫程式碼，從頭建立開發與驗證環境 |
| Stripe Minions | 每週合併超過 1,000 個 PR | 工程師在 Slack 指派任務，Agent 寫程式、跑 CI、開 PR，工程師再審查 |

Brockman 建議每隊指定一位 **agents captain**，負責安排 Agent 怎麼參與日常工作。Guo 自己開始用 Codex App 後，也花了更多時間界定範圍、指派工作和審查成果。

這些工作會反過來影響環境設計。比方說，Codex 一再違反模組的依賴規則，工程師就得問，怎麼讓它在送審前自己發現並修正？這正是 [Hashimoto 16](/blog/16-mitchell-hashimoto-harness-origin/) 談的做法。用 [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) 的說法，事前要有指引（guides），事後也要有工具檢查結果（sensors）。

## 三個案例裡反覆出現的四種做法

### 1. 讓工具檢查架構規則

OpenAI 規定每一層可以依賴哪些模組，再讓 Codex 寫出 linter 和結構測試。規則只要寫一次，每次改動都能檢查。例如團隊可以用 ArchUnit 禁止跨層引用。Böckeler 推測，日後團隊選技術時，可能更在意能不能自動檢查這些限制。

Stripe 則預先啟動好開發環境（devbox），讓 Agent 和工程師使用相同的開發設定，同時隔離正式環境和外部網路。Agent 也能透過 MCP 服務 Toolshed 取用超過 400 種內部工具。

### 2. 在錯誤訊息裡說明怎麼修

Brockman 建議列出團隊常用的工具，指定專人透過 CLI 或 MCP 讓 Agent 使用。測試跑得快、元件介面清楚，Agent 才能在每次修改後確認自己有沒有用錯。

Guo 發現，明確指定 Codex 提交前要跑哪些檢查，讓他更有把握接受改動。OpenAI 還把修正方法寫進 linter 的錯誤訊息。Agent 一旦違反架構規則，當場就知道該怎麼改。

### 3. 留下接手工作需要的紀錄

AGENTS.md 可以當作寫給 Agent 的 README，說明怎麼建置、測試，以及常見的陷阱。Claude Code 預設讀的是 `CLAUDE.md`，團隊若混用工具，得留意它們各自讀得到哪些指引。

Hashimoto 在 Ghostty 的每條指引都對應一次實際發生過的錯誤。OpenAI 則把 AGENTS.md 寫成簡短目錄，指向 `docs/` 裡的設計文件、架構圖、執行計畫與品質評級，再讓背景 Agent 開 PR 修訂過時內容。

[10](/blog/10-effective-harnesses-for-long-running-agents/) 介紹的 Anthropic 長任務實驗則像兩位沒見過面的工程師交班。下一輪 Agent 得從進度檔和功能清單看出還有哪些事沒做完。實驗中，用 JSON 記錄測試狀態，比用 Markdown 更不容易被 Agent 誤改。

### 4. 先審計畫，再寫程式

Cloudflare 的 Boris Tane 認為，把規劃和執行分開最有幫助。人可以先決定架構，省下重做的時間和 token。這也是許多程式開發工具提供規劃模式（Plan mode）的原因。

例如 [10](/blog/10-effective-harnesses-for-long-running-agents/) 提到的初始化 Agent 會把一段需求拆成 200 多項功能，逐項列出測試步驟，起初全標成「尚未通過」。後續的 Agent 可以一次挑一項處理，也能看出離全部完成還有多遠。

## 人該在哪些時候介入？

**先決定哪些工作可以放手。** Steinberger 同時照看 5 到 10 個工作階段，Guo 則是 3 到 4 個，兩人都會隨時調整方向。Stripe 有 devbox、Toolshed 和 CI，才有條件讓 Agent 獨立做到送審。團隊可以先挑範圍明確的工作試行，複雜的改動仍由人跟進。若要讓多個 Agent 同時動工，還可以參考 [Carlini 17](/blog/17-anthropic-parallel-c-compiler-agents/) 如何在 16 個容器之間用任務鎖避免重複工作。

**再決定審查時要看什麼。** Brockman 強調，合併後的程式碼仍由人負責。即使 PR 堆積，審查標準也至少要和人寫的程式碼一樣。Steinberger 在 Discord 跟貢獻者討論時，尤其重視架構和擴充性。Guo 建議審查者問自己，這個寫法會不會太取巧？多加一層抽象有什麼好處？半年後別人還改得動嗎？

## 還沒解決的四個問題

1. **能用的程式碼怎麼維護？** OpenAI 已經讓清理程式碼的 Agent 定期找出不一致的寫法，長期效果還有待觀察。
2. **功能真的能用嗎？** Böckeler 指出，架構檢查無法證明功能正確。Anthropic 也發現，Agent 有時沒跑端對端測試就宣告完成。即使用了瀏覽器自動化工具，也可能漏掉原生警示視窗。
3. **舊專案該從哪裡開始？** 在缺少測試的十年老專案裡一次啟用所有規則，可能立刻冒出大量警告。團隊還得決定哪些先修、哪些分階段處理。
4. **誰負責持續改善？** 每次調整文件、檢查或工具，都可能替後續任務省時間，但得有人長期追蹤問題、維護流程。

## 與 Phase 1／Phase 2 系列對照

| 文章 | Playbook 中的位置 |
|------|-------------------|
| [OpenAI 11](/blog/11-harness-engineering/) | 百萬行、AGENTS 當目錄、GC、分層 |
| [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) | 約束解空間、guides/sensors |
| [LangChain 15](/blog/15-langchain-agent-harness-anatomy/) | 元件地圖、Terminal Bench |
| [Hashimoto 16](/blog/16-mitchell-hashimoto-harness-origin/) | Harness 命名、錯誤驅動 AGENTS |
| [Schmid 18](/blog/18-phil-schmid-agent-harness-2026/) | 2026 戰略、build-to-delete |
| [Parallel 19](/blog/19-parallel-ai-what-is-agent-harness/) | 定義與五步迴圈 |
| [HumanLayer 21](/blog/21-humanlayer-skill-issue-harness/) | 設定檢查清單 |

## 團隊可以先改哪裡？

Steinberger 觀察到，喜歡把產品做出來的人往往比較快適應這種分工。對享受解演算法難題的人來說，把寫程式的樂趣交出去，可能更難。

團隊可以從最近幾個退回的 PR 開始。如果同一種錯誤反覆出現，就請負責人更新 AGENTS.md 或讓 linter 提供修正建議。如果問題總是到審查才發現方向錯了，就把跨模組改動的第一次審查提前到規劃階段。

## 系列導讀

- [閱讀地圖 13](/blog/13-harness-engineering-reading-map/)
- [21 HumanLayer Skill Issue](/blog/21-humanlayer-skill-issue-harness/) · [19 Parallel.ai 科普](/blog/19-parallel-ai-what-is-agent-harness/)

原文出處：
**Ignorance.ai（2026）. The Emerging "Harness Engineering" Playbook.**
來源：[Ignorance.ai：The Emerging Harness Engineering Playbook](https://www.ignorance.ai/p/the-emerging-harness-engineering)
