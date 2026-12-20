---
title: "Reflexion 論文精讀：以語言回饋與記憶改善 Agent 任務表現"
description: "Reflexion 如何在不更新模型權重的情況下，把自我回饋寫入 episodic memory，跨多次嘗試修正策略；並比較程式與互動任務的成效差異。"
pubDate: 2026-08-27
updatedDate: 2026-08-27
tldr:
  - "Reflexion 保持模型權重不變。每次失敗後，模型會參考評分與行動紀錄，寫下哪一步出了錯、下次可以怎麼改，再帶著這段筆記重新嘗試。"
  - "HumanEval (PY) Reflexion pass@1 是 91.0，對照欄的 GPT-4 單次生成是 80.1（Table 1）。這是帶自產單元測試與多次重試的程式設定，不是「同一個 GPT-4 只改一次 prompt」。"
  - "ALFWorld 用 heuristic 做到 130／134；HotPotQA 報告相對基線約 +20%；Rust 消融顯示缺測試或缺反思都會掉回或低於基線。WebShop 幾乎不提升；MBPP (PY) 反降到 77.1。"
audience:
  - "正在把「失敗後寫一段反思再重跑」接進 agent loop，卻需要分清它與權重更新、與 ReAct 單 trial 交錯差異的 AI 工程師。"
  - "想比較 Reflexion、ReAct、ADIAS 與 PAST-Bench 如何利用或評估過往經驗的技術負責人。"
tags: ["Paper Reading", "Agent Systems", "Agent Memory", "Reinforcement Learning", "Tool Use"]
image: "/paperReading/27-reflexion-verbal-reinforcement/title_image.webp"
field: "AI Engineering"
difficulty: "intermediate"
showToc: true
topics:
  - agent-memory-adaptation
  - tool-use-coding-agents
paper:
  title: "Reflexion: Language Agents with Verbal Reinforcement Learning"
  authors:
    - "Noah Shinn"
    - "Federico Cassano"
    - "Edward Berman"
    - "Ashwin Gopinath"
    - "Karthik Narasimhan"
    - "Shunyu Yao"
  year: 2023
  venue: "NeurIPS 2023（arXiv 2303.11366 v4）"
  links:
    pdf: "https://arxiv.org/pdf/2303.11366v4"
    arxiv: "https://arxiv.org/abs/2303.11366"
    doi: "https://doi.org/10.48550/arXiv.2303.11366"
    code: "https://github.com/noahshinn/reflexion"
    project: "https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html"
series:
  id: "reflexion-verbal-reinforcement"
  title: "Reflexion 深度精讀"
  part: 1
  totalParts: 1
---

想了解這篇論文和 ReAct 有什麼關係，可以先看 [Agent 方法閱讀指南](/blog/91-agent-method-foundation-reading-map/)。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：語言 agent 已經能跟環境互動，但要從試錯裡學，傳統 RL 需要大量樣本與權重更新；只靠 in-context few-shot 又幾乎沒有「跨 episode 的可解釋經驗」。
- **核心洞見**：**用文字記下失敗的原因和改進方法。** 即使環境只回傳成功或失敗，模型也能回顧自己做過的事，把教訓寫成短短幾句話。下次嘗試前先讀這些筆記，模型權重則保持不變。
- **關鍵證據**：HumanEval (PY) Reflexion pass@1 **91.0** vs GPT-4 單次生成 **80.1**（Table 1）；ALFWorld heuristic 設定解出 **130／134**（Section 4.1）；HotPotQA 報告相對強基線約 **+20%**（Section 4 開頭）。Rust 消融：完整 Reflexion 0.68，缺反思或只反思不測都會掉到 0.60／0.52（Table 3）。
- **主要限制**：需要可用的評測訊號；反思可以寫錯；多次 trial 有算力成本；記憶是滑動窗口（通常 1–3 條），不是企業級治理。WebShop 幾乎不提升（Figure 6）；MBPP (PY) 甚至掉到 77.1。這不是權重學習，也不是可部署 runtime。

**Reflexion 把失敗經驗寫成簡短的文字筆記，讓模型下次嘗試時參考，過程中模型權重保持不變。** 在 HumanEval 的 Python 題目上，多次嘗試後的通過率為 91%，GPT-4 單次生成則為 80.1%。這兩個設定相差 10.9 個百分點。

> **花花的一句話**
>
> 用 ReAct 時，模型一邊思考、一邊行動。這次試完如果失敗了，還可以用 Reflexion 記下教訓，下次再試。

## 版本與閱讀範圍 / Version and reading scope

本篇精讀以正式發表的 [Shinn et al., NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html) 及其對應的 [arXiv:2303.11366 v4](https://arxiv.org/abs/2303.11366)（2023-10-10 更新版）為依據；PDF 與 [arXiv HTML](https://arxiv.org/html/2303.11366v4) 依 CC BY 4.0 授權開放。

分析範圍涵蓋 Actor／Evaluator／Self-Reflection 核心三元架構、Algorithm 1 的跨 trial 流程、ALFWorld 與 HotPotQA 實驗、程式合成基準，以及附錄揭示的具體軌跡與 WebShop 失效邊界。後續衍生變體、企業記憶治理框架與 SWE-bench 等評測基準，因評測目標與上下文架構不同，不回填至本篇基準比較中。

## 讀者真正要回答的問題

當一個語言 agent 已經會在環境裡行動，卻付不起梯度式 RL 時，能不能用「說出自己錯在哪」來代替權重更新？Reflexion 的回答是：可以，但前提是你有一個能判斷成敗的 Evaluator，以及一個把稀疏訊號放大成可執行語言經驗的 Self-Reflection 模型。

**模型讀完上次留下的筆記後，究竟改了哪一步？** 如果評分不準、可選的行動太多，或筆記根本沒說清楚該怎麼改，重試還有用嗎？

## 證據地圖 / Evidence map

| 維度 | 內容與邊界 |
| --- | --- |
| **論文直接證據** | Algorithm 1 與 Figure 2 定義 Actor／Evaluator／Self-Reflection／mem 架構；Table 1 給出 HumanEval (PY) 91.0 vs GPT-4 80.1；Section 4.1 給出 ALFWorld 130／134；Figure 4(c) 顯示反思相對純 episodic memory 再 +8%；Table 3 給出 Rust 測試與反思消融；Figure 6 顯示 WebShop 幾乎不提升。 |
| **作者因果解讀** | 將語言反思視為「語意梯度」；將政策參數化為語言模型權重加上情境記憶編碼；主張有效的自我反思是更強模型的湧現能力。 |
| **論文未證明** | 91.0 pass@1 並非單次生成；多次 trial 的額外計算成本與延遲未建立基準報表；短暫滑動窗口無法代表長期記憶治理；反思內容的正確性缺乏形式保證；未涉及具副作用之企業級工具權限控管。 |
| **Bloss0m 工程化整理** | Reflexion 幫助模型找出上次失敗的原因。若要讓模型在一次嘗試中交替思考、行動與觀察，可參考 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)；若需以 issue 為中心的修復帳本，應參考 [ADIAS](/paper-reading/20-adias-issue-centric-agent-optimization/)；若需驗證能力提升是否真正來自經驗積累，應以 [PAST-Bench](/paper-reading/16-past-bench-recursive-self-improvement/) 評測。 |

後文把數字、作者 claim 與工程判讀分開。「提升」只指論文報告的 setup。

## 先前方法為何不足 / Why the previous approach is insufficient

Section 1 把 2023 年初的缺口寫得很清楚。ReAct、SayCan、Toolformer、WebGPT 這類工作證明了語言核心可以驅動環境動作，但它們多半停在 in-context 教學：權重太大，梯度式 RL 又貴又慢。

相對地，傳統 RL 的 credit assignment 靠純量或向量報酬。作者認為這類訊號難以在語意空間裡精確告訴模型「哪一步該怎麼改」。Self-Refine 等 refinement 迴圈多半服務單次生成任務，不一定留下跨 trial 的持久經驗緩衝。

Reflexion 讓模型在下一次嘗試時還能利用先前的回饋。只要把上次的教訓加進提示，模型就有機會改變策略，無須重新訓練。

## 核心直覺 / Core intuition

想像你要用桌燈照著馬克杯仔細看。第一次在桌上找到杯子，拿了就走，繞了一圈才想起燈也在那張桌上。於是你留下便條：「杯子和燈都在一號桌，拿起杯子後就能直接開燈。」下次出發前先讀這張便條，就能少走不少冤枉路。

Reflexion 把這份分工寫進系統：

1. **Actor** $M_a$：產生文字與動作（可用 CoT 或 ReAct）。
2. **Evaluator** $M_e$：對整條 trajectory 打分——可以是環境二值成功、heuristic、自產單元測試，或另一個 LLM 分類器。
3. **Self-Reflection** $M_{sr}$：把稀疏報酬放大成語言經驗 $sr_t$。
4. **Memory** $mem$：把 $sr_t$ append 進去；實務上用容量 $\Omega$（通常 1–3）的滑動窗口，以免撐爆 context。

政策被寫成 $\pi_\theta(a_i|s_i)$，其中 $\theta=\{M_a, mem\}$。權重不動；變的是條件化 Actor 的長期記憶。

這與 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/) 的差異要講清楚：ReAct 改的是**同一條 trial 內**下一步是 thought 還是環境動作；Reflexion 改的是**trial 與 trial 之間**如何把失敗寫成可重用的語言提示。Actor 可以是 ReAct——論文在 ALFWorld 與部分 HotPotQA 正是這樣做——但 Reflect 步驟發生在 reset 之後。

> **花花的工程提醒**
>
> 看到 91% 與 80% 出現在同一句，先找「單次生成還是允許多次 trial＋自測」。Table 1 的 SOTA 欄是 GPT-4 單次；Reflexion 欄帶自產測試與反思迴圈。把它們寫成「同一個 GPT-4 只多了一段 system prompt」會誤導。

![Reflexion 論文 Figure 2：Actor、Evaluator、Self-Reflection 與短／長期記憶的資料流。](/paperReading/27-reflexion-verbal-reinforcement/paper/figure-2-architecture.webp)

*Figure 2，論文 Section 3：左邊是環境與外部／內部回饋，中間是 Actor 產生 trajectory（短期記憶），Self-Reflection 寫出 reflective text 進入長期記憶，再條件化下一次行動。右側是 Algorithm 1。原圖見 [Figure 2](https://arxiv.org/html/2303.11366v4#S3.F2)，SVG endpoint 為 [reflexion_rl.svg](https://arxiv.org/html/2303.11366v4/reflexion_rl.svg)。取自 arXiv HTML／對應圖檔，頁面標示 CC BY 4.0。*

## 用一個例子看懂完整流程 / A worked example

以下是 Appendix B 的 ALFWorld 例子：任務是 *examine the mug with the desklamp*。這是論文自己的定性軌跡，不是獨立實驗分數。

1. **Input**：房間觀察列出 bed、desk 1／2、多個 drawer 與 shelf；任務要求用桌燈檢查馬克杯。
2. **Intermediate representation**：Trial #1 的 Actor（ReAct 風格）先 plan「找 mug → 拿起 → 找 desklamp → use」。它在多個 drawer 空轉後，終於在 desk 1 同時看到 mug 與 desklamp，卻先 take mug，再離開找燈，最後對不存在於當前位置的燈反覆 `use`，得到 Fail。
3. **Model or system decision**：Evaluator（此處是任務失敗訊號／heuristic）判定失敗。Self-Reflection 寫出：計劃順序錯了——任務是 examine mug *with* desklamp，應先找燈；而且 desk 1 已經同時有兩者。這段 $sr$ 被 append 進 $mem$。
4. **Output**：環境 reset 後的 Trial #2 直接 `go to desk 1`，take mug，再 `use desklamp 1`，Success。
5. **Likely failure point**：若反思寫成錯誤因果（例如怪罪「drawer 太多」而不是順序），或 WebShop 那種需要大幅換搜尋策略的任務，下一 trial 會把錯教訓當提示。Appendix B.1 正是這類失效。

## 技術機制 / Technical mechanism

Algorithm 1 把每次嘗試分成五步：

1. 用當前 $\pi_\theta$ 生成 trajectory $\tau_t$。
2. $r_t = M_e(\tau_t)$。若通過或達到 max trials，結束。
3. $sr_t = M_{sr}(\tau_t, r_t, mem)$。
4. $mem \leftarrow mem + [sr_t]$，必要時截斷到 $\Omega$。
5. $t \leftarrow t+1$，重跑。

各任務的 Evaluator 不同，這會直接改變「學到什麼」：

| 任務 | Actor | Evaluator 訊號 | Memory 上限（論文實務） |
| --- | --- | --- | --- |
| ALFWorld | ReAct（GPT-3 few-shot） | 環境完成訊號；另用 heuristic（同動同觀超過 3 次，或步數＞30）或 LLM 二值分類觸發反思 | 最近 3 條反思 |
| HotPotQA | CoT／ReAct | 答案 exact match（EM）二值 | 3 條經驗；失敗可重試至連續 3 次失敗 |
| Programming | 函式本體生成 | 自產單元測試（最多 6 個，經 AST 過濾） | 1 條經驗 |

程式設定特別關鍵：作者用自產測試來維持 pass@1 資格——不偷看隱藏測試。這讓 91.0 可以寫進 pass@1 欄，但也把正確性綁在「測試寫得好不好」。Table 2 的 FP（測試全過但解錯）在 MBPP (PY) 是 0.16，在 HumanEval (PY) 只有 0.01；作者用這個差距解釋為什麼 HumanEval 能到 91、MBPP 反而掉到 77.1。

## 如何解讀實驗結果 / How to read the evidence

### ALFWorld：跨 trial 搜尋與糾錯

**問題**：在長軌跡家庭任務上，ReAct 卡在幻覺持有物或低效計畫時，語言記憶能不能解鎖更多環境？

**控制**：134 個環境、六類任務；兩條 few-shot；ReAct-only 在建議反思時只 reset、不寫記憶；Reflexion 寫記憶後再試；最多觀察約 12 個 iterative learning steps。

**觀察**：ReAct + Reflexion（heuristic）完成 **130／134**。作者報告相對強基線約 **+22%**（Section 4 開頭）。ReAct-only 的提升在 trial 6–7 附近停住；Reflexion 曲線在前兩 trial 急升，之後緩慢爬到近完美（Figure 3）。

**解釋**：找東西時，模型能記下哪些桌子或架子已經找過，下一輪就能換個地方找。這些筆記也能提醒它避開上次一開始就走錯的步驟。

**邊界**：GPT-3 Actor；環境動作空間可觀察。換到 WebShop 這種搜尋歧義大、合法動作不那麼「看得見」的設定，同一套方法幾乎無效。

![Reflexion 論文 Figure 3：ALFWorld 134 任務上 ReAct-only 與 Reflexion 的累積成功比例，以及失敗原因分類。](/paperReading/27-reflexion-verbal-reinforcement/paper/figure-3-alfworld.webp)

*Figure 3，論文 Section 4.1：(a) heuristic／GPT 自評兩種觸發下的學習曲線；(b) 失敗原因分類。原圖見 [Figure 3](https://arxiv.org/html/2303.11366v4#S4.F3)；對應曲線素材見 [alfworld_success.svg](https://arxiv.org/html/2303.11366v4/alfworld_success.svg)。取自 arXiv HTML／對應圖檔，頁面標示 CC BY 4.0。*

### HotPotQA：推理與「只記軌跡」消融

**問題**：把二值 EM 放大成第一人稱語言反思後，搜尋型 QA 與給定 gold context 的純推理能不能改善？

**控制**：100 題樣本；CoT 6-shot、ReAct 2-shot、反思 2-shot；CoT (GT) 提供 ground-truth context 以隔離推理；溫度 0.7 下，基線幾乎無法在後續 trial 偶然解對先前失敗題。

在這 100 題 HotPotQA 樣本中，作者報告 Reflexion 比基準方法改善約 **20%**（第 4 節）。即使提供正確的參考段落，CoT（GT）仍答錯 39% 的題目。Reflexion 在看不到標準答案的情況下，又改善了約 **14%**。圖 4(c) 顯示，只記住最近一次的執行過程（EPM）就有幫助，加入完整的反思步驟後，正確率再提高約 **8 個百分點**。

Appendix Table 5 補上 backbone 切片（仍是 100 題設定）：例如 CoT (GT)+GPT-4 從 0.68→0.80；ReAct+text-davinci-003 從 0.30→0.55。數字隨模型變，但方向一致。

**解釋**：單純重放失敗軌跡不如「用語言指出該改哪」。這支持作者把 Reflect 當成語意梯度的說法，但仍依賴 EM 這種乾淨二值訊號。

**邊界**：100 題樣本；EM 不是開放式答案評測；CoT (GT) 有答案上下文，不能直接外推成「閉卷搜尋已解決」。

![Reflexion 論文 Figure 4：HotPotQA 上 CoT／ReAct／CoT(GT) 與 episodic-memory 消融的學習曲線。](/paperReading/27-reflexion-verbal-reinforcement/paper/figure-4-hotpotqa.webp)

*Figure 4，論文 Section 4.2：(a) CoT／ReAct ± Reflexion；(b) CoT (GT)；(c) EPM vs EPM+Reflect。原圖見 [Figure 4](https://arxiv.org/html/2303.11366v4#S4.F4)；面板素材見 [hotpotqa_success.svg](https://arxiv.org/html/2303.11366v4/hotpotqa_success.svg) 等。取自 arXiv HTML／對應圖檔，頁面標示 CC BY 4.0。*

### Programming：91.0 的分母與消融

**問題**：在可用編譯器／直譯器的程式任務上，自產測試＋語言反思能不能提高 pass@1？

**控制**：HumanEval／MBPP 的 Python 與 Rust（MultiPL-E 翻譯）；LeetcodeHardGym 40 題（GPT-4 cutoff 後）；指令模型 zero-shot 函式本體；自產測試最多 6 個；memory=1。

**觀察（Table 1）**：

| Benchmark | Prev SOTA | SOTA（單次） | Reflexion |
| --- | ---: | ---: | ---: |
| HumanEval (PY) | 65.8（CodeT+GPT-3.5） | 80.1（GPT-4） | **91.0** |
| HumanEval (RS) | — | 60.0（GPT-4） | 68.0 |
| MBPP (PY) | 67.7（CodeT+Codex） | 80.1（GPT-4） | **77.1** |
| MBPP (RS) | — | 70.9（GPT-4） | 75.4 |
| Leetcode Hard (PY) | — | 7.5（GPT-4） | 15.0 |

Table 2 把 Base／Reflexion 與測試品質一起列：HumanEval (PY) Base 0.80→0.91；MBPP (PY) 0.80→0.77。論文分析段落提到基線「約 82%／80%」，與表格略有出入。本文採用 Table 1 和 Table 2 的 80.1 與 0.80。

Table 3（HumanEval Rust 最難 50 題，GPT-4）：

| Approach | Test gen | Reflect | Pass@1 |
| --- | --- | --- | ---: |
| Base | ✗ | ✗ | 0.60 |
| 省略測試 | ✗ | ✓ | 0.52 |
| 省略反思 | ✓ | ✗ | 0.60 |
| Reflexion | ✓ | ✓ | **0.68** |

**解釋**：測試提供「能不能早停／哪裡錯」；反思提供「怎麼改」。少任何一邊，在這個困難切片上都不比基線好——省略測試甚至更差，因為模型會在不確定對錯時持續有害改寫。

**邊界**：91.0 依賴自產測試品質；FP 高時會提早交出錯解（MBPP）。starchat-beta 上 Table 4 是 0.26 vs 0.26——作者認為自我修正能力隨模型強度出現，不是萬能 prompt 模式。多次 trial 的 token 成本未在主表攤開。

### WebShop：探索不足的失敗模式

**問題**：同一套 ReAct＋Reflect 在電商搜尋這種高歧義任務上是否仍有效？

**控制**：100 個客戶請求；two-shot ReAct＋Reflexion；觀察約 4 個 trial 後終止。

**觀察**：Figure 6 中兩條曲線幾乎重疊。作者認為，這類任務需要嘗試多種搜尋策略，模型卻容易反覆微調同一種做法，因而困在局部最佳解。

**邊界**：如果模型得換一套搜尋策略才能找到商品，只讓它解釋上一次為什麼沒找到，可能仍然不夠。

![Reflexion 論文 Figure 6：WebShop 100 題上 ReAct-only 與 ReAct+Reflexion 幾乎重疊。](/paperReading/27-reflexion-verbal-reinforcement/paper/figure-6-webshop.webp)

*Figure 6，論文 Appendix B.1：四個 trial 內看不到穩定拉開。原圖見 [Figure 6](https://arxiv.org/html/2303.11366v4#A2.F6)，SVG 為 [webshop_success.svg](https://arxiv.org/html/2303.11366v4/webshop_success.svg)。取自 arXiv HTML／對應圖檔，頁面標示 CC BY 4.0。*

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

根據 Section 5 與前面的實驗，實作時有幾個問題要留意：

1. **仍可能陷入 local minima。** WebShop 是實證。
2. **記憶只是有容量上限的滑動窗口。** 作者建議未來接向量庫或 SQL；那是未來工作，不是這份系統。
3. **程式的測試驅動假設脆弱。** 非確定、有副作用、硬體相依、並發行為都難寫成穩定 I／O 測試。
4. **反思沒有正確性保證。** 錯反思會污染下一 trial。
5. **算力與延遲。** 每個失敗都可能再跑完整 trial；主表報的是最終正確率，不是單位成本。
6. **不是企業記憶治理。** 沒有權限、遺忘、稽核、rollback 契約——那些要另讀 [Argus](/paper-reading/10-argus-agentic-runtime/) 一類 runtime。
7. **分開不同評測的證據。** 本篇程式實驗使用 HumanEval、MBPP 與 LeetcodeHardGym；SWE-bench／ProMax 的評測單位不同，分數不能直接比較。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

什麼時候值得借用 Reflexion？當你已經有可自動判定的成敗訊號（測試、明確任務完成、可靠 heuristic），而且願意把「反思文字」當成可審查的跨 trial 狀態；同時能接受多試幾次的成本，並把 memory 截斷策略寫進協議。

哪些情況下不適合直接照著論文做？

- 需要單 trial 內 thought 與工具交錯時，先讀 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)。Reflexion 不取代那份契約。
- 需要訓練時學會「何時插入 API」時，讀 [Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)。
- 需要 issue 級帳本、避免重複無效修復時，讀 [ADIAS](/paper-reading/20-adias-issue-centric-agent-optimization/)。Reflexion 的 $mem$ 是短文本窗口，不是 issue lifecycle。
- 需要證明「分數上升真的來自保留經驗」時，讀 [PAST-Bench](/paper-reading/16-past-bench-recursive-self-improvement/)。
- 需要真實 GitHub issue 的執行式評測基板時，讀 [SWE-bench](/paper-reading/26-swe-bench-github-issue-evaluation/)。不要把 HumanEval 91.0 寫進 SWE-bench 協議。
- 沒有可靠 Evaluator、探索空間極大、或反思無法人工抽查時：不要上。WebShop 與 MBPP FP 就是警告。

> **花花的判斷**
>
> 讀讀模型留下的便條，看看它有沒有指出下次該改哪一步。要是它把失敗原因猜錯了，下一次嘗試也會跟著走偏。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-08-27**，相關資源存取狀態如下：

- **論文與授權**：[arXiv abs](https://arxiv.org/abs/2303.11366)、[v4 PDF](https://arxiv.org/pdf/2303.11366v4) 與 [HTML](https://arxiv.org/html/2303.11366v4) 可公開取得，授權為 CC BY 4.0；亦可透過 [NeurIPS 2023 議事錄頁面](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html) 存取。
- **程式碼**：可用開源倉儲為 [noahshinn/reflexion](https://github.com/noahshinn/reflexion)（MIT 授權，標示 NeurIPS 2023），內含 HotPotQA 筆記本、程式實驗腳本與執行紀錄。執行依賴外部模型 API 金鑰，非獨立離線複現包。
- **資料與環境**：ALFWorld、HotPotQA、HumanEval 與 MBPP 皆為既有公開基準；LeetcodeHardGym 來源指向 [GammaTauAI/leetcode-hard-gym](https://github.com/GammaTauAI/leetcode-hard-gym)。原作者未釋出包含固定 100 題子集與特定 API 回應快照的一鍵式封存。
- **複現範圍說明**：本篇精讀呈現作者報告之實驗數據，未在全部 benchmark 上進行端到端獨立重跑；讀者可在受控環境下透過單一問題驗證「生成→自測→反思→再生成」的機制流向。
- **安全隔離**：論文第 8 節明示自主執行生成程式碼具安全風險，應在隔離沙盒環境中進行測試。

## 三個重點 / Three things to remember

1. **技術想法**：Reflexion 讓模型在失敗後記下改進建議，下次再試時可以先讀這些筆記。整個過程不必更新模型權重。
2. **證據**：HumanEval (PY) 91.0 vs GPT-4 80.1；ALFWorld 130／134；HotPotQA 約 +20%，反思相對純記憶再 +8%；Rust 消融顯示測試與反思缺一不可。
3. **邊界**：需要可用評測訊號；反思可錯；多次 trial 有成本；WebShop／MBPP／弱模型顯示它不是萬能重試器，更不是參數學習或企業記憶治理。

## 延伸閱讀

Reflexion 處理的是「失敗之後如何用語言記住教訓」。接下來可依問題選讀：

- 同一 trial 內交錯 thought 與 action：[ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)。
- 訓練時插入 API：[Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)。
- 真實 GitHub issue 的成功定義：[SWE-bench](/paper-reading/26-swe-bench-github-issue-evaluation/)。
- 把修復進度變成 issue 帳本：[ADIAS](/paper-reading/20-adias-issue-centric-agent-optimization/)。
- 驗證分數提升是否來自保留經驗：[PAST-Bench](/paper-reading/16-past-bench-recursive-self-improvement/)。
- runtime 權限與 rollback：[Argus](/paper-reading/10-argus-agentic-runtime/)。

## Primary sources

- [Shinn et al., “Reflexion: Language Agents with Verbal Reinforcement Learning,” NeurIPS 2023 / arXiv:2303.11366 v4](https://arxiv.org/abs/2303.11366)
- [arXiv HTML with figure anchors](https://arxiv.org/html/2303.11366v4)
- [NeurIPS 2023 proceedings page](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html)
- [Code repository (MIT; usable endpoint as of 2026-08-27)](https://github.com/noahshinn/reflexion)
