---
title: "Harness Engineering：讓 Codex Repository 可讀、可驗證、可治理"
description: "OpenAI 如何讓 Codex 自己找文件、重現錯誤、檢查程式碼？從團隊的開發經驗看，哪些審查意見值得寫成自動檢查。"

pubDate: 2026-03-30
updatedDate: 2026-10-19
tldr:
  - "Agent-first 團隊的稀缺資源是人類注意力；Harness 必須讓 Agent 自己取得脈絡、執行驗證並回報證據。"
  - "Repository 應提供導航地圖而非巨型說明書，並以 linter、結構測試和權限邊界執行規則。"
  - "OpenAI 的百萬行與高 PR 產出是單一內部案例，不等於其他團隊可直接複製的 benchmark。"
audience:
  - "導入 Codex 或其他 Coding Agent 的平台與開發效率團隊"
  - "負責 Agent 治理、架構一致性與軟體交付風險的技術主管"
category: "AI Engineering"
tags: ["Harness Engineering", "Codex", "Agentic Coding", "Developer Tools"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 6
kind: "article"
showToc: true
image: "/blog/11-harness-engineering/title_image.webp"
---

OpenAI 在 [Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/) 描述一項刻意激進的內部實驗：小型團隊讓 Codex 產生應用、測試、CI、文件與可觀測工具，人類主要負責描述意圖、設計環境與調整控制系統。官方案例自報約百萬行程式碼、約 1,500 個 PR，以及相對傳統估算約十分之一的開發時間。

這些數字來自一個團隊的估算。更值得借鏡的是他們遇到錯誤時的做法。假如 Agent 又用了不該引用的模組，問題出在哪裡？它找不到架構文件、看不懂規則，還是根本沒有工具能在送審前抓出這種錯誤？

> **花花的一句話**
>
> 同一句審查意見寫了三次，下一次乾脆寫成測試吧！
>
> **花花的工程提醒**
>
> 文件解釋為什麼有這條規則。程式碼檢查工具（linter）與測試能指出哪裡違規，權限設定則能直接擋下未經授權的操作。

## 案例到底證明了什麼

當 Codex 可以很快寫出大量程式碼，工程師得花更多心力把需求寫清楚，確保每個人都能重建開發環境，讓 Agent 看得到測試錯誤，並把重要的架構規則寫成能自動執行的檢查。

OpenAI 分享的是一次開發經驗。換一套工具、另一個團隊，結果可能不同。幾年後架構還能否維持一致、哪些工作仍要由人判斷，作者也沒有定論。

## 第一層：給 Agent 地圖，不是千頁手冊

OpenAI 試過把所有指令寫進一份很長的 `AGENTS.md`。文件占掉太多上下文，讀完還是分不清哪些規則最重要。內容一多就容易過時，也很難查出每一段該由誰更新。

可以改成這樣分工：

- 根目錄 `AGENTS.md` 只保留工作方式、常用命令、禁止事項與文件入口。
- `docs/` 保存架構、產品規格、設計決策與執行計畫，並標明負責人和目前狀態。
- 只適用某個模組的規則，放在該模組的目錄下。
- 讓 CI 自動檢查失效連結、缺漏的欄位和不允許的模組依賴。

讓 Agent 能搜尋、查核和更新這些資料，團隊才有理由把專案裡的文件當作工作依據。

## 第二層：讓 Agent 看到程式執行時發生了什麼

只讀原始碼，很難確認介面上的錯誤能不能重現。OpenAI 讓每個 Git 工作目錄（worktree）都能啟動獨立的應用程式。Codex 可以操作頁面、檢查 DOM、擷取畫面，還能讀取日誌、指標和執行紀錄。有了這些工具，它就能實際測量啟動時間是否低於 800 毫秒，或關鍵操作的執行時間是否在兩秒內。

要讓 Agent 看得到問題，也要管好它能接觸哪些資料、執行哪些操作。

1. 每個任務使用隔離環境與最小必要資料。
2. 先移除日誌與執行紀錄中的機密資訊和個資。
3. 讀取診斷資料和修改正式環境的權限要分開授予。
4. 驗證輸出連同版本、環境與命令保存，避免只回報「已測試」。

這也是 [企業 AI Agent 安全架構](/blog/43-enterprise-ai-agent-security/) 強調 control plane 的原因：Agent 看得見系統，不代表它應能任意改變系統。

## 第三層：哪些架構規則要自動檢查？

Agent 會仿照現有程式碼寫新功能。好用的設計會很快傳開，錯誤也一樣。OpenAI 把各業務領域的程式碼分層，規定哪些層可以互相引用，並讓跨領域的共用服務都透過同一個入口提供。自訂的 linter 和結構測試負責檢查有沒有違規。

例如，團隊可以要求程式在收到外部資料時先檢查格式、以結構化方式記錄日誌，並限制單一檔案的大小。只要符合這些要求，各模組仍可自行選擇合適的程式庫。

適合自動檢查的項目包括：

- 哪些模組能互相引用。
- 外部輸入的格式和型別是否正確。
- 誰能讀取機密資料、變更正式環境。
- 測試、效能、無障礙和內容格式是否符合要求。
- 例外申請有沒有負責人和到期日。

如果申請例外只能靠跳過 CI，之後就難以追查當時的決定。規則也需要像程式碼一樣保留版本，修改時要有人審查。

## 第四層：定期清理重複程式碼與過時規則

開發速度越快，重複的工具函式、過時的說明和臨時補丁也累積得越快。OpenAI 一開始每週安排人手清理。後來團隊把常用的判斷原則寫下來，稱為「golden principles」，讓背景任務定期找出違規之處、更新品質評分，再提出小幅重構的 PR。

這套做法的目的是盡早改掉容易被仿效的壞習慣。團隊可以從審查紀錄著手：

1. 把審查意見分類，找出反覆出現的問題。
2. 能明確判斷的問題交給格式化工具、linter 或測試。
3. 需要人判斷的問題，保留正反例並寫下審查標準。
4. 一次只改一小部分，出錯時方便回復原狀。
5. 記錄工具誤報幾次、修復花了多久，以及維護規則需要多少時間。

這樣一來，工程師在一個 PR 裡指出的問題，下次就有機會在送審前被發現。

## 與長時間 Agent 交接模式的差異

[Anthropic 的長時間 Harness](/blog/10-effective-harnesses-for-long-running-agents/) 討論同一項工作跨越多輪對話時，怎麼準備環境、記錄進度和驗證功能。OpenAI 的案例則多問了一層：團隊要如何長期維護文件、測試和架構規則，讓每次接手的 Agent 都能使用？

兩者可以組合成三個時間尺度：

| 尺度 | 需要保存的狀態 | 主要控制 |
| --- | --- | --- |
| Session 內 | 當前計畫與工具結果 | context、tool contract、即時 verifier |
| Session 之間 | checkpoint、未完成項與測試證據 | Git、progress artifact、acceptance inventory |
| 專案生命週期 | 架構規則、知識與品質趨勢 | Docs、linters、CI、observability、cleanup cadence |

### 自動產出與正式授權要分成兩條軌道

OpenAI 案例刻意將**程式碼撰寫與大部分 Review**交給 Codex，並允許人類不逐一查看 PR。這是該團隊的實驗設計，**不是企業生產環境可以不經檢查直接合併的證明**。若要借鏡，可為工作定義不同級別的發布契約：

| 工作類型 | Agent 可執行 | 必要外部證據 |
| --- | --- | --- |
| 文件與低風險 Refactor | 建立分支、修改、測試、開 PR | CI、lint、文件連結與差異驗證 |
| API／資料結構變動 | 產生候選修改與 migration 計畫 | 契約測試、相容性、回滾腳本 |
| 權限、機敏資料及正式營運 | 在隔離環境驗證與提交變更提案 | 由獲授權的人員核准、職責分離、審計紀錄 |

這是**推薦治理模型**，不代表 OpenAI 原案例已使用相同的三層審批流程。

### 別把 1,500 個 PR 當成交付品質指標

原文的約 **100 萬行程式碼、1,500 個 PR、估計開發時間 1/10** 是團隊對特定內部產品的回顧；其中 **1/10 是工程估算**，不是受控實驗結果。真正該同步觀察的是缺陷逃逸率、PR 返工率、回歸測試穩定性、交付 Lead Time、人工干預時間與架構違規數。

## 導入時該量測什麼

不要只量 PR 數或生成行數。較能反映 Harness 是否有效的指標包括：

- Agent 第一次可重現問題所需時間。
- 不需要人類補充 context 即完成的任務比例。
- CI 首次通過率與人工 review 後返工率。
- 同類錯誤在規則化後的復發率。
- 回滾、incident 與權限越界次數。
- 文件多久更新一次、有多少文件指定負責人，以及多少指令已經失效。

如果 PR 變多了，正式環境的事故、待審查的變更和架構例外也一起增加，團隊可能只是把時間從寫程式挪到善後。

## 實作順序

1. 選一個低風險 repository，建立最短可用的 `AGENTS.md` 與命令地圖。
2. 讓 Agent 能在隔離環境重現、測試並留下證據。
3. 把最常出現的審查意見改寫成自動檢查。
4. 為高風險操作設定權限，要求人工核准。
5. 每週檢查重複失敗與規則誤報，逐步更新 Harness。

完整能力地圖可接著看 [Harness Engineering 怎麼讀：長任務 Agent 的設定與驗證](/blog/13-harness-engineering-reading-map/)；如果要把這套模式延伸到 Skills、subagents、commands 與 hooks，可讀 [Agent 時代的四種擴充能力](/blog/29-agent-era-skills-subagents-commands-hooks/)。

## Primary sources

- [OpenAI：Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/)
- [OpenAI：Unlocking the Codex harness](https://openai.com/index/unlocking-the-codex-harness/)
- [OpenAI：Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)
