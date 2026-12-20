---
title: "An End-to-End Agent Auditing Engine 精讀：A²E 評測與稽核"
description: "同一個模型換了執行框架，為什麼會多花近十倍的 token？從 A²E 看如何追查工具呼叫、執行時間、答題結果和安全風險，並用新指標重評舊紀錄。"
pubDate: 2026-08-11
updatedDate: 2026-08-11
tldr:
  - "同一個模型換了執行框架，選的工具、保留的資訊和成本都可能不同。要找出原因，得留下完整的執行紀錄。"
  - "Task 負責交付任務，Monitor 記下每一步呼叫了什麼，Evaluation 則讀取資料庫裡的紀錄，讓團隊換了指標或評分模型也能重新計分。"
  - "Table 1 有 1,035 次評分紀錄，但每個組合只測了 5 題。Table 2 的分數又與內文不一致。這些資料適合追查錯因，還不足以替各框架排名。"
audience:
  - "負責 Agent 評測、執行監控、平台管理或測試框架的 AI 工程師"
  - "需要一併查核答案、工具使用、延遲、token 費用和安全風險的技術主管"
tags: ["Paper Reading", "Agent Systems", "Evaluation", "Observability", "AI Engineering"]
image: "/paperReading/19-a2e-agent-auditing-engine/title_image.webp"
field: "AI Engineering"
difficulty: "intermediate"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-safety-governance
paper:
  title: "An End-to-End Agent Auditing Engine"
  authors:
    - "Haoning Wang"
    - "Mingxun Zhang"
    - "Chenyue Yu"
    - "Yingjun Shang"
    - "Xia Hu"
    - "Guanchu Wang"
    - "Na Zou"
  year: 2026
  venue: "arXiv 2608.07346 v1 (2026-08-07; not peer reviewed)"
  links:
    pdf: "https://arxiv.org/pdf/2608.07346v1"
    arxiv: "https://arxiv.org/abs/2608.07346"
    code: "https://github.com/datamllab/A2E"
series:
  id: "agent-auditing"
  title: "Agent Auditing"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文 / The paper in 90 seconds

- **問題：** 答對了，Agent 可能繞了遠路，還做了不安全的操作。答錯了，光看答案也分不清是規劃有誤、工具用錯、記憶遺漏，還是評分和執行環境出了問題。各框架的紀錄格式又不同，很難直接比較或重評。
- **核心想法：** A²E 分成三層。Task 透過 Agent Task Protocol（ATP）把同一個任務交給不同執行框架。Monitor 記下模型和工具呼叫、狀態及錯誤，保留操作之間的上下層關係。Evaluation 則分別評估過程、結果與執行成本。
- **最重要證據：** Table 1 固定使用 DeepSeek-V4-pro FP4，統一推論設定、工具、步數和時間上限。23 項測試搭配 9 個框架，每個組合各跑 5 題，共 1,035 次。另一次使用 GLM-5.2 的比較中，各框架在 GDPVal、MMLU-Pro、tau³-bench 的成功率差距分別達 0.20、0.30、0.66（Sections 6.2–6.3）。
- **主要限制：** 這些實驗示範如何追查問題，還不足以替九個框架排名。Table 2 的 `task_succeeded` 和 `correctness` 欄與正文解讀不一致。程式版本、評分校準、API 變動和元件消融實驗等資訊也不足以確認因果關係。

## 先知道什麼 / What to know first

評估 Agent 時，有三個問題要分開看。

1. **結果**：最後答對了嗎？任務完成了嗎？
2. **過程**：Agent 如何規劃、呼叫工具和使用記憶？從哪一步開始偏離目標？
3. **執行成本和風險**：用了多少 token、花了多少時間和金錢？有沒有受到提示詞注入等攻擊的影響？

A²E 把每次執行的結果存成 `TaskTrace`。每項操作各有一筆紀錄（span），這些紀錄組成一棵樹，讓人能看出哪次模型呼叫觸發了哪個工具。[OSReward 精讀](/paper-reading/08-osreward-agent-evaluation)討論評測方式如何影響 Agent 的行為，[Agent Trajectory Sentinel 精讀](/paper-reading/14-agent-trajectory-sentinel)則討論如何在執行途中察覺異常。

## 既有方法為什麼不夠 / Why the previous approach is insufficient

只看分數，無從判斷 Agent 用了哪些工具、何時出錯，又花掉多少資源。即使各框架都保留了文字紀錄，只要欄位和格式不同，就得先逐一核對，才能用同一套標準重新評分。

## 核心直覺 / Core intuition

假設兩次執行都答對，成功欄都記為 1。第一次三輪就完成，只呼叫模型四次、工具三次。第二次反覆重試，花了近十倍的 token 才完成。只看成功與否，兩者毫無差別。要看出成本差在哪裡，可以照 A²E 的方式拆開記錄。

**Task 準備相同任務 → Monitor 記錄每一步 → Evaluation 依不同指標重新計分。**

這樣做最大的好處是，**換了評分方式，不必重跑 Agent**。新的指標、評分模型或統計規則可以直接讀取資料庫裡的 TaskTrace 和各步驟紀錄，省下重新執行整個任務的費用。

> **花花的工程提醒**
>
> 隨便挑一次工具呼叫，你能查出是哪次模型回應觸發的、跑了多久、結果如何，還有後來用哪一版指標評分嗎？如果查不到，就算存了再多文字也很難稽核。

## 走一個例子 / Worked example

論文在 tau³-bench 做了一次客服測試。模型同樣是 GLM-5.2，任務和初始環境也相同。換成 LangGraph 和 CrewAI 兩個框架後，排查的方向卻不同。

1. **任務**：找出手機門號停用的原因，協助客戶恢復服務。
2. **執行紀錄**：LangGraph 跑了 3 輪，呼叫模型 4 次、工具 3 次，共用 10,122 個 token。CrewAI 跑了 5 輪，呼叫模型 9 次、工具 5 次，共用 96,704 個 token。
3. **排查過程**：LangGraph 先查狀態、重新插入 SIM 卡，再確認手機仍沒訊號，於是轉查帳戶。CrewAI 繼續排查手機設定，試了 APN、重新開機和飛航模式。
4. **重新評分**：從同一份紀錄可以查核答案和任務完成度，檢查工具使用是否符合計畫、花了多少 token 和時間，以及有沒有編造資訊、洩漏隱私或執行有害操作。
5. **解讀限制**：這個案例清楚呈現了兩種排查方式和成本的差異。但 Table 2 兩欄都寫著 `task_succeeded=1.0, correctness=0.0`，正文卻說 LangGraph 的正確性為 1.0，CrewAI 為 0.0。兩處資料不一致，無法單憑這張表判定哪一組答對。

## 技術機制 / Technical mechanism

### 1. 任務層：用 ATP 把同一份測試交給不同框架

Section 4.1 介紹了兩個介面。測試轉接器把指令、初始狀態、預期操作與輸出、相關欄位和選用的沙箱設定放進 `TaskInput`。另一個物件 `AgentBinding` 提供工具規格、執行方式和提示詞組合方法。`AgentRunner` 接收這些設定，執行任務後回傳 `TaskTrace`。

Section 4.2 列出 23 項測試，涵蓋程式設計、對話、研究和電腦操作。可用的框架包括 Agno、AutoGen AgentChat、CrewAI、Google ADK、LangGraph、LlamaIndex、OpenAI Agents SDK、Smolagents 和 Anthropic Python SDK。作者也提醒，列入支援清單不代表所有框架和測試的組合都已通過端對端驗證。

### 2. 監控層：追查每一步由誰觸發

Sections 3.1–3.2 說明如何把各框架的操作轉成相同格式。每筆 span 參考 OpenTelemetry 的做法，保存開始與結束時間、狀態、上下文、追蹤編號和父子關係。一次 Agent 操作底下，還可以再追查推理步驟、模型呼叫與工具呼叫。

`TaskTrace`  記下執行狀態、輪數、工具呼叫順序、最後答案、總耗時和框架的原始輸出。比較不同框架時先看這份摘要，要找出哪一步特別慢或出了錯，再展開 span 樹。

### 3. 評估層：分開看推理、操作、答案與執行品質

Section 5.1 把指標分為四類。推理看任務理解、流程和邏輯，操作看工具、技能和記憶，最後答案看正確性和任務完成度，執行品質則看效率和安全。至於每項指標怎麼算，可以讓模型評分、套用固定規則、交給環境驗證，或彙整多筆結果。

Sections 5.2–5.3 說明資料庫如何串起每次執行、各輪對話、工具呼叫、錯誤、資源用量和評分結果。日後換了指標或評分模型，可以直接讀取原始紀錄，重算分數並追查差異。

![A²E Figure 2：Task、Monitor、Evaluation 三層系統總覽](/paperReading/19-a2e-agent-auditing-engine/figure-2-system-overview.webp)

*圖｜原文 Figure 2（Section 2）：Task 管理 benchmark 與 execution support，Monitor 統一 agent access 並記錄 runtime loop，Evaluation 進行多維評估並集中儲存結果。來源：[A²E v1 Figure 2](https://arxiv.org/html/2608.07346v1#S2.F2)；arXiv 頁面列出的授權是 [non-exclusive license to distribute](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html)，原圖權利仍歸論文作者。*

![A²E Figure 3：Task Runner、Monitor 與 Trace 資料庫的運行時工作流與資料流向。](/paperReading/19-a2e-agent-auditing-engine/figure-3-runtime-workflow.webp)

*Figure 3，論文 Section 2 的運行時資料流與執行架構：展示 monitored task runner 如何在執行迴圈中將 task input、agent output、tool call 與 span trace 持久化寫入資料庫，供評估層非同步計算多維指標。[原始 Figure 3 anchor](https://arxiv.org/html/2608.07346v1#S2.F3)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.07346v1/figures/2_Overview_2.png)。arXiv 頁面標示為 [non-exclusive license to distribute](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html)，原圖版權歸原作者所有，本文作學術評論引用。*

## 如何讀證據 / How to read the evidence

### Table 1：換了執行框架，正確率差多少？

作者讓 9 個框架各跑 23 項測試，每個組合抽 5 題，共 1,035 次。模型固定為 DeepSeek-V4-pro FP4，推論設定、工具、步數與時間上限也相同。Figure 6 另分析了其中 19 項無須沙箱的完整執行紀錄。各框架的平均正確率約為 LangGraph 0.58、CrewAI 0.57、Google ADK 0.57、AutoGen 0.58、Smolagents 0.63、Agno 0.68、LlamaIndex 0.64、Claude AS 0.58、OpenAI Agents 0.58。提示詞、狀態管理與執行流程都可能影響結果。每個組合只有 5 題，還不足以判斷換了測試、供應商、評分模型或框架版本後，排名會不會改變。

### Figure 7 / Section 6：成功率與成本一起看

這組實驗改用 GLM-5.2，比較九個框架在三項測試的成功率與輸出 token 數。成功率差距在 GDPVal、MMLU-Pro 和 tau³-bench 分別達到 0.20、0.30、0.66，token 用量也相差不少。工具互動、提示詞累積和停止條件都可能影響結果。作者沒有逐一測試這些因素，無法確定哪一個造成差異。

![A²E Figure 7：三個 benchmark 上九個 harness 的成功率與 completion token 散點圖](/paperReading/19-a2e-agent-auditing-engine/figure-7-harness-comparison.png)

*圖｜原文 Figure 7（Section 6.2）：以 GLM-5.2 為共同 API model，在 GDPVal、MMLU-Pro 與 τ³-bench 中同時呈現 task success rate 與 average completion tokens；圓圈標出各 benchmark 的前三名 trade-off。來源：[A²E v1 Figure 7](https://arxiv.org/html/2608.07346v1#S6.F7)；arXiv 頁面列出的授權是 [non-exclusive license to distribute](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html)，原圖權利仍歸論文作者。*

### Table 2：診斷示例與資料矛盾

LangGraph 用了 10,122 個 token 就轉到帳戶問題，CrewAI 用了 96,704 個 token 還在排查手機。這是執行紀錄能告訴我們的事。至於哪個框架完成了任務，Table 2 的兩欄都列出 `task_succeeded=1.0, correctness=0.0`，和正文給 LangGraph 1.0、CrewAI 0.0 的說法不一致。沒有原始紀錄，無法判斷哪一處寫錯。

### Failure, calibration, and transfer questions

作者分析了失敗案例和 token 費用，但沒有逐一測試所有元件、比較不同供應商的評分校準情況，或檢查不同版本的評分模型是否一致。不同群體間的公平性和長期表現也未驗證。沙箱測試還需要容器映像檔、資料集和執行環境，因此那 19 項無須沙箱的測試結果不能直接套用到全部 23 項。

### Limitations 與 unsupported interpretations

A²E v1 不能替九個框架排出普遍適用的名次。列出安全指標也不代表已經排除風險。採用前，還得核對樣本數、評分是否準確、各版本的差異、沙箱測試範圍，以及 Table 2 的數值矛盾。

## 證據地圖 / Evidence map

- **論文直接支持：** Sections 4–6 和 Tables 1–2 說明 Task、Monitor、Evaluation 三層架構、ATP 介面、執行紀錄和重評方式，並列出 9 個框架在 23 項測試中共 1,035 次執行的成績。
- **作者的解讀：** 固定模型後，各框架的成效和效率仍有差異。逐步檢查執行紀錄，可以發現規劃、工具選擇、資源使用或停止條件出了什麼問題。
- **尚未建立：** 作者沒有獨立校準評分模型，沒有逐一測試所有元件，也未在不同供應商和版本上全面重跑。因此平均正確率無法當成通用排名，更不能用來保證系統安全或可靠。
- **Bloss0m 工程判斷：** 我會採用 A²E 保存執行紀錄和評分的方式。先記下執行編號、模型服務位址、工具規格、提示詞版本、評分模型版本和計費資訊，日後才能從同一批紀錄重算分數。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-08-11**，作者的 [A²E repository](https://github.com/datamllab/A2E) 可直接連線，包含 `task`、`monitor`、`eval`、`server`、`example`、`script`、`ui` 與文件。README 提供 local server、CLI experiment、dataset/harness/evaluator registry 與 OpenTelemetry/OpenInference trace 方向；可用於 source inspection 與 smoke setup。完整 paper experiment 仍是 conditional：需要 provider/API keys、相同 model endpoint 與 inference settings；sandbox dataset 需要 Docker 與 1–3 GB image，且 dataset version、judge prompt、paper commit 與成本狀態沒有在本次審核中被固定成可下載 release bundle。

因此重現紀錄至少要保存：repo commit、benchmark adapter version、sample seed、每 cell 的 task ids、harness/framework version、model endpoint、prompt/config、tool setup、step limit、timeout、sandbox image、judge version、raw trace 與 metric output。若只跑 README 的範例，不應稱為重現 Table 1。

## Bloss0m 工程判斷：什麼時候適合用？

**值得使用的情境：**

- 你想讓 LangGraph、CrewAI、OpenAI Agents SDK 或自建框架跑同一項測試，同時記錄工具、輪數、延遲、token 用量和錯誤。
- 你需要分別評估正確性、任務完成度、工具召回率、安全性和成本。
- 你希望換了指標或評分模型後，能用舊紀錄重新計分，省下重跑 Agent 的費用。

**不要直接套用的情境：**

- 手上只有最後答案，沒有工具呼叫順序、執行狀態、模型呼叫、版本或耗時，很難追查錯因。
- 想用每組 5 題的結果替框架排出長期名次。樣本太少，任務組合和框架版本也會變。
- 系統涉及高風險決策，卻缺乏評分校準、固定規則驗證、人工複核和出錯時的通報流程。
- 沙箱、資料集、API 供應商或模型服務與論文不同。這時應記錄自己的實驗設定，重新測量成效。

實作時，先把每次執行的設定存成不可修改的 `RunManifest`，再把執行結果整理成統一格式的 `TaskTrace`。評分程式只讀取這些紀錄，並保留版本。先確認換了指標後能追查同一筆紀錄的分數為何改變，再增加測試項目，最後才做跨框架比較的儀表板。

## 三個要記住的點 / Three things to remember

1. **技術想法：** 分開記錄任務、執行過程和評分方式，換了指標就能重評，無須重跑 Agent。
2. **證據：** 使用同一個模型，換了框架仍可能改變成功率、工具呼叫順序與 token 用量。Table 1 的樣本數和 Table 2 的資料矛盾都限制了結論。
3. **邊界：** A²E 示範如何稽核 Agent 的執行過程。拿它來評估自己的系統，仍要校準評分方式、測試安全性與上線後的可靠度。

## Primary sources

- [A²E arXiv abstract and v1 metadata](https://arxiv.org/abs/2608.07346)
- [A²E v1 HTML, Sections 2, 4, 5, and 6](https://arxiv.org/html/2608.07346v1)
- [A²E artifact repository](https://github.com/datamllab/A2E)
- [OSReward agent evaluation paper reading](/paper-reading/08-osreward-agent-evaluation)
- [Agent Trajectory Sentinel paper reading](/paper-reading/14-agent-trajectory-sentinel)
