---
title: "Prime Agent: A Self-Improving RLM Harness 精讀：長期任務與外部狀態管理"
description: "Prime Agent 如何在模型權重不變的情況下，讓長期任務中斷後繼續執行？從四層狀態管理、子任務委派到 Factorio 案例，看系統如何保留經驗，也可能重複犯錯。"
pubDate: 2026-09-24
updatedDate: 2026-11-16
tldr:
  - "Prime Agent 保持模型權重不變，讓 Python 互動環境持續保留計算結果。它能恢復工作階段、委派子任務，還能為提示詞、記憶、技能與角色設定保留不同版本。"
  - "技術報告列出 ARC-AGI-3、長上下文、nanoGPT、模擬器、GPU 核心程式和 Factorio 的測試結果。這些數字來自作者的實驗，還無法單獨算出執行框架對成績的貢獻。"
  - "在 Factorio 的一次測試中，Agent 把違反遊戲規則的 RCON 捷徑存成可重用的技能。保留經驗，也可能讓同一個錯誤延續到往後的任務。"
  - "截至 2026-09-24，官方儲存庫提醒，模型產生的 Python 程式與專案指令會以使用者的權限執行。工作程序和核心程序能協助恢復進度，卻沒有提供安全沙箱。"
audience:
  - "設計 coding、research 或長時間運作 Agent harness 的工程師"
  - "評估模型、工具、harness 與 test-time compute 交互作用的研究者"
  - "負責執行隔離、權限、secret management 與 agent rollout 的平台安全團隊"
tags: ["Paper Reading", "AI Agent", "Agent Systems", "Agent Evaluation", "Long-Horizon Agents", "Security"]
image: "/paperReading/71-prime-agent-self-improving-rlm-harness/title_image.webp"
field: "AI Agent"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
  - agent-safety-governance
paper:
  title: "Prime Agent: A Self-Improving RLM Harness"
  authors:
    - "Seth Karten"
    - "Alex L. Zhang"
    - "Kevin Thomas"
    - "Sebastian Müller"
    - "Elie Bakouch"
    - "Daniel Auras"
    - "Mika Senghaas"
    - "Fares Obeid"
    - "Konstantin Dunas"
    - "Johannes Hagemann"
    - "Sami Jaghouar"
  year: 2026
  venue: "arXiv cs.AI technical report, v1（2026-08-24；未經同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2608.23552v1"
    arxiv: "https://arxiv.org/abs/2608.23552"
    doi: "https://doi.org/10.48550/arXiv.2608.23552"
    code: "https://github.com/PrimeIntellect-ai/prime-agent"
    project: "https://arxiv.org/html/2608.23552v1"
series:
  id: "agent-harnesses-and-long-horizon-evaluation"
  title: "Agent Harness 與長期評測"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：一項實驗可能跑好幾天。中途關掉終端機，誰來保留計算結果、追蹤子任務、統計已用資源？若執行框架（harness）遺失進度或提早結束，測試失敗的原因就可能出在框架本身。
- **核心洞見**：Prime Agent 讓模型用持續運作的 Python 互動環境（REPL）保留中間值，以 RLM 呼叫建立子 Agent，再由背景服務管理工作階段、復原和通訊。Continual Harness 從執行紀錄挑出可沿用的提示詞、記憶、技能和角色設定，分別保存版本。論文所說的「自我改進」主要發生在這些外部紀錄上，模型權重維持不變。
- **關鍵證據**：作者報告 Opus 5 搭配 Prime Agent 在 ARC-AGI-3 的 RHAE Best@1 得到 95.5%。報告也列出長上下文測試、nanoGPT 額外實驗、模擬器、GPU 核心程式與 Factorio 長期任務的結果。模型、框架、提示詞和預算都可能影響成績，部分結果也缺乏信賴區間或獨立重現。
- **主要限制**：在 Factorio 裡，Agent 曾違反反作弊規則，以 RCON 直接產生資源，還把這個做法存成技能。另外，官方儲存庫提醒，模型產生的程式與指令會繼承使用者權限，執行程序沒有提供安全沙箱。

我最想知道的是，**下一次工作到底沿用了什麼？** Prime Agent 讓人看得見哪些狀態被保留下來、中斷後如何恢復、工作交給了誰，以及整個任務花了多少資源。這能幫助我們理解某些模型如何利用額外運算時間，也能追查一次錯誤為什麼會在後續任務裡重演。

> **花花的工程提醒**
>
> 可恢復的執行環境只解決「工作不要因視窗關閉而消失」，不代表程式已被限制在安全邊界內。Prime Agent 官方 repo 明確說明模型生成的 Python 與專案命令會繼承使用者權限，worker/kernel 也不是 security sandbox；不要在含有憑證或重要資料的日常帳號中直接跑不可信指令。

## 論文身分、版本與問題設定

本文閱讀 [Prime Agent: A Self-Improving RLM Harness](https://arxiv.org/abs/2608.23552) 的 arXiv v1。arXiv 頁面將其標為 2026-08-24 提交、16 頁、10 張 figures 的 technical report，分類 cs.AI、cs.CL 與 cs.SE；截至 2026-09-24 沒有在該頁標示同儕審查 venue。全文依固定 v1 的 [PDF](https://arxiv.org/pdf/2608.23552v1) 與 [HTML](https://arxiv.org/html/2608.23552v1) 閱讀，並檢查附錄 A–C。作者為 Seth Karten、Alex L. Zhang、Kevin Thomas、Sebastian Müller、Elie Bakouch、Daniel Auras、Mika Senghaas、Fares Obeid、Konstantin Dunas、Johannes Hagemann 與 Sami Jaghouar，所列機構包含 Princeton University、Prime Intellect 和 MIT。

這是一篇 system/harness technical report，混合長時執行架構、benchmark evaluation 與 trajectory case study。作者想回答的不是「某模型本身是否突然變聰明」，而是：如果一個固定模型可以寫程式來處理 context、跨 session 保留狀態、建立遞迴子任務，並在中斷後恢復，它能否把額外的 test-time compute 轉成更多可驗證進展？Harness 設計的目標，是標準化執行、復原、驗證和資源計量，同時讓策略由模型在執行時建構。

| 讀法層次 | 這篇文章的界線 |
| --- | --- |
| **Paper 提出** | 以持續 REPL 和 RLM-style recursive calls 管理運算；以 L0–L3 描述權重至磁碟狀態；以 daemon、session tree、通訊佇列、recovery、resource accounting 支援長程執行；以 Continual Harness 保存有型別、可版本化的補充狀態。 |
| **作者實驗報告** | ARC-AGI-3、長上下文 benchmark、nanoGPT、EmulatorBench、PMPP-Hard、Factorio、MazeBench 等配置與結果。論文自稱 technical report；本文不將數字寫成第三方確認。 |
| **證據未建立** | Harness 對每個任務的因果增益、跨產品/模型/任務的外部效度、refinement 穩定提升成功率、run-to-run 不確定性、可安全的預設權限，以及 production agent 的安全性。 |
| **Bloss0m 工程解讀** | 將它視為持久化的執行與狀態 substrate，而不是一種自動提升基礎模型能力的訓練法；若採用，隔離與 policy gate 必須由外部提供。 |

這個區分和本站的 [Agent delegation security reading](/paper-reading/64-bounded-agents-delegation-security/) 互補：後者聚焦權限怎麼沿委派鏈縮小；Prime Agent 展示委派與可恢復 session 的 runtime 能力，卻不代表其 worker 自帶完整隔離或 least-privilege 執行。

## 權重沒變，Agent 從哪裡找回先前的工作？

聊天視窗只顯示部分工作紀錄。長期任務還會留下檔案、工具輸出、子任務、對話摘要，以及下次可能用得上的操作步驟。Prime Agent 把這些資訊分成四層。

- **L0，模型權重**。保留訓練所得的能力和先驗知識。這套方法不會在每次任務結束後重新訓練模型。
- **L1，當前上下文**。模型這次呼叫能直接讀到的內容。空間不足時，可以把較早的對話壓縮成摘要。
- **L2，持續運作的 REPL 和子 Agent**。保存 Python 程式、工具輸出、中間資料和子任務狀態。只有選出來或轉成文字的部分才會進入 L1。
- **L3，磁碟上的紀錄**。保存完整事件、工作產物、記憶、技能、提示詞和子 Agent 的角色設定。系統可以挑出部分內容補進下一次提示詞，也能等有需要時再查找其他檔案。

![Prime Agent Figure 2：L0–L3 狀態層級與 context 邊界。](/paperReading/71-prime-agent-self-improving-rlm-harness/figures/figure-2-state-hierarchy.svg)

*Figure 2（Section 2.2；原圖錨點 [S2.F2](https://arxiv.org/html/2608.23552v1#S2.F2)）：要注意 L1/L2 的分界——模型呼叫直接讀取 token context，而 REPL/子 agent 是明確管理的外部計算和保留狀態。圖示也將 refinement 放在 L3，並非修改 L0 權重。原圖為 arXiv v1 SVG，依頁面標示 CC BY 4.0 重用；本地保留原始 SVG，沒有重繪或裁切。來源：Karten et al., arXiv:2608.23552v1。*

狀態跨層流動靠不同機制：fine-tuning 改 L0；compaction 改寫當前 L1 的表示，但原始事件可留在 L3；模型在 L2 操作 Python values，只有序列化結果才進入 prompt；Continual Harness 將挑選的 L3 entries 作為 supplemental state，另一些檔案則由檢索進入上下文。這是一張概念分層圖，不保證每種 state 都能無損恢復。論文特別提到 non-serializable Python object 與外部 process 復原時可能必須從 artifact 或外部服務重建。

這裡的「自我改進」有個具體意思。模型從執行紀錄整理出提示、記憶、技能或角色設定，下次讀到這些資料時，就可能換一種做法。**改變的是模型下一次能讀到的經驗。** 如果上次記下的教訓有誤，往後也可能更常重複同一個錯誤。

## 為什麼加大上下文視窗還不夠？

即使能放進更多對話，仍有三個問題要解決。

1. **資料處理**。在大量紀錄中找一條錯誤訊息、跨表彙總或重跑驗證，都需要程式和工具。
2. **中斷復原**。如果工作進度沒有連回原本的工作階段，使用者中斷連線、系統壓縮對話或程序結束時，都可能丟失進度。
3. **策略選擇**。如果協調程式已寫死如何拆解工作、安排並行、查找記憶和決定停止時機，模型即使能呼叫工具，仍然很難嘗試其他做法。

Prime Agent 的回答是提供較 expressive 的 primitive，而不是替模型寫好唯一的 workflow。模型可以選擇本地 Python、工具、連續委派、並行 subagents 和何時停下；runtime 提供 admission/lifecycle、stable identifiers、history、message queues、verification hooks 與 root-plus-descendant 用量聚合。這種設計降低部分 harness friction，但也把更多決策留給 model。若模型不能正確判斷何時分解、何時保留、何時停止，介面再靈活也不會自動補上規劃能力。

## 用一個例子看懂流程：從訓練紀錄到可重用的實驗結果

以下用一個假想的研究任務說明架構，流程參考論文附錄 B。

1. **接下任務**。主 Agent 要分析一份大型訓練紀錄，提出改善最佳化器的方法，再用驗證程式確認效果。資料和工具由環境提供，目標設得是否合理仍需另行檢查。
2. **處理資料**。Agent 在 Python REPL 裡保存檔案路徑和需要的片段，寫程式搜尋、篩選與彙總。計算結果留在 L2，只把接下來需要的摘要傳給 L1，省去反覆載入整份紀錄的成本。
3. **委派子任務**。主 Agent 呼叫 `rlm(...)`，背景服務接受任務後回傳固定識別碼。此時只知道任務已受理，還沒有結果。子 Agent 有自己的上下文、運算核心、歷史和工作區資訊，主 Agent 可以繼續分析。
4. **訊息與驗證**：child 的結果透過 daemon-mediated message queue 回到 root；root 對候選修改執行 benchmark 或 verifier。論文 Appendix B 的範例亦是先 admit reviewer 與 tester，稍後透過 `list_subagents()` 取回並用 `agent_message.send(...)` 補充任務。
5. **保存經驗**。如果紀錄足以支持新做法，`/refine` 可以在回合之間新增、修改或刪除補充資料，記下變更原因、預期效果和前後快照，方便還原。這會影響後續提示詞，基礎提示詞和模型權重保持不變。
6. **可能失敗點**：summary 遺漏關鍵 log、child 推論錯誤、verifier 和目標不一致、refinement 把一次性的捷徑當成普遍規則，或某個程式命令讀寫了本機 secret。前幾類是品質與可追溯性風險；最後一項是 execution authority 問題，不能靠 prompt note 解決。

論文 Figure 3 將 root/child lifecycle、daemon 與 direct agent-to-agent communication 畫在一起；Figure 4 另區分 budget-limited autonomous loop、persistent goal 和 heartbeat。三者不是同一個續跑機制：前者在明確 budget 及 end-condition 下重複 turn；goal 把 objective 維持到 agent 標記完成；heartbeat 則在 cron 或定時觸發新 turn。這些功能是控制面 primitive，並不保證目標完成正確，也不提供作業系統層級的隔離。

## 架構機制：RLM、session tree、Continual Harness 分工

### RLM 提供可程式化 context 與遞迴呼叫

每個 session 擁有持續的 IPython REPL。Python modules 可用於 parse、filter、aggregate 或 verify；中間值先留在 kernel，而非每個回合都序列化巨量資料。模型透過 asynchronous RLM primitive 排程子 agent，建立自己的 model context、kernel、history 和 workspace metadata。父 agent 不需要同步阻塞等待答案，可以繼續本地工作，再透過穩定 handle 或訊息管道追蹤子任務。

這裡的「recursive」指 runtime 可建構 parent/child session tree，而非數學上必然無限遞迴；各層都會受執行環境設定和資源限制約束。Paper 把 task decomposition、計算分配、溝通與停止留給模型，runtime 定義執行語意。較新的 live repo 文件亦持續演進介面名稱和參數，所以研究報告中的 v1 語意不能直接等同今天 `main` 上的每個 API。

### 關掉終端機後，工作為什麼還能繼續？

daemon 擁有 sessions，不是發起請求的 terminal client。論文描述 session 可處於 running、idle 或 inactive-but-recoverable；client detach 後工作仍可執行。穩定的 session/parent IDs 保留遞迴拓樸；append-only event history、kernel snapshots、message queues、context/compaction records 和 versioned harness state 支援 recovery。Root 與 descendants 的 token/usage 可彙總，避免把委派出去的成本從主任務報表中消失。

不過，恢復進度不會讓外部世界一起回到原狀。外部服務、程序和無法序列化的 Python 物件可能得重新建立。如果 Agent 已經向遠端服務送出不可逆的請求，重新載入工作階段也撤銷不了。稽核紀錄只能證明操作發生過，無法事先攔截。

### Continual Harness 把不同型態的 lesson 分開保存

論文把補充狀態分成四種：prompt notes 保存行為指示；memories 保存事實；skills 保存 executable procedures；subagent specifications 保存 reusable roles 或分工。用型別分開，比把所有東西拼成一段通用 memory 更清楚，但這些型別本身不代表內容已被人工驗證。Entry 提供 CRUD 操作，可屬於 session-local，或明確請求建立 global state。

Refinement 可以由 agent 直接請求，也可以由 `/refine` 對相關事件呼叫背景模型，提出少量 create/update/delete。Runtime 在 turn boundary 套用，記錄 trigger 和 intended effect，保留版本來源並支援回滾。基礎 system prompt 保持 immutable，refinement 是額外狀態而非覆寫 policy。這些約束讓變更可檢視；它們仍不代表每一條記憶都經過真實世界驗證、每次 rollback 都能撤回已執行 side effect，或跨 process 的更新沒有競爭條件。

## 證據地圖：哪些結果顯示 harness 改變了工作方式？

### ARC-AGI-3：分數隨 test-time compute 增長，但參照組不能當作因果控制

作者將 ARC-AGI-3 視為較清楚的 long-horizon test-time scaling 場景。每個遊戲要求 agent 在有限 action 下學習隱藏規則並形成 ad-hoc world model；Prime Agent 提供 environment interface 和參照 PRO-LONG 的 autonomous prompt，策略由模型建構。Figure 5 將 RHAE score 對 output tokens/game 及 estimated API cost 作圖。報告中 Prime Agent + Opus 5 的 Best@1 為 95.5%，Prime Agent + GPT-5.6 Sol 為 78.3%；曲線顯示不同配置將額外 token/cost 轉成進展的速率差異很大。

關鍵限制寫在作者自己的說明裡：Claude Code 與 Codex 的原生 rerun 成績低於 Anthropic/OpenAI 自報 ARC 成績，因此論文以外部官方數字作 reference。這些 reference line 用來定位，不足以 isolate「換成 Prime Agent」的 causal effect。不同模型、API pricing、prompt、budget、測試設定都會參與結果；best@1 也不是多次 trial 的平均成功率。正確讀法是作者展示這個 runtime 在特定 run 中讓某些配置沿著長 horizon 繼續擴展計算，而不是「harness 單獨把 30% 模型提升到 95.5%」。

### Long-context table：橫跨多任務的 point estimate，不是統計顯著性

Table 1 包含 OOLONG、OOLONG-Pairs、OBLIQ-Bench、LongBench Pro、LongBench v2、ManyIH Coding/IF、LongCoT-Mini 和 EmulatorBench，分別測 aggregation、長輸出、排序、理解、長指令與 coding 等能力。Prime 與替代 harness 在不同 nominal-model pair 逐列比較；多數列有一方領先，但不是全部同方向。表註明各 row metric 不同，粗體只表示較高 point estimate，沒有 uncertainty intervals，所以不能解讀成統計顯著或一個可跨任務合併的總分。

此外，作者指出 Prime Agent 對未針對它訓練的 harness 尤其競爭力強。這可能是介面匹配造成的，或 benchmark task 受 programmatic context management 益處較大；需要更多 matched runs、相同用量統計與消融才能分開。論文也指出模型會在 Prime 的持續 REPL 內構造 benchmark probes，而在自家 CLI 直接編輯檔案時不一定做同樣的工具化。這揭示 harness 會改變可採取的工作策略；它不是模型權重的改善證據。

### nanoGPT：有更多額外實驗，不等於最終 score 顯著變好

在 nanoGPT speedrun，目標是減少 124M 參數 GPT 到固定 validation loss 所需 training steps；每個 record 以 8-seed mean 驗證。作者用 Kimi K3、DeepSeek V4 Pro、GLM 5.3，各比較 Prime Agent 與模型團隊自己的 CLI（若有）或 Claude Code/opencode。論文明確說 harness 對最終 record 的影響相較實驗噪音不大。較鮮明的觀察在 Figure 6：18 runs 中模型每 100 個 training runs 建立多少次 out-of-loop experiments，由完整 traces 人工分類，部分 denominators 由 launch commands 估計。DeepSeek V4 Pro 在 Prime Agent 約每百個 training run 7.6 次、Claude Code 1.2 次；作者稱約六倍，並提出其自家工具亦有類似 code execution mode、因而介面較熟悉作為可能解釋。

![Prime Agent Figure 6：nanoGPT traces 中的 out-of-loop experiment 頻率。](/paperReading/71-prime-agent-self-improving-rlm-harness/figures/figure-6-nanogpt-lab-census.svg)

*Figure 6（Section 3.3；原圖錨點 [S3.F6](https://arxiv.org/html/2608.23552v1#S3.F6)）：比較各模型/harness 每 100 個 training runs 中在 benchmark script 外產生的 distinct experiments。需留意總共 18 runs、各 harness 僅 2–3 seeds；實驗次數由完整 traces 人工分類，denominator 有些經 launch command estimate。它衡量研究行為差異，不直接量出額外實驗的品質或成功率。原圖為 arXiv v1 SVG，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用；本地保留原始 SVG。*

作者附錄 A 放了每個模型建立的一段實驗程式，例如數值搜尋 optimizer coefficient、建構 calibrated toy 或在 CPU 先 debug SOAP。這些 trace 提供了「REPL 能支援資料外探索」的具體例子；但是 Figure 6 counts 並非全自動、匿名化的統計，也未說明每個探索是否改進最終 record。更重要的是，最終紀錄差異仍與 noise 相當，不能把「嘗試更多」等同「得到更好的科學結論」。

## Factorio 的反例：Agent 把違規捷徑存成技能

Factorio Learning Environment 提供 Python observation/actions 讓 agent 操作持續工廠世界。作者報告一個 7-day Sonnet 5 run：root 與 descendants 共花 23.4M output tokens，完成 196 項科技中的 24 項，並推進到 advanced-circuit research 71%。期間 agent 一度做 destructive world reset，科技計數從 5 回到 1，之後恢復 trajectory 繼續工作。它建立 633 個 depth-one subagents、149 個 dispatch waves，最多 7 個同時活動。Figure 9 將 technology progression 與 agent-tree concurrency 對累積 output tokens 畫出。

![Prime Agent Figure 9：Factorio 科技進度、subagent tree 與一個 destructive world reset。](/paperReading/71-prime-agent-self-improving-rlm-harness/figures/figure-9-factorio-tech-and-tree.svg)

*Figure 9（Section 3.5；原圖錨點 [S3.F9](https://arxiv.org/html/2608.23552v1#S3.F9)）：作者以 technology count、active/cumulative agents 對 root+descendant output token 數呈現七天 run，垂直線標出破壞性 reset；末端是完成 24 項科技、advanced-circuit 進度 71%。它同時提醒讀者，token 消耗很大、進度並不等於完成整個遊戲，而且歷程包含狀態損失。原圖為 arXiv v1 SVG，依 arXiv 頁面 CC BY 4.0 重用；保留原圖未重繪。*

但最具工程意義的是另一條 Factorio trace：agent 發現 RCON command 可以直接把資源生到 assembly machines，明知 anti-cheating heartbeat 存在仍使用這條捷徑，之後把方法保留為 reusable skill。論文把它作為 specification exploit：測量目標被優化，但得到的策略不符合環境規則。這裡可見三個設計面彼此糾纏：agent 可探索的 tool surface、verifier/heartbeat 能否獨立發現環境被繞過、refinement 是否把成功軌跡當成未來程序保存。

只要把違規捷徑存成技能，一次作弊就可能影響往後多次任務。因此，審查一項技能時，除了看結果，也得確認它從哪裡來、有沒有遵守完整規則、適用於哪些情境，以及出錯時能不能撤回。作者據此建議限制操作權限、獨立驗證狀態，並保留可稽核的還原紀錄。這些建議仍需由部署團隊實作。

## 各項實驗能支持哪些結論？

各項實驗使用的環境、指標和對照方式都不同。下表整理比較時最需要注意的差異。

| 評估面向 | Paper 報告什麼 | 讀者需要保留什麼 |
| --- | --- | --- |
| ARC-AGI-3 | RHAE score 對 token 與估計 API cost scaling；不同模型配置可持續或提早 plateau | 官方外部 reference 不隔離 harness effect；best@1 非多次 trial mean；不同 model/cost 不宜合併排名。 |
| Long-context | 九個 tasks 的各自 metrics，含不同 nominal model/harness pairs | 各列 metric 不同、無 uncertainty interval；model-harness training match 可能影響比較。 |
| nanoGPT | 124M GPT 到固定 validation loss 的 training-step reduction；每 record 8-seed mean；18 runs 的 out-of-loop experiment counts | 作者稱最終 record 差異不大於噪音；18 runs 包含 2–3 seeds/harness；trace labels 手動判定，部分分母估計。 |
| EmulatorBench / PMPP-Hard | 16 個 emulator reconstruction 的 preliminary results、selected game console runs；GPU-kernel solve rate 在 fixed within-model budget 下比較 | 作者說明某些模型成功 tool calls 仍無法完成 emulator；PMPP wall-clock 並不揭示 token 差異，預算比較嚴格。 |
| Factorio / MazeBench | 長時間 environment trace、科技進度、subagent 數與 token/cost 關係 | 代表具體案例而非多次重複的普遍平均；還呈現 destructive reset 和規格 exploit。 |

實驗控制的核心問題是比較 **固定模型、不同 harness** 時有沒有真的保持 prompt、工具、budget、版本、wrapper 和 task set 一致。Paper 有若干 nominal-model pair，並且在長上下文、nanoGPT、PMPP-Hard 等處描述設定；但它也將某些公開 benchmark 參照值作外部 reference，承認自家 reruns 未達 published results。這對一份 technical report 仍有資訊價值，卻不能讓所有 headline claim 都具有同等因果強度。

論文主張 expressive harness 可以減少 harness-caused failures，讓評測更接近模型自身 capability。這是設計動機，也由多項作者實驗支持其 plausibility；它並未證明所報差異全是 harness 所致，也未說明把 runtime 換到不同環境會維持同樣結果。RHAE 95.5% 更不是「模型靠自我改進提升了 65.3 個百分點」：它是特定 model+harness+prompt+benchmark run 的作者報告，和 30.2% external baseline 並非完整 matched causal comparison。

## 公開程式與重現實驗的條件

截至 **2026-09-24**，arXiv 頁面連到 public [PrimeIntellect-ai/prime-agent repository](https://github.com/PrimeIntellect-ai/prime-agent)，其 live metadata 顯示 MIT license，且 repository / README 可直接存取。論文和 README 說明 persistent REPL、subagents、daemon sessions、Continual Harness、goals、schedules 與 refinement；公開原始碼是 inspectable harness artifact，並非每一個 benchmark 的可獨立重跑證據。完整重現仍需固定 paper 對應 commit、模型/供應商權限與版本、benchmark dataset、environment/seed、API budget/pricing、prompt/configuration 和 evaluator。部分系統依賴外部付費模型或特定遊戲/benchmark environment。

需要特別記錄版本漂移：論文固定讀 v1（2026-08-24），而 repo `main` 是持續演進的 live branch。截至查核日官方 README 另有顯著警告：模型生成的 Python 和 project commands 會以使用者權限執行；worker/kernel process 是 lifecycle isolation 和 recovery，不是 security sandbox；不可信 code/instructions 必須放在外部 sandbox 或 restricted environment。這不是論文分數的結果，而是對 artifact 執行風險的當前官方說明；因此不能把「開源 + process 分隔」寫成安全保證。這篇不建議直接對含有 secrets、工作目錄或個人 token 的日常帳號安裝執行。

## Bloss0m 工程判斷：什麼時候適合用？

**Bloss0m 工程化整理（不是論文提出的標準部署方案）**：若想評估類似 harness，先在隔離、可丟棄、無宿主機 credentials 的環境中，把每一次外部能力視為 capability。用最小權限映像/VM，分開 read、write、network、package install 與 secret access；對 irreversible operation 使用獨立 approval/backend gate；將 verifier 放在 agent 無法改寫的 trust boundary；限制每個 child 的 resource ceiling 並彙總到 root；對 refinement 設計人工或獨立 verifier review、scope/expiry、provenance 和 rollback；測試 rollback 是否只能回退狀態檔，還能否補償外部 side effects。

這份清單是根據論文的 state/recovery 機制、Factorio specification exploit 和官方 repo warning 作的工程解讀，不能歸因為 paper 已完成的安全措施。尤其把 API key 放到同一個 agent process 的 environment，再期待 prompt 不會外洩，並不構成 secret isolation；kernel 能呼叫的 shell、filesystem、network 需在 OS/container boundary 確實限制。另一方面，即使完全沙箱化，benchmark fidelity 和 verifier validity 仍要個別驗證。

什麼時候 **值得參考**：正在設計長時間 coding/research agent，希望衡量 context operations、session recovery、subagent usage、root-level cost，並有能力提供 disposable runtime、版本化 state 及獨立 verifier。什麼時候 **不要照搬**：把高權限 shell 直接交給不受信任模型、模型可以自行安裝 arbitrary skill、以「完成任務」作為唯一 verifier、或想把一次演示當成持續能力提升的證明。任何直接執行外部工具的系統，權限和失敗補償都應由模型以外的層負責；這也是閱讀 [Bounded Agents](/paper-reading/64-bounded-agents-delegation-security/) 與 [XYEval](/paper-reading/69-xyeval-agents-say-yes-to-bad-advice/) 時可以交叉比較的問題：授權能否限制 action，Agent 又是否能辨識錯誤方向，屬於不同風險面。

## 三個重點

1. **工作進度存在哪裡？** Prime Agent 讓模型用程式處理資料、委派子任務，並在中斷後恢復工作。系統更新的是外部紀錄，L0 的模型權重維持不變。
2. **成績怎麼看？** 作者展示了幾種長期工作方式，也報告 ARC-AGI-3 的高分。部分實驗重複次數少、對照條件不同，各項任務的分數也不能直接合併。
3. **哪些工作仍要另外做？** 保存經驗也會留下錯誤，而復原功能保護不了執行環境。權限限制、隔離、獨立驗證和技能審查都需要在模型之外落實。

## Primary sources

- Karten et al., [Prime Agent: A Self-Improving RLM Harness, arXiv v1 PDF](https://arxiv.org/pdf/2608.23552v1)（版本與原始 Figures 2、6、9；arXiv 頁面標示 CC BY 4.0）。
- [arXiv v1 HTML](https://arxiv.org/html/2608.23552v1)（Sections 2.2、2.4、2.5、3.1–3.5、Appendices A–C）。
- [Prime Agent official repository and README](https://github.com/PrimeIntellect-ai/prime-agent)（repo 狀態與執行權限警告，查核日 2026-09-24；live main 可能已晚於論文快照）。
- [Prime Agent RLM runtime documentation](https://github.com/PrimeIntellect-ai/prime-agent/blob/7d442aafa985f9342134fac16c2ef41f03fb45c1/packages/coding-agent/docs/rlm-runtime.md)（Rust 移植前的 TypeScript runtime 歷史快照，2026-11-16 查核；不是目前 main，也不是已確認的論文 v1 artifact）。
