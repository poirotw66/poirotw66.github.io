---
title: "Anthropic 分析 40 萬次 Claude Code 對話：懂業務的人怎麼帶 AI 寫程式？"
description: "研究團隊比較不同職業、不同經驗的使用者怎麼分配工作，也追蹤測試失敗後，哪些人比較能把任務做完。"
pubDate: 2026-06-19
updatedDate: 2026-08-29
tldr:
  - "在研究樣本中，使用者做了約 70% 的規劃決策，Claude 做了約 80% 的執行決策。對任務越熟悉的人，越常留下測試通過等成功證據。"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Cloud & Platform"
tags: ["AI Agent","Anthropic","Agentic Coding","Claude","Developer Tools"]
cluster: "ai-agent"
clusterRole: "signal"
clusterOrder: 8
image: "/blog/26-anthropic-agentic-coding-expertise/title_image.webp"
subtitle: "從工作分配、測試結果和遇到錯誤後的反應，看專業知識能幫上什麼忙"
kind: article
showToc: true
---
一位會計師從沒寫過 Python，卻很清楚月底結帳要核對哪些欄位、哪些例外不能漏掉。請 Claude Code 寫一支對帳程式時，這些經驗能幫上多少忙？

Anthropic 在 *Agentic coding and persistent returns to expertise* 中，採用保護使用者隱私的方式，分析了 2025 年 10 月至 2026 年 4 月間約 23.5 萬人使用 Claude Code 的 40 萬次工作階段。研究關注三件事：誰做決定、怎麼判斷任務成功，以及遇到困難時能不能繼續做下去。

> **花花的一句話**
>
> Claude 會寫對帳程式，但你得告訴它哪些帳目最容易對錯，喵！🐾
>
> **花花的工程提醒**
>
> 把業務規則寫成可以驗證的例子，連同容易出錯的例外情況一起交給 Claude。等它寫完，再檢查這些例子有沒有通過測試。

## 大家用 Claude Code 來做什麼？

研究團隊將每次工作階段按主要目標分為九類，合併來看有四組。

- **撰寫或維護程式碼占 56%。** 開發新功能占 25%，修正錯誤占 26%，測試和安排自動化工作合計占 5%。
- **操作軟體占 17%。** 包括部署、設定和監控系統。
- **了解系統與規劃修改占 14%。** 例如先弄清楚現有程式怎麼運作，再決定從哪裡改起。
- **分析與寫作占 13%。** 包括分析資料、撰寫簡報和其他文件。

![九大工作模式 (The nine modes of work)](/blog/26-anthropic-agentic-coding-expertise/image_1.webp)
*Figure 1: 九大工作模式。每一個互動會話都被歸類為最能描述其目標的單一模式。*

## 誰做哪些決定？

使用者做了約 **70% 的規劃決策**，包括該解決什麼問題、走哪條路、怎樣才算完成。Claude 則做了約 **80% 的執行決策**，例如修改哪些檔案、用哪種語言、執行哪些指令。

當使用者自己決定較多實作細節時，Claude 每次回覆約執行 8 個動作。當 Claude 自行決定更多細節時，這個數字約為 16 個。

![規劃與執行決策分佈](/blog/26-anthropic-agentic-coding-expertise/image_2.webp)
*Figure 2: Claude 在規劃（左）與執行（右）決策中所佔的比例分佈。*

## 研究怎麼判斷一個人有多專業？

研究團隊看的是使用者在對話中展現的**特定任務知識**。資深軟體工程師第一次學 Rust，可能和其他初學者一樣需要指引。開頭那位會計師雖然不熟 Python，卻能指出對帳程式少了哪條核對規則，在這項任務上就有專家的判斷力。

![專業度分類器範例](/blog/26-anthropic-agentic-coding-expertise/image_3.webp)
*Table 1: 專業度分類器的定義與範例。新手給予泛泛的指示，而專家則展現出對代碼庫和技術環境的深入了解。*

在專家組，Claude 平均每次收到指令會執行約 **12 個動作**，超過新手組的兩倍。平均輸出約 **3,200 個字詞**，約為新手組的五倍。動作多、輸出長，還得看最後有沒有完成任務。

![專家能激發 Claude 更多潛能](/blog/26-anthropic-agentic-coding-expertise/image_4.webp)
*Figure 3: 隨著使用者專業度的提升，Claude 每次提示的動作數（左）與輸出字數（右）也顯著增加。*

### 測試失敗後，誰能繼續做下去？

研究採用兩種標準。嚴格的標準要求有測試通過、提交紀錄等證據，較寬鬆的標準則把部分達成目標也算進來。

| 使用者經驗 | 有證據確認成功 | 至少部分成功 |
|---|---|---|
| 新手 | 15% | 77% |
| 中級以上 | 28–33% | 91–92% |

出現錯誤訊息或測試失敗時，新手組約有 19% 的工作階段在沒有產出程式碼的情況下結束，其他組則為 5–7%。這項差距顯示，熟悉任務的人可能更知道該從哪裡查起。

![專業度與會話結果](/blog/26-anthropic-agentic-coding-expertise/image_7.webp)
*Figure 5: 使用者專業度與會話結果的關聯。左圖為所有會話，中右圖為遭遇困難時的會話結果。*

![成功與失敗的定義](/blog/26-anthropic-agentic-coding-expertise/image_6.webp)
*Table 2: 分類器中對成功與失敗的定義。*

### 不同職業的成功率差多少？

在涉及修改程式碼的工作階段中，軟體相關職業的驗證成功率約為 34%，其他職業約為 29%。把部分成功也算進去，兩組分別是 89% 和 88%。

管理職的驗證成功率甚至略高於軟體工程師。不過，職業不等於程式能力，各組處理的任務也可能不同。這些數據無法證明寫程式的經驗不重要。

![各職業在寫程式會話中的成功率](/blog/26-anthropic-agentic-coding-expertise/image_8.webp)
*Figure 6: 十大主要職業群體在產生程式碼的會話中的驗證成功與判斷成功率。*

## 除錯占比下降，其他工作增加

從 2025 年 10 月到 2026 年 4 月，以修正錯誤為主要目標的工作階段從 33% 降至 19%。操作軟體、分析資料和撰寫文件的占比則接近翻倍。

Anthropic 參考自由工作者市場的報價，估計這七個月裡每項任務的平均價值增加約 **27%**。這個數字反映任務組合的變化，不能直接換算成使用者的收入或生產力。

![工作組成與任務價值變化](/blog/26-anthropic-agentic-coding-expertise/image_5.webp)
*Figure 4: 2025 年 10 月至 2026 年 4 月，Claude Code 處理工作類型的比例變化，可見修復 Bug 的比例大幅下降。*

## 怎麼把專業知識交給 Claude？

回到月底對帳的例子。可以先列出兩筆金額相同但日期不同的交易，說明什麼情況下應該配對、什麼情況下該留給人複核，再請 Claude 把規則寫成測試。測試失敗時，會計師就能從具體的帳目判斷，是程式寫錯，還是一開始漏講了例外。

這也是我認為這份研究最值得帶回日常工作的地方。把自己知道的例外和判斷依據寫下來，才有辦法檢查 Claude 做出的結果。

> **參考來源**：
> [Anthropic: Agentic coding and persistent returns to expertise](https://www.anthropic.com/research/claude-code-expertise)

## 延伸閱讀

- [Vibe Coding、AI IDE 與 Code Agent](/blog/01-note-to-self/)提供個人工作流視角；本篇則補上產品使用資料。
- [AI 軟體開發環境選型](/blog/89-ai-powered-software-development-environments/)把任務風險對應到互動式、規格驅動與 Agent workflow。
- 當任務時間拉長，接著看 [Harness Engineering 閱讀地圖](/blog/13-harness-engineering-reading-map/)如何把領域知識轉成規格與驗證鏈。
