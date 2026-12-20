---
title: "LangChain 拆解 Agent Harness：模型怎麼讀檔、執行程式和檢查結果？"
description: "從一個修復程式錯誤的任務，看 Agent 為何需要檔案系統、Bash、沙箱、記憶和測試，也比較不同 Harness 對評測成績的影響。"

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "先列出 Agent 要完成哪些動作，再決定要提供什麼工具、權限和回饋。"
  - "同一個模型搭配不同 Harness，評測成績也會變。選工具時要一起測。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Multi-Agent","LangChain"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 12
image: "/blog/15-langchain-agent-harness-anatomy/title_image.webp"
showToc: true
---
請模型「修好登入頁的錯誤」。它或許能寫出一段修正程式，但要真的改好，還得找到檔案、重現問題、執行測試，最後開啟瀏覽器試一次。誰來提供這些能力？

LangChain 的 Vivek Trivedy 用 **Agent = Model + Harness** 來解釋。依他的定義，模型以外的程式、設定和執行邏輯都算 Harness。這比 [Birgitta Böckeler 討論的外層控制](/blog/14-martin-fowler-harness-engineering-review/)範圍更廣，也涵蓋 [OpenAI 的專案管理方式](/blog/11-harness-engineering/)。如果第一次接觸這個主題，可以先看 [系列導覽](/blog/13-harness-engineering-reading-map/)。

> **花花的一句話**
>
> 喵～你叫我修門，總得先給我鑰匙，修好還要讓我試著開一次吧？
>
> **花花的工程提醒**
>
> 先列出任務需要哪些動作。每個動作都要有工具能執行、有權限限制，還得讓 Agent 看得到結果。

## Harness 包含哪些東西？

聊天介面就是簡單的例子。每當你再問一個問題，程式把之前的訊息一起送給模型，它才知道你上一句在問什麼。程式開發 Agent 還需要更多配合。

| 想讓 Agent 做的事 | Harness 要提供什麼 |
| --- | --- |
| 記得上次改了什麼 | 對話紀錄、進度檔、Git 歷史 |
| 修改程式並執行測試 | 檔案工具、Bash 和可執行程式的環境 |
| 查詢新版 API | 網頁搜尋或能查文件的 MCP 工具 |
| 把工作交給另一個 Agent | 任務分派、模型選擇和交接規則 |

系統提示詞、Skills、工具說明，以及負責壓縮對話、接續任務或執行檢查的 hooks 和中介軟體，也都在這個範圍內。

## 檔案和 Git：下一輪怎麼接手？

修登入頁時，Agent 先讀規格、找程式碼。測試報告太長，可以把全文存成檔案，只把失敗的部分留在對話裡。換個工作階段，或另一個人接手時，大家都能讀到同一份報告。

Git 另外記錄每次修改。發現問題時，可以查是哪一版改壞的、比較前後差異，必要時回復到先前版本。

## Bash：遇到沒有現成工具的工作怎麼辦？

假設要從一萬行日誌裡找出登入失敗的請求。只要環境允許，模型就能寫一段腳本、用 Bash 執行，讀完結果再決定下一步。這種交替判斷和行動的做法稱為 ReAct。瀏覽器和資料庫仍可配專用工具。

按 [Böckeler 的分類](/blog/14-martin-fowler-harness-engineering-review/)，如果腳本或測試工具能明確判定是否出錯，並把結果交回 Agent，就能充當感測器。

## 沙箱：程式在哪裡跑？

正式操作前，先決定允許哪些指令、能不能連網，以及在哪裡安裝相依套件。沙箱可以按需建立，工作結束後再移除。若測試要用 Node 或 Playwright，就得預先準備好，或提供受控的安裝方式。

接著讓 Agent 啟動應用程式、執行測試、讀日誌和截圖，再依結果修正。[Anthropic 的長任務實驗](/blog/10-effective-harnesses-for-long-running-agents/)也採用類似做法，先確認開發伺服器能跑，再用 Puppeteer MCP 操作瀏覽器。

## 記憶與搜尋：怎麼取得訓練後的新資訊？

專案慣例可以寫進 `AGENTS.md`，下次啟動時再讀取。遇到新版 API，則能用網頁搜尋或 Context7 等 MCP 工具查文件。[OpenAI 的案例](/blog/11-harness-engineering/)把團隊知識放進專案，讓 Agent 隨時能查到，無須重新訓練模型。

## 對話越長，越容易漏掉重要資訊

上下文裡塞滿舊訊息和工具輸出後，模型可能漏看重要條件。這種現象常稱為 **Context Rot**。可以從三個地方減少干擾。

| 做法 | 如何處理 |
| --- | --- |
| 壓縮（Compaction） | 接近上下文上限時，把舊對話整理成摘要。 |
| 工具輸出另存檔案 | 對話只保留開頭與結尾，需要細節時再讀全文。 |
| 按需載入 Skills | 先提供簡短說明，選定要用的工具後再讀完整操作方式。 |

## 任務還沒完成，Agent 卻要停下來怎麼辦？

長任務可能累積數百萬個 token 的中間結果。如果模型沒把目標拆清楚，下一輪很容易看到半成品就以為工作結束。原文介紹了幾種能搭配使用的做法。

1. **檔案與 Git**。保存工作計畫、修改紀錄和測試結果。
2. **Ralph Loop**。模型準備結束時，由 hook 檢查是否達到完成條件。若還沒完成，就在新的上下文載入原始目標，從檔案恢復進度，再接著做。
3. **規劃與驗證**。把工作拆成小步驟，每做完一步就跑測試，把錯誤交回模型，或請模型檢查結果。

[Anthropic 的交接方式](/blog/10-effective-harnesses-for-long-running-agents/)也把功能清單和驗收標準存成檔案。如此一來，即使舊對話已經壓縮，下一輪還是找得到原本的要求。

## 模型訓練與 Harness 共演化

Claude Code、Codex 等在模型後訓練階段就可能納入工具使用方式：

```
有用 primitive → 進 Harness → 下一代模型更擅長在該 Harness 內行動
```

**副作用（過擬合）**：換工具實作可能變差。Codex 5.3 prompting guide 提到 `apply_patch` 格式——理論上聰明模型應能換 patch 法，但共訓會綁定特定 Harness。

**Terminal Bench 2.0 啟示**（原文強調）：

- 同一 **Opus 4.6**，在 Claude Code 的 Harness 分數遠低於其他 harness。
- LangChain 先前文章：只改 harness，編碼 Agent 從 Top 30 → **Top 5**。

**實務結論**：選模型要看「在你的任務、你的 harness 上」的表現，不是只看 leaderboard。改善 Harness 有時比換模型更划算。

## Harness 會變少嗎？為什麼仍要學 Harness Engineering

模型可能內建更多規劃、自驗、長程一致性 → 部分 context 注入減少。
但 LangChain 認為 **Harness Engineering 會像 Prompt Engineering 一樣長期存在**：

- 環境、工具、狀態、驗證迴路讓**任何**模型更有效率。
- 今日 Harness 常「補模型不足」，但也**圍繞模型智慧做系統設計**。

**deepagents 研究方向**（原文）：

- 上百 Agent 並行同一 codebase 的編排
- Agent 分析自己的 trace，修 harness 級失敗模式
- **Just-in-time** 組裝工具與 context，而非全預配置

## 與 Böckeler、OpenAI、Anthropic 的對照表

| 主題 | LangChain 15 | Böckeler 14 | OpenAI 11 | Anthropic 10 |
|------|--------------|-----------|-----------|--------------|
| 定義 Harness | 模型外一切 | outer harness | 知識地圖+邊界+觀測 | initializer+coding |
| 狀態 | 檔案、git、AGENTS.md | — | docs/、AGENTS.md | progress、feature list |
| 驗證 | 沙箱內測試、瀏覽器 | sensors | E2E、UI、指標 | Puppeteer E2E |
| 長程 | Ralph、compaction | 分階段檢查 | 定期清理 | 逐項完成功能 |

## 啟示與建議：從元件清單到實作順序

若你要自建或評估一個 Coding Agent 產品，可依賴程度排序檢查：

1. **檔案 + git** 是否能直接讀寫檔案並查閱版本紀錄？
2. **Bash／code exec** 是否預設可用且安全（沙箱）？
3. **Compaction + tool offload** 是否在長任務預設開啟？
4. **AGENTS.md／記憶檔** 是否有明確生命週期？
5. **Plan + 測試 hook** 是否定義「完成」？
6. 是否誤以為 **更長 system prompt** 可取代以上任一項？

最後再試一次開頭的登入問題。Agent 能不能找到檔案、重現錯誤、修正程式，再用瀏覽器確認能登入？只要有一步卡住，就從那一步查起。

原文出處：
[Vivek Trivedy：The Anatomy of an Agent Harness（LangChain）](https://blog.langchain.com/the-anatomy-of-an-agent-harness/)
