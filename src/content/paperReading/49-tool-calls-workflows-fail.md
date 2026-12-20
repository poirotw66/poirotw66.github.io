---
title: "工具回報成功，代理的工作流程為什麼還是會失敗？"
description: "訂位逾時後，直接重試會不會多訂一桌？從八種常見異常看代理如何核對工具回傳和實際結果，以及 MCP 標註能提供哪些資訊。"
pubDate: 2026-09-16
updatedDate: 2026-09-16
tldr:
  - "工具回傳的訊息和外部真正發生的事可能不同。論文整理出八種異常，探討重試、提前執行、同時操作及部分失敗的影響。"
  - "八種異常涵蓋重複執行、漏做、補償錯誤、過早公開等問題。作者依照系統能提供哪些保障，整理出四種安全要求。"
  - "作者分析 2026-07-27 的 MCP 登錄資料，從可匿名查詢的遠端服務取得 98,291 個工具。74.0% 至少有一個標準標註，但標註無法說明如何識別重複操作、查詢狀態或取消交易。"
  - "如果服務端無法確認原本那筆操作的結果，代理就很難保證重試不會重複扣款，也很難判斷該不該退款。"
audience:
  - "設計長流程 agent、工具平台、MCP server 或外部副作用治理的 AI 工程師"
  - "負責設計重試、稽核、補償和併發控制機制的平台團隊"
tags: ["Paper Reading", "Agent Systems", "Tool Use", "AI Engineering", "Evaluation", "Safety"]
image: "/paperReading/49-tool-calls-workflows-fail/title_image.webp"
field: "AI Systems"
difficulty: "advanced"
showToc: true
topics:
  - agent-safety-governance
  - tool-use-coding-agents
  - agent-evaluation-observability
paper:
  title: "When Tool Calls Succeed but Workflows Fail: Anomalies at the Agent–Tool Boundary"
  authors:
    - "Artem Trofimov"
    - "Boris Novikov"
  year: 2026
  venue: "arXiv 2609.15397 v1（2026-09-14；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.15397v1"
    arxiv: "https://arxiv.org/abs/2609.15397"
    doi: "https://doi.org/10.48550/arXiv.2609.15397"
    code: "https://github.com/flame-stream/mcp-annotation-census"
    project: "https://arxiv.org/html/2609.15397"
series:
  id: "agent-tool-boundary-reliability"
  title: "Agent 工具邊界與效應可靠性"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：代理先訂位、再扣款，最後寄確認信。如果訂位逾時，餐廳到底有沒有留位？如果三個工具都回報成功，卻因為中途重試而扣了兩次款，任務還算完成嗎？
- **核心洞見**：把系統收到的回覆和外部實際發生的變化分開記錄。系統等不到回覆時，交易可能早已完成。反過來，某一步成功，整個流程後來卻可能在提交或撤銷時出錯。
- **關鍵證據**：表 2 列出處理八種異常所需的工具能力。第 5 節調查 2026-07-27 的 MCP 登錄資料。在 98,291 個工具中，74.0% 至少提供一個標準標註，61.7% 提供全部四個。但如表 4 所示，這些欄位仍不足以表達處理 A2–A8 所需的交易保證。
- **主要限制**：作者整理了可能發生的異常，沒有測量實際發生率。對 ACRFence、RAC、Atomix、Cordon、CoAgent 和 Shepherd 的比較也只根據各系統描述的能力推估，尚未經過形式化證明。

**如果工具無法查明原來那筆操作的結果，系統就該保留「結果未知」的狀態。** 設計工具介面時，我會逐項確認怎麼查詢結果、撤銷變更、協調共用資源，以及哪些步驟要等到其他操作確認後才能對外公開。

> **花花的工程提醒**
>
> 付款逾時，先查原來那筆交易。若每次重試都拿到新的編號，根本查不出哪一筆已經扣款，重試機制反而可能讓顧客多付一次錢。

## 版本、來源與讀者問題

本文讀的是 [When Tool Calls Succeed but Workflows Fail](https://arxiv.org/abs/2609.15397) v1，arXiv 顯示於 2026-09-14 提交，作者為 Artem Trofimov 與 Boris Novikov。它是 arXiv preprint，未經同儕審查；本文不把作者提出的 capability mapping 或 runtime comparison 寫成已證明的 production guarantee。研讀範圍涵蓋[完整 arXiv HTML](https://arxiv.org/html/2609.15397)、[PDF](https://arxiv.org/pdf/2609.15397v1)、Tables 1–4、Sections 2–6、Appendix 的 open-world interaction 說明，以及作者提供的 [MCP annotation census repository](https://github.com/flame-stream/mcp-annotation-census)。

**工具必須提供哪些資訊，代理才知道什麼時候能重試、什麼時候要等、什麼時候能撤銷，又有哪些情況只能回報「結果未知」？** 這個問題接在 [K-Bench 的 agent-level leakage evaluation](/paper-reading/46-k-bench-agentic-unlearning/)、[ReAct trace 的即時解析](/paper-reading/43-parsing-the-stream-live-trace/) 與 [evaluation/observability 的 evidence view](/paper-reading/47-reva-reusable-evidence-views/) 後面讀很合適：既有文章談 agent 如何被治理、觀測與評估，本篇則追問 boundary contract 是否足以支撐那些控制。

## 證據地圖：論文主張、實驗結果與 Bloss0m 的判斷

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **Paper 直接支持** | Effect history 與 observation 的分離；八種 anomaly 的定義；四種 safety guarantee profiles；契約 family；MCP 2025-03-26 的四個 advisory annotations；registry census 的抽樣流程、數量與 annotation 分布；四個 black-box guarantee boundaries；研究範圍與明確排除項目。 |
| **作者主張** | A1–A8 是可重複辨認的 agent–tool boundary anomaly vocabulary；現行 runtime 多半只做 partial coverage；標準 MCP hints 能表達 call-level intent，卻不足以表達完整 transactional capability。 |
| **Evidence 沒有建立** | 八種 anomaly 在真實服務的發生率、任何特定 runtime 的完整安全證明、所有 MCP server 的 annotation 品質、不同產業對 compensation 的語義正確性，以及某一個 contract family 能普遍消除 workflow failure。 |
| **Bloss0m 工程判斷** | 將 tool schema 視為 effect protocol 的最小入口，而不是完整交易協定；把 unknown、reconcile、compensation 與 mediation 當作一等 observability state，並以 workflow-level invariant 驗證，而不是只測 tool-level success rate。 |

## 既有方法為什麼不夠

遇到逾時就重試、把操作標成可安全重複執行、後續失敗時撤銷前面的變更，這三種做法都有用。但如果連原始操作是否成功都不知道，重試可能變成重複執行。若沒有明確的交易編號，退款可能退錯筆。即使資料庫能回到原狀，收件人也可能早已讀過確認信，甚至據此安排了行程。

## 核心直覺：重試前先查清楚上一次的結果

同一筆訂位請求逾時，可能是餐廳從沒收到，也可能是餐廳已經留位，只有回覆沒送達。兩種情況下，代理的紀錄看起來完全一樣，卻需要不同的處理方式。先將結果標成未知，再向餐廳查詢訂位狀態或核對紀錄，才能決定是否重試、確認或取消。

## Bloss0m 的實作建議

### 從拆解任務到核對結果

論文整理了異常類型和工具應提供的能力。我把這些要求轉成五個實作步驟，方便檢查自己的系統。

1. **拆解任務**：列出每個操作要達成的結果、依賴哪些步驟、會使用哪些共用資源，以及誰能看到變更。
2. **記錄呼叫**：為每次嘗試記下編號、參數、時間和回傳結果。
3. **查明結果**：分別處理已確認、失敗和未知三種情況。若結果未知，先向服務端查詢或核對紀錄。
4. **確認提交條件**：檢查前置操作是否完成、順序能否調換，以及必要的補償或協調機制是否就緒，再提交變更或對外公開。
5. **核對最終狀態**：中止或撤銷後，確認還有哪些變更沒有復原，並在稽核紀錄中保留其他系統已經做出的反應。

這個流程不要求所有 tool 都支援完整交易；它要求 runtime 把缺失能力顯式標出，讓產品能選擇安全降級、人工確認或拒絕執行。

## 為什麼 Tool Boundary 是相對的？

原論文的 transaction reasoning 不是只有一層，而是採用 multilevel transaction management 的觀點：L0 是 agent 看到的 atomic tool operation；L1 是由多個 L0 組成的 workflow；更上一層還可能把整個 L1 workflow 當成一個 operation。`book_flight()` 對 agent 看似一次 atomic call，對 provider 內部卻可能仍是一段看不見的 workflow。於是，每一層 composition 的 correctness，都依賴下一層 boundary 暴露出來的 outcome、ordering 與 effect semantics；上層不能憑空推導下層沒有宣告的 guarantee。

```text
L2   Travel Agent
     │
     ▼
L1   BookTrip workflow
     ├─ book_flight()
     ├─ reserve_hotel()
     └─ charge_card()
             │
             ▼
L0   External Tool Boundary
             │
             ▼
     Provider's hidden workflow
```

這張圖是 Bloss0m 根據 Section 2 的 multilevel transaction 觀點整理的 explanatory diagram，不是論文原圖或額外實驗。`book_flight()` 若沒有提供可查詢的 logical operation、狀態解析與 externalization semantics，L1 即使完整記錄自己的 trace，也不能證明 provider 內部 workflow 只發生一次。

## 具體例子（worked example）：一次訂位流程怎麼壞掉

假設使用者說「幫兩個人訂下週五晚上的位子，付好訂金後寄確認信」。代理依序呼叫 reserve_table、charge_card 和 send_email。第一個請求送出後，代理沒有等到回覆。如果餐廳其實已經訂好，再送一遍就可能多訂一桌。這是 A1，也就是同一個操作重複生效。

更直接的 A3 可以用付款表示：

```text
pay_invoice()
↓ timeout / unknown
↓ 不知道付款到底有沒有成功
↓ 直接 refund
↓ 但原付款可能根本沒發生
```

A3 的問題在於還沒確認是否扣款就先退款。表 2 因此要求系統先查明付款結果，確認符合退款條件，再針對原交易執行退款。

這個例子有三個需要分開的問題：

- **Outcome**：reserve_table 到底成功、失敗，還是只是不知道？
- **Lifecycle**：一次 effect 是否 staged、committed、aborted、compensated，compensation 是否真的 neutralize？
- **Coordination**：另一個 concurrent workflow 是否同時操作相同座位、同一張卡或同一個 notification channel？

如果回答不了這三個問題，即使代理留下完整的呼叫紀錄，也未必能還原實際結果。

## Effect history 模型：把 observation 與世界事件拆開

Section 2 的 vocabulary 不假裝 runtime 能直接看到所有真實事件。對一個 workflow w，可以先把 attempt 記為 attempt(a, ℓ)，代表 logical operation ℓ 的一次執行嘗試；把對外部世界產生的 effect 記為 externalize(q, e)，把 runtime 得到的結果記為 observe(a, s)，其中 s 可以是 confirmed、failed 或 unknown。這個分離很重要：observe(a, unknown) 並不蘊含 not externalize(e)。

論文還把幾個容易被混在一起的關係分開：

- cmp(c, a) 表示 compensation c 是針對 attempt a；
- neutralizes(c, e) 表示 compensation 是否真的中和 effect e；
- dep(e2 ← e1) 表示 effect e2 依賴 e1；
- commute(e1, e2) 表示兩個 effect 的順序是否可交換；
- commit(w) 與 abort(w) 是 workflow-level release decision；
- Req(w) 是 workflow 需要的 effect 集合，resolved(w) 表示 required outcomes 已被解析；
- survives(e) 表示 effect 在 abort 或 compensation 後仍留在外部世界。

這套符號的用途不是讓每個產品都實作 theorem prover，而是強迫設計者問：「我現在處理的是一次 response，還是已知的 external outcome？」例如 idempotentHint=true 最多描述作者對某個 call 的意圖，並不自動提供 logical-operation ID、重試時的原始 outcome，或跨 tool 的 atomic commit。

## L0 operation 的五個維度

Section 2 進一步把每個 L0 operation 的契約問題拆成五個維度。它們不能被壓縮成一條「可逆／不可逆」的軸，因為 operation pair 的 commutativity 與單一 operation 的 idempotence 可能各自不同：

- **Idempotence**：同一個 logical operation 被重送時，是否會產生額外 effect，或能回傳原本的 outcome。
- **Invertibility**：是否存在真正能中和 effect 的 inverse；「有一個看起來像 cancel 的 API」不等於一定能 neutralize 原 effect。
- **Externalization timing/control**：effect 何時穿過 boundary 被外部看見，以及能否先 quote、dry-run、hold 或延後 release。
- **Determinism**：相同 logical input 是否會得到可預期的決策與 effect。這對 black-box、LLM-backed tool 特別重要：同一個 request 在 retry 時可能產生不同 decision 或 effect。
- **Commutativity**：兩個 operation 在共享 resource 上交換順序是否仍得到等價結果；它是 operation pair 的關係，而且可能依 state 而變化。

最後兩點很容易被一般 retry 設計忽略：determinism 讓 replay comparison 有意義，但本身不會讓 retry 安全；commutativity 則不能只寫在單一 tool 的 metadata 裡。上述是論文的 framework concern，不是本文對 LLM retry 行為做出的測量結果。

## 八種 effect anomalies 與需要的 boundary 能力

下表是 Table 2 的可操作版本。左側是 anomaly 的最小形狀，中間是為什麼一般 retry/rollback 不足，右側是 boundary 至少要能提供的能力。能力本身也不是自動保證；runtime 還需要用正確 protocol 使用它。

| ID | 外部效應異常 | 可能發生的情況 | 工具需要提供的能力 |
| --- | --- | --- | --- |
| A1 | **重複執行** | 訂位逾時後又試一次，結果訂了兩桌。 | 用同一個操作編號重試，確保不會重複生效，還能查回原來的結果。 |
| A2 | **提交後仍有缺漏** | 系統把流程標成完成，必要的步驟卻沒有生效。 | 能查詢各項操作的正式結果，必要時支援分階段準備與提交。 |
| A3 | **補償找不到對應操作** | 還沒查清楚是否扣款就先退款。 | 可查詢原交易結果，並依交易編號和前置條件執行補償。 |
| A4 | **撤銷後仍有殘留** | 行程已取消，飯店卻還保留訂房。 | 先暫存變更，或提供可驗證的取消機制。 |
| A5 | **過早對外生效** | 尚未確定訂位就先寄了確認信。 | 可先報價、試算、短暫保留，或延後發送。 |
| A6 | **依賴未確認的結果** | 已提交的操作依賴一筆後來失效的暫定結果。 | 記錄相依關係和資源編號，提交前確認前置條件仍有效。 |
| A7 | **同時操作造成衝突** | 兩個流程同時更動同一資源，先後順序會影響結果，卻沒有人協調。 | 明定共享範圍和哪些操作可交換順序，必要時由協調服務安排提交順序。 |
| A8 | **撤銷後仍有外部反應** | 報價成功撤回，供應商卻早已依照報價備貨。 | 限制外部能看見變更的時機，或透過中介服務控制通知。 |

### 四種安全要求分別處理哪些異常？

論文將 guarantee profile 分成四層，這比宣稱「transaction-safe」更精確：

1. **Unknown-safe**：A1–A3 的核心是遇到 unknown 時不重複、不漏 commit、不先補償錯對象。
2. **Compensation-safe**：A4 需要 compensation 正確、可成功執行，且 residue 能被驗證清除。
3. **Speculation-safe**：A5–A6 需要在外部化前控制 release，並能觀測依賴與 speculative state。
4. **Externally-mediated**：A7–A8 需要外部 mediator 或足夠的 visibility control；不是把黑盒工具包在 agent loop 裡就能取得。

A3 是 action-time anomaly；A5 與 A7 則是 profile-relative 的 preventive patterns。不是所有 workflow 都需要禁止 early externalization 或 unmediated concurrency，取決於系統宣告的 safety profile；一個 read-only lookup 可能不需要同一種 safety，一次付款或公開發信則需要更嚴格的 outcome 與 visibility contract。

## 四個黑盒邊界：為什麼「在上面再包一層」仍不夠

### 1. 無法查明操作結果，就很難保證只執行一次

如果 unreliable channel 讓 runtime 不知道 attempt a 是否已 externalize，而 tool 又沒有以 logical-operation ID 查詢 authoritative outcome 的方法，retry 可能造成 A1，commit 可能造成 A2，compensate 可能造成 A3，直接 abort 又可能留下 A4。等待也只是在延後放棄，不會把 unknown 變成 resolved。這不是 prompt engineering 能修好的問題。

### 2. 兩筆操作互相衝突時，事後未必能修復

若兩個 workflow 分別對共享帳戶、庫存或門票做不可逆的非交換操作，事後才發現 ordering conflict 時，在沒有 operation-specific reconciliation 的前提下，agent 沒有一般性的 repair。常見解法是事前 coordination、資源 scope、鎖定、序列化 release，或把 effect 交給能裁決順序的 mediator；但不是每個案例都必須使用 mediator，若 resource 自己能排序或 operation 有可靠的 reconciliation，保證邊界就不同。

### 3. 撤回報價，不代表供應商會停止備貨

假設你寄出報價，供應商看完就開始備貨。你接著成功撤回了報價，對方卻已經採購原料。報價系統能撤回原操作，卻無法代替供應商取消採購。這就是 A8 的風險。

### 4. 依序呼叫多個工具，無法保證所有操作一起成功或一起失敗

若付款、出貨與發信分屬不同工具，agent orchestration layer 無法僅靠順序呼叫把三者變成一個 atomic release。crash 可能留下部分 externalization；此時 A2（少了一個 required effect）與 A4（留下不該存活的 residue）是同一個部分提交問題的兩面。prepare/commit、staging 或可補償的 saga contract 必須在 boundary 內被支援。

## MCP 標註能說明哪些交易行為？

Section 5 的 census 使用官方 MCP registry 在 2026-07-27 的 snapshot：registry 有 59,625 entries、18,688 個 distinct servers；9,234 個 remote targets 被匿名查詢，4,838 個回傳至少一個 tool，4,318 個連線失敗，74 個 timeout，4 個沒有 tools，最後取得 98,291 個 tools。這個方法只代表可匿名 reach 的 remote subset，不代表所有 registry server，也不代表作者意圖在 production 中正確。

在 98,291 個 tools 中：

- 74.0% 至少序列化一個標準 annotation；
- 61.7% 同時序列化 readOnlyHint、destructiveHint、idempotentHint 與 openWorldHint 四個欄位；
- 最常見的四欄 signature 佔 39.9%，沒有 annotation 的佔 26.0%，前三個 signature 合計 75.8%；
- destructiveHint 出現在 65.8% 的所有 tools，但在研究者認為可能適用的 non-read-only subset 只覆蓋 12.9%；實際被歸類為 destructive 的 tools 只有 3.1%；
- 只有 66/81 種 signature 被觀察到，且同一 server 使用多種 signature 時，主導 signature 的 median share 是 79.4%。

這些數字支持「annotations 被廣泛使用但仍很粗」的主張，卻不支持「annotation 能保證安全」。MCP 2025-03-26 的四個欄位主要是 advisory boolean hints：read-only、destructive、idempotent、open-world。它們沒有標準化 logical-operation key、authoritative status、compensation target、staging/prepare/commit、dependency graph、commutativity pair/resource 或 external visibility policy。

因此 Table 4 的 capability matrix 很保守：A1 最多得到有限的 idempotence hint；A2–A8 都是 No。這個 No 不表示任何 server 私下沒有能力，而是表示四個標準 annotation 沒有把能力完整、可機器驗證地表達出來。對 platform 團隊來說，這是 schema design gap，不是把欄位名稱換得更漂亮就能解決的 documentation gap。

## 現有系統能處理哪些異常？

Table 3 對 ACRFence、RAC、Atomix、Cordon、CoAgent 與 Shepherd 的整理顯示，現有 runtime 各自覆蓋不同切片：

- ACRFence 對 A1 是 partial；
- RAC 對 A4 是 partial；
- Atomix 涵蓋 A1/A3、A4、A5/A6，並在 assumptions 下 partial 涉及 A7；
- Cordon 對 A1/A3/A4/A5 是 partial；
- CoAgent 對 A7 是 partial；
- Shepherd 以 per-effect reversibility tiers 觀測 A7；
- 沒有列出的 runtime 完整覆蓋全部 A1–A8，也沒有 runtime 控制 A8。

作者明確把這個 mapping 稱為 conjectural scope/coverage，而不是 theorem。外部效應模型也排除 semantic planning error（例如把「台北」規劃成「東京」）、read-side anomalies、security/policy violations、contract misclassification、除 A7 外的 intra-execution ordering，以及 liveness。這些限制很重要：即使 boundary contract 完整，agent 仍可能做出錯的商業決策，或把一個合法但不該做的操作送出去。

## 程式碼與資料：哪些統計可以重現？

截至 2026-09-16，我直接檢查了作者的 [mcp-annotation-census repository](https://github.com/flame-stream/mcp-annotation-census)。repository 公開、MIT license、未 archived；主分支目前可取得，最新可核對的 commit 為 5c24643d447402fc7bf8096555f72859b2c126cb。README 說明它是一個單檔 Python tool，要求 Python 3.10+ 與 mcp>=1.25,<2，只呼叫 remote MCP 的 tools/list，不會呼叫或執行任何 tool。

artifact 狀態分成四類：

1. **Code：可取得**。census script 與執行說明在 GitHub repository，適合檢查方法、欄位解析與離線統計。
2. **Data：部分可取得**。repository 的 output_full2/registry_snapshot.json 是約 90 MB、標示 2026-07-27 snapshot 的 shipped snapshot；我也核對了 raw snapshot 與 tools.csv endpoint 可回應 range request。這讓離線重算成為可能，但不等於 registry 永遠不變。
3. **Model/checkpoint：不適用／未提供**。本研究不是訓練模型或比較 checkpoint 的 paper，沒有 model weights、inference endpoint 或 model benchmark。
4. **Demo：未提供 interactive demo**。repository 是分析工具；沒有把它包成可操作的 web demo。artifact 入口與 LICENSE 仍應按照 MIT 與 GitHub repository 的條款使用。

所以可重現的是 snapshot 上的 annotation census pipeline，不是「任何時間從 registry 得到相同 98,291」的保證。要重做完整數字，仍要鎖定 snapshot、MCP client version、匿名連線時刻、timeout/retry policy 與 registry 的可達性；不要把 remote reachability failure 直接當成 server 沒有 tool。

## Bloss0m 工程判斷：什麼時候適合用？

如果 tool 只讀取公開資料，unknown 的成本可能主要是 stale answer；仍要有 timeout、trace 與 freshness。但如果 tool 會扣款、改庫存、發信、刪檔或觸發 webhook，最小設計不應只有 idempotentHint：

- 為每個 logical operation 提供 client-supplied id、可重複查詢的 status/outcome endpoint，以及原始 outcome 的保留時間；
- 將「預覽／報價／dry-run」與「真正 externalize」分開，讓 agent 能先建立 quote 或 expiring hold；
- 對 compensation 宣告 target identity、前置條件、是否可重試，以及如何驗證 neutralization；
- 對跨 tool 流程使用 prepare/commit、staging 或 saga step，並把 partial commit、residue、reconciliation 納入 state machine；
- 對共享資源宣告 scope、版本、commutativity 或 mediator ownership，而不是只在 prompt 裡要求「小心競態」；
- 對已經可被外部 actor 看見的 effect，記錄 observation boundary 與 downstream reaction，讓 A8 成為顯式風險。

**何時不要使用這套 vocabulary 當成充分解法？** 如果問題是錯誤的目的地、錯誤的 SQL、權限濫用、提示注入或服務本身 liveness，A1–A8 不能取代 policy validation、semantic evaluation、authorization 與 availability engineering。它是一個 boundary lens，不是整個 agent safety program。

## 限制與下一步閱讀

**對論文的限制**：anomaly catalog 的 coverage 是分析性與 conjectural；沒有共同 runtime benchmark、production frequency measurement 或跨產業 trace。MCP census 只覆蓋能匿名連線的 remote subset，annotation value 也沒有被逐一人工驗證。A8 依賴外部可見性與 open-world actor；若實際系統沒有 visibility control，形式化的 repair 仍受限。另有幾個明確的 out-of-scope：semantic planning error、read-side anomaly、policy violation、錯誤契約分類、liveness 與一般 ordering。

**對採用者的限制**：不要先問「哪個 runtime 支援最多 anomaly」，而要先定義自己的 effect invariant。對付款系統，可能要求「每個 customer intent 最多一筆 settled charge」；對寄信系統，可能只能保證「最多一次送入 provider queue」，而不能保證收件人只看見一次。只有把 invariant 寫成可查詢狀態，才有辦法選 status、compensation 或 mediator。

下一步可讀 [Continuity Security 的 context contract](/paper-reading/45-continuity-security-context-contracts/)，看 agent memory 如何處理跨回合的 security state；再讀 [ReVA 的 reusable evidence views](/paper-reading/47-reva-reusable-evidence-views/)，把本篇的 effect history 對接到可審計的 evaluation view；若要回到更低層的 trace observation，讀 [Parsing the Stream](/paper-reading/43-parsing-the-stream-live-trace/)。

## 三個重點

1. **先核對實際結果**：代理收到的回覆可能和實際發生的事不同。流程中止或撤銷後，也要檢查還留下哪些影響。
2. **八種異常需要不同的處理方式**：冪等性只能處理部分重複執行問題。其他情況還需要查詢狀態、撤銷操作、暫存變更、檢查相依關係或協調共用資源。
3. **MCP 標註只能提示工具的預期行為**：要確認一筆操作只生效一次、所有步驟一起提交，或撤銷後能恢復原狀，還需要服務端提供相應的機制。

## 原始來源與延伸資料

- [arXiv abstract and metadata](https://arxiv.org/abs/2609.15397)
- [Full arXiv HTML, including Tables 1–4](https://arxiv.org/html/2609.15397)
- [Versioned PDF](https://arxiv.org/pdf/2609.15397v1)
- [MCP annotation census code and snapshot](https://github.com/flame-stream/mcp-annotation-census)
- [MCP specification revision 2025-03-26](https://modelcontextprotocol.io/specification/2025-03-26)

### 圖像說明

<!-- paper-reading-no-body-figures: arXiv:2609.15397v1 exposes no material figure assets; evidence is presented in Tables 1–4 only. -->

原論文 v1 主要用表 1 至表 4 呈現證據，正文沒有插圖。前面的旅程預訂流程圖由本站依第 2 節繪製。
