---
title: "Coding Agent 老是犯同樣的錯？HumanLayer 建議先檢查這五項設定"
description: "從 AGENTS.md 到 Hooks，看看 HumanLayer 怎麼讓 Agent 掌握專案規則、查找資料，並在交付前自己檢查成果。"
pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "把每次都要遵守的規則放進 AGENTS.md，特定任務的指引留到需要時再讀。非過不可的檢查，交給 Hook 執行。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Codex","Claude"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 18
image: "/blog/21-humanlayer-skill-issue-harness/title_image.webp"
showToc: true
---
Agent 沒跑測試就說做完了。你在提示詞裡加上「務必先跑測試」，下次它還是忘了。這時候，能不能讓系統在 Agent 準備結束工作時，自動跑一次測試？

HumanLayer 在接手企業既有專案時，常碰到這類問題。團隊把文章取名為 *Skill Issue*，一語雙關地提醒讀者，Agent 表現如何，也取決於我們怎麼設定它的工作環境（harness）。這和 [Hashimoto 16](/blog/16-mitchell-hashimoto-harness-origin/) 的觀察相近。

```
coding agent = AI model(s) + harness
```

本文是[閱讀地圖 13](/blog/13-harness-engineering-reading-map/)第二階段的最後一篇（第 10 篇）。接著 [Playbook 20](/blog/20-ignorance-ai-harness-playbook/) 談的分工，這裡看看團隊可以動手改哪些設定。

> **花花的一句話**
>
> 如果每次都得追問「測試跑了嗎」，就讓系統在交件前自動檢查吧，喵！🐾
>
> **花花的工程提醒**
>
> 同一個任務用同一個模型重跑，每次只改一項設定，比較成功率和 token 用量，才能知道哪個改動有用。

原文出處：
**HumanLayer. Skill Issue: Harness Engineering for Coding Agents.**
來源：[HumanLayer：Skill Issue: Harness Engineering for Coding Agents](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents)

## 什麼情況值得調整預設設定？

HumanLayer 把 Harness Engineering 視為脈絡工程（Context Engineering）的一部分。以寫程式的 Agent 來說，工程師要決定它看得到哪些專案知識、何時能呼叫工具，以及哪些步驟一定得由程式強制執行。

模型在後訓練時可能就用過原廠工具。例如 GPT-5 Codex 熟悉 `apply_patch` 的操作方式，換到 OpenCode 可能需要相容層。但熟悉的環境未必在每項任務都占優勢。HumanLayer 引用的 [Terminal Bench](/blog/15-langchain-agent-harness-anatomy/) 排名中，Opus 4.6 搭配 Claude Code 時約排第 33，換了環境後約排第 5。這是當時特定評測的結果，無法直接預測你的專案會有多少改善。

可以先依照 [Schmid 18](/blog/18-phil-schmid-agent-harness-2026/) 的建議，只補上現有工具還處理不了的專案規則和檢查。日後預設功能能做到，就移除多餘的設定。

## 1. AGENTS.md 和 CLAUDE.md 該寫什麼？

這類檔案會隨著工作階段載入。HumanLayer 和 Matt Pocock 建議，只留下幾乎每次都用得到的資訊，例如建置與測試指令、禁止事項，以及詳細文件的連結。Agent 自己執行 `ls` 就看得到的目錄清單，可以省略。

ETH Zurich 分析了 138 份指引檔。依 HumanLayer 的解讀，自動生成的指引可能降低表現，還會讓 token 用量增加約 20%。人工撰寫的指引帶來的改善也只有約 4%。這些結果提醒我們，**多寫幾行本身沒有保證**。HumanLayer 自己用的檔案不到 60 行，這是案例，並非每個專案都得遵守的上限。

可以參考 [OpenAI 11](/blog/11-harness-engineering/) 的做法，把根目錄的檔案當索引。像是特定 API 範例、Linear 或 Jira 的操作步驟，移到子目錄或 Skill 裡。再按 [Playbook 20](/blog/20-ignorance-ai-harness-playbook/) 和 [Hashimoto 16](/blog/16-mitchell-hashimoto-harness-origin/) 的建議，用實際發生的錯誤決定下次要補哪條指引。

## 2. MCP 工具要接多少？

每個工具都需要說明。如果一次把所有說明都交給模型，它還沒讀到程式碼，就可能占掉大量上下文空間。Chroma 的研究把模型隨著上下文變長而表現變差的現象稱為 context rot。Anthropic 的 MCP tool search 讓 Agent 先搜尋工具，需要時才載入完整說明。

HumanLayer 則把 Linear 的 MCP 整合換成簡單的命令列工具（CLI），在 CLAUDE.md 放了六個用法範例。這省下工具定義和冗長 API 回應所占的 token。GitHub、Docker 和資料庫若已有好用的 CLI，也可以先試試搭配 `grep` 或 `jq` 篩選結果。

工具來源同樣重要。來路不明的工具說明可能夾帶惡意指令。用 `npx` 或 `uvx` 啟動本機服務時，也要先確認即將執行的是誰提供的程式。

## 3. 用 Skills 分開不同任務的指引

負責付款功能的 Agent，通常用不著同時讀完身分驗證和部署手冊。可以把這三種工作各寫成一份 `SKILL.md`，說明何時該讀哪些範本、文件，或使用哪些命令列工具。這就是 [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) 提到的事前指引，只在需要時載入。

Skill 可以附帶可執行檔，但光靠一份說明檔無法啟動完整的 MCP 整合。公開目錄曾出現惡意 Skill，使用第三方套件前也要檢查它附帶的指令和程式。

## 4. 讓子 Agent 消化大量搜尋結果

HumanLayer 試過替子 Agent 分配「前端工程師」或「後端工程師」的角色，效果有限。比較有效的做法是把費時的搜尋交出去，由子 Agent 讀完中間結果，只回報主 Agent 做決定所需的資訊。

```text
父 Agent（規劃、整合）
    │
    ├─► 子 session：大量 grep、讀檔、中間 tool 輸出
    │
    └─► 父只收：精簡結論 + filepath:line 或 URL（漸進揭露）
```

例如可以讓 Opus 負責規劃，Sonnet 或 Haiku 負責搜尋檔案。工具若沒有內建子 Agent，也可以透過 MCP 開另一個工作階段，但要限制執行時間和委派層數。這裡的目的是減少主 Agent 得讀的資料；[Carlini 17](/blog/17-anthropic-parallel-c-compiler-agents/) 則是在 16 個容器裡分頭開發同一個編譯器。

## 5. 用 Hooks 執行必要檢查

Claude Code 的 Hooks 和 OpenCode 的外掛都能在指定事件發生時執行程式。工具執行前可以攔下危險的 Shell 指令或資料庫遷移操作，執行後可以補充資訊、通知 Slack，或更新預覽環境。

回到開頭的例子。Agent 準備結束時，可以用 Stop hook 執行 Biome 和 `turbo typecheck`。如果通過，就省下幾千行成功紀錄。若檢查失敗，則把錯誤訊息透過標準錯誤輸出（stderr）交給 Agent，並用結束碼告訴系統要繼續處理。[Carlini 17](/blog/17-anthropic-parallel-c-compiler-agents/) 的測試紀錄和 [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) 的回饋機制也有類似的設計。

## 檢查失敗後，Agent 能自己修嗎？

這就是 HumanLayer 所說的 **back-pressure**。檢查沒過，Agent 就得根據回饋繼續修。型別檢查和建置能找出部分程式錯誤，單元與整合測試能確認行為，覆蓋率門檻可以提醒 Agent 補測試。網頁操作則可以用 Playwright 或 agent-browser 做端對端驗證。通過這些檢查後，仍然需要 [Playbook 20](/blog/20-ignorance-ai-harness-playbook/) 提到的人工審查。

這套做法也有限制。每輪都跑五分鐘以上的完整測試，等待成本可能太高。子 Agent 權限切得太細，又可能讓它反覆嘗試無法使用的工具。先從一個常見錯誤開始，試著用 Hook 攔下來。若它只會產生干擾，就移除它。確實有用的設定，再放進專案讓全隊共用，並指定維護人。

## 延伸閱讀

[13 閱讀地圖](/blog/13-harness-engineering-reading-map/)整理了完整系列。第一階段的 [10](/blog/10-effective-harnesses-for-long-running-agents/)、[11](/blog/11-harness-engineering/) 和 [14–16](/blog/14-martin-fowler-harness-engineering-review/) 介紹基礎概念和團隊案例，第二階段的 [17–20](/blog/17-anthropic-parallel-c-compiler-agents/) 則談平行開發、工具選擇，以及不同團隊怎麼管理 Agent。

## 系列導讀

- [閱讀地圖 13](/blog/13-harness-engineering-reading-map/)
- [20 Ignorance Playbook](/blog/20-ignorance-ai-harness-playbook/) · [19 Parallel.ai 科普](/blog/19-parallel-ai-what-is-agent-harness/)

原文出處：
**HumanLayer. Skill Issue: Harness Engineering for Coding Agents.**
來源：[HumanLayer：Skill Issue: Harness Engineering for Coding Agents](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents)
