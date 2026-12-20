---
title: "ACM 論文精讀：Agent 系統的組態管理與治理模型"
description: "代理出錯後，怎麼查出當時用的模型、提示詞和工具版本？ACM 把三套框架的設定整理成同一種格式，讓團隊能還原部署內容，找出更新後需要重驗的項目。"
pubDate: 2026-08-12
updatedDate: 2026-08-24
tldr:
  - "ACM 讓不同框架共用一套組態管理規則。原本的框架照常負責執行任務。"
  - "代理、提示詞、模型、工具、工作流程和政策各自有版本。每次發布都存下一份不能改寫的清單，記住當時用的是哪幾版。"
  - "研究涵蓋三套框架、27 個管理情境和 9 個變更案例。在測試用的相依圖中，更新共用模型影響 5 個項目，算到第 3 輪就不再變動。"
  - "原型能在這批案例中得出一致結果。研究尚未測量上線後能減少多少事故，也沒有驗證所有框架都能互通或符合特定法規。"
audience:
  - "管理 AI 代理平台、提示詞、工具和模型版本，或負責發布的工程師"
  - "需要從執行紀錄追查跨框架設定、相依關係和稽核證據的平台團隊"
tags: ["Paper Reading", "AI Agent", "Agent Security", "Governance", "AgentOps", "Evaluation"]
image: "/paperReading/74-agentic-configuration-management/title_image.webp"
field: "AI Agent"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-safety-governance
paper:
  title: "Agentic Configuration Management (ACM): A Reference Configuration Model for Governed Agentic Systems"
  authors:
    - "Audrey Quessada-Vial"
  year: 2026
  venue: "arXiv cs.SE preprint, v1 (submitted 2026-08-11; not peer reviewed)"
  links:
    pdf: "https://arxiv.org/pdf/2608.11166v1"
    arxiv: "https://arxiv.org/abs/2608.11166"
    doi: "https://doi.org/10.48550/arXiv.2608.11166"
    code: "https://github.com/audreyqvial/ACM"
series:
  id: "agent-security"
  title: "Agent 安全"
  part: 2
  totalParts: 2
---

## 90 秒掌握論文

- **問題**：同一份程式碼，換了模型、提示詞、工具權限或工作流程，行為都可能改變。出了問題，怎麼查出那一次到底用了哪些設定？
- **核心洞見**：ACM 把這些設定分成可獨立編版的組態項目（Agentic Configuration Items，簡稱 ACI）。四張相連的圖分別記錄系統組成、歷次變更、驗證依據和執行經過。
- **關鍵證據**：研究在 LangGraph、CrewAI 和 OpenAI Agents SDK 測試 27 個情境和 9 個變更案例。三套框架的判定結果一致，重複執行時，受影響的項目和指標也一致（第 7.2–7.6 節、表 8、10、12）。
- **主要限制**：研究只驗證原型是否符合設計，尚未涵蓋分散式執行、學習、長期記憶、原生 MCP／A2A 協定或大型企業的實際部署（表 13–14、第 8.4、9 節）。

## 為什麼代理系統也需要組態管理？

代理寫錯一份報告，團隊打開紀錄，知道它查過哪些網站，卻未必查得到當時用哪一版提示詞、哪個模型、哪些工具和權限。就算提示詞有版本紀錄，還是可能漏掉工作交接、政策和相依套件，更別說執行到一半才改動的設定。

ACM 先固定每次部署的完整組態，再把執行紀錄連回去。原框架繼續負責執行任務，ACM 負責追蹤版本和相依關係。這樣即使系統用了不同框架，團隊仍能用同一套方法追查問題（第 2.3–2.5 節、表 2）。

> **花花的工程提醒**
>
> 下次查事故時，試著從一筆執行紀錄找回當時的提示詞、工具、模型和政策版本。少了哪一項，就知道哪裡還得補記。

## 先前方法的限制 / Limitation of prior approaches

傳統軟體組態管理能管檔案版本，卻缺少跨框架描述代理的通用格式。AI 治理規範要求能追究責任、接受稽核，通常不會細講該怎麼記設定。LLMOps 和 AgentOps 工具能追蹤、評估和部署，資料格式又往往綁在各自的平台上。ACM 要解決的，就是怎麼把這些紀錄接起來（第 2.1–2.5 節、表 2）。

![ACM Figure 1：ACM 架構原則，將組態與執行分離並建立不可變修訂與執行源流。](https://arxiv.org/html/2608.11166v1/figures/ACM_architecture_principles.png)

*Figure 1，論文 Section 1 與 Section 3 的 architecture principles：展示了 Configuration Graph 與 Runtime Graph 的分工，強調組態不可變性（immutability）與執行源流（runtime provenance）的獨立分離。[原始 Figure 1 anchor](https://arxiv.org/html/2608.11166v1#S1.F1)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.11166v1/figures/ACM_architecture_principles.png)。arXiv source 標示 perpetual non-exclusive license；本文保留完整 attribution，依 [arXiv reuse terms](https://info.arxiv.org/help/license/index.html) 條款使用。*

## 核心直覺：不同框架，先把設定換成同一種格式

LangGraph 用狀態圖表示執行流程。CrewAI 把團隊、任務和流程組合起來，有些安排到執行時才決定。OpenAI Agents SDK 則用交接（handoff）表示哪個代理把工作交給誰。如果每個框架各自實作一套驗收規則，規則一改就得改好幾處。

ACM 把這件事分成兩步。

1. **轉換格式（semantic projection）。** 從框架取出需要管理的項目、關係和說明資料，統一識別碼、引用方式和內容摘要。每次修改都建立新的 ACI 版本，舊版保留原樣。
2. **套用共同規則。** 在同一種組態圖上檢查品質、驗證證據和生命週期，追蹤受變更影響的項目，決定能否發布，也能回頭還原執行時的設定。

只有第一步需要依框架調整。LangGraph 的圖大多可以直接讀取，CrewAI 有些關係得靠額外資料重建，OpenAI Agents SDK 則能從交接關係還原工作分派。接著三者都交給同一套規則處理（第 6.3 節、表 5）。

![ACM Figure 3：以 Four-Graph Organization 統一描述 agent、workflow、configuration 與 execution。](https://arxiv.org/html/2608.11166v1/figures/ACM_reference_model.png)

*Figure 3，論文 Section 4 的 reference model：Four-Graph Organization 將 agent、workflow、configuration 與 execution 的關係放到 framework-independent 的治理邊界內。見 [原始 Figure 3 anchor](https://arxiv.org/html/2608.11166v1#S4.F3) 與 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.11166v1/figures/ACM_reference_model.png)。arXiv source 標示 perpetual non-exclusive license；本文保留 attribution，依 [arXiv reuse terms](https://info.arxiv.org/help/license/index.html) 使用。*

## 用一個例子看懂完整流程 / A worked example

以下用一個假設的報告撰寫流程，說明論文的模型和變更實驗。

1. **換模型。** 一個代理負責規劃，另一個負責寫稿。兩者各有一份提示詞，共用同一個模型，流程中還會呼叫網路搜尋工具。現在要把共用模型從 `m1` 換成 `m2`。
2. **記住原本的組合。** 轉接程式把代理、提示詞、模型、工具和工作流程整理成 ACI，記下彼此的關係。每一版都保留固定的項目識別碼、內容摘要和原始出處。發布基準（Release Baseline）則列出整次部署用到的確切版本。
3. **找出誰會受影響。** 先標記模型，再沿著相依關係找出用到它的代理，以及依賴這些代理的流程。每輪把新受影響的項目加入待查清單，直到再算一輪也沒有變化。
4. **決定重驗範圍。** 報告列出受影響的提示詞、代理、流程或發布基準。團隊可以據此決定哪些項目要重驗，哪一版得暫緩上線。
5. **標出查不到的部分。** 如果 CrewAI 到執行時才決定工作流程，轉接程式可能要靠額外資料或執行紀錄才能補齊。推測出來的關係和根本查不到的關係都要標明。

所以 ACM 能告訴團隊換成 `m2` 後該重測哪些地方。至於 `m2` 寫出的報告有沒有比較好，得靠那些測試來回答。

## ACM 的四張圖與組態邊界

四張圖各自回答一個問題。

- **組態圖（Configuration Graph）** 記下系統由哪些項目組成，誰依賴誰。
- **演進圖（Evolution Graph）** 記下每次修改，哪一版取代了哪一版，又從哪一版衍生。
- **保證圖（Assurance Graph）** 列出適用政策、合規限制、負責人、驗證證據和評估結果。
- **執行圖（Runtime Graph）** 記下實際發生的事，並連回當時使用的組態版本。

論文的公式可以先只讀成一個資料結構：

$$\mathcal{G}_{\mathrm{ACM}}=(G_C,G_E,G_A,G_R)$$

$G_C$ 到 $G_R$ 代表四種看法。把組態和執行分開存，執行途中改動設定時，就不會覆寫已發布的版本。四張圖彼此相連，稽核時才能從一筆執行紀錄找回當時唯一對應的版本（第 4.1 節、附錄 H.4）。

### 為什麼要保存整份發布基準？

只知道一份提示詞或一個工具的版本，還不足以還原整套系統。發布基準把每個組態項目的版本、彼此關係和驗證資訊存成不可改寫的快照，供日後重建、稽核、發布和合規評估使用（第 4.5 節、圖 6）。

回復舊版時，團隊就能找回當時整套設定，也能查到哪些執行紀錄屬於那一版。

## 技術機制：依賴變更如何收斂到固定點？

ACM 先逐項檢查品質、驗證證據和生命週期，再沿相依關係計算影響範圍。論文第 5.5 節的公式可簡化如下。

$$\iota^{(k+1)}=\widehat{\mathrm{Prop}}_{G_C,\Pi}(\iota^{(k)})$$

- $\iota^{(k)}$ 是第 $k$ 輪對所有 版本 的 影響評估結果。
- $G_C$ 是固定的 組態圖。
- $\Pi$ 是 各類相依關係的傳播規則。
- $\widehat{\mathrm{Prop}}$ 根據目前的影響和上游相依關係，算出下一輪的結果。

在這套規則下，已標記的影響會保留，每一輪只會新增或維持原有標記。可用的狀態有限，總有一輪不會再變，這時就到達固定點。

$$\iota^{*}=\widehat{\mathrm{Prop}}_{G_C,\Pi}(\iota^{*})$$

這個 $\iota^{*}$ 是從初始變更出發，在論文假設下得到的最小固定點。它告訴我們按目前的組態圖和規則，哪些版本受到影響。等結果穩定後，系統才把它和生命週期、品質及驗證證據一起納入考量，逐項判定是否符合資格。模型輸出好不好，仍得靠領域測試和人工覆核（第 5.4–5.7 節、附錄 E–G）。

![ACM Figure 9：依賴圖上的波及傳遞（Impact Propagation）與修訂收斂。](https://arxiv.org/html/2608.11166v1/figures/Impact_propagation_revision.png)

*Figure 9，論文 Section 5.3 與 Section 5.5 的 impact propagation mechanism：展示了當底層模型或 Prompt 修訂變更時，如何沿著 ACI 依賴關係在有限輪數內單調傳播並收斂至 least fixed point。[原始 Figure 9 anchor](https://arxiv.org/html/2608.11166v1#S5.F9)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.11166v1/figures/Impact_propagation_revision.png)。arXiv source 標示 perpetual non-exclusive license；本文保留完整 attribution，依 [arXiv reuse terms](https://info.arxiv.org/help/license/index.html) 條款使用。*

## 實驗結果：三套框架會得到相同判定嗎？

### 實驗 A 的 27 個情境

第一組實驗檢查三件事。模型能否表達管理規則？實作和形式定義是否一致？同一套規則放到不同框架，判定會不會改變？27 個情境涵蓋版本保存、生命週期、管理狀態、相依關係、發布基準、執行紀錄、動態代理和格式轉換（第 7.2.1 節、表 8）。



研究者固定判定規則與預期結果，只改變框架表示資料和讀取設定的方式。

三套框架在 27 個情境中都得到預期結果。有些資料能直接讀取，有些得推算。這些差異沒有改變後續判定（第 7.3 節、表 10）。



這只能說明原型通過了作者設計的案例。換一套框架，能不能完整保留需要的資訊，還得另行驗證。

### 實驗 B 的 9 個變更案例，每個重跑 5 次

研究者在三套框架中各測試局部、中等和全域變更，共 9 種組合，每種重跑 5 次。除了受影響的項目數、深度和占比，也看結果多久穩定、能否重現，以及還有多少設定需要檢查（第 7.5 節、表 12）。

表 12 中，三套框架的數字完全一致。局部和中等變更各影響 2 個 ACI，全域模型更新則影響 5 個。三種變更都在第 3 輪收斂。需要檢查的範圍分別縮小了 84.6%、69.2% 和 61.5%。

以局部變更為例，需要重查的範圍少了 84.6%，但剩下的項目可能特別費時。研究沒有計時，也沒有統計人力或營運費用，所以不能說審查成本也少了 84.6%。

### 三套框架能直接讀到的設定有何不同？

LangGraph 能直接讀取執行圖。CrewAI 的部分流程要等到執行時才能確定，得靠其他資料重建。OpenAI Agents SDK 則能從代理定義重建交接關係（第 6.3、7.4 節）。

三者能得出相同判定，只代表轉換後保留了這些規則用得到的資訊。原始設定裡的其他細節，未必都能在共用格式裡找到（第 7.4 節）。

## 證據地圖 / Evidence map

- **直接證據。** 論文定義了四張圖、各自有版本的組態項目、不可改寫的發布基準和影響傳播規則。三套框架在 27 個情境與 9 個變更案例中的結果一致（第 4–7 節、表 5、8、10、12）。
- **作者的解讀。** ACM 可以銜接 AgentOps／LLMOps 工具和執行框架，讓更多平台共用管理規則（第 8.3、10.4 節）。
- **仍待驗證。** 研究沒測上線後能少出多少事故、稽核能省多少時間，也未證明大型部署、其他框架、法規認證或接上 MCP／A2A 後的安全性。
- **我的建議。** 保留可重建的發布基準。上線前先列出哪些設定只能推估、哪些讀不到，再決定能不能發布。

## 失敗模式與研究限制

研究者比較不同框架、讀取設定的方法和變更範圍，也測試生命週期轉換不合法、缺少相依項目、執行未授權行為和組態偏離原設定等情境。這些案例中，框架差異只影響資料轉換，沒有改變後續判定（第 7.3–7.4、9.5 節）。

讀結果時，還得留意三個限制。

1. 框架在執行時才決定或未公開的行為，可能無法完整讀取。標上「推估」或「不支援」只能提醒讀者資料有缺口。
2. 目前模型沒有涵蓋分散式執行、多代理規劃、學習與調適、自我修改、長期記憶、原生 MCP／A2A 協定和集體協商（表 13）。
3. 27 個情境都由提案團隊設計。形式證明只涵蓋指定傳播規則的單調性、收斂、終止和最小固定點等性質。整套管理模型尚未通過機器驗證（第 9.1–9.4 節）。



## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-08-12**，論文的 [arXiv v1](https://arxiv.org/abs/2608.11166) 與 [full HTML](https://arxiv.org/html/2608.11166v1) 可讀；[official GitHub repository](https://github.com/audreyqvial/ACM) 公開可存取，HEAD 為 `36d3d5ba20c2f4b652a4060a49874520653f746f`。repository 的 `acm-project-scaffold` 目前可直接看到 Python core、LangGraph／CrewAI／OpenAI Agents SDK adapters、27 scenario fixtures、pytest suite，以及 evaluation、impact、preservation reports；README 也提供 `pytest` 與 report generation commands。

但這裡要區分三件事：

- **可取得的材料。** 程式庫裡能看到實作、測試、案例資料和報告。
- **仍要核對的細節。** GitHub API 沒列出授權條款。各框架的選用套件、Python 版本，以及這次提交能否重算論文每張表，都還要實際下載核對。
- **重現進度。** README 提供了操作方法，本文尚未獨立驗證完整結果，也沒有正式環境的執行紀錄或外部資料集可供比對。

最小重現路徑是 clone 固定 HEAD、建立 Python 3.11–3.13 virtual environment、安裝 core 加 `pytest`／`pyyaml`，先跑 `PYTHONPATH=. python -m pytest tests/ -q`，再執行 `run_evaluation.py --repeat 10`。若要重現 cross-framework projection，還要安裝對應 optional framework dependencies，並逐一記錄 extraction status、missing／approximated constructs 與 report version。

## Bloss0m 工程判斷：什麼時候適合用？

如果團隊同時使用幾套框架，提示詞、工具和模型又各自更新，先從一份能重建的發布清單做起。保存每個項目的識別碼、內容摘要、版本、相依關係和轉換狀態，再讓每筆執行紀錄都能連回那份清單。這些資料可以接到現有的持續整合、評測和監控流程。

ACM 能幫忙追查問題，但不能保證代理不會出錯。若你要解決的是規劃、執行時學習、長期記憶、分散式共識、MCP／A2A 協定行為或法規認證，這篇研究沒有直接回答。

上線前，我會先查三件事。

1. 哪些設定完整保留，哪些靠推估，哪些目前不支援？
2. 每次發布都能還原當時各項目的版本、相依關係和政策檢查結果嗎？
3. 每筆執行紀錄都能連回正確版本嗎？如果事件順序、發布基準或重播規則不固定，就無法保證每次重播結果相同。

## 三個重點 / Three things to remember

1. 把不同框架的設定整理成共用格式，就能用同一套規則管理整份發布清單。
2. 三套框架在受測案例中得到相同結果。變更後要重查的範圍縮小了，實際省下多少工時仍未知。
3. 能追溯每次部署用了哪些設定，有助於查錯。系統是否安全、是否合規，還得另外驗證。

## What to read next

若要把 ACM 的 configuration governance 接到 runtime safety，可以接著看 [AgentS4D：任務完成了，Runtime 真的安全嗎？](/paper-reading/12-agents4d-runtime-risks/)，它把 workspace agent 的 carrier、lifecycle 與 unsafe-complete 分開；若要看 trajectory 在執行中如何被偵測與修復，可讀 [Real-Time Detection and Repair of LLM Agent Failures](/paper-reading/14-agent-trajectory-sentinel/)。平台治理背景則可對照 [Enterprise Agentic AI 治理](/blog/39-enterprise-agentic-ai-governance/) 與 [企業 AI Agent 安全](/blog/43-enterprise-ai-agent-security/)。

## Primary sources

- [Paper: arXiv 2608.11166 v1](https://arxiv.org/abs/2608.11166)
- [Paper: full HTML](https://arxiv.org/html/2608.11166v1)
- [Official artifact: audreyqvial/ACM](https://github.com/audreyqvial/ACM)
