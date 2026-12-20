---
title: "GitHub Agentic Workflows：Agentic CI 跑通了，上線前還要檢查什麼？"
description: "Agentic CI 上線後，怎麼查執行紀錄、限制工具存取、評分、追蹤成本和處理事故？從 gh-aw v0.89.17 的變更紀錄看 MCP Gateway 和防火牆各自的作用。"
pubDate: 2026-09-22
updatedDate: 2026-09-22
tldr:
  - "Agentic CI 上線後，每次執行都要遵守權限限制、留下可稽核的紀錄，並按同一套標準評分。出錯時，還得有人接手處理。"
  - "gh-aw v0.89.17 更新了日誌快取、多目標排程的公平性、MCP Gateway 和 AWF 版本，也調整了原生工具呼叫的評分方式與 AIC 用量計算。"
  - "模型別名和價目表只能用來估算成本。要知道實際花費，還得分別追蹤模型單價、token 用量、重試次數和工具流量。"
  - "本文核對了 GitHub 專案的版本公告、PR、工作流程與事故紀錄。這些資料都來自專案團隊，可靠性仍需獨立測試。"
audience:
  - "設計 Agentic CI、AI workflow runtime 與 MCP 平台的工程師"
  - "需要把 Agent demo 接上稽核、成本、評測與 on-call 流程的平台與 SRE 團隊"
category: "Cloud & Platform"
tags: ["AI Agent", "Platform Engineering", "MCP", "Evaluation", "Governance"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 17
kind: "article"
showToc: true
image: "/blog/116-github-agentic-workflows-runtime-contract/title_image.webp"
---

Agentic CI 最容易被誤判的時刻，是第一次成功跑完的時候。Workflow 能收事件、叫模型、呼叫工具、開 issue，看起來已經是一個產品；但正式環境真正需要的不是「它會不會跑」，而是每次跑完能不能說清楚發生了什麼、為什麼被允許、如何被評分、花了多少資源，以及失敗後誰接手。

GitHub Agentic Workflows（`gh-aw`）在 [2026 年 9 月 21 日的 weekly update](https://github.github.com/gh-aw/blog/2026-09-21-weekly-update/) 裡，說明 v0.89.17 如何改善可靠性。團隊改進了日誌稽核、更新模型目錄、升級 MCP Gateway 與 `gh-aw-firewall`，也讓自動評分器讀得到 Copilot 原生工具的呼叫紀錄。從這些改動，可以看出一套 CI 系統要留下哪些資訊，團隊才有辦法追查問題。

> **花花的一句話**
>
> Agentic CI 的契約不是「模型成功回答」，而是每次執行都能被授權、觀察、評分、計費與復原。

本文從五個角度來看這次更新，包括日誌稽核、MCP Gateway 與防火牆的分工、執行結果評分、模型成本和事故追蹤。專案週報和 [v0.89.17 release](https://github.com/github/gh-aw/releases/tag/v0.89.17) 是專案自己的報告；我另外核對了它連到的 PR、workflow 定義與 incident issue，確認變更描述和可見的實作／交付物相互一致。這些資料都來自同一個 GitHub 專案，無法取代第三方的可靠性測試。

## 上線前要能回答哪五個問題？

一個可營運的 agentic workflow 至少要能回答下面五個問題：

| 契約問題 | Runtime 必須提供的證據 | 沒有時的風險 |
| --- | --- | --- |
| 這次到底執行了什麼？ | run、tool、輸出與下載統計的可回放紀錄 | 失敗只能靠猜，稽核無法重建上下文 |
| Agent 為何能碰到這個工具？ | MCP gateway、網路 allow-list、firewall 與權限邊界 | 提示詞注入或工具誤用可能擴大事故影響範圍 |
| 這次算成功嗎？ | 包含 native tool calls 的 trace 與可重現 grading | 只評最終文字，忽略危險或無效的中間行動 |
| 成本是否可解釋？ | model alias、pricing mirror、AIC／token／重試等訊號 | 模型換名或 catalog 漂移後，帳務仍看似正常 |
| 出事後誰接手？ | deployment event、去重 issue、root-cause evidence | 同一個根因製造大量重複告警，沒有人知道狀態 |

這張表的重點是「契約欄位」而不是「元件清單」。加一個模型或一個 MCP server，不會自動補上證據、授權、判定與復原。

## 1. 日誌稽核時，怎麼判斷紀錄是否完整？

v0.89.17 的 logs 變更有三個層次。第一，`logs --cached-jsonl --audit` 會優先使用本機已有的執行資料，減少重複下載；[PR #61871](https://github.com/github/gh-aw/pull/61871) 的描述指出，稽核模式會盡可能沿用符合條件的用量快取。若只有用量紀錄，缺少其他細節，就會標示為部分稽核。第二，[PR #61027](https://github.com/github/gh-aw/pull/61027) 讓多個目標輪流查詢日誌。每輪中，每個仍在查詢的目標都能分到一次機會。全域數量、儲存空間、速率、逾時與取消等限制仍然有效。第三，週報提到每次執行結束後，統計摘要會列出下載耗時與檔案大小；對應的 [PR #60951](https://github.com/github/gh-aw/pull/60951) 是官方連結的變更來源。

這些修改共同回答一個常被忽略的問題：**稽核本身會不會改變被稽核的系統？** 如果每次查詢都重新抓取 artifacts，就會增加成本、拉長等待時間，還會加重 API 負擔；如果多個 target 由先完成者一直消耗批次，某些 repository 的證據又會被排在後面。重用快取、輪流排程並記錄下載量，能減少重複稽核時的額外負擔。

但「cache hit」不等於「證據完整」。PR #61871 的公開 review 也留下了重要限制：如果快取缺少部分執行紀錄，算出來的差值就可能不準。因此 runtime 契約應把 `cache source`、資料完整度、是否 partial、run status 與 audit timestamp 一起記錄；不能把一張 audit JSON 當成天然真相。

> **花花的工程提醒**
>
> Audit cache 是成本與重播能力的最佳化，不是完整性保證。當資料只剩 usage record 或 partial detail，系統應標記不確定性，而不是把缺失欄位補成「沒有問題」。

## 2. MCP Gateway 與防火牆分別檢查什麼？

Agentic CI 的工具不是普通 library call。它可能讀 repository、查 deployment、寫 issue、下載 image，還可能透過 MCP 連到 workflow 之外的服務；所以「模型被允許呼叫」與「網路真的能抵達」必須是兩層可觀測的決策。

這次 release 將 MCP Gateway 更新到 v0.4.25，`gh-aw-firewall` 更新到 v0.28.20 與 v0.28.17。以 [PR #61661](https://github.com/github/gh-aw/pull/61661) 為例，團隊除了更新版本標籤，也更新版本常數和容器映像檔的摘要值，並重新產生 299 個工作流程鎖定檔。PR 也說明，原本受最低版本限制的功能，沒有因這次升級而增加。這是供應鏈與執行契約的一部分：runtime 需要知道自己到底跑哪個映像，而不是只知道一個可變 tag。

Gateway 與 firewall 也不能被誤讀成「安全已完成」。PR 的 workflow execution 仍可能因 `github.com` 等 domain 沒有列入 `network.allowed` 而被擋；這個拒絕本身是有價值的 runtime evidence，因為它把「工具需要外連」變成明確的 policy mismatch，而不是在模型內靜默失敗。release 同時修正 `safeoutputs` CLI transport，讓錯誤明確浮出，而不是 silent fail-open；對 agentic CI 而言，**拒絕與失敗都應是可被追蹤的結果**。

實務上，每次工具執行我都會記錄四項資訊，包括呼叫者與工作流程的身分、使用的 MCP 工具或資源、網路目的地，以及執行結果和拒絕原因。少了其中一層，事後很難分辨是 Agent 選錯工具、gateway 不允許、firewall 擋住，還是下游服務失敗。這和站內 [AI Agent 完整指南](/blog/64-ai-agent-guide/) 對工具、權限、評測與失敗復原的分層觀念一致；若需要更具體的 MCP 控制面案例，也可接著讀 [GitHub MCP 的企業控制](/blog/87-github-mcp-enterprise-controls/)。

## 3. Grading：把中間行動納入「成功」的定義

在 agentic workflow 裡，最終 issue 或 comment 看起來正確，不代表執行安全。Agent 可能先讀錯資料、呼叫不必要的 tool、被拒絕多次，最後才生成一段看似合理的摘要。如果評分器只看最後輸出的文字，這些中間行動就會消失。

[PR #61426](https://github.com/github/gh-aw/pull/61426) 讓自動評分器讀取 Copilot 原生工具的呼叫紀錄。根據 PR 摘要，評分器會找出原生工具事件，與 Gateway 紀錄配對後合併。測試也涵蓋呼叫失敗、執行中斷、缺少識別碼、只有完成紀錄，以及重複事件等情況。這個方向很重要：trace 不再只是一段模型訊息，而是一次 workflow 的行動紀錄。

對平台團隊來說，grading contract 至少要區分三件事：

1. **Outcome**：最終輸出是否達成任務。
2. **Action trace**：工具選擇、參數、拒絕、重試與順序是否符合 policy。
3. **Evidence quality**：輸出引用的證據是否真的來自允許的 run、repository 或 deployment。

這不表示自動 grader 已經等同人工審查。它只表示評估的輸入變完整了；評分規則、golden cases、對失敗與 partial run 的處理，仍要由團隊定義並持續校準。**更完整的 trace 可以讓錯誤被看見，但不會自動讓判定變正確。**

## 4. 用模型目錄與 AIC 核對每次執行的成本

模型成本控制常被縮成「選便宜模型」。這次 release 顯示比較成熟的做法是先維護一份可被 runtime 使用的 model inventory：新增 `gemini-3.8-flash` alias、加入 `claude-fable-5.1`，並修正 `gpt-6-astra` 與 `gpt-5.6-sol` 的 pricing mirror。依 [PR #61234](https://github.com/github/gh-aw/pull/61234) 的說明，`gpt-6-astra` 的 input／output 估值曾高兩個數量級，從約每百萬 token \$1000／\$5000 修正為約 \$10／\$50；`gpt-5.6-sol` 則由約 \$2／\$10 修正為約 \$4／\$20。這些數字是目錄裡修正前後的單價，無法直接反映某次執行的實際費用。

這次更新也修正了每日 AI Credits（AIC）統計漏算的幾種情況，包括舊版執行紀錄、進入執行框架前就失敗的流程、未分派的工作，以及缺少評測資料而被跳過的項目。這說明成本契約不能只在「模型呼叫成功」時計費；啟動失敗、尚未進入 harness 的 run、沒有成功綁定 job 的執行，也可能需要被歸因，否則 dashboard 會低估真正的運行成本。

一個可用的成本觀測最少要把 catalog price、實際 input／output token、tool／gateway 呼叫、retry、cache hit，以及 AIC allocation 分開。模型 alias 是 lookup key；它不是供應商永遠不變的價格，也不能代替按 run 的 usage evidence。這也是 [LLM API pricing 與 inference cost](/blog/94-llm-api-pricing-inference-cost/) 所提醒的：單價只是成本模型的一個變數，流量、上下文、重試與路由才會決定實際支出。

> **花花的判斷**
>
> 有了模型目錄，團隊就能逐次核對工作流程用了哪個模型、當時單價多少、用了多少資源，以及最後完成了什麼。

## 5. 事故監控如何幫團隊追查部署失敗？

部署失敗後，團隊要能追查是哪次變更出了問題。`deployment-incident-monitor` 的 workflow 定義使用 `deployment_status` event，在 error／failure 時建立以 deployment failure label 去重的 incident issue，並要求 Agent 做 root-cause analysis；它的 permissions、`max-tool-denials: 3`、MCP imports 與 detection feature 都寫在公開的 [workflow definition](https://github.com/github/gh-aw/blob/main/.github/workflows/deployment-incident-monitor.md) 裡。

weekly update 報告這個 monitor 在該週觸發 19 次，並描述一個 `Smoke Copilot - AOAI (Entra)` 因 Azure OpenAI 要求 organization verification 而回傳 400 的案例。公開的 [issue #61892](https://github.com/github/gh-aw/issues/61892) 進一步列出 failing run、deployment、commit、job 與 exit code。這是一個很好的 evidence chain：event → failing run → deployment context → root-cause issue，而不是只貼一個「部署壞了」的通知。

週報裡的 19 次只代表監控流程觸發的次數，無法用來計算可靠性；一次 issue 能追到 commit，也不代表 Agent 的 root-cause analysis 永遠正確。`close-older-issues` 與 `skip-if-match` 能減少同一根因的 issue flood，卻不能取代人工確認或 post-incident review。關閉 issue 之前，團隊應記錄事故類別與修正方式，補上回歸測試，並把新案例加入評分器或政策的測試集。

## Agentic CI 上線檢查表

讓 Agent 自行處理更多步驟之前，先確認每個工作流程都留下這五類紀錄：

- **執行紀錄**：能查到執行 ID、版本、快取來源、資料是否完整、下載耗時及檔案大小。
- **存取紀錄**：能查到工作流程身分、MCP 工具權限、網路允許清單、拒絕原因與 safe-output 失敗紀錄。
- **評分紀錄**：評分器能看到最終結果、原生工具與 Gateway 呼叫、失敗事件，以及串起相關紀錄所需的識別資訊。
- **成本紀錄**：能從模型別名查到當時的目錄版本，再核對 token、重試次數、AIC 與工具流量。
- **事故紀錄**：部署失敗時能查到執行紀錄、commit、環境與合併重複回報後的 issue。修正後要補上回歸測試。

團隊還得決定每類紀錄要保留多久、誰能存取、如何抽查，以及由誰負責追蹤。否則，紀錄再完整也可能沒人看。

## 怎麼知道工作流程能否長期穩定運作？

假設一個工作流程反覆重試後終於成功，平台團隊能從日誌查出哪次連線被防火牆拒絕嗎？評分器有沒有算進那些失敗的工具呼叫？額外費用記在哪裡？這些問題說明了為什麼權限、稽核、評分、成本和事故追蹤要放在一起看。

我核對了 GitHub 的版本公告、PR、工作流程與 issue，但沒有在相同規模的環境中獨立重跑測試，無法據此推算可靠性或承諾 SLA。導入時，還得對照團隊自己的部署紀錄、權限設定、模型帳單與事故資料來驗證。

若要繼續建立閱讀路徑，可先讀 [AI Agent 完整指南](/blog/64-ai-agent-guide/) 理解 runtime 的構成，再讀 [Agentic AI 平台契約](/blog/93-agentic-ai-platform-contract/) 把 Evidence、Policy、Judge、Trace 接到上線評審；若你的瓶頸在長時間執行與交接，則接著看 [長時間 Agent Harness](/blog/10-effective-harnesses-for-long-running-agents/)。

## 來源與驗證界線

- [GitHub Agentic Workflows：Weekly Update – September 21, 2026](https://github.github.com/gh-aw/blog/2026-09-21-weekly-update/)：專案對 v0.89.17 與 `deployment-incident-monitor` 的總結。
- [gh-aw v0.89.17 release](https://github.com/github/gh-aw/releases/tag/v0.89.17)：release highlights、AIC accounting、AWF evidence 與 safe-outputs 修正。
- [PR #61871：Avoid redownloading cached runs during logs audit](https://github.com/github/gh-aw/pull/61871)：cached audit reuse 與 partial audit 行為。
- [PR #61027：Distribute multi-target logs queries fairly](https://github.com/github/gh-aw/pull/61027)：round-based scheduling 與 shared controls。
- [PR #61234：Model aliases and pricing catalog](https://github.com/github/gh-aw/pull/61234)：alias、pricing correction 與 regression tests。
- [PR #61661：Bump MCP Gateway to v0.4.25](https://github.com/github/gh-aw/pull/61661)：immutable image pin 與 workflow lock regeneration。
- [PR #61426：Include native Copilot tool calls in grader traces](https://github.com/github/gh-aw/pull/61426)：native event correlation、dedupe 與測試範圍。
- [`deployment-incident-monitor` workflow](https://github.com/github/gh-aw/blob/main/.github/workflows/deployment-incident-monitor.md) 與 [issue #61892](https://github.com/github/gh-aw/issues/61892)：公開的 incident trigger、權限與 evidence chain。

上述內容是對同一專案 first-party material 的交叉核對，不是獨立第三方 benchmark；文中沒有據此宣稱可靠性數字或 production SLA。
