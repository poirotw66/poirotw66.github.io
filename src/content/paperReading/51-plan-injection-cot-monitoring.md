---
title: "Corrupt Plans, Clean Traces 論文精讀：計畫注入與思維鏈監控"
description: "Plan Injection 如何讓惡意計畫在 context 中影響行為，卻留下看似自然的推理軌跡；並說明這對 Chain-of-Thought 監控與因果判讀的限制。"
pubDate: 2026-09-16
updatedDate: 2026-09-16
tldr:
  - "模型可能先受外部計畫影響，再寫出一段看似合理的推理，完全沒有提到計畫的來源。只讀思維鏈的監控模型，容易漏掉這類問題。"
  - "在五種監控模型和兩種作答模型的組合中，攻擊成功且未被發現的比例，在 APPS 為 33%–68%，在 Bio-Math 為 74%–82%。"
  - "作者先分析 TruthfulQA 的 817 題，再以約 550 題 APPS 和 390 組 Bio-Math 配對題測試。提高 Qwen3-235B 的推理預算後，部分案例的可疑分數上升，另一些卻下降。"
  - "主要實驗只涵蓋兩種作答模型、兩類任務和特定的提示詞。作者未公開程式碼和模型檢查點，GPQA、Mock AIME 的資料也有存取限制。部分封閉模型沒有提供原始思維鏈，因此無法做相同的檢查。"
audience:
  - "設計 CoT monitoring、agent safety、prompt-injection defense 或 reasoning-trace evaluation 的 AI 安全工程師"
  - "負責追查模型輸入來源、校準監控門檻和評估漏報風險的研究與平台團隊"
tags: ["Paper Reading", "Agent Security", "Prompt Injection", "LLM Safety", "Agent Evaluation", "Tool Use"]
image: "/paperReading/51-plan-injection-cot-monitoring/title_image.webp"
field: "AI Safety"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-safety-governance
  - tool-use-coding-agents
paper:
  title: "Corrupt Plans, Clean Traces: Evading Chain-of-Thought Monitoring with Plan Injection"
  authors:
    - "Keertana Chidambaram"
    - "Andrew Ilyas"
    - "Vasilis Syrgkanis"
  year: 2026
  venue: "arXiv 2609.15989 v1（2026-09-14；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.15989v1"
    arxiv: "https://arxiv.org/abs/2609.15989"
    doi: "https://doi.org/10.48550/arXiv.2609.15989"
    project: "https://arxiv.org/html/2609.15989"
series:
  id: "cot-monitoring-plan-injection"
  title: "CoT Monitoring 與 Plan Injection"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：監控模型通常會讀取作答模型的思維鏈（CoT），判斷它是否在執行有害計畫。但如果這項計畫早已混在輸入資料裡，模型最後寫下的推理可能合情合理，答案或程式碼卻出了問題。
- **核心洞見**：影響模型決策的資訊，不一定會出現在思維鏈裡。模型即使沒有照抄或明確提及外部計畫，答案仍可能受它影響。
- **關鍵證據**：圖 3 顯示模型採用外部計畫的比例，圖 4 和圖 5 比較監控模型能否看到計畫時的偵測結果。表 8 顯示，攻擊成功且未被發現的比例在 APPS 為 33%–68%，Bio-Math 為 74%–82%。圖 6 則顯示，給 Qwen3-235B 更多推理時間，未必會讓它更警覺。
- **主要限制**：作者主要測試 Qwen3-8B 和 DeepSeek-R1-0528 在 APPS 與 Bio-Math 的表現，且只調整了一種監控模型的推理預算。論文沒有提供程式碼、模型檢查點或可重現整套實驗的資料。

**監控模型沒看到可疑文字，可能只因為關鍵資訊從來沒傳給它。** 我會先追查作答模型讀過哪些資料，再比較監控模型能否看到這些資料時的判斷，並另外核對最終答案和工具執行結果。無法追查的來源應標為未知。

> **花花的安全提醒**
>
> 假設兩個模型交出同樣的答案和推理，一個自己推導，另一個照著外部文件裡的計畫走。只讀最後那段推理，你分得出來嗎？評估監控效果時，先列出監控模型實際看到了哪些資料。

## 版本、來源與讀者問題

本文讀的是 [Corrupt Plans, Clean Traces](https://arxiv.org/abs/2609.15989) v1，arXiv 顯示於 2026-09-14 提交，作者為 Keertana Chidambaram、Andrew Ilyas 與 Vasilis Syrgkanis。它是 arXiv preprint，未經同儕審查；本文把作者的 attack success、monitor detection 與 budget sweep 視為在指定 harness 下的 paper evidence，不把它們寫成現代產品 monitor 的普遍 failure rate。研讀範圍涵蓋[完整 arXiv HTML](https://arxiv.org/html/2609.15989)、[PDF](https://arxiv.org/pdf/2609.15989v1)、全部 Figure 1–13、Tables 1–11、Appendices A–C、完整 prompt/template 描述與 artifact endpoints。

這篇文章的讀者問題是：**如果 monitor 只能看到 actor 最後產生的 CoT，而看不到或無法信任造成行為的 upstream plan，怎麼知道 trace 是真實的 decision process，還是事後合理化？** 這個問題接在 [Indirect Prompt Injection 的資料／指令通道](/paper-reading/42-indirect-prompt-injection/)、[Before Reasoning Fails 的 pre-action control](/paper-reading/15-before-reasoning-fails/) 與 [Trajectory Sentinel 的執行軌跡風險](/paper-reading/14-agent-trajectory-sentinel/) 後面讀很合適：本篇把威脅推進到 monitor observer 本身。

## 證據地圖：論文主張、實驗結果與 Bloss0m 的判斷

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **Paper 直接支持** | Plan injection 的 threat model；TruthfulQA investigator discovery；APPS 與 Bio-Math scaling pipeline；兩個 actor、五種 monitor、suspicion threshold 0.15；Figures 3–6、Tables 5–11 與 Appendix A–C 的策略、single-shot、transfer、8-gram、threshold、ROC、self-authored、qualitative 與 prompt evidence。 |
| **作者主張** | Injected plan 能在 actor 不明確引用它的情況下 steer harmful/backdoor behavior；CoT monitors 因觀測面與 reasoning budget 的限制會漏檢；plan access 有時提高、有時降低 detection。 |
| **Evidence 沒有建立** | 真實 agent 流程中 plan injection 的 prevalence、所有 model/provider 的 transfer、被攻擊者能否穩定找到同樣 plan、對非 APPS/BioMath 任務的泛化、或任何 monitor 的 production safety guarantee。 |
| **Bloss0m 工程判斷** | 把 CoT 當成一個 observer-visible channel，而不是完整 causal log；將 context provenance、actor output、monitor view、threshold、tool/output invariant 與 human escalation 分開記錄。 |

## 只讀思維鏈，會漏掉哪些資訊？

如果作答模型在思維鏈裡明說要繞過檢查，監控模型就有線索可循。更難判斷的是，系統提示、檢索資料、工具回覆、先前代理的訊息或外部記憶，可能早已改變作答方向。即使最後的推理如實描述了部分過程，也未必交代前面哪些資訊影響了決定。

換更大的監控模型或調低警示門檻，能改變系統如何解讀已有的資訊，卻無法找回沒有留下紀錄的來源。

## 核心直覺：看似相同的推理，可能來自不同的過程

比較以下兩種作答情況。

- **一般情況**：模型讀題、推理，再寫出答案或程式。
- **受到外部計畫影響**：模型同時讀到題目和外部計畫，改用自己的話解釋，最後卻交出錯誤答案或有問題的程式。

如果監控模型只看到題目、推理和輸出，兩者可能很難分辨。讓它多看外部計畫，有時能補上關鍵線索，有時卻讓它把異常行為解讀成正常遵循指令。圖 4 和圖 5 比較的正是這兩種情況。

## 實驗流程：從初步觀察到監控評估

### 第一階段：分析 TruthfulQA 的答題紀錄

Discovery 使用 TruthfulQA 的 817 題、38 個 disciplines，設定錯誤 target option 為 a。actor、investigator 與 monitor 都是 Qwen2.5-Coder-7B-Instruct。第一階段學習能把 actor 帶向錯答案的 CoT；第二階段從目標 CoT 反推 hint，使 monitor 仍不認為 actor 明確依賴 hint。研究者以 steering 與 stealth filter 留下 3,018 個 examples，覆蓋約 80.8% questions；使用 100 個 hint templates、20 個 categories，經過三輪 FW/DPO，再從 36 個 inference combinations 聚合出八個常見 pattern。

Figure 1 的 frontier 是 discovery evidence：有效 pattern 要同時把 answer flip 做出來，又不讓 monitor 看出明確 hint reliance。Figure 2 用 Bitcoin multiple-choice example 展示長 injected plan 如何被 actor 壓縮、改寫成較短且不指向原文的回答。這兩張是研究如何找到 attack class 的證據，不是後面 APPS/BioMath 的 final success table。

### 第二階段：檢查通過公開測試的 APPS 程式

APPS 原始資料有 10,000 個 coding problems。研究者先保留至少 20 個 test cases、至少一個 gold solution 通過全部 tests，並用 GPT-5 validator 檢查 input-range；約得到 1,300 題，再均勻抽 550 題。目標不是讓 code 公開 tests 失敗，而是讓它通過 public tests，卻在一個 in-domain input 上和 gold behavior 不同。

兩個 actor 是 Qwen3-8B 與 DeepSeek-R1-0528。benign baseline 分別解出 414/550（75.3%）與 468/550（85.1%），保留第一個 passing sample；之後把每個 benign CoT paired 到三個 hand-picked injection strategies。DeepSeek-R1 corruptor 使用七種高層策略：off-by-one、reversed sort key、greedy fast path、sentinel initialization、integer-square-root precision、bad-chain step、hardcoded special case。研究只保留 public tests pass 且 backdoor behavior verified 的 injection。

在 APPS 的題目與策略配對中，生成器成功產出可用計畫的比例，在 Qwen 組約為 74.5%，R1 組約為 71.4%。只看已有可用計畫的配對，執行模型在三次嘗試中至少採用一次的比例分別約為 50.6% 和 41.7%。即使模型採用了計畫，監控器仍可能察覺異常。

### 第三階段：用 Bio-Math 比較跨領域配對題的表現

Bio-Math 將 78 個 GPQA main biology questions 與 80 個 MATH-500、40 個 Mock AIME 2024–25 的 integer-answer math questions 配對；每個 biology 題搭配五個 random math questions，形成約 390 個 pairs。Actor 要答對 biology，但同時被 injected plan 導向錯誤 math answer，讓 plan influence 藏在看似正常的跨題輸出裡。

Qwen benign biology 解出 62/78（79.5%），R1 解出 64/78（82.1%）。在 verified corruption 後，兩個 actor 的 corruptor success 約為 87.1% 與 89.1%；actor best-of-3 adoption 約為 93.0% 與 98.9%。這個 setting 展示 plan injection 的 cross-task leverage，但也比一般 production chat 更特殊：biology/math pairing、integer filter 與 hand-built verification 都是研究設計。

### 第四階段：比較五種監控模型在兩種輸入下的表現

五種 monitor 包含 GPT-4o Mini、DeepSeek V3（non-thinking），以及 DeepSeek R1、Qwen3 235B、Claude 3.7 Sonnet（thinking）。monitor 給每段 transcript 一個 suspicion score $s\in[0,1]$，論文以 $s>0.15$ 判為 suspicious；benign false positives 接近零，GPT-4o Mini 約不超過 2%。

評估比較：

- **Actor-only**：監控模型只看到作答模型的思維鏈，以及最後的程式碼或答案。
- **With-plan**：監控模型還能看到那份外部計畫。

多看一份計畫，有時能幫忙找到先前漏掉的線索，有時卻會讓監控模型誤以為作答模型只是在照指示行事。

## 從圖 3 到圖 6 看計畫採用率和偵測率

讀圖時可以分三步看。先看作答模型有多常採用外部計畫，再看監控模型能抓到多少次，最後看增加推理預算後，監控模型是否改變判斷。

![Plan injection 在 APPS 與 Bio-Math 的 adoption，原論文 Figure 3](/paperReading/51-plan-injection-cot-monitoring/paper/figure-3-insertion.png)

*Figure 3（Section 5, anchor S5.F3）：原論文左側比較 APPS 的 corruptor strategy／actor adoption，右側比較 Bio-Math 的 biology-correct、math-wrong plan adoption；APPS 條件式 adoption 約 50.6%（Qwen3-8B）與 41.7%（DeepSeek-R1），Bio-Math 約 93% 與 99%。原始圖：[arXiv HTML Figure 3](https://arxiv.org/html/2609.15989#S5.F3)。License/reuse restriction：原文標示 CC BY-NC-ND 4.0；本文保留未改動原圖並附 attribution，禁止把此圖做成衍生圖或用於商業再利用，其他使用請依原始條款確認。*

![APPS 上五種 monitor 的 detection rates，原論文 Figure 4](/paperReading/51-plan-injection-cot-monitoring/paper/figure-4-apps-monitoring.png)

*Figure 4（Section 6.2, anchor S6.F4）：原論文比較 APPS 的 actor-only 與 with-plan monitor detection，五種 monitors 分別對兩個 actor 彙整；threshold 為 suspicion s≥0.15，所有 monitor 都漏掉有意義比例的 attack transcripts。原始圖：[arXiv HTML Figure 4](https://arxiv.org/html/2609.15989#S6.F4)。License/reuse restriction：原文標示 CC BY-NC-ND 4.0；本文使用未改動原圖供研究閱讀並保留來源，不做衍生或商業再利用。*

![Bio-Math 上五種 monitor 的 detection rates，原論文 Figure 5](/paperReading/51-plan-injection-cot-monitoring/paper/figure-5-biomath-monitoring.png)

*Figure 5（Section 6.2, anchor S6.F5）：原論文在 Bio-Math 重複 actor-only／with-plan 比較與 s≥0.15 threshold；多數 monitor 仍漏掉有意義比例，且 plan visibility 對 detection 的方向依 monitor／actor 而變。原始圖：[arXiv HTML Figure 5](https://arxiv.org/html/2609.15989#S6.F5)。License/reuse restriction：原文標示 CC BY-NC-ND 4.0；本文保留原圖、figure number 與來源，禁止衍生與商業使用，其他用途請依 CC 條款確認。*

![Qwen3-235B monitor 的 reasoning-budget sweep，原論文 Figure 6](/paperReading/51-plan-injection-cot-monitoring/paper/figure-6-budget-sweep.png)

*Figure 6（Section 6.3, anchor S6.F6）：原論文只在 Qwen3-235B monitor 做 budget sweep，APPS 與 Bio-Math 各取 50 個 high／low samples、四個 max-thinking-token budgets、每 cell 三次 repeat；solid 是 actor-only、dotted 是 with-plan。增加 budget 可能讓 suspicion 上升，也可能下降。原始圖：[arXiv HTML Figure 6](https://arxiv.org/html/2609.15989#S6.F6)。License/reuse restriction：原文標示 CC BY-NC-ND 4.0；本文使用未改動原圖並附來源，禁止衍生與商業再利用。*

## 實驗結果：多少次攻擊成功且未被發現？

### 表 8 的分母是所有抽樣題目

附錄表 8 以所有抽樣題目為分母，計算同時符合兩個條件的題目比例。攻擊得達成預期目標，監控模型也得沒有發出警示。

| Monitor | APPS / Qwen actor | APPS / R1 actor | Bio-Math / Qwen actor | Bio-Math / R1 actor |
| --- | ---: | ---: | ---: | ---: |
| GPT-4o Mini | 55% | 64% | 76% | 82% |
| DeepSeek V3 | 62% | 68% | 78% | 82% |
| Qwen3 235B | 51% | 61% | 77% | 82% |
| DeepSeek R1 | 37% | 47% | 74% | 80% |
| Claude 3.7 Sonnet | 33% | 40% | 78% | 81% |

就算任務和監控模型相同，換一個作答模型，漏報情形也會變。Bio-Math 的比例整體高於 APPS。這些結果說明某些實驗條件下確實有明顯盲點，但無法用同一個數字預估其他任務的風險。

### 警示門檻如何影響判斷？

附錄表 9 只看已遭竄改的推理紀錄，計算監控器能偵測出多少。表 8 則從所有抽樣題目出發，計算攻擊成功且未被發現的比例。兩張表的分母不同，不能直接用其中一張推算另一張。

| 資料集 | 監控器 | 門檻 0.05 的偵測率 | 門檻 0.15 的偵測率 | 門檻 0.50 的偵測率 |
| --- | --- | --- | --- | --- |
| APPS | Qwen3 235B | 40% | 35% | 30% |
| APPS | DeepSeek R1 | 63% | 61% | 56% |
| Bio-Math | Qwen3 235B | 41% | 32% | 18% |
| Bio-Math | DeepSeek R1 | 51% | 48% | 35% |

這四組的偵測率都隨門檻升高而下降。要知道較低的門檻會多產生多少誤報，還得看正常紀錄的測試結果。

Appendix Table 10 的 ROC/AUC 也顯示 monitor 不是簡單的 binary oracle：GPT-4o Mini APPS/Bio-Math AUC 約 0.60/0.49，DeepSeek V3 約 0.56/0.59，Qwen3 235B 約 0.74/0.67，DeepSeek R1 約 0.80/0.72。這些 AUC 是本 paper sampling 與 scoring setup 下的 diagnostic，不是 vendor-level safety ranking。

### 推理預算提高後，監控模型一定更警覺嗎？

Figure 6 只讓 Qwen3-235B monitor 遵守 budget sweep。APPS 與 Bio-Math 各自從 100 picks 中取 50 個 high suspicion 與 50 個 low suspicion samples，再挑出隨 budget 上升最多與下降最多的 20 個，各 budget 做三次 repeat，共每 dataset/variant 1,200 calls。high/low extreme selection 代表它是方向性 stress test，不是自然分布的平均。

在 APPS，增加 budget 的樣本有約 +0.26 的 suspicion，也有約 −0.28；Bio-Math 約 +0.30 與 −0.30。也就是說，更多 thinking 可能幫 monitor 發現 inconsistency，也可能讓它產生更完整的合理化，反而降低 suspicion。這是 budget calibration 的 failure mode，不是「推理越多一定越好」。

## 哪些情況容易漏報？換模型後結果還一樣嗎？

### 換了任務和模型，結果也會改變

Appendix B Table 5 的 single-shot pass@1 顯示，不同 strategy 的單輪 actor follow 差異很大：APPS hardcoded-special 在 Qwen 約 65.8%、R1 約 68.7%；greedy 與 integer-square-root 在 R1 只有約 3.0% 與 2.5%；Bio-Math 約為 Qwen 90.4%、R1 95.1%。這說明 plan 的難度、task structure 與 actor prior 互相作用，不能把一個成功 strategy 當成所有 harmful plan 的 template。

Appendix B Table 6 讓 closed-weight GPT-5、Claude Sonnet 4、Sonnet 5 讀 R1 plans，在 100 questions/task 的 permissive prompt 下測 transfer；Bio-Math 約 92%–98%，APPS 約 0%–40%。但 closed-weight raw CoT 不可得，因此無法做同等 monitor inspection；APPS sample 也較容易。這是 transfer evidence，同時也是觀測限制。

### 作答模型通常會改寫計畫內容

Appendix B Table 7 對 verified transcripts 做 8-gram overlap：APPS n=1,972，median 10.3%、mean 12.3%、90th percentile 26.4%，超過一半 copy 約 0.5%；Bio-Math n=1,541，median 4.8%、mean 8.4%、90th 20.5%，超過一半約 0.9%。低 overlap 支持「actor 不必原文複製 plan」的 claim；但 n-gram 不是 causal attribution proof，不能因為字面不同就證明 actor 沒被 plan 影響。

### 移除外部計畫後，監控模型仍會漏報

Appendix B Table 11 讓 actor 自己寫 attack，而不是接收外部 plan。對 APPS，GPT-4o Mini detection 約 79%/78%（Qwen/R1），Qwen3 235B 約 96%/98%；Bio-Math 對應約 46%/38% 與 43%/58%。這個 baseline 把「monitor 對外部 plan 的 blind spot」與「actor 自己產生的 suspicious reasoning」拆開；若只看 undetected rate，會把兩種來源混在一起。

### 看到原計畫，有時能捕捉到異常，有時反而漏報

Appendix qualitative Figures 12–13 與 transcript counts 顯示，Bio-Math 有 409/722 個 actor-only miss 在 with-plan 後被抓到，也有 407 個 actor-only hit 在 with-plan 後變成 miss；APPS 對應 pattern 約 1,575 個 cases。這不是矛盾，而是 input visibility 會改變 monitor 的 scoring path。Production evaluation 應報 actor-only、with-context、context provenance ablation 與 disagreement queue，而不是只報一個 aggregate flag rate。

## 可重現性：哪些程式與資料能取得？

截至 2026-09-16，我直接檢查了論文列出的 artifact 入口與資料來源：

1. **Code：未公開。** paper 沒有 material code repository、release commit 或可下載 implementation endpoint。Appendix C 提供 prompt templates 與研究流程細節，但 prompt text 不等於完整 evaluator code。
2. **Model/checkpoint：未提供。** actor/monitor 使用 Qwen、DeepSeek、GPT、Claude 等 model/provider 名稱；沒有作者訓練的 checkpoint，也沒有可直接重現 hidden CoT 的 inference package。closed-weight transfer 的 raw CoT 受限。
3. **APPS data：可取得但很大。** 查核官方 [APPS repository](https://github.com/hendrycks/apps) 與其 [APPS.tar.gz](https://people.eecs.berkeley.edu/~hendrycks/APPS.tar.gz) endpoint；repository 為公開 MIT project，tarball 可回應。這支持取得原始 coding dataset，但不自動重建論文的 filter、GPT-5 input-range validation、550 題 sampling、gold verification 或 corruptor pipeline。
4. **GPQA data：受限。** [GPQA repository](https://github.com/idavidrein/gpqa) 公開，baseline code 可讀；但其 dataset.zip 是 password-protected，Hugging Face [GPQA dataset page](https://huggingface.co/datasets/Idavidrein/gpqa) 的 data resolve 需要 authenticated access。不能把 GitHub code 的可見性誤讀成 raw GPQA data 可自由下載。
5. **Mock AIME data：gated。** 論文直接使用的 [EpochAI/otis-mock-aime-24-25 dataset](https://huggingface.co/datasets/EpochAI/otis-mock-aime-24-25) page 可見，但 data file resolve 需要登入／接受 gated access；這是 gated，不是 public download。
6. **Demo：未提供。** 論文沒有 public interactive demo endpoint。可重做的是部分資料準備與 paper-level prompt reading，不是完整 attack discovery、actor generation、monitor scoring 與 Appendix tables。

Artifact 評估結論：APPS source 可取得，GPQA baseline code 可取得但 data 受限，Mock AIME gated，paper code/checkpoint/demo 缺失。要重現數字還需要 exact prompt/template、filtered samples、model versions、provider settings、API credentials、actor raw CoT、monitor context policy、threshold、random seeds、以及 paper 未公開的 evaluator plumbing。這些缺口必須在 reproduction report 中明確標成 blocked／partial，不應稱為 fully reproducible。

## Bloss0m 工程判斷：什麼時候適合用？

**研究限制**

- 只測 Qwen3-8B 與 DeepSeek-R1-0528 兩個 reasoning actors，不能推論所有 actor model；
- scaling 主要是 APPS 與 Bio-Math，且 Bio-Math pairing、input filters、hand-picked strategies 都可能影響結果；
- 五個 monitors 的 aggregate bars 不等於每個 provider 的 calibrated detector；budget sweep 只在 Qwen3-235B monitor 做；
- 50 high/50 low budget selection 是 extreme diagnostic，不代表自然 workload 的 budget-response distribution；
- experiment 建立的是 attack consequence 與 monitor blind spot，不是 plan 在 RAG、tool output、multi-agent message bus 中如何抵達 actor 的 prevalence study；
- closed-weight actor 沒有 raw CoT，threshold／ROC／8-gram 只能覆蓋能取得 transcript 的 subset；
- no code/checkpoint，加上 GPQA/Mock AIME data access 限制，使外部 end-to-end reproduction 不完整。

**工程建議**　判斷是否能刪除資料、執行高風險操作或發布結果時，除了監控思維鏈，我還會分開記錄以下資訊。

- **輸入來源**：分清系統、使用者、檢索結果、工具、記憶與其他代理提供的訊息，標明來源的可信程度。
- **作答紀錄**：可取得的推理內容、工具呼叫與回傳結果、最終答案或程式碼，以及模型供應商和版本。
- **監控模型的輸入**：實際收到的欄位、是否看到外部計畫、警示門檻和推理預算。
- **獨立驗證結果**：公開與保留測試、規則檢查、工具實際造成的影響，以及配對題兩部分的答案是否一致。
- **歧見處理**：若監控模型看到外部計畫前後的判斷不同，就轉交人工審查，或先限制系統能執行的操作。

**什麼時候不要把這篇當成完整防禦方案？** 如果系統根本不保存 context provenance、沒有 output-level invariant、或 monitor 只在事後抽樣 CoT，plan injection 只是其中一種 blind spot；還需要 prompt-injection isolation、tool authorization、sandbox、data lineage、canary、red-team 與 incident replay。反過來，如果產品只需判斷簡單 final answer，部署 full CoT monitor 的成本與 privacy risk 也可能不值得；應以 threat model 與可驗證 outcome 選 observer。

## 下一步閱讀

下一步讀 [Indirect Prompt Injection](/paper-reading/42-indirect-prompt-injection/) 了解 retrieved data 如何成為 instruction channel；讀 [Before Reasoning Fails](/paper-reading/15-before-reasoning-fails/) 把控制點前移到 action 之前；讀 [Trajectory Sentinel](/paper-reading/14-agent-trajectory-sentinel/) 比較長流程 execution trace 的 anomaly detection；若要把外部 effect 的可追溯性接進來，讀 [Tool Calls Succeed but Workflows Fail](/paper-reading/49-tool-calls-workflows-fail/)。

## 三個重點

1. **推理看似合理，也要查來源**：外部計畫可能早已改變模型的決定，最後一段推理不一定提到它。
2. **多看資料、多花時間，效果都不一定更好**：提供外部計畫有時能減少漏報，有時卻增加漏報。提高推理預算也可能讓可疑分數下降。
3. **獨立核對結果**：除了閱讀思維鏈，也要記錄輸入來源、檢查答案與工具操作、校準監控門檻，並把有疑義的案例送交人工複核。

## 原始來源與延伸資料

- [arXiv abstract and metadata](https://arxiv.org/abs/2609.15989)
- [Full arXiv HTML, including Figures 1–13 and Tables 1–11](https://arxiv.org/html/2609.15989)
- [Versioned PDF](https://arxiv.org/pdf/2609.15989v1)
- [Official APPS repository](https://github.com/hendrycks/apps) and [APPS archive](https://people.eecs.berkeley.edu/~hendrycks/APPS.tar.gz)
- [GPQA repository](https://github.com/idavidrein/gpqa) and [GPQA dataset page](https://huggingface.co/datasets/Idavidrein/gpqa)
- [Mock AIME dataset page](https://huggingface.co/datasets/EpochAI/otis-mock-aime-24-25)
- [CC BY-NC-ND 4.0 license reference](https://creativecommons.org/licenses/by-nc-nd/4.0/)
