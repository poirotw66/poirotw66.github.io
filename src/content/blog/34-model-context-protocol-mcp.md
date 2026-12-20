---
title: "MCP 規格更新：無狀態核心、Tasks 與 Apps"
description: "新版 MCP 改變了遠端請求的處理方式。從負載平衡、長時間任務和互動介面，看升級前該測哪些相容性問題。"
pubDate: 2026-07-02
updatedDate: 2026-10-19
tldr:
  - "新版 MCP 允許不同伺服器執行個體接手後續請求。應用程式仍要保存任務進度、檢查權限，並防止重試造成重複寫入。"
audience:
  - "建置或營運 MCP client、server 與 Agent 平台的工程師"
  - "評估 MCP 升級、安全與相容性風險的平台架構師"
category: "AI Engineering"
tags: ["MCP", "AI Agent", "Cloud Native", "架構模式"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 2
kind: "article"
showToc: true
image: "/blog/34-model-context-protocol-mcp/title_image.webp"
---

同一個用戶端先後送出兩個請求，第一個交給伺服器 A，第二個交給伺服器 B，還能正常運作嗎？

Model Context Protocol（MCP）的 [2026-07-28 release note](https://blog.modelcontextprotocol.io/posts/2026-07-28/) 說明了新版協定怎麼處理這個問題。核心協定取消了強制的 `initialize`／`initialized` 握手流程，也不再要求 `Mcp-Session-Id`。每個請求都帶有處理它所需的資訊，負載平衡器就能把請求分派給不同的伺服器。

新版也透過擴充功能支援長時間任務和互動介面。用戶端、伺服器、SDK 和執行工具的應用程式（host）更新進度可能不同，升級時要逐一確認。

> **花花的一句話**
>
> 換一台伺服器也能接手請求，前提是它拿得到這次要用的資料，喵！🐾
>
> **花花的工程提醒**
>
> 每次呼叫工具時，仍要核對身分、權限、輸入、配額和核准條件。

## 1. 無狀態核心改變了什麼？

新版透過請求標頭和 `_meta` 傳遞協定版本、方法、工具名稱、用戶端資訊與支援的功能。用戶端可以先用 `server/discover` 查詢伺服器能力，後續請求不必每次都重新查詢。

負載平衡器不再需要把同一用戶端的請求固定送到同一台伺服器（sticky session），也省去為了傳輸層而維護共用工作階段儲存區的負擔。這讓系統更容易自動增減執行個體。即使其中一台故障，其他執行個體也能處理後續請求。

長時間任務的進度、使用者授權、流量限制、核准紀錄和交易狀態仍要持久保存。應用程式得明確管理這些資料，讓接手的伺服器查得到。

## 2. 升級前先測新舊版本能否互通

仍依賴握手流程或工作階段識別碼的舊用戶端，可能無法直接使用新版伺服器。先列出實際使用的用戶端、伺服器、SDK 和協定版本，再逐組測試。

| 驗收情境 | 測試重點 | 不應出現的狀況 |
| --- | --- | --- |
| 不同執行個體接手 | 同一用戶端的獨立請求由 A、B 處理 | 因沒有 sticky session 而失敗 |
| 缺失協定資訊 | 缺少必要版本、`_meta` 或 header | 伺服器略過檢查直接執行 |
| 跨租戶查詢 | 租戶 A 的身分請求租戶 B 資源 | 因移除 session 而越權 |
| 工具重試 | 對高影響工具重送請求 | 重複扣款、發布或寫入 |
| 新舊版互通 | 分別測試舊 handshake 與新協定 | 將 SDK 已更新誤判為 Host 已相容 |

上表是建議的回歸測試，本文沒有實際執行。對於會變更資料的工具，業務系統仍要界定每筆交易的範圍，並確保同一請求重送多次也只生效一次（冪等性）。

### 閘道還要檢查兩項變化

工具執行到一半若需要更多資訊，多輪請求（MRTR）可透過 `input_required` 和 `inputResponses` 要求及接收補充輸入。新版也能利用 `Mcp-Method`、`Mcp-Name` 這兩個 HTTP 標頭決定請求送往哪裡。

如果平台過去靠長連線或解析 JSON 內容分派請求，升級時要一併檢查閘道、網頁應用程式防火牆（WAF）、授權規則和稽核紀錄。

## 3. Tasks 讓工作在連線結束後繼續執行

編譯大型專案的時間可能超過一次 HTTP 請求的逾時上限。雙方支援 `io.modelcontextprotocol/tasks` 擴充功能時，伺服器可以先回傳任務識別資訊。用戶端稍後再用 `tasks/get` 取得進度或結果，或用 `tasks/cancel` 取消。擴充規格草案還定義了 `tasks/update`。

至於任務怎麼排隊和執行，伺服器端仍要安排佇列和排程，並決定以下事項。

- 怎麼產生難以猜測的任務識別碼？誰可以查詢或取消？
- 進度存在哪裡？重試時怎麼避免重複執行？
- 超過期限、取消或部分失敗時，已完成的工作怎麼處理？
- 結果和個人資料保留多久、何時刪除？
- 各租戶能同時執行多少任務？CPU、token 和費用有哪些上限？

## 4. MCP Apps 讓工具結果可以互動

透過官方擴充功能 [MCP Apps](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)，工具可以宣告 `ui://` 資源。支援這項功能的應用程式能在沙盒 iframe 裡顯示圖表、表單、儀表板或多步驟操作畫面。介面透過標準通訊機制與應用程式交換工具資料和後續操作訊息。

如果使用者只需要一句文字答案，未必值得另外做互動介面。即使決定加入 Apps，也要保留可讀的結構化結果，讓不支援的應用程式仍能完成主要工作。測試時記得檢查以下項目。

- iframe 的沙盒限制和內容安全政策（CSP）。
- `postMessage` 等訊息的來源和資料格式。
- 使用者透過介面觸發工具時，系統是否重新檢查權限。
- 系統如何過濾 HTML、網址、外部資源和使用者輸入。

## 5. 授權方式和逐步停用的功能

新版規格逐步改用 Client ID Metadata Documents（CIMD），並將 Dynamic Client Registration 標為即將淘汰。憑證必須綁定簽發者。Roots、Sampling、Logging 和舊版 HTTP+SSE 傳輸方式也進入淘汰期，官方說明保留至少 12 個月供使用者轉換。

移除舊功能前，先核對雙方宣告的協定版本和 SDK 支援程度，列出仍依賴舊功能的用戶端。即使程式能編譯，也要在實際應用程式測試 Tasks 和 Apps，並確認授權伺服器支援新版用戶端資料與簽發者綁定。

## 6. 企業可以怎麼分批升級？

| 階段 | 主要工作 | 如何驗收 |
|---|---|---|
| 盤點 | 列出用戶端、伺服器、SDK、傳輸方式和擴充功能 | 確認各元件依賴哪些版本 |
| 雙版本測試 | 分別執行舊版和新版的協定測試 | 比較每個工具成功、失敗與逾時的結果 |
| 移出工作階段資料 | 將進度和交易紀錄改存於應用層 | 換一台伺服器也能接手 |
| 安全審查 | 檢查身分、授權、配額和稽核 | 越權或跨租戶存取必須遭拒 |
| 分批上線 | 按用戶端或租戶升級，保留回復舊版的方式 | 追蹤錯誤率、延遲和任務完成率 |

若只在本機用 stdio 連接伺服器，遠端傳輸改為無狀態的好處可能有限。跨區域、服務多個租戶且需要自動擴縮的平台，則更值得評估。

## 7. 哪些問題仍要由團隊處理？

MCP 規範了怎麼查找和呼叫工具。模型會不會選錯工具、參數有沒有填對、工具是否受到提示詞注入影響，以及回傳結果是否正確完整，仍要另外測試。高風險操作也得檢查授權、重試和資料使用規則。

實作時可參考[企業 AI Agent 安全架構](/blog/43-enterprise-ai-agent-security/)規劃權限控管，再依[AI Agent 實戰指南](/blog/64-ai-agent-guide/)評估工具選擇和執行結果。想比較 Skills 與 MCP 的分工，可以讀[Agent 時代的四種擴充能力](/blog/29-agent-era-skills-subagents-commands-hooks/)。

## 官方資料

- [MCP：The 2026-07-28 Specification](https://blog.modelcontextprotocol.io/posts/2026-07-28/)
- [MCP Apps official extension](https://apps.extensions.modelcontextprotocol.io/)
- [MCP Tasks official extension](https://tasks.extensions.modelcontextprotocol.io/)
- [Model Context Protocol specification](https://modelcontextprotocol.io/specification/2026-07-28)
