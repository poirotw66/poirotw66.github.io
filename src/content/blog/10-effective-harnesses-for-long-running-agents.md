---
title: "長時間 Agent Harness：跨 Context 交接、驗證與恢復設計"
description: "一輪對話結束後，下一輪怎麼知道哪些功能真的做完了？從 Anthropic 的實驗看啟動腳本、進度檔、Git 紀錄和端到端測試如何幫助 Agent 接手。"

pubDate: 2026-03-30
updatedDate: 2026-10-19
tldr:
  - "把啟動方式、驗收條件與測試結果存進專案，下一輪就能自己核對進度。"
  - "每輪只做一小部分，確認功能能用，再用 Git 保存能回復的版本。"
  - "Anthropic 測的是全端網頁開發。換成其他長任務，交接方式也要重新評估。"

audience:
  - "設計 Coding Agent、研究 Agent 或自動化工作流的工程師"
  - "需要評估長時間 Agent 可靠度與人工作業邊界的技術負責人"
category: "AI Engineering"
tags: ["AI Agent", "Harness Engineering", "Claude", "架構模式"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 5
kind: "article"
showToc: true
image: "/blog/10-effective-harnesses-for-long-running-agents/title_image.webp"
---

上一輪 Agent 留下一句「登入功能已完成」。換你接手，第一個問題可能是：哪個版本？再來是：測過輸入錯誤密碼嗎？如果這些資訊都留在上一輪對話裡，下一輪就得重新查起。

Anthropic 在 [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) 中，把這個問題比喻成沒有共同記憶的工程師輪班，並提出一套可實作的交接 Harness。

這次實驗測的是全端網頁開發。別的任務也可以借用同一個想法：**把啟動方式、進度、驗收條件和測試結果存成檔案，讓下一輪能自行查證。**

> **花花的一句話**
>
> 就算新來的 Agent 沒看過上一輪對話，也要能找到上次測過的版本，從那裡接著做。
>
> **花花的工程提醒**
>
> 進度檔寫的是上一輪的說法。對照 Git 變更、重跑測試，再照使用者的步驟操作一次，才知道功能是否真的能用。

## 為什麼 compaction 不足以解決長任務

Context compaction 可以把舊對話壓縮成摘要，卻不保證摘要完整、狀態乾淨或完成條件沒有漂移。Anthropic 觀察到兩種反覆出現的失敗：

1. **一次做太多。** Agent 企圖一次完成整個應用，context 用盡時留下半成品；下一輪必須先猜測哪些程式碼可用。
2. **過早宣布完成。** 新 session 看見大量既有檔案，便把「已有進度」誤判為「需求已完成」。

第一種情況得把工作拆小，確保每次停下來都有能接手的版本。第二種則需要把驗收條件寫在對話之外，讓下一輪對照需求逐項檢查。

## 兩種角色，其實是一套交接協定

Anthropic 使用兩種 prompt 角色，但註腳特別說明：它們的 system prompt、工具與整體 Harness 相同，差別主要在初始任務。

### Initializer agent：建立可工作的起點

第一個 session 不急著完成所有功能，而是建立後續工作所需的共同介面：

- `init.sh`：用一致方式啟動開發環境，避免每輪重新探索指令。
- `claude-progress.txt`：留下已完成、下一步與已知問題的交接摘要。
- 初始 Git commit：提供可追蹤、可回復的基線。
- 功能清單（feature inventory）：每項功能都要能單獨測試。一開始全部標成未通過（failing）。

交接檔要短，欄位要清楚，能自動檢查的項目就交給工具。要是下一輪得讀完整本開發日誌才能找到啟動指令，換個地方存對話也省不了多少時間。

### Coding agent：小步前進並留下乾淨狀態

下一輪先讀進度檔和 Git 紀錄，啟動程式，跑一次基本功能測試（smoke test）。確認能正常運作，再挑幾項還沒做完的功能。交班前逐項檢查：

- 以實際使用者流程驗證，而不只看程式碼或單元測試。
- 只有在驗證成功後，才把功能從未通過（failing）改成已通過（passing）。
- 用 Git 保存這次的變更，寫清楚改了什麼、還有哪些問題。
- 避免在 session 結束時留下無法啟動或需要下一輪先清理的狀態。

如此一來，接手的人只要檢查這一小批變更，就能知道上次做到哪裡。

### 具體的交接驗收：讓下一輪有辦法推翻上一輪

交接紀錄如果只寫「已完成登入功能」，下一位開發者很難知道該從哪裡接手。下例是給團隊參考的範本，Anthropic 的公開實驗並未指定這種格式。

```yaml
task: login-feature
commit: <verified-git-sha>
done:
  - criterion: "使用者可登入並看到個人頁面"
    evidence: "e2e/auth.spec.ts::happy-path"
    result: pass
blocked:
  - "尚未驗證密碼重設的期限與權限"
next: "重跑 e2e，再處理 password-reset"
```

下一個 Session 先對照 `commit`、重新執行測試與檢查 `blocked`；如果發現測試失敗，必須能把 `done` 狀態退回 **未驗證**。Agent 可以更新進度，但不能為了讓測試通過，自行放寬驗收標準。

> **對照原始研究：** Anthropic 的範例確實用了 `init.sh`、進度紀錄、Git 與功能測試清單，但上方 YAML 結構是本文為企業導入提出的擴充，不是官方 schema。

## 交接時要核對哪四種資料？

| Artifact | 回答的問題 | 主要風險 |
| --- | --- | --- |
| 啟動腳本 | 如何重建環境？ | 相依版本或外部服務仍可能漂移 |
| Progress file | 上一輪認為發生了什麼？ | 可能過時或自我美化 |
| Feature inventory | 哪些需求仍未完成？ | 驗證條件若太模糊，passing 沒有意義 |
| Git 與測試證據 | 哪些改動可重現、可回復？ | 測試覆蓋不到真實行為 |

接手時先讀摘要，再對照程式碼和實際執行結果。兩者不一致，就回頭查明原因。

## 為什麼端到端驗證不可省略

Anthropic 的 web app 實驗提供瀏覽器自動化工具，讓 Agent 能啟動應用、操作 UI 並檢查主要流程。原因很直接：單元測試通過或 `curl` 回傳 200，不代表互動真的可用。

不過瀏覽器自動化也不是萬靈丹。畫面判讀、瀏覽器原生對話框、第三方登入、每次都會變動的資料，以及時好時壞的測試，都可能讓結果失準。實務上應把驗證分層：

1. 靜態檢查與型別檢查，快速擋掉明確錯誤。
2. 單元與整合測試，驗證資料契約及邏輯。
3. 端到端 smoke test，確認關鍵使用者旅程。
4. 對高風險操作保留人工 review 或不可繞過的 policy gate。

這與 [AI Agent 實戰指南](/blog/64-ai-agent-guide/) 的評測觀點一致：有明確標準的條件直接寫成程式檢查。遇到難以量化的品質問題，再請模型協助判斷。

### 在哪些情況應該停止自動交班？

把自動化停止條件寫入 Harness，而非只在 Prompt 裡提醒：

- 無法重建環境、找不到指定 commit，或測試輸出與交接摘要不符。
- Feature Inventory 出現重複定義、驗收條件被 Agent 自行放寬，或無法證明完成。
- 變更涉及機密、正式環境、付款、身分權限及對外發布，超出授權範圍。
- 多次恢復重試仍找不到能重現的基準，應轉交人員處置。

以上屬於**延伸的上線治理建議**；原文實驗提供的是長時間 Web App coding 的交班方式，沒有驗證所有高風險領域的自治流程。

## 不應直接照搬的地方

這次實驗沒有比較不同領域，也沒有證明把初始化和寫程式分成兩個角色一定最好。套用到自己的專案之前，先留意三個限制。

- 實驗集中在 full-stack web app，科學研究、資料管線與長時間營運任務的狀態模型不同。
- Feature list 適合可離散驗證的需求，對探索型任務可能過早鎖定錯誤問題。
- 多 Agent、專責 QA Agent 或單一通用 Agent 哪一種更好，Anthropic 明確列為未解問題。

除了統計做完多少功能，也要記下有幾成交接失敗、花了多久重做、測試誤報了幾次，以及從各個版本恢復需要多少時間。

## 最小可行導入清單

若要在既有專案採用，可從下列最小版本開始：

1. 提供一條能重建並啟動環境的命令。
2. 建立不可由 Agent 任意改寫驗收意義的需求清單。
3. 每輪開始先讀狀態、檢查 Git、跑 smoke test。
4. 每輪只完成一個可獨立驗證的增量。
5. 把測試輸出與 diff 當證據，文字摘要只作索引。
6. 失敗時記錄原因，將重複失敗轉為 linter、測試或 policy。

若要再往組織層級延伸，下一篇可讀 [Harness Engineering：讓 Codex 的 Repository 可讀、可驗證、可治理](/blog/11-harness-engineering/)；若想比較另一套長時間開發架構，可接著看 [Harness Design for Long-Running Apps](/blog/09-harness-design-long-running-apps/)。

## Primary sources

- [Anthropic：Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [Anthropic quickstart repository](https://github.com/anthropics/claude-quickstarts/tree/main/autonomous-coding)
