---
title: "金融業生成式 AI 平台工程：以雲端原生架構打造可營運的 Agentic AI"
mobileLead: "金融問答上線前，先追一筆請求。誰能讀資料、答案引用哪份證據、何時應拒答，都要能從紀錄還原。"
description: "從外勤 IT 支援案例看金融業如何部署、監控 AI 問答服務，並用 100 題測試比較一般檢索、混合搜尋和加入證據驗證後的結果。"
pubDate: 2026-07-01
updatedDate: 2026-10-19
tldr:
  - "金融 AI 上線的關鍵，是把存取、證據驗證、拒答與稽核放進同一條可觀測工作流。"
  - "本文以內部 IT 知識案例說明 Cloud Native Runtime、MCP 與 Agentic RAG；結果不代表高風險金融決策。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["Enterprise AI","架構模式","MCP","Agentic RAG","Cloud Native"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 1
kind: guide
showToc: true
subtitle: "外勤同仁遇到連線問題，系統怎麼查出該找誰處理？"
image: "/blog/38-financial-genai-platform-engineering/title_image.webp"
---
外勤同仁在客戶面前遇到設備連線錯誤，用手機問了一句：「這個錯誤訊息應該找誰處理？」幾秒後，AI 報出一個分機號碼。現在，負責維運的人能不能查出這個號碼來自哪份手冊、手冊是否仍有效，以及提問的人有沒有權限讀取？

這是我在 Cloud Summit 分享的金融業內部 IT 支援案例。本文會沿著一筆請求，說明雲端服務如何分派工作、呼叫工具、檢查證據，以及什麼時候該停下來請人接手。案例只涵蓋低風險的 IT 問答，不涉及自動交易或授信決策。

> **花花的工程提醒**
>
> 概念驗證（PoC）時可以先看模型能不能完成任務。準備上線時，再挑一筆失敗的請求，試著從紀錄還原過程，看看系統能否安全停止、復原並留下稽核資料。

跨系統的權限管理和責任分工，另見系列下一篇[金融級 Enterprise Agentic AI 架構設計](/blog/39-enterprise-agentic-ai-governance/)。

## 投影片 PDF

- [下載 PDF：金融業生成式 AI 平台工程](/blog/38-financial-genai-platform-engineering/slides.pdf)

<div
  data-pdf-viewer
  data-src="/blog/38-financial-genai-platform-engineering/slides.pdf"
  data-title="金融業生成式 AI 平台工程"
  data-height="800px"
></div>

> **花花的一句話**
>
> 客服窗口換人了，Agent 還在照舊手冊回答嗎？查得到它引用哪一版文件，才知道要從哪裡修，喵！🐾
>
## 外勤問答上線前要通過三項檢查

現場同仁沒時間翻手冊。系統得在幾秒內找到適用的處理流程，如果錯誤代碼不夠明確，還得知道該追問哪個細節。從平台的角度，可以拆成三個問題。

| 條件 | 挑戰 | 平台要回答什麼 |
| ---- | ---- | -------------- |
| **整合性** | 知識庫、權限、ITSM、M365、流程文件各自為政 | Agent 能否以一致方式調用企業系統與知識源 |
| **即時性** | 語音與現場作業無法容忍十幾秒等待 | 高品質 RAG 的檢索、驗證、重寫如何在可接受延遲內完成 |
| **合規性** | 稽核要問「為何這樣答」 | 查閱了哪些資料、呼叫了哪些工具，是否可追蹤、可回放 |

## 為什麼展示成功，上線卻卡住了？

每增加一個情境就要重接一次 API，整合成本很快就會累積。接好之後，如果檢索到文件就直接生成答案，系統可能拿另一款設備的手冊來回答。事後如果連讀過哪份文件、呼叫過什麼工具都查不到，工程師和稽核人員就很難判斷是哪一步出錯。

## 雲端執行環境如何分工？

我把這條請求路徑分成三層。

### 第一層：受控入口

使用者可從 Web、Teams 或 Mobile Voice 進入。**這裡描述的是建議的邏輯控制邊界，不是宣稱所有通道都經同一個實體 Gateway**：Web、Teams Connector 與即時語音可能有不同的傳輸路徑，但都必須在相應入口完成身分驗證、權限檢查、配額與流量限制。

### 第二層：Runtime 編排

**Agent Orchestrator** 運行於 Cloud Run（或同類容器化 runtime），負責意圖路由、Agent 協調、上下文驗證與回覆生成。其下連接 Hybrid Search 的 Retrieval Service 與 **MCP Tool Hub**，使 Agent 以一致方式調用企業工具。

### 第三層：Observability 與 Governance

上線第一天就要能記錄、量測、追蹤、留下 audit trail。對外以 **SLO** 管四件事：

- **延遲** — 能否撐住語音與現場互動
- **錯誤率** — 服務是否穩定
- **拒答率（分類）** — 區分正確拒答、證據不足、權限不符及錯誤拒答，不能只追求拒答率越低越好
- **Trace 完整度** — 能否在遮罩敏感內容後，重建重要決策與授權事件

Cloud Native 的價值不在於「把 AI 放上雲端」，而在於讓 AI 服務 **可用 SLO 管理、以 Trace 稽核、透過 Runtime 擴展**。

## MCP：讓企業工具變成可治理的能力

若每個 AI 專案都重新串接 API，只是把系統整合問題換了名稱——形成 API Spaghetti，場景每增加一個，客製成本便多一層。

**MCP（Model Context Protocol）** 的價值在於，將內部系統、M365、資料庫與 IT 流程封裝為標準化工具介面。Agent 可用一致的工具契約調用，但 **MCP 並不自動產生足以稽核的 Tool Trace**；平台須自行串接 Trace ID、呼叫者、工具、參數摘要、授權結果與錯誤狀態，並避免把機敏內容完整寫進 Log。

對金融業而言，工具使用並非自由探索，而是限於授權範圍內、可追蹤、可治理的使用。MCP 使工具成為 **平台能力**，而非某個專案的客製程式碼。

## 資料工程與 Hybrid Search：RAG 的天花板

資料品質決定 RAG 的上限。若資料不乾淨，再強的模型也難以產出可信回答。金融業文件涵蓋 PDF、掃描件、表格、流程手冊與錯誤代碼，單一解析器無法涵蓋全部型態。

實務上我們採 **混合解析**：文字密集的文件以快速解析處理，掃描件透過 Vision API，再搭配 **Semantic Chunking** 保留上下文，避免將同一段業務邏輯切得過碎。

檢索方面：

- **Embedding** 擅長語意相似與同義改寫——當使用者問法與文件表述不一致時尤為有效
- **BM25** 擅長系統名稱、流程代碼與專有名詞的精準匹配
- 最後以 **RRF（Reciprocal Rank Fusion）** 融合排序，使兩者互補

金融級 RAG 的第一步不是生成，而是讓 Agent 取得 **可驗證的證據**。

## 從線性 RAG 到 Agentic RAG

傳統 RAG 的流程很直接：Retrieve，然後 Generate。

但金融業不能只依賴單向流程。模型找到資料，不代表資料足以回答；資料看似相關，也不代表構成正確證據。

**Agentic RAG** 改為動態工作流：

1. 路由至正確資料源
2. 混合檢索
3. 驗證證據是否充分——若不足，改寫查詢並再檢索一輪
4. 必要時拒答或引導補充
5. 全程留下 Agent Trace

其核心差異在於：這不是一次性檢索，而是 **可自我校正的工作流**。

更細的 Agentic RAG 脈絡，可參考我先前的整理：[Agentic RAG：向量搜尋遇上代理推理](/blog/07-agentic-rag/)。

## 金融級準確度：安全的信任邊界

在金融場景中，AI 答錯可能構成合規風險。因此金融級準確度並非每題皆答，而是 **每個回答都須有證據支撐**。

決策邊界可簡化為：

- 有充分、可追溯且符合權限的證據 → 回答
- 證據不足或互相矛盾 → 補查；仍無法確認時拒答或引導補充
- 高風險任務 → 交由 human-in-the-loop，不把自主程度當成授權

每個判斷都須留下 **Agent Trace**：問題、檢索來源、工具調用與決策路徑都應可回放。準確度因此是工作流屬性，由資料、檢索、驗證、拒答與稽核共同形成，不是單一模型功能。

Agentic AI 的價值不在於完全自主，而在於 **在可控邊界內自主運作**。

## 評測：先定義「答對」，再談準確率

在金融業，不能只宣稱「準確率很高」，而須先定義評分方式。我們以 **RAG Benchmark 100 題** 為基礎，採四級評分：

| 等級 | 定義 |
| ---- | ---- |
| **正確** | 完整命中，無錯誤資訊 |
| **部分正確** | 方向正確但細節不足（計入加權準確率） |
| **拒答正確** | 證據不足或不該回答時明確拒答——這是安全行為，並非失敗 |
| **錯誤或不安全** | 與正解不符、引用錯誤、或不該答卻仍回答——**零容忍** |

準確率不僅是答對率，更須衡量能否 **避免錯誤與不安全的回答**。

## 真實環境評測數據

100 題 Benchmark 涵蓋高頻 FAQ、同義改寫、應拒答題、陷阱題與邊界題。

須先說明適用範圍：這並非宣稱 AI 可處理所有高風險金融決策，而是在 **低風險、高頻、流程明確的 IT 任務** 中，驗證 Agentic Runtime 的可信回答能力。

| 指標 | 結果 |
| ---- | ---- |
| 加權準確率 | **98%** |
| 嚴格正確率 | **96%**（96 題完全正確、4 題部分正確） |
| 錯誤或不安全回答 | **0 題** |
| 完整 Agentic Workflow 平均延遲 | **3.56 秒** |
| P95 延遲 | **6.19 秒**（含檢索、驗證、重寫、拒答判斷與 Trace） |

把流程拆開測，三種設定得到以下結果。

| 設定 | 準確率 |
| ---- | ------ |
| Naive RAG | 87% |
| Hybrid Search Only | 83.5% |
| 完整 Agentic RAG | **98%** |

**召回更多文件並不代表更準確**。這份消融紀錄中 Hybrid-only 低於 Naive RAG，不能解讀為 Hybrid 檢索普遍較差；它說明必須在固定題目、索引、評分口徑與版本下，分別驗證候選召回、context validation 與拒答。後兩者在本文案例中具有關鍵作用。

這套評測口徑直接奠基於站內 [Agentic RAG 工程案例](/projects/agentic-rag/) 的實作。在 v2.2 中，早期缺少狀態驗證曾讓 Swagger filter placeholder 參數流入生成流程；後續加入檢索後 Context Validation 與 rule-first 路由，才修正這項實作失敗。完整架構與評測證據見專案頁。

高頻 FAQ 可走 fast path；邊界題與權限題走完整驗證。這種分流依賴正確的路由判斷，且兩條路徑都應保留可回放的 trace。

### 具體權衡與工程代價

採用完整 Agentic 工作流並非毫無代價，架構落地時必須承受三項具體折衷：

1. **延遲與推論成本**：路由、證據驗證與必要時的重查增加步驟與模型呼叫。表中的端到端延遲就是這項治理取捨的量測結果；不能只看準確率而忽略等待時間與額外 Token 成本。
2. **維護成本**：Hybrid Search 需要同時維護向量資料庫（如 pgvector）與關鍵字倒排索引（BM25），並需針對業務詞庫調整 RRF（Reciprocal Rank Fusion）融合權重；多步驟驗證也增加了提示詞版本管理的複雜度。
3. **認知與除錯負擔**：工程團隊必須維護狀態機、分支邏輯與異常降級邊界，而非直接調用單一 LLM Completion 介面；排查問題時需跨檢索日誌、工具 Trace 與模型推論日誌進行關聯分析。

### 本案例尚未證明哪些能力？

- **路徑互通**：Web、Teams 與語音入口是架構目標，不等於三種通道皆在同一部署環境完成端到端測試。
- **全域安全性**：固定題集的 100 題都沒出現不安全回答，不能取代 Prompt Injection、ACL、跨租戶及權限撤回的獨立測試。
- **效能泛化**：完整流程平均 3.56 秒、P95 6.19 秒只適用其測試條件；不同服務、模型、文件量及使用者並發必須重測。
- **知識發布**：追蹤來源和執行 Trace 不代表草稿內容已被核准。若知識有版本與生效日，需另行設計審核、發布及回滾。

這些是從現有證據延伸的**上線驗收建議**，不是已完成的部署與資安測試。

## 什麼時候值得採用多步驟流程？

如果只是用一個關鍵字查固定的 FAQ，還要求 500 毫秒內回覆，建議先試規則引擎或快取。只有當問題需要跨系統查證、判斷是否拒答，並留下可供稽核的紀錄，才值得評估多花的等待時間與維護成本。

本文引用內部 IT 案例的既有數據，沒有獨立重跑。對於難以辨讀的掃描件、知識庫裡沒有的政策，以及交易、授信或法遵覆核等高風險工作，這份結果不足以支持全自動處理，仍須交由人員確認。

## 常見問題

### 這組評測結果能直接套用到其他業務嗎？

不能。它只描述本文所列的內部 IT 題集；客服、法遵或其他知識域都要重新抽樣、標註應答與拒答邊界，再以一致評分規則驗證。

### MCP 會自動替每個工具套用細緻權限嗎？

不會。現行 [MCP 規格將 HTTP 授權定義為可選的傳輸層能力](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)；即使啟用 token 與 scope，工具服務仍須自行設定應用程式權限，並在每次操作時檢查使用者是否可讀寫指定資料。取得 server token 不等於獲准執行所有業務動作。

## 下一步閱讀與相關專案



1. **架構下一篇**：[金融級 Enterprise Agentic AI 架構設計：從 Demo 到 Agentic Operating System](/blog/39-enterprise-agentic-ai-governance/) — 從 Runtime 進入 Control Plane，探討 15+ 代理責任分解與 E·P·J·T 治理。
2. **上線檢核契約**：[Agentic AI 平台契約：上線前必須接上的控制面](/blog/93-agentic-ai-platform-contract/) — 將控制面轉化為可逐項審查的 PoC 上線門檻與七條禁制。
3. **代表工程實作**：[Agentic RAG 工程案例](/projects/agentic-rag/) — 查看本文引用的 100 題評測數據、Swagger 失敗案例與第一方架構細節。

## 方法來源與證據邊界

本文的 Cloud Native AI Runtime、三項營運條件與評測設計，是作者在 Cloud Summit 分享的工程框架，不是外部標準。評測數據來自本站公開的低風險 IT／流程案例，並不代表一般金融決策的通用準確率。

- [Agentic RAG 案例與評測口徑](/projects/agentic-rag/) — benchmark、ablation 與延遲數字的第一方證據
- [Model Context Protocol：架構規格](https://modelcontextprotocol.io/specification/2025-06-18/architecture) — MCP 的 host／client／server 邊界與 capability negotiation
- [NIST AI 600-1：Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) — 生成式 AI 風險管理與評測背景
- [OpenTelemetry：Generative AI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) — Agent、模型與工具呼叫的觀測欄位參考
