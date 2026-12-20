---
title: "Google Cloud Data Agent Kit 導入指南：從查資料到提出修復建議"
description: "Data Agent Kit 把資料工程指引和 MCP 工具帶進開發環境。從查詢資料到修復管線，哪些工作可以交給 Agent，哪些仍要人工核准？"
pubDate: 2026-07-09
updatedDate: 2026-08-09
tldr:
  - "先讓 Agent 查資料目錄、草擬 SQL，再到隔離環境測試。等查詢成本、權限和資料品質都能驗證，再開放它提交修復建議。"
audience:
  - "評估 Agentic Data Engineering 與 Google Cloud Data 工具的工程師"
  - "負責資料治理、平台安全、FinOps 與生產工作流的技術主管"
category: "AI Engineering"
tags: ["AI Agent", "Google Cloud", "Data Engineering", "MCP"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 7
kind: "article"
showToc: true
image: "/blog/44-data-agent-kit/title_image.webp"
---

資料管線半夜失敗，值班工程師打開開發工具，想先知道哪個步驟出錯、最近改過哪些程式，以及有沒有辦法重現。這些調查工作可以請 Agent 協助。至於修正後能不能直接部署，還要看測試結果和團隊的核准流程。

Google Cloud 在 2026 年 5 月公開的 [Data Agent Kit](https://cloud.google.com/blog/products/data-analytics/data-agent-kit-brings-data-skills-and-tools-to-your-ide-or-cli) 是一組資料工程和資料科學開源工具，可以在 VS Code、Claude Code、Codex 和 Gemini CLI 等環境使用。官方示範涵蓋資料探索、分析、模型訓練、故障排查和透過 Git 復原。截至 2026 年 8 月 9 日，這套工具仍在預覽階段。

> **花花的一句話**
>
> Agent 可以幫忙查哪一步壞了，至於修好後誰能按下部署鍵，要先講清楚，喵！🐾
>
> **花花的工程提醒**
>
> 把 Agent 寫的 SQL、資料管線和修復 PR 當成待審的提案。執行前先核對權限、查詢成本、資料品質、來源和復原方法。

## 三種元件各自負責什麼？

### Skills 提供需要時才讀的指引

Skills 整理了查詢最佳化、機器學習、資料轉換（ELT）、品質驗證、資料漂移、治理和除錯的做法。Agent 可以等任務需要時再查閱。例如，Skill 可以說明怎麼檢查 BigQuery 查詢計畫，卻不會因此取得正式資料集的寫入權限。

### MCP 工具負責連接資料服務

透過 Model Context Protocol（MCP），Agent 可以連接 BigQuery、AlloyDB 和 Cloud Storage，查詢資料表結構、執行分析或建立檔案。團隊仍得設定 IAM、服務帳號、資料集政策、虛擬私有雲（VPC）和稽核紀錄。

每個工具都要限制可以存取的專案和資料集，分開設定讀寫權限、掃描量、逾時和同時執行的工作數。修改資料表結構、更新內容或部署服務之前，也要確認哪些操作需要人工核准。

### 外掛和擴充套件讓工程師沿用現有工具

在編輯器或命令列直接使用這些功能，就能少做幾次手動複製資料表結構的工作。安裝前也要檢查套件來源、固定版本，並安排更新流程，以降低本機憑證外洩、供應鏈異動和提示詞注入的風險。

## 一句「幫我做詐欺偵測」，背後有哪些工作？

在 Google 的示範裡，原始交易資料放在 Cloud Storage。Agent 要建立 Spark 筆記本，把資料寫進 Iceberg 和 BigQuery，用 dbt 清理並合併資料表，再訓練模型，把預測結果寫進 Spanner。整個流程可以拆成以下步驟。

```mermaid
flowchart TB
    A[Intent 與限制] --> B[Discovery 與 Lineage]
    B --> C[產生可 Review 的 Plan]
    C --> D[受限環境執行]
    D --> E[資料品質與成本驗證]
    E --> F[人工審批與發布]
```

如果要在正式環境使用，每一步都得留下可以核對的紀錄。

- **探索資料。** 誰負責維護資料？資料如何分類、從哪裡來、上次更新是什麼時候？
- **擬定計畫。** 輸入和輸出的格式為何？預計掃描多少資料？失敗後如何回復？
- **執行。** 是否在獨立專案中使用最小權限憑證？資源和執行時間有沒有上限？
- **驗證。** 核對列數、空值、重複值和資料表結構，檢查分布變化與業務規則。
- **發布。** 記錄審核者、部署檔案的摘要值、部署結果和上線後的監控指標。

## 自然語言轉 SQL，哪裡容易出錯？

Google 表示，Data Agent Kit 使用與 Conversational BigQuery 和 Looker 類似的 Gemini 技術，將自然語言轉成 SQL，協助使用者探索、查詢和視覺化資料。

SQL 即使可以執行，也可能選錯同名資料表、時間欄位或連接鍵，漏掉指標定義和列級權限限制，甚至掃描過多資料或回傳敏感欄位。

可以先開放整理過的語意層或唯讀副本。執行前先試算成本，限制允許的查詢和回傳列數，並遮蔽敏感欄位。對重要分析，還要保存 SQL、參數、資料集快照和結果來源。

## 資料管線出了錯，Agent 可以做到哪一步？

Google 示範了如何讓 Agent 調查故障、提出修正並測試，再透過 Git 復原。若要試用，我會這樣安排分工。

1. 唯讀診斷工具收集執行紀錄、工作資訊和近期部署紀錄。
2. Agent 提出可能原因，列出支持與反駁這個推測的證據。
3. 在獨立分支和隔離專案裡套用修正，執行回歸測試。
4. 依政策確認是否需要資料負責人、資安人員或值班工程師核准。
5. 由部署系統發布已核准的版本。對話中的 Agent 只能提交修復 PR。
6. 檢查服務是否恢復。若未恢復，退回舊版並保存事故時間軸。

## 安裝時要記錄哪些版本？

官方 [GoogleCloudPlatform/data-agent-kit](https://github.com/GoogleCloudPlatform/data-agent-kit) 儲存庫提供入門套件、產品外掛、MCP 伺服器、評測和監控工具的連結。發布頁也列出 VS Code Marketplace、VSX、命令列和 Claude Code 外掛的安裝方式。

各元件的授權條款、更新頻率、預覽狀態和 API 需求可能不同。建議逐項記錄以下資訊。

- 每個外掛、Skill 和 MCP 伺服器的來源、提交版本或套件版本。
- 使用的 Google Cloud API、IAM 角色和區域。
- 模型、工具和資料處理費用的上限。
- 評測資料、預期結果和負責回復舊版的人員。
- 各項預覽功能停用時的替代方案。

## 90 天試用計畫

如果團隊已有權限管理、資料目錄、持續整合和沙盒環境，可以挑重複性高的工作試用，例如搜尋資料、草擬查詢、建立筆記本範本或初步排查故障。若資料沒人負責、正式環境共用憑證，或缺少成本限制和品質測試，建議先處理這些問題。

1. **前 30 天只讀取資料。** 開放目錄搜尋、查詢建議和文件撰寫，同時蒐集失敗案例。
2. **第 31 至 60 天在沙盒執行。** 使用非正式環境的專案，加入查詢預算、資料表結構測試和人工審查。
3. **第 61 至 90 天開放提交 PR。** Agent 可以修改資料管線、dbt 或筆記本。部署仍由負責人核准，再交給既有 CI/CD 流程執行。

最後再看正確率、節省時間、重工量、成本和事故紀錄，決定是否擴大權限。

更完整的治理框架可讀 [Enterprise AI 平台治理](/blog/39-enterprise-agentic-ai-governance/)；工具協議邊界見 [MCP 2026-07-28](/blog/34-model-context-protocol-mcp/)；若要理解 Skills 與 Harness 的關係，可接著看 [Harness Engineering 怎麼讀：長任務 Agent 的設定與驗證](/blog/13-harness-engineering-reading-map/)。

## 官方資料

- [Google Cloud Blog：Data Agent Kit brings data skills and tools to your IDE or CLI](https://cloud.google.com/blog/products/data-analytics/data-agent-kit-brings-data-skills-and-tools-to-your-ide-or-cli)
- [GoogleCloudPlatform/data-agent-kit](https://github.com/GoogleCloudPlatform/data-agent-kit)
- [Google Cloud Agentic Data Cloud](https://cloud.google.com/data-cloud)
- [Model Context Protocol](https://modelcontextprotocol.io/)
