---
title: "Learn New Words 01：用工程詞彙擴大你能交給 AI 的需求"
displayTitle: "Learn New Words 01：用工程詞彙指揮 AI"
description: "從遊戲手感、Optimistic UI 與測試空真，理解一個新概念如何改變你交給 AI 的軟體需求。"
pubDate: 2026-12-24
updatedDate: 2026-12-24
tldr:
  - "工程詞彙讓你辨認原本難以描述的行為，並把它寫成具體需求。"
  - "用愛心互動比較等待確認與先更新畫面的時序，再觀察失敗時的回復。"
  - "用 Teams Agent 的 prompt 對照練習指定失敗情境和驗證方式。"
audience:
  - "用 AI 寫程式、做產品或審查實作品質的工程師"
category: "AI Engineering"
tags: ["AI Agent", "Agentic Coding", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/162-learn-new-words/title_image.webp"
imageAlt: "花花望著從書頁升起的紙愛心"
---

> You can only ask for what you can imagine.
>
> 你只能提出你有能力想像的需求。

「讓按讚更快」可以指縮短伺服器回應時間，也可以指點下去就看到愛心亮起。兩種需求乍聽很像，交給 AI 卻可能得到完全不同的修改。知道 **Optimistic UI** 這個詞以後，我可以指定第二種行為，接著追問一件先前沒有想到的事：如果伺服器拒絕這次更新，畫面該怎麼辦？

當 AI 降低某些實作的成本，原本嫌麻煩的做法可能值得一試。要把那些做法納入選項，我們仍要先能辨認它們。這就是我想說的**概念詞彙量（conceptual vocabulary）**：每理解一個詞，就多掌握一種描述問題、提出設計或驗收結果的方式。

## 遊戲手感讓「操作舒服」有了具體意思

想像玩家剛跑出平台邊緣，下一刻才按跳躍。**Coyote Time** 允許玩家在短暫的容錯時間內起跳。你可以把需求寫成「離開平台後，若仍在容錯時間內，接受跳躍輸入」，並驗證時段內外的行為。時段過長，玩家會感覺角色在空中憑空起跳。

同樣一句「打擊更有力」也可以拆開。**Hitstop** 是命中時短暫停住相關角色或場景，讓玩家有時間感受命中。**Impact Frame** 用一瞬間的高對比、變形或特效突顯衝擊。前者調整動作的時間，後者調整畫面。停得太久會拖慢節奏，效果太頻繁則讓關鍵命中難以辨認。

這個思路也能借到一般軟體。選單若常在游標從觸發區移向選項時提早關閉，可以試著延後關閉，讓操作容許短暫偏離。此時需要驗證的是游標路徑和等待時間。

## 點一下愛心，看看畫面何時改變

**感知延遲（Perceived Latency）** 是使用者感受到的等待時間。伺服器耗時相同，介面選擇何時回應，體驗就會不同。**Optimistic UI** 會先顯示預期的結果，再用伺服器的回應確認或修正。[React 的 useOptimistic 文件](https://react.dev/reference/react/useOptimistic)

兩種按鈕都模擬 900 毫秒的回應，預設成功。先各按一次，比較愛心何時改變，再切到模擬失敗重試。等待確認的愛心維持原狀，樂觀更新的愛心會先改變，再回復先前狀態。這是本機模擬，示範的是兩種回應時序。

<iframe title="比較樂觀更新與等待確認的愛心按鈕" src="/blog/162-learn-new-words/heart.html?lang=zh-TW" width="100%" height="340" loading="lazy" sandbox="allow-scripts" frameborder="0"></iframe>

愛心通常可以反悔，適合示範。若使用者需要依結果採取下一步，例如取得正式工單編號，就要把「提交中」和「已建立」分清楚。

其他 UX 詞彙會改變不同的決策。**Graceful Degradation（優雅降級）** 讓某個依賴失效時，核心任務仍能繼續。例如推薦失效時，保留手動搜尋，並清楚說明功能狀態。**Progressive Disclosure（漸進式揭露）** 把低頻選項留在進階區，讓常見任務先有清楚的入口。**Information Scent（資訊氣味）** 關心那個入口給的線索夠不夠清楚，例如「查看工單進度」能讓人預期點進去會看到什麼。[NN/g 的漸進式揭露](https://www.nngroup.com/articles/progressive-disclosure/) · [NN/g 的資訊氣味](https://www.nngroup.com/articles/wrong-information-scent-costs-sales/)

## 「流程會完成」和「測試全過」分別保證了什麼？

在背景工作流程裡，我可能會要求 **Liveness（活性）**，例如在工作者持續運行、下游最終恢復的條件下，每張已受理的工單終究會進入成功或明確失敗的狀態。**Deadlock Freedom（無死鎖性）** 聚焦在互相等待而卡死的情況。兩個工作者沒有互鎖，某張工單仍可能因為一直搶不到資源而停在佇列裡。

如果問題是兩個人同時更新工單，則可以問哪些操作需要 **Linearizability（線性一致性）**。在線性一致的歷史中，每個操作看起來都在呼叫與回傳之間的某一瞬間生效。若一個操作已經完成，之後才開始的操作必須尊重這個先後順序。它描述的是外部看見的操作結果，具體需求仍須列出哪些讀寫需要這項保證。[Herlihy 與 Wing 的線性一致性論文](https://www.cs.columbia.edu/~wing/publications/HerlihyWing90.pdf)

還有一個詞，可以用不到三行程式看懂。假設驗證程式寫了：

```python
assert all(result.passed for result in test_results)
```

如果測試框架沒找到任何案例，結果清單就會是空的，這個斷言仍會通過。Python 的 [`all()` 文件](https://docs.python.org/3/library/functions.html#all) 明訂空 iterable 回傳 `True`。這是 **Vacuously True（空真）**。當集合沒有成員，集合裡也找不到違反命題的成員。

> **花花的工程提醒**
>
> 測試框架可能找到十個案例，執行時卻全部跳過。先拿必測案例的 ID 對照實際執行紀錄，再檢查結果。跳過的案例要另列。

## 把 Teams Agent 的許願改成工程需求

我把這種起手式叫做許願式編程（Delusional Prompting）。先把想要的結果說出來，容許自己暫時還不知道怎麼做。以 Teams Agent 的建單流程為例，第一版可能只有一句話。

```text
Make the agent faster, more reliable, and improve the user experience.
```

知道幾個詞之後，我就能說清楚使用者何時應該看到回應、下游掛掉時保留什麼，以及怎麼知道修改有效：

```text
Inspect the existing Teams Agent ticket flow and measure time to the first
user-visible acknowledgment and time to the final result separately.
Acknowledge receipt while work is pending. Show a ticket number only after
the ticket provider confirms creation.

Simulate a slow provider and a rejected submission. Keep knowledge
search usable. Show a clear failure on rejection. If a timeout leaves
the outcome unknown, show that status and check for an existing ticket
before retrying. Measure queue growth and search latency before
recommending backpressure or bulkhead isolation.

State the worker and recovery assumptions. Exercise concurrent jobs
under those conditions. Track each accepted job to a confirmed outcome
and report stalls at the test deadline. Fail acceptance if no cases run
or a required case is skipped, missing, or failed. Report actual case
counts and compare timings on the same scenarios before and after.
```

這是示範 prompt。**Backpressure** 是下游快吃不消時，讓上游放慢或限制新工作。**Bulkhead Isolation** 把資源隔開，避免建單耗盡知識搜尋也需要的容量。假如兩條流程已經分開，量測可能顯示只需調整回應時序。跑過幾個並行案例，也只能說那些案例沒發生死鎖；要宣稱整個系統無死鎖，還需要界定模型和證明範圍。

## 把新詞變成下一個可以試的需求

從手上的問題出發，也可以往其他領域擴充這份詞彙。

- **互動設計。** Affordance 幫人看出可以做什麼，Input Buffering 先記住尚未能執行的操作，Skeleton Screen 先呈現內容骨架，Motion Continuity 讓畫面切換有連續性，Spatial Memory 讓人能從熟悉的位置找到控制項。
- **服務可靠性。** Backpressure 放慢新工作，Load Shedding 捨棄部分工作以維持容量，Bulkhead Isolation 隔離故障，Hedged Requests 在呼叫偏慢時多送一個備援請求，代價是額外負載。Tail Latency 則描述延遲分布中最慢的一端。
- **系統行為。** Idempotency 讓相同請求執行多次與執行一次有相同的預期效果，Eventual Consistency 讓副本在停止新寫入後最終收斂，Deterministic Replay 從記下的輸入重現執行過程，Invariant 指定必須維持的條件，Design by Contract 把前置條件、後置條件和不變量寫清楚。
- **測試與效能。** Property-based Testing 用產生的案例檢查性質，Metamorphic Testing 驗證輸入改變後輸出應遵守的關係，Mutation Testing 檢查測試能否抓到刻意植入的變更，Counterexample 用一個反例推翻主張，Mechanical Sympathy 則是理解底層如何運作，再據此設計。

遇到新詞，我會記下五件事：它是什麼、解決什麼問題、靠什麼機制、代價是什麼，以及怎麼把它寫進 prompt。可以從手上的一張 issue 開始，把「更快」「更順」或「更可靠」換成一個使用者看得見的行為，再寫下失敗時應該發生什麼。

再想想那顆愛心。你在手機按了讚，筆電上還開著舊畫面。如果筆電送出整份舊資料，能不能把手機上的變更蓋掉？[下篇把這個問題搬到工單編輯器，從 20 個工程概念練習寫出能驗收的 prompt](/blog/163-learn-new-words-engineering-prompts/)。
