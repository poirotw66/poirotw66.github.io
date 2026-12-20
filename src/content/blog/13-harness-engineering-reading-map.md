---
title: "Harness Engineering 怎麼讀：長任務 Agent 的設定與驗證"
mobileLead: "先找出 Agent 卡住的那一步。缺少指引、看不見錯誤、跨次執行丟失進度，各有不同的閱讀起點。"
description: "用一張閱讀地圖說明長任務 Agent 的 Harness：設定、驗證、交接，以及站上相關筆記要怎麼讀。"
pubDate: 2026-05-29
updatedDate: 2026-10-19
tldr:
  - "換一輪對話就忘了進度，先看交接方法。介面看起來完成卻不能用，先看驗收案例。"
  - "想在專案加入新工具，先用同一批任務測試，再逐項比較效果。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Harness Engineering","Anthropic","Codex","Claude"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 10
image: "/blog/13-harness-engineering-reading-map/title_image.webp"
subtitle: "依照遇到的問題，挑選交接、測試或專案設定的實作案例。"
kind: guide
showToc: true
---
程式寫到一半，下一輪 Agent 卻忘了上次做到哪裡。另一個 Agent 記得所有需求，交出的網頁卻連按鈕都點不動。兩者都沒完成任務，該修的地方卻不一樣。

> **花花的一句話**
>
> 喵～如果換我接手，哪裡能找到上次的進度？我要怎麼知道按鈕修好了？
>
> **花花的工程提醒**
>
> 先把失敗的操作記下來。每改一項設定，就重跑同一套步驟，看看問題還會不會出現。

## Harness 到底指什麼？

可以用 **Agent = Model + Harness** 來理解。模型負責判斷下一步，Harness 提供執行任務的環境，包括工具、記憶、規劃方式、專案規則、測試與交接紀錄。

設計和維護這套環境，就是 **Harness Engineering**。例如，進度常常遺失，就把交接紀錄放進專案。按鈕常壞，就讓 Agent 在瀏覽器裡實際按一次，確認畫面有沒有按預期改變。

## 全系列文章索引（本站）

以下按主題整理八篇系列文章（14–21）和三篇早期案例（09–11）。每篇文末都有原始資料連結。

### 索引與延伸

| 編號 | 文章 | 說明 |
|------|------|------|
| **13** | **本頁** — Harness Engineering 怎麼讀：長任務 Agent 的設定與驗證 | 專區起點（你正在這裡） |
| 09 | [長時間 AI 工程的 Harness 設計](/blog/09-harness-design-long-running-apps/) | 開發與測試如何分工、如何約定驗收條件 |

### 實戰與長任務（OpenAI · Anthropic）

| 編號 | 文章 |
|------|------|
| 11 | [Harness Engineering：讓 Codex 可觀測可交接](/blog/11-harness-engineering/) |
| 10 | [長任務代理的 Harness：跨上下文穩定交付](/blog/10-effective-harnesses-for-long-running-agents/) |
| 17 | [16 個平行 Claude 建 C 編譯器](/blog/17-anthropic-parallel-c-compiler-agents/) |

### 觀念、評析與框架

| 編號 | 文章 |
|------|------|
| 16 | [Mitchell Hashimoto：Harness 起源與六階段](/blog/16-mitchell-hashimoto-harness-origin/) |
| 14 | [Birgitta Böckeler：控制迴路與信任](/blog/14-martin-fowler-harness-engineering-review/) |
| 15 | [LangChain：Agent Harness 解剖](/blog/15-langchain-agent-harness-anatomy/) |
| 18 | [Phil Schmid：2026 與耐久性](/blog/18-phil-schmid-agent-harness-2026/) |
| 19 | [Parallel.ai：什麼是 Agent Harness](/blog/19-parallel-ai-what-is-agent-harness/) |

### 不同團隊怎麼設定工具

| 編號 | 文章 |
|------|------|
| 20 | [Ignorance.ai：Emerging Playbook](/blog/20-ignorance-ai-harness-playbook/) |
| 21 | [HumanLayer：Skill Issue 配置面實戰](/blog/21-humanlayer-skill-issue-harness/) |

## 先選問題，再選 Harness 手段

| 目前遇到的失敗 | 優先閱讀 | 先做的實驗 |
| --- | --- | --- |
| Session 交接時忘記完成條件 | [10 長時間 Agent](/blog/10-effective-harnesses-for-long-running-agents/) | 寫一份交接檔，換個工作階段重跑端到端測試 |
| UI 看似完成，操作時卻壞掉 | [09 長時應用 Harness](/blog/09-harness-design-long-running-apps/) | 列出驗收步驟，交給另一個 Agent 實際操作 |
| Agent 經常找錯 Repo 文件或違反架構 | [11 Codex Harness Engineering](/blog/11-harness-engineering/) | 在 AGENTS.md 標明文件位置，用測試檢查架構規則 |
| 想把 Skill、Hooks 與子代理一口氣都裝上 | [15 LangChain Harness](/blog/15-langchain-agent-harness-anatomy/) → [21 HumanLayer](/blog/21-humanlayer-skill-issue-harness/) | 先測試基本設定，每次加一項功能再重測 |

這些小實驗是我的建議。比較前後結果時，看同一個問題還會不會發生，比數一數多用了幾個 Agent 更有用。

## 想先讀哪個主題？

| 你的情境 | 建議從這裡開始 |
|----------|----------------|
| 第一次聽 Harness，要向同事解釋 | [19 科普](/blog/19-parallel-ai-what-is-agent-harness/) → 回到上方索引 |
| 負責 Codex / Claude Code，要治理 repo | [11 OpenAI](/blog/11-harness-engineering/) → [21 HumanLayer](/blog/21-humanlayer-skill-issue-harness/) |
| 讓程式開發 Agent 跨多輪對話持續工作 | [10 長任務](/blog/10-effective-harnesses-for-long-running-agents/) → [17 並行壓測](/blog/17-anthropic-parallel-c-compiler-agents/) |
| 想知道哪些結果可信、哪些需要人審查 | [16 Hashimoto](/blog/16-mitchell-hashimoto-harness-origin/) → [14 Böckeler](/blog/14-martin-fowler-harness-engineering-review/) |
| 要比較 OpenAI / Stripe / 個人極端實踐 | [20 Playbook](/blog/20-ignorance-ai-harness-playbook/) |
| 想看完整應用程式的開發過程 | 加上 [09 長時應用](/blog/09-harness-design-long-running-apps/) |

## 推薦閱讀路徑（三條）

### 路徑 A · 最快（2–3 篇）

1. 本導覽頁
2. [11](/blog/11-harness-engineering/) 或 [19](/blog/19-parallel-ai-what-is-agent-harness/)
3. 若要立刻改 repo：[21](/blog/21-humanlayer-skill-issue-harness/)

### 路徑 B · 從設計原則讀到工具設定

[16](/blog/16-mitchell-hashimoto-harness-origin/) → [14](/blog/14-martin-fowler-harness-engineering-review/) → [10](/blog/10-effective-harnesses-for-long-running-agents/) + [15](/blog/15-langchain-agent-harness-anatomy/) → [20](/blog/20-ignorance-ai-harness-playbook/) → [21](/blog/21-humanlayer-skill-issue-harness/) → 視需要 [17](/blog/17-anthropic-parallel-c-compiler-agents/)、[18](/blog/18-phil-schmid-agent-harness-2026/)

### 路徑 C · 含長時應用

路徑 B 加上 [09](/blog/09-harness-design-long-running-apps/)

## 與相近概念的分工

| 概念 | 一句話 |
|------|--------|
| Prompt engineering | 單次對話怎麼下指令 |
| Context engineering | 上下文怎麼組、壓縮、注入 |
| **Harness engineering** | 整個執行環境：工具、狀態、驗證、交接、治理 |
| Eval / benchmark | 用同一批任務比較不同設定的表現 |

## 如何使用這份索引

不必按文章編號順讀。先挑一個和你手上專案最像的案例，試過文中的做法後，再回來比較其他方案。

## 參考

- 代表性原始來源：[OpenAI：Harness engineering](/blog/11-harness-engineering/) 所解讀的官方文章、[LangChain：The Anatomy of an Agent Harness](https://blog.langchain.com/the-anatomy-of-an-agent-harness/)、[Anthropic：Building a C compiler with a team of parallel Claudes](https://www.anthropic.com/engineering/building-c-compiler)
- 站內其他主題：[2026 創業新規則與 AI 原生執行](/blog/12-the-founders-playbook/)
- 全站搜尋：[搜尋頁](/search/)（可篩選 Blog、關鍵字 `Harness`）
