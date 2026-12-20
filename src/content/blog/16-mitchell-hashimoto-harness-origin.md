---
title: "Mitchell Hashimoto 的 AI 採用六階段：從丟掉 Chatbot 到 Harness Engineering"
description: "Mitchell Hashimoto 把自己寫過的程式交給 Agent 重做，找出哪些任務適合交出去，再用 AGENTS.md 和測試減少重工。"

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "拿已經完成的工作做練習，比較 Agent 的結果和自己原本的解法。"
  - "把有把握的任務交給背景 Agent，關掉桌面通知，等手上的工作告一段落再檢查。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Codex","Agentic Coding"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 13
image: "/blog/16-mitchell-hashimoto-harness-origin/title_image.webp"
showToc: true
---
Mitchell Hashimoto 剛開始用 Claude Code 時，幾乎每次都要替它收拾殘局。他後來做了一件看起來更浪費時間的事：自己寫完程式，再讓 Agent 從頭做一次。

這是 Hashimoto 在 2026 年 2 月親筆記下的經驗。他是 Ghostty 的作者，也是 HashiCorp 的共同創辦人。他說自己沒有投資 AI 公司，也不替它們當顧問。他尊重不用 AI 的選擇，這篇文章記錄的是他自己的嘗試，幾個月後他也可能改變看法。

他覺得學新工具通常會經過三個時期：一開始反而變慢，接著勉強夠用，最後才慢慢改變工作的方式。下面六個步驟，就是他怎麼走過這三個時期的紀錄。

> **花花的一句話**
>
> 喵～要考考新助手，先出一題你自己會解的吧！
>
> **花花的工程提醒**
>
> 比較兩份解法時，除了看功能能不能用，也記下你花了多久解釋需求、檢查和修補。

## 第一步：讓 Agent 直接讀取專案

還在懷疑 AI 能力時，Hashimoto 把 Zed 指令面板的截圖貼給 Gemini，請它用 SwiftUI 做出類似介面。結果出乎意料地好。Ghostty 的 macOS 指令面板只在那份程式上做了少量修改。

但同一招用在其他工作上就不太靈了。尤其在既有專案裡，他得反覆貼上程式碼、終端機輸出和修正意見，花的時間比自己寫還久。

他仍然每天用聊天工具，但寫程式時更希望模型能自己讀檔、執行程式、發送 HTTP 請求，再依結果決定下一步。[LangChain 的 Harness 解讀](/blog/15-langchain-agent-harness-anatomy/)談的就是這些工具如何配合模型運作。

## 第二步：請 Agent 重做自己提交過的修改

Hashimoto 每完成一次 Git 提交，就讓 Claude Code 在看不到原解法的情況下重做，直到功能和品質都相當。每件事做兩遍確實拖慢了進度，卻讓他有個可靠的比較基準。他逐漸摸出三個訣竅。

1. 每輪只交代一件範圍清楚的小事。
2. 需求還不明確時，先用一輪對話擬好計畫，再開另一輪實作。
3. 提供測試或其他驗證工具，讓 Agent 有機會自己找到錯誤並修正。

同樣重要的是，他開始知道哪些事自己做更快。模型更新後，他會再試一次，看看原先的判斷還準不準。這時工具已經夠用，但他仍得在旁邊盯著，還沒感覺省下多少時間。

## 第三步：下班前半小時，把明天要用的資料先整理好

一天快結束時，Hashimoto 往往已經沒力氣專心寫程式。他試著在最後 **30 分鐘**交代一兩件事，讓隔天早上有東西可看。試過幾次後，他發現三類工作特別適合。

| 工作 | 交給 Agent 做什麼 | 隔天怎麼用 |
| --- | --- | --- |
| 查資料 | 找出符合語言和授權條件的函式庫，比較優缺點、維護狀況和社群評價 | 讀報告、挑選方案 |
| 試做原型 | 讓不同 Agent 各試一個想法，找出事先沒想到的問題 | 決定哪個方向值得繼續 |
| 整理 issue 和 PR | 用 `gh` 腳本分派分類工作，只整理報告，不代為回覆 | 優先處理影響大又容易解決的問題 |

大部分工作半小時內就結束了，並沒有讓 Agent 通宵運轉。他第一次覺得，自己每天能多做一點事了。

## 第四步：把有把握的工作交出去

早上讀完分類報告，Hashimoto 會親自挑出幾乎確定 Agent 做得好的問題。這類任務他稱為 *slam dunks*。他一次只讓一個 Agent 在背景處理，自己則專心寫喜歡的程式。

有個小設定很重要：**關掉 Agent 的桌面通知**。等手上的工作告一段落再檢查結果，思路才不會一直被打斷。

這樣做也有代價。回應 Anthropic 對技能養成的研究時，他承認，交出去的工作自己就少了練習機會。資深工程師可以選擇哪些能力想繼續磨練，但對還在打基礎的新人來說，少掉的練習尤其值得留意。

到了這一步，他已經不想回到原本的工作方式。即使很難精確量出快了多少，光是能把例行雜務和自己喜歡的工作分開，就很值得。

## 第五步：把常犯的錯寫成規則和檢查

Agent 做錯一次，Hashimoto 就花時間想辦法降低重犯的機會。這就是他所說的 **Harness Engineering**。對照 [Böckeler 的分類](/blog/14-martin-fowler-harness-engineering-review/)，可以分成兩種做法。

- **事前指引**。常跑錯指令或用錯 API，就把正確做法寫進 `AGENTS.md`。他說 Ghostty 的 [AGENTS.md](https://github.com/ghostty-org/ghostty/blob/main/AGENTS.md) 幾乎每一行都來自一次實際錯誤。補上說明後，同樣的錯很少再發生。
- **事後檢查**。寫腳本擷取畫面、執行跟這次修改相關的測試，再把腳本用途與執行方式寫進文件，讓 Agent 知道怎麼查證。

[OpenAI 的團隊案例](/blog/11-harness-engineering/)也用類似方法維護大型專案。Hashimoto 的經驗則說明，一個人也可以從一條指令、一個腳本開始。

## 第六步：有合適的工作，就讓 Agent 在背景跑

改善工具的同時，他也開始問自己：「現在有什麼值得交給 Agent 的事嗎？」

他偏好花時間仔細處理問題的模型，例如 Amp 的 deep mode，類似 GPT-5.2-Codex。有時小改動也要 **30 分鐘以上**，但他滿意結果。

「總有一個 Agent 在跑」是目標。寫這篇文章時，他估計一般工作日只有 **10–20%** 的時間能讓背景 Agent 有效工作。他也沒打算同時盯著好幾個 Agent。要持續找到值得委派、又交代得夠清楚的任務，本身就需要時間。

## 這週可以試的三件事

1. 挑一個最近自己做過的修改，讓 Agent 在看不到解法的情況下重做一次。
2. 找出上週最常重複的錯誤，在 `AGENTS.md` 補一行具體指引。
3. 關掉桌面通知，選兩個不會打斷思考的時段檢查結果。

如果想把這些做法延伸到團隊開發，可以從 [Harness Engineering 閱讀地圖](/blog/13-harness-engineering-reading-map/)挑一個最接近你目前困擾的案例。

原文出處：
**Mitchell Hashimoto（2026）. My AI Adoption Journey.**
網址：<https://mitchellh.com/writing/my-ai-adoption-journey>
