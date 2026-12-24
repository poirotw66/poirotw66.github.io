---
title: "Learn New Words 02：20 個把 AI 軟體需求寫得更精準的工程概念"
displayTitle: "Learn New Words 02：把需求寫到能驗收"
description: "從工單介面到新版發布，掌握 20 個工程概念的適用情境、取捨與可直接用的 AI prompt。"
pubDate: 2026-12-24
updatedDate: 2026-12-24
tldr:
  - "沿著工單生命週期，練習用工程詞彙指定操作結果、故障行為、遷移方式和上線證據。"
  - "每個概念附適用情境、取捨與可直接交給 AI 的 prompt。"
  - "挑一個能對應目前問題的詞，再明定怎麼驗收。"
audience:
  - "用 AI 修改軟體、審查實作或撰寫驗收條件的工程師"
category: "AI Engineering"
tags: ["AI Agent", "Agentic Coding", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/163-learn-new-words-engineering-prompts/title_image.webp"
imageAlt: "花花把愛心拼片嵌入木板"
---

兩位客服同時開啟同一張工單。第一位把優先順序改成「緊急」，第二位編輯說明後按下儲存。若第二次提交帶著整份舊資料，工單就可能悄悄變回原本的優先順序。

「修掉偶爾覆蓋資料的問題」之外，知道 **Optimistic Concurrency Control** 後，你可以指定版本檢查，接著決定衝突時怎麼保留草稿，最後要求 AI 用兩個客戶端重現。這個詞同時改變了實作、失敗行為和驗收方式。

[上篇談概念詞彙如何擴大能想像的需求](/blog/162-learn-new-words/)。那篇的愛心示範談 **Optimistic UI**，問的是畫面何時更新。這篇的工單衝突問的是伺服器何時接受更新。兩個問題可以同時出現在一個產品裡，也值得分別寫進需求。

以下用企業工單系統串起 20 個概念。情境是示例，prompt 可以直接貼進 coding agent，再用你的實際路徑、資料量和現有基準補足細節。

## 操作發生後，使用者會看到什麼？

從搜尋、開啟對話框到儲存編輯，先說清楚使用者可以觀察到哪些結果。畫面有更新，焦點、資料版本和回應時序也可能各有問題。

### 1. Focus Management｜焦點管理

**適用情境**　使用者用鍵盤開啟工單對話框，需要知道焦點落在哪裡，關閉後也要能接著操作。

**取捨**　可沿用成熟的對話框元件處理鍵盤循環；初始焦點與觸發按鈕消失後的落點，仍要依流程決定。 [W3C Modal Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

**可直接使用的 prompt**

```text
Fix keyboard focus in the ticket dialog. Choose an appropriate initial
focus, keep Tab and Shift+Tab inside the modal, and restore focus to the
opener on close. If the opener no longer exists, focus the next logical
control. Verify both close paths using only the keyboard.
```

### 2. Accessible Status Messages｜無障礙狀態訊息

**適用情境**　搜尋有了結果或工單存檔成功時，螢幕閱讀器使用者也需要知道發生了什麼。

**取捨**　可在維持焦點的情況下宣告結果。逐字搜尋或串流回應若每更新一次都宣告，可能干擾目前操作。 [WCAG 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

**可直接使用的 prompt**

```text
Use a polite status region for save confirmations and search results.
Announce the count once when the latest query settles, without moving focus.
Verify with a screen reader and report any unverified behavior.
```

### 3. Request Cancellation｜請求取消

**適用情境**　搜尋字串從 `vpn` 改成 `vpn mac` 時，舊請求已經失去用途，晚到的結果還可能覆蓋新結果。

**取捨**　取消 fetch 可以停止用戶端等待。下游能否停止得看它是否收到並遵守取消訊號，已提交的副作用則需要另外處理。 [MDN AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)

**可直接使用的 prompt**

```text
Cancel the previous search fetch on query change or view unmount. Guard
rendering so a late response cannot overwrite the newest results. Test a
slow first request, a fast second request, and cancellation without an error
toast.
```

### 4. Interaction to Next Paint (INP)｜互動到下一次繪製

**適用情境**　工單列表的 API 回得很快，但篩選後畫面很久才動。可拆開輸入等待、事件處理和呈現延遲，找出時間花在哪裡。

**取捨**　把長工作拆開可能讓畫面更早更新，也可能讓全部工作更晚完成。實驗室重現有助找原因，現場 INP 用來觀察真實使用情況。 [web.dev Optimize INP](https://web.dev/articles/optimize-inp)

**可直接使用的 prompt**

```text
Profile opening and filtering the ticket list on a representative dataset.
Measure input delay, processing duration, and presentation delay. Fix the
largest measured contributor and report before and after timings under
identical conditions. Report field INP separately if available.
```

### 5. Optimistic Concurrency Control｜樂觀併發控制

**適用情境**　兩位客服同時編輯同一張工單。提交時比對版本，可以避免後送出的修改直接蓋過先前儲存的資料。

**取捨**　編輯期間無須長時間持有鎖。遇到衝突時，要保留草稿並提供重新載入、比較或合併的路徑。 [MDN If-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match)

**可直接使用的 prompt**

```text
Load the same ticket in two clients and capture its strong ETag. Require
If-Match and check the version atomically with the write. Save an urgent
priority in client A, then edit the description in stale client B. Verify
HTTP 412, an intact draft in B, and the urgent priority on a fresh read.
Reapply the draft against the latest version and verify both changes
persist.
```

## 下游出問題時，流程怎麼收尾？

以建單為例，供應商反覆逾時、資料庫提交後程式崩潰、同一筆附件處理一直失敗，分別需要決定何時停止呼叫、如何補送事件，以及如何隔離問題訊息。

### 6. Circuit Breaker｜斷路器

**適用情境**　工單供應商持續逾時。先暫停送出呼叫，等一段時間後用少量請求探測服務有沒有恢復。

**取捨**　能縮短故障期間的等待並減少下游負載。門檻太低可能誤開，冷卻時間太長則會延後恢復。 [Azure Circuit Breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)

**可直接使用的 prompt**

```text
Add a circuit breaker around ticket-provider calls. Define which failures
count, expose state transitions, and cap half-open probes. Return an
explicit unavailable result while open. Use a fake clock to verify opening,
cooldown, recovery, and a failed probe.
```

### 7. Retry Budget｜重試預算

**適用情境**　前端、API 與 SDK 都在重試。下游一旦出錯，一次操作就可能變成多次呼叫。

**取捨**　限制重試量能控制額外負載。預算耗盡後，有些本可再試成功的請求會提早失敗。 [Google SRE Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)

**可直接使用的 prompt**

```text
Trace retries across the client, API, and SDK. Assign retry ownership to one
layer, enforce a shared retry budget over a defined interval, and honor the
original request deadline. Retry only eligible operations. Simulate
sustained failure and report actual downstream attempts.
```

### 8. Request Coalescing｜合併並行請求

**適用情境**　熱門知識庫項目的快取到期，許多查詢同時讀取同一份資料。讓同一個 key 的等待者共用一次讀取。

**取捨**　上游呼叫會減少，等待者也會共用那次讀取的延遲或錯誤。合併 key 要包含影響結果的租戶與權限範圍。 [AWS Caching Challenges and Strategies](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)

**可直接使用的 prompt**

```text
Coalesce concurrent cache misses by resource, tenant, and effective
authorization scope. Share one upstream fetch per in-flight key. Release
waiters and clear the entry on success or failure. Verify same-key
coalescing, cross-tenant isolation, and recovery after an upstream error.
```

### 9. Transactional Outbox｜交易式 Outbox

**適用情境**　資料庫已經建立工單，程式卻在發布建單事件前崩潰。可以在同一筆交易寫入工單與待發布事件。

**取捨**　事件可以等背景程序發布，但要管理積壓和清理。發布後、標記完成前若崩潰，仍可能重複投遞。 [AWS Transactional Outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)

**可直接使用的 prompt**

```text
Persist the ticket and outbox event in one database transaction. Publish
committed events from a retryable relay and deduplicate consumption using
stable event IDs. Test crashes before publication and after publication but
before marking the event dispatched.
```

### 10. Dead-Letter Queue (DLQ)｜死信佇列

**適用情境**　壞掉的附件處理訊息一直重試。達到上限後把它移到死信佇列，讓後續工作繼續。

**取捨**　可留存失敗訊息供排查與重送，但要負責告警、保留期限及個資處理。有嚴格順序要求的工作要先定義如何處理缺口。 [AWS SQS Dead-Letter Queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)

**可直接使用的 prompt**

```text
Move attachment jobs to a DLQ after the configured attempt limit. Record the
job ID and sanitized failure reason, alert on arrivals, and document
single-job redrive after repair. Verify that a failing job is isolated and
that later valid jobs complete where ordering permits.
```

## 系統有人在用時，怎麼改介面或換實作？

先寫出過渡期間允許哪些版本共存，再說清楚舊行為要保留多久、跨服務的部分完成狀態誰負責處理。

### 11. Expand and Contract｜先擴充、再遷移、最後移除

**適用情境**　要改名 API 欄位，但新舊客戶端會同時上線。先讓兩種格式都能運作，遷移後再清掉舊格式。

**取捨**　能分段部署與回退。相容期要處理雙欄位衝突，最後收尾也要有呼叫端使用證據。 [Martin Fowler Parallel Change](https://www.martinfowler.com/bliki/ParallelChange.html)

**可直接使用的 prompt**

```text
Rename assigned_user to assignee using expand and contract. Inventory
callers, add compatible support for both field names, and define how
conflicting inputs are handled. Verify old and new clients. State the caller
evidence needed before removing the old field.
```

### 12. Anti-Corruption Layer｜防腐層

**適用情境**　外部 ITSM 的狀態與錯誤語意和內部工單不同，轉譯可以集中在整合邊界。

**取捨**　核心模型不必跟著供應商格式改動。轉譯層要維護映射，也要處理兩邊沒有對應語意的狀態。 [Azure Anti-Corruption Layer](https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer)

**可直接使用的 prompt**

```text
Translate vendor ITSM payloads into domain types at the integration
boundary. Define status, identifier, and error mappings. Surface unknown
statuses explicitly. Test missing fields and unfamiliar statuses and check
that vendor codes stay within the integration layer.
```

### 13. Branch by Abstraction｜透過抽象逐步替換實作

**適用情境**　要更換工單儲存後端，開發仍在繼續。先讓呼叫端經過共同介面，再引入候選實作。

**取捨**　切換工作可以分段整合。短期要支援兩套實作，且介面要能維持呼叫端依賴的行為。 [Martin Fowler Branch By Abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html)

**可直接使用的 prompt**

```text
Introduce a ticket storage interface around the current backend and migrate
callers to it. Add the replacement behind the same interface and run both
through shared behavioral tests. Explain how cutover and rollback will
preserve writes made after the switch.
```

### 14. Consumer-Driven Contract Testing｜消費端驅動的契約測試

**適用情境**　前後端分開發布。工單介面依賴的欄位或錯誤碼，可以由消費端寫成契約，再交由提供端 CI 驗證。

**取捨**　能提早發現已表達的介面不相容。跨服務的完整業務結果和實際部署設定仍需各自驗證。 [Pact Documentation](https://docs.pact.io/)

**可直接使用的 prompt**

```text
Turn the ticket UI's actual expectations for success, validation errors, and
version conflicts into consumer contracts. Verify the contracts against the
provider in CI. Demonstrate that changing a required response field fails
verification.
```

### 15. Saga｜跨服務流程與補償動作

**適用情境**　建單、關聯附件、派工跨越多個服務。派工失敗時，已成功的步驟需要有業務上合理的處置。

**取捨**　可為每一步定義重試與補償。補償也可能失敗，已發出的通知可能只能追加修正。 [AWS Saga Orchestration](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html)

**可直接使用的 prompt**

```text
Model ticket creation, attachment linking, and assignment as a persisted
saga. Specify which steps can be compensated, which require manual
resolution, and what the user sees. Verify restart after each step,
duplicate delivery, and a failed compensation.
```

## 新版上線後，要看到什麼才擴大？

開放功能、送出真實流量、蒐集可用證據是不同的部署決策。先決定哪群人會受影響，再決定觀察哪些結果、什麼時候該停。

### 16. Feature Flag｜功能開關

**適用情境**　新版派工已隨程式部署，想先讓內部客服試用，再逐步擴大開放範圍。

**取捨**　開放時間可和部署分開。每個旗標都增加要支援的執行路徑，暫時性旗標也需要清理條件。 [Martin Fowler Feature Toggles](https://martinfowler.com/articles/feature-toggles.html)

**可直接使用的 prompt**

```text
Put the new assignment flow behind a server-side feature flag with stable
cohort assignment and the existing flow as the default. Verify both states
and define what happens to in-progress work when disabled. Record the owner
and flag removal condition.
```

### 17. Canary Release｜金絲雀發布

**適用情境**　先讓少量真實使用者走新版建單，再根據觀察結果決定是否擴大流量。

**取捨**　能縮小初期影響範圍。但流量太小、觀察太短或使用者不具代表性時，罕見問題可能等到擴量才出現。 [Google SRE Canarying Releases](https://sre.google/workbook/canarying-releases/)

**可直接使用的 prompt**

```text
Design a canary for ticket creation. Compare success rate, duplicate rate,
and p95 latency with a concurrent control. State the smallest regression
worth detecting. Use that and baseline traffic and variability to justify
sample size, observation window, and rollback rules. Identify missing data
and define when to pause for more evidence.
```

### 18. Shadow Traffic｜影子流量

**適用情境**　想用真實搜尋請求比較候選版本。使用者由現行版本服務，候選版只接收複製流量供觀察。

**取捨**　可觀察真實輸入分布，也會多用資源。要控制複製的資料，並隔離候選版的寫入與通知。 [Istio Traffic Mirroring](https://istio.io/latest/docs/tasks/traffic-management/mirroring/)

**可直接使用的 prompt**

```text
Mirror an approved sample of read-only search requests to the candidate
service. Keep the primary response authoritative, cap shadow concurrency,
and verify that the candidate cannot write or send notifications. Compare
latency and top-result differences using sanitized telemetry.
```

### 19. Error Budget｜錯誤預算

**適用情境**　團隊要在繼續發布和改善可靠性之間分配時間，可以用服務水準目標（SLO）允許的失敗量做依據。

**取捨**　決策能有共同尺度。若只算 API 的 HTTP 200，請求成功回應卻沒建單的情況可能被漏掉。 [Google SRE Error Budget Policy](https://sre.google/workbook/error-budget-policy/)

**可直接使用的 prompt**

```text
Propose an error-budget policy for ticket submission. Define an eligible
submission and a good outcome from the user's perspective. Use baseline data
to propose the SLO, measurement window, and rule for pausing risky releases.
Show how the dashboard represents zero traffic.
```

### 20. Context Propagation｜追蹤上下文傳遞

**適用情境**　建單從 Adapter 經過 API、佇列和 Worker。需要沿著同一次操作找出延遲和失敗在哪一段。

**取捨**　能保留跨服務的因果線索。佇列重試與批次工作要決定 span 關係，傳遞資料也要排除敏感內容。 [OpenTelemetry Context Propagation](https://opentelemetry.io/docs/concepts/context-propagation/)

**可直接使用的 prompt**

```text
Propagate W3C trace context from the ticket API through the queue to the
worker. Document when to use parent-child relationships or span links for
asynchronous work. Keep ticket content out of baggage. Demonstrate trace
continuity for one successful job and one retried job.
```

> **花花的工程提醒**
>
> 影子流量能告訴你首筆搜尋結果有多常改變。要判斷有沒有進步，還得抽樣回看使用者的原始問題，比較兩筆結果能否解題。記得保留「一樣好」和「兩筆都沒幫助」的判斷。

## 學會一個詞以後，寫下你要看的證據

上篇用五個問題記一個詞：定義、問題、機制、取捨和 prompt。這篇加上第六個：**Evidence（驗收證據）**。要修資料覆蓋，就看兩個客戶端如何儲存同一版本。要降低互動延遲，就看相同資料和裝置條件下的前後量測。要擴大發布，就先寫好觀察範圍、樣本門檻和停止條件。

回到開頭的兩位客服。收到 HTTP 412，代表伺服器拒絕了舊版本的寫入。接著讓第二位客服把草稿套用到最新版本，存檔後重新打開工單。看到說明已更新、優先順序仍是「緊急」，才知道兩個人都能把工作做完，彼此的修改也都留了下來。
