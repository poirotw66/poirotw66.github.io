---
title: "GitLab Orbit：讓 AI Agent 查詢程式碼與 SDLC 關聯"
description: "GitLab Orbit 將程式碼與軟體生命週期資料建成可查詢圖譜；本文釐清 Remote、Local、MCP 介面與 Beta／Experiment 成熟度。"
pubDate: 2026-07-02
updatedDate: 2026-12-12
revisionSummary: "補上實作案例「誰還在呼叫舊函式？本機和遠端為什麼查到不同答案？」。"
tldr:
  - "Orbit Remote 整合跨專案的程式碼與 SDLC 資料；Orbit Local 則在本機以 DuckDB 索引工作目錄，兩者能查到的內容也不同。"
  - "Remote 使用 GitLab 的圖譜查詢格式，Local 可執行唯讀 SQL；Local MCP 仍是 Experiment，不宜直接視為生產級依賴。"
audience:
  - "評估程式碼知識圖譜與 AI coding agent 上下文的工程團隊"
  - "需要判斷 Orbit 導入邊界、權限與成熟度的平台負責人"
category: "AI Engineering"
tags: ["AI Agent", "MCP", "Knowledge Graph", "Enterprise AI"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 20
kind: "article"
showToc: true
image: "/blog/36-gitlab-orbit/title_image.webp"
---
哪次變更造成這場故障？誰核准了變更？哪些服務受到影響？要回答這些問題，通常得把程式碼、合併請求、建置與部署紀錄、問題單和安全檢查結果放在一起看。

[GitLab Orbit](https://docs.gitlab.com/orbit/)的方向，是把程式碼結構與軟體開發生命週期（SDLC）資料建成可查詢的知識圖譜。不過它仍處於快速演進期：Remote 已被 GitLab 稱為 public beta，部分 CLI 與 Local MCP 文件仍標示 Experiment。準備用在正式環境前，先確認團隊需要的功能目前支援到什麼程度。

> **花花的一句話**
>
> 先讓 Agent 沿著圖譜找到可疑的變更，再回 GitLab 核對當時的部署紀錄，喵！🐾

## Remote 和 Local 各能查到什麼？

| 面向 | Orbit Remote | Orbit Local |
| --- | --- | --- |
| 資料範圍 | GitLab 群組、專案及 SDLC 資料 | 本機工作目錄中的 repository |
| 儲存與查詢 | GitLab 服務端以 ClickHouse 建圖，使用圖譜查詢格式、REST、CLI 或整合介面 | 本機 DuckDB，可用 SQL、CLI 與 Local MCP |
| 適合情境 | 跨專案依賴、事件調查、組織級脈絡 | 本機程式碼探索、離線或低延遲查詢 |
| 成熟度注意 | Remote 仍在測試，部分功能需要另行啟用 | Local MCP 文件標示 Experiment |

依[GitLab 發布說明](https://about.gitlab.com/blog/introducing-gitlab-orbit/)，Remote 透過資料異動擷取（CDC） 將 SDLC 資料寫入 ClickHouse，並解析多種程式語言；對外提供 Cypher-like DSL、MCP、REST 與 CLI。這不等於使用者能在 Remote 任意執行標準 Cypher。

Local 則依[官方 CLI 文件](https://docs.gitlab.com/orbit/local/access/cli/)把圖譜放在本機 DuckDB，支援 `orbit schema` 與 `orbit sql`。選用 Remote 或 Local 時，使用的資料庫也就跟著決定了。

## 查詢前先確認資料結構

Orbit 公開文件會持續更新可索引資料與 schema。實作時應用 CLI 或 MCP 的 schema 工具讀取當前表格、欄位與關係，而不是假設存在 `CodeNode`、`ActionNode`、`IdentityNode` 等固定類別。

可以依序做以下檢查。

1. 確認 Local 或 Remote，以及目前索引涵蓋哪些 repository／branch。
2. 讀取 schema 或 Remote 查詢文件。
3. 用小範圍、可驗證的問題測試結果。
4. 回到 GitLab 原始物件核對 commit、merge request 與 pipeline 狀態。

如果圖譜查不到預期的結果，先檢查索引是否落後、目前帳號是否有權限，以及目標分支是否已納入索引。也可能是建圖時把關係連錯了。

## 透過 MCP 接入 Cursor

[Orbit Local MCP 文件](https://docs.gitlab.com/orbit/local/access/mcp/)列出的 Cursor 設定透過標準輸入與輸出（stdio）連線，不必填寫遠端網址：

```json
{
  "mcpServers": {
    "orbit-local": {
      "type": "stdio",
      "command": "orbit",
      "args": ["mcp", "serve"]
    }
  }
}
```

連線後，Agent 可看到 `index`、`get_graph_schema` 與 `run_sql` 等工具。`run_sql` 是唯讀查詢，且回傳量有限；正式使用時仍要限制可索引目錄、審查工具權限，並把查詢結果當成調查線索而非最終真相。

> **花花的工程提醒**
>
> Local MCP 目前是 Experiment。導入前要驗證版本、索引範圍、權限繼承、更新延遲與失敗回復，不要讓 Agent 因為「查得到圖譜」就跳過原始紀錄核對。

## 哪些任務適合先試？

先挑一個平常得翻好幾頁 GitLab 才查得到答案的問題，例如判斷事故影響範圍、追蹤程式變更，或找出大型專案裡某個函式的呼叫位置。這類問題容易回到原始紀錄核對。如果團隊對服務可用性有嚴格要求、需要涵蓋所有分支或長期穩定的 API，則得先確認目前版本是否符合需求。

想先理解 Agent 如何選工具與控制工作流程，可看[AI Agent 實戰指南](/blog/64-ai-agent-guide/)；若要理解 MCP 的協議邊界，接著讀[MCP 架構與安全限制](/blog/34-model-context-protocol-mcp/)。

## 誰還在呼叫舊函式？本機和遠端為什麼查到不同答案？

先挑一個自己維護的小專案。假設付款頁和批次工作原本都呼叫同一個格式化函式，這次提交只把批次工作改到新版。把修改前後的提交代號、兩個檔案位置和預期關係寫進測試筆記，再問兩端「誰還呼叫舊函式？」下表列出幾種假設情況，供測試時參考。

| 觀察 | 先排除的變因 |
| --- | --- |
| 本機只列付款頁，遠端還有批次工作 | 確認本機是否含未提交修改，遠端資料對應哪個提交 |
| 兩邊都少了付款頁 | 直接打開呼叫位置，檢查是否經別名或包裝函式轉接 |
| 遠端沒有這個專案 | 先確認目前帳號能讀取的專案範圍 |

我會保留各端實際使用的查詢和原始回傳，最後才讓助理摘要。兩端可用的介面可能不同，比較時把輸出整理成「檔案路徑、符號、關係方向」三欄。若只比筆數，一個漏掉的呼叫和一個多算的同名函式剛好會互相掩蓋。

再加一個反例。在無關模組放入同名函式，預期它不會被列為付款流程的依賴。若回傳只表達字串相符，就把它列為待查候選，別據此直接刪除舊函式。

## 主要來源

- [GitLab：Introducing GitLab Orbit](https://about.gitlab.com/blog/introducing-gitlab-orbit/)
- [GitLab Docs：Orbit indexed data](https://docs.gitlab.com/orbit/indexed-data/)
- [GitLab Docs：Orbit Local CLI](https://docs.gitlab.com/orbit/local/access/cli/)
- [GitLab Docs：Orbit Local MCP](https://docs.gitlab.com/orbit/local/access/mcp/)
