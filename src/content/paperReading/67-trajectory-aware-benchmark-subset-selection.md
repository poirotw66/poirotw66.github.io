---
title: "Agent 回歸測試論文精讀：依執行軌跡挑選評測子集"
description: "只跑一成測試，能估準 Coding Agent 的問題解決率嗎？這篇論文比較 76 種選題方式，檢查依歷史通過次數和執行軌跡選題，能省下多少成本、承擔多大誤差。"
pubDate: 2026-09-24
updatedDate: 2026-09-24
tldr:
  - "為了降低每次更新後的回歸測試成本，作者先依歷史通過次數分組，再從各組挑出執行過程最有代表性的題目。"
  - "作者比較 76 種設定，涵蓋五種 Agent 框架、58 次執行和 31,779 條軌跡。用 Centroid Pooled 選一成題目，換模型和換框架時的均方根誤差中位數分別是 4.31 和 4.00 個百分點，平均約省九成 token。"
  - "隨機抽樣方法中，以歷史通過次數分層的表現最好。只按行為分群，或先縮小候選範圍再隨機抽題，效果都較差。採用哪種幾何選樣法，還得看資料集和抽樣比例。"
  - "證據只涵蓋 SWE-Rebench 與 SWE-Bench Verified 的軟體修復任務。這個 2026 arXiv v1 是預印本；跨到瀏覽器、工具使用等其他 agent 任務仍未驗證。"
audience:
  - "維護 Coding Agent、需要以回歸測試監控模型或框架更新的工程團隊"
  - "設計 agent benchmark、軌跡資料管線與評測成本預算的研究者"
tags: ["Paper Reading", "AI Agent", "Agent Evaluation", "Benchmark", "Software Engineering", "Cost Optimization"]
image: "/paperReading/67-trajectory-aware-benchmark-subset-selection/title_image.webp"
field: "AI Agent"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
paper:
  title: "Trajectory-Aware Benchmark Subset Selection for Cost-Efficient Software Engineering Agent Regression Testing"
  authors:
    - "Mahmoud Ayyad"
    - "Zehao Wang"
    - "Jiho Shin"
    - "Ying Zou"
    - "Bram Adams"
  year: 2026
  venue: "arXiv 2609.24928 v1（2026-09-21；預印本，尚未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.24928v1"
    arxiv: "https://arxiv.org/abs/2609.24928"
    doi: "https://doi.org/10.48550/arXiv.2609.24928"
    code: "https://github.com/SAILResearch/swe-agent-subset-selection"
series:
  id: "trajectory-aware-swe-agent-regression-subsets"
  title: "Agent 評測與回歸測試"
  part: 1
  totalParts: 1
---

本文讀 [arXiv v1 完整論文](https://arxiv.org/html/2609.24928) 與作者連結的 [swe-agent-subset-selection replication repository](https://github.com/SAILResearch/swe-agent-subset-selection)。v1 包含 Sections 1–9 與 References，未列出獨立 appendices；論文於 2026-09-21 提交，本文按 2026-09-24 可見的 v1 撰寫。它是預印本，不代表已同儕審查或正式定稿。這是 empirical benchmark／evaluation paper：作者沒有提出新的 agent，而是研究如何在開發期更便宜地估計軟體工程 agent 在完整 benchmark 上的 resolve rate。

## 90 秒掌握論文

- **問題**：改了模型、提示詞或 Agent 框架後，團隊想知道修復程式的能力有沒有退步。每次都跑完整套測試太貴，隨機抽幾題又可能剛好都很容易，或特別難。
- **核心洞見**：先按每題過去通過了幾次分組，按比例保留各組名額。再從執行紀錄中移除會直接洩漏測試結果的字詞，把操作步驟轉成向量，從各組挑出解題過程最具代表性的題目。
- **關鍵證據**：論文比較 76 種 subset-selection 配置，在三種回歸情境共 31,779 條 trajectory、58 runs、五個 framework 上做時間交叉驗證。10% Centroid Pooled 在 Multi-model 與 Multi-agent 的 median RMSE 為 0.0431 與 0.0400；成本實驗測得每次平均 token cost 約按樣本數比例縮減，10% 子集估計可由 3.44B 降至約 345M tokens。
- **主要限制**：實驗只涵蓋 SWE-Rebench 和 SWE-Bench Verified 的程式修復任務。換了測試題型、Agent 行為改變，或舊紀錄清理不完全，都可能讓選出的題目失去代表性。

我會用小規模測試快速找出可能的退步，並定期重跑全套測試來核對。**一成題目夠不夠，取決於這些題目的難度分布和解題過程，能否代表更新後的 Agent 在整套測試中的表現。**

> **花花的工程提醒**
>
> 同樣是修好一個問題，有時改一行就能通過，有時得反覆除錯、修改、測試。只看成敗，這兩題沒有差別。反過來，兩題的操作過程很像，通過率卻可能相差很大。選題時兩種資訊都值得保留。

## 跑完一部分測試，想估算的是哪個數字？

在軟體工程 Agent 的測試中，一道題通常對應某個專案的 GitHub issue。Agent 得讀程式碼、呼叫工具、修改檔案並執行測試。評分看它有沒有解決問題，解決的題數除以總題數就是問題解決率（resolve rate）。每題都要反覆呼叫模型和工具，若每次持續整合（CI）都跑全套測試，就得花上大量時間和 token。

作者想根據過去的完整測試紀錄，挑出一組固定題目。日後每次更新 Agent，團隊只跑這組題目，就能估計這一版 Agent 在整套測試中的問題解決率。至於先測哪幾題最容易找出新錯誤，或不同模型的排名是否改變，則是另外的研究問題。

單純隨機抽樣的問題不只是平均誤差。小子集可能偶然漏掉重要的難題行為，帶來長尾的大幅誤估。只看 repository 分布則把 repo identity 當 difficulty proxy，但同 repo issue 對 agent 可能差異極大。以歷史通過與否分層能先控制 outcome composition；然而同一 pass/fail 組仍可能包含不同的除錯、編輯、測試與錯誤處理方式。作者於是加入歷史 trajectory 作第二種訊號（[Introduction Section 1](https://arxiv.org/html/2609.24928#S1)；[Background Section 2.2](https://arxiv.org/html/2609.24928#S2.SS2)）。

## 核心直覺：先保留難度比例，再找層內的典型行為

假設整套測試裡有 60% 的題目過去每次都能通過，那麼挑出的子集裡也應該有約六成屬於這一組。接下來才看各組的解題紀錄，利用向量之間的距離挑出典型案例，降低剛好抽到一批少見解題方式的風險。

這個分解能說明常見替代方法為何有限：

- **Uniform Random** 不用歷史資訊，組成與層內挑選都靠抽籤。
- **Repository Stratified** 保留來源 repo 比例，但 repo 不等於 agent difficulty。
- **Difficulty Stratified** 用過去多數 run 的 easy／hard 二分法；**Consistency Stratified** 則按確切 pass 次數分組，能區分「常常通過」與「偶爾通過」的 instance。
- **純 trajectory clustering** 找行為相似的群，但相似行為不保證相同 resolve probability，可能混合 easy 與 hard。

所以論文的主張是「outcome grouping + trajectory geometry」互補，不是 embedding 單獨取代傳統 outcome stratification（[Approach Sections 4.3–4.4](https://arxiv.org/html/2609.24928#S4.SS3)）。

## 用一個例子看懂選題流程：從三次完整測試中挑出 100 題

假設有 1,000 道題，先前已完整測過三次。現在要挑出 100 題，留給下次更新時使用。下面是依論文方法設計的例子。

1. **準備紀錄**。依時間排列三次測試結果，保留 Agent 每次解題時的推理紀錄、工具操作和觀察結果。
2. **統一表示**：解析不同 framework 的記錄形式，例如 OpenHands 扁平訊息序列、Moatless 搜尋樹，轉為共用 JSON 結構，保留 step、action、observation 等可比較欄位（[Figure 3 / Section 4.1](https://arxiv.org/html/2609.24928#S4.F3)）。
3. **清理紀錄並轉成向量**。移除或遮蔽「tests passed」、結束代碼、專案名稱和測試工具特有的字串，避免直接洩漏測試結果或題目身分。再把每一步的操作和觀察結果轉為向量。
4. **分配名額**。把過去通過 0、1、2、3 次的題目分成四組。如果有 600 題三次都通過，這組就分到 60 個名額。以質心法為例，先算出這組的平均向量，再選出距離它最近的 60 題。其他三組也按同樣方式選題。
5. **核對誤差**。更新模型或設定後，先跑這 100 題，再和同一版 Agent 跑完 1,000 題的結果比較。如果 Agent 的解題方式已經大幅改變，舊題組可能漏掉新錯誤，這時就得根據新的完整測試紀錄重新選題。


## 如何清理執行紀錄並轉成向量？

### 清理軌跡的四個步驟

論文先把各 framework 的原始 log 解析為共同格式，再做四階段清理（[Approach Section 4.2](https://arxiv.org/html/2609.24928#S4.SS2)）：

1. **發現 corpus 特有噪音**：掃描整體 token，利用字母／數字 pattern 找出 UUID、commit hash、隨機 seed、暫存路徑等近乎每次都變的識別碼；也找出高頻 boilerplate。研究者人工檢視一次候選 pattern，按 dataset 建 regex 規則。
2. **偵測結果與身分洩漏**：先明確找 outcome 詞、exit code、repository 名稱、repository 特定工具／字串，以及 test harness artifacts。前者可能直說 pass/fail，後者可能讓 embedding 依 repository 而非 agent 行為聚集。
3. **清理與遮罩**：移除通用 boilerplate 與明確洩漏詞；將 identifier 遮成具型別 placeholder（例如 `[PATH]`、`[RANDOM_SEED]`），保留「有路徑／隨機值」這一結構訊息，但消除其實際身分。
4. **驗證清理效果**：用 TF-IDF 加 logistic regression 檢查 outcome 分類器改依賴哪些詞。分類準確度沒有大幅下降（例如 Single-setup raw 68.9%、sanitized 65.7%；其他兩組甚至小幅上升），但最高係數詞從 `passed`、repo token 轉為 `scope`、`hypothesis` 等任務語詞。再從每個 dataset 抽 200 條清理後軌跡掃描已標記詞，未見殘留。

檢查結果顯示，明顯透露測試結果和專案名稱的字詞已經移除。不過，光看任務相關詞彙，分類器仍能以 65.7–80.3% 的準確率預測是否通過。作者也在討論研究限制時承認，任務內容本身可能和成敗相關。換資料集時，還得重新判斷哪些詞該排除。

### 兩種 embedding 與五種幾何選樣

作者以 Nomic Embed v1.5 編碼每個 trajectory step 的 sanitized action 與 observation，輸出 768 維向量；該模型 8,192 token context window 可容納長 traceback。`files_touched`、`edit_size` 等其他解析欄位不會放進這個文字 embedding。

- **Pooled embedding**：對所有 step vectors 算 768 維平均與標準差，捕捉整體語意中心與跨步變異；再串接開頭、中間、結尾 step 向量，得到 5 × 768 = 3,840 維表示。這保留幾個時間錨點，但不是完整事件次序。
- **Time-series embedding**：保留完整的 T × 768 step 序列，較完整地保留動作順序，但比較和選樣成本較高。結果裡它沒有普遍勝過 pooled。

幾何選樣只在前述 outcome group 內執行：**Centroid** 選離群內向量平均最近的 instance；**Facility Location** 逐一選能最大化代表未選 instance 相似度的樣本；**Medoid** 選總距離較小的真實樣本並逐步擴展覆蓋；**Kennard–Stone** 逐次選最遠離已選集合的樣本以拉開多樣性；**Core/Edge** 將 group quota 的 90% 給 centroid 附近典型樣本，10% 給 Kennard–Stone 式邊緣樣本。這些規則在同樣歷史 run、embedding 和子集大小下為 deterministic，無 seed 隨機抽樣（[Section 4.4.2](https://arxiv.org/html/2609.24928#S4.SS4)）。

![原創解釋圖：歷史 outcome 分組內的幾何選樣。](/paperReading/67-trajectory-aware-benchmark-subset-selection/figures/outcome-strata-geometry.svg)

*原創解釋圖，非論文原圖：此圖將 outcome-stratified sampling 與 embedding-within-strata 並列說明；歷史 pass-count strata 保留各 outcome 組比例，centroid 只是層內幾何選樣之一。對應論文 Figure 3、Section 4.4.2；請注意作者沒有授予可重用原圖的明確授權，arXiv v1 僅列 arXiv perpetual non-exclusive distribution license，因此這裡不複製原圖。來源：[Figure 3 / Section 4](https://arxiv.org/html/2609.24928#S4.F3) · [授權資訊](https://arxiv.org/abs/2609.24928)。*

## 評估設計：三種變動，嚴格只用過去預測未來

資料包含 31,779 條公開 trajectories、58 次 runs 與五種 agent frameworks，分三種情境（[Evaluation Setup Section 5.1](https://arxiv.org/html/2609.24928#S5.SS1)）：

| 情境 | 資料 | 它測試什麼 |
| --- | --- | --- |
| Single-setup | OpenHands + Qwen3-Coder，SWE-Rebench，3,188 instances、25,279 trajectories、45 runs | 同一 agent 設定反覆執行，主要是 model stochasticity |
| Multi-model | OpenHands 不同模型／執行設定，SWE-Bench Verified 500 instances × 6 runs = 3,000 trajectories | foundation model、推理設定或 iteration limit 改變 |
| Multi-agent | OpenHands、Moatless、Lingxi、Trae、Refact，SWE-Bench Verified 500 instances × 7 runs = 3,500 trajectories | agent framework 與解題策略改變，跨方法較大的 shift |

前兩組較像近期 agent 更新；Multi-agent 是較嚴苛的 transfer 條件。Multi-model 和 Multi-agent 另外由 500 個來源 issue 做 1,000 個 250-instance synthetic test-suite distributions，分散在 10% 至 90% 的九種 resolve difficulty level。Single-setup 有足夠 empirical reruns，未生成同樣 synthetic distributions。

Temporal cross-validation 將 run 按時間排序。對每個窗口大小 $W$，枚舉可用的 $W$ 個歷史 run 組合；只能用這些 past runs 建 outcome groups、算 embeddings 和決定 subset，並且只在時間上較晚、未被用來選樣的 run 測試。落在訓練資料以前或訓練區間中間的 run 不計入該 split 的測試。Multi-model 的 $R=6,W=2$ 有 10 個可用 split；這是刻意檢視不同歷史窗口的 stress test，部分歷史組合不連續，可能比真實部署更舊（[Table 2 / Section 5.2.2](https://arxiv.org/html/2609.24928#S5.T2)）。

![原創解釋圖：以歷史 run 建 subset，只在較晚的 unseen run 評估。](/paperReading/67-trajectory-aware-benchmark-subset-selection/figures/temporal-evaluation.svg)

*原創解釋圖，非論文原圖：過去 run 產生 selection state，較晚 run 才測試估計誤差；這個時間隔離防止選樣偷看未來 outcome。對應論文 Figure 4、Section 5.2.2；作者沒有明確授予原圖重用授權，arXiv v1 僅列 perpetual non-exclusive distribution license，故圖為獨立繪製。來源：[Figure 4 / Section 5.2](https://arxiv.org/html/2609.24928#S5.F4) · [授權資訊](https://arxiv.org/abs/2609.24928)。*

作者主要用 **RMSE** 看 subset resolve rate 與完整 instance pool 實際 resolve rate 的整體差距；**MaxErr** 是該 subset 在某一次 unseen run 上最大的差距，專門看最糟失準，而非平均。隨機 baseline 每個 synthetic distribution 和 temporal split 跑 500 個 seeds，報 median、P95、worst per-seed MaxErr。結果比較使用配對 Wilcoxon signed-rank，對同一 comparison family 作 Holm–Bonferroni 校正，並報 Cliff’s delta；不把 p-value 單獨當作實務效果。1000 個 synthetic distributions 彼此重疊，作者承認相依性使 Wilcoxon p-values 可能偏樂觀，並以效應量與 difficulty-level robustness checks 補充解讀（[Sections 5.3–5.4、8.4](https://arxiv.org/html/2609.24928#S5.SS3)）。

## 結果一：按通過次數分組，仍有少數抽樣會嚴重失準

六種 baseline 中，一致性分層（Consist-Strat）整體最強：依不同過往 run 的確切 pass count 分層，再按原始比例隨機抽。相較 Uniform Random，它將 median RMSE 降低 51%（Single-setup）、31–32%（Multi-model）、40–42%（Multi-agent）；repository stratification 的提升很小，多數情況不足 2%。歷史結果因此比 repository 名稱更接近本研究所需的難度訊號（[Table 3 / Section 6.1](https://arxiv.org/html/2609.24928#S6.T3)）。

只抽 5% 的題目時，Consist-Strat 一般抽樣的最大誤差約為 14 個百分點，運氣最差時可達 31–35 個百分點。即使抽到 30%，最差情況仍會差 10–11 個百分點。低估解決率，團隊可能撤回原本有效的改動。高估解決率，又可能錯過真正的退步。

## 結果二：加入執行軌跡，哪些情況下估得更準？

在多個 subset sizes 與資料組合中，Centroid Pooled 是表現最好的 trajectory-aware 組態之一，但改善幅度依 scenario 變化。Multi-model 的 10% subset 中，它相較 Consist-Strat 的 median RMSE 由 0.0498 降到 0.0431（依這兩個中位數計算，約減少 13.5%，$p<0.001$、Cliff’s $\delta=0.492$）；Multi-agent 則由 0.0422 降到 0.0400（依中位數計算，約減少 5.2%）。直接比較中位數算出的降幅與原先列出的 11.4% 和 3.1% 不同，兩種算法的差異仍待核對。5% 時 Centroid Pooled 在兩組均有提升；到了 20% 或 30%，若干方法在某些資料集反而不及 baseline，顯示「trajectory-aware」這個總標籤不能替代逐格讀表（[Table 5 / Section 6.2](https://arxiv.org/html/2609.24928#S6.T5)）。

![原創解釋圖：outcome mix、embedding geometry 與 unseen-run error 的評估路徑。](/paperReading/67-trajectory-aware-benchmark-subset-selection/figures/trajectory-pipeline.svg)

*原創解釋圖，非論文原圖：圖中呈現解析、四階段 sanitization、step embedding、歷史 outcome strata、選樣與未來 run 估計的資料流；不代表量測結果。對應論文 Figure 2、Sections 4.1–4.4；原圖未獲明確重用授權，arXiv v1 僅列 arXiv perpetual non-exclusive distribution license，故採獨立原創圖。來源：[Figure 2 / Section 4](https://arxiv.org/html/2609.24928#S4.F2) · [授權資訊](https://arxiv.org/abs/2609.24928)。*

Worst-case 指標也有增益但比較基準要說清楚：5% 與 10% 子集下，Centroid Pooled 的 MaxErr 相較強 baseline 的典型 draw 降低約 4–11%，相較其 P95 draw 降低 38–46%；在 10% 時，強 baseline 典型 draw 最差誤差約 10 個百分點，P95 draw 約 15–16 點，Centroid Pooled 約 9 點。這個比較不是把所有 500 個 baseline seed 中最高的值都拿來對 deterministic 方法，而是按 paper 明定的 median／P95／worst per-seed 統計層級比較（[Table 6 / Figure 6](https://arxiv.org/html/2609.24928#S6.F6)）。

### 為什麼要同時看歷史成績和解題過程？

76 種配置的分析同時測不同設計決策：六種 random／stratified baselines、兩種 trajectory embedding（pooled、time-series）、多種幾何選樣、候選 shortlist 與 clustering family，以及 outcome grouping 有無。作者指出 outcome grouping 是必要的：移除後，純 embedding 方法 RMSE 在 Multi-model 增加 36.7%，Multi-agent 增加 30.5%。用 K-means／HDBSCAN 依行為相似性分群也不能取代 outcome grouping，最好的 clustering 配置仍比 Centroid Pooled 高 15.7%（Multi-model）與 9.0%（Multi-agent）RMSE。原因是行為相似不等於 pass probability 相同，聚類可能混合難易不同的 issue。

用 geometric selection 縮候選池後再隨機抽，也比直接 deterministic 選樣差：best shortlist RMSE 在 Multi-model 高 20.8%、Multi-agent 高 25.5%。固定但不看軌跡的 Stability-Stratified control 亦未完全重現 centroid 的優勢。這組 ablation 支持作者的機制解讀：歷史結果負責 outcome composition，geometry 負責各 outcome 組內的 behavior representative。它不證明這兩個組件是所有 agent benchmark 的唯一解法（[Table 7 / Figure 7 / Section 6.3](https://arxiv.org/html/2609.24928#S6.T7)）。

另有兩點避免過度總結。第一，pooled embedding 在多數配置與結果中匹配或超過 time-series，表示完整保留 step 順序並沒有普遍增益；不能說「時序資訊愈多愈好」。第二，超參數／subset size 會改變勝負：Centroid 10% 在 Multi-model 獲得較大增益，但 Multi-agent 只有小幅提升，而 20%／30% 某些列由 Consist-Strat 或其他方法占優。文章摘要中的 median error <5% 概述最佳 10% 方案，不等於每一個 regression split 的單次誤差皆小於 5%。

## token 成本：90% 是平均期望，不是每一次都剛好省九成

成本分析使用 Multi-model 的六次 OpenHands runs、3,000 條 trajectories，對每次 run 抽 10,000 組隨機子集，計算 token 消耗占 full run 的比例。各 instance token 成本差異最高達 492 倍，因此任一抽樣可能明顯高於或低於比例預期；10% subset 隨機抽樣的最寬 95% range 為 5.7%–15.0%。Centroid Pooled 10% 在所有 temporal splits 平均消耗 full-run tokens 的 10.48%，處於該隨機範圍內，未顯示偏好便宜或昂貴 instance。作者以約 3.44B 降到 345M tokens 表達 90% 平均節省（[Table 9 / Section 6.4](https://arxiv.org/html/2609.24928#S6.T9)）。

省下的九成指的是 Agent 執行測試所用的 token。清理資料、產生或下載向量、維護整套測試都要另計。若某次剛好選中幾道特別昂貴的題目，實際節省也會少一些。

## 76 種配置與主要失敗模式

論文的 76 是 subset-selection **configurations**，不是 76 個互相獨立 benchmark，也不是 76 個 agent。組態包括傳統基線、outcome-stratified 的幾何方法、純 embedding、以 trajectory 或簡單軌跡特徵進行 clustering、shortlist hybrid 等；常規比較也測不同的四種 subset sizes（5%、10%、20%、30%）。因此解讀總體 best row 時，要一併看它是哪個 scenario、history window、embedding family、subset size，不能只摘出最強值。

論文與結果表顯示幾類會讓方法失效或退化的情形：

- **歷史已過時或 agent 大改**：子集由以前的 run 固定建立，若 model、tool policy、prompt 或 framework 造成行為 shift，歷史 embedding 可能不再代表未來。Multi-agent transfer 就是更困難的情境；不宜視為歷史 subset 免更新。
- **只保 outcome 或只保 behavior 都不夠**：只保 pass-count mix 時，層內隨機抽樣仍有高 MaxErr 長尾；只按 behavior clustering 時，難易不同的 instance 可能混組。
- **清理會殘留任務代理訊號**：classifier accuracy 仍 65.7–80.3%，所以 sanitizer 移除了直接字詞，沒有把任務內容與 outcome 的所有相關性洗掉。新 dataset 必須重校準並驗證。
- **時序 representation 不是免費增益**：pooled 對事件序列順序不敏感，time-series 保存順序，但實驗未見它系統性更好；順序敏感 representation 仍需針對該 benchmark 驗證。
- **最大誤差不等於每種安全性問題**：RMSE 與 MaxErr 評估的是 resolve-rate estimation，不能代替新 issue coverage、錯誤類型召回、回歸 detection power 或模型 ranking。
- **統計切分有相依性**：synthetic distributions 來自同一 500-instance pool，平均 Jaccard overlap 約 0.35。作者說這會讓 Wilcoxon p-values 偏樂觀，並補報 Cliff’s delta、九個 difficulty level robustness check；讀者不應只看小 p-value。

## 限制與結論邊界：哪些推論仍未成立

本文的最強結果是針對 SWE repair benchmark resolve rate 的估計誤差，不是 agent 整體品質或每一類新 regression 的檢出率。三種情境雖跨越同一 agent 重跑、改 model/configuration 與改 framework，仍屬 SWE-Rebench 和 SWE-Bench Verified；作者也將跨到 web navigation、tool-use 等其他任務列為後續研究。歷史資料若已老化或 coding agent 的行為改變，先前選出的固定 subset 可以失去代表性。

另外，sanitization 的 classifier 結果顯示直接 outcome token 已減少，但任務文字仍含可預測 pass/fail 的訊號；這不等於洩漏已完全消失。1000 個 synthetic distributions 來自重疊的 500-issue pool，使顯著性檢定的獨立性假設受限。最後，10% 子集的平均 token 成本約為 full run 的 10%，但每個 issue 的成本差異最高 492 倍，因此單次執行可能超出期望。以上限制表示讀者應把 subset 當作同 benchmark 的較便宜估計器，保留 periodic full run 和各自的 task coverage 驗證。

## 證據地圖：Paper、Evidence 與工程判斷

| 層次 | 本文的說法 |
| --- | --- |
| **Paper 直接支持** | trajectory parsing／sanitization／embedding、outcome-stratified geometric selection、三種 evaluation scenarios、RMSE 與 MaxErr、76 個配置及 ablation 的定義與結果。 |
| **作者解讀** | outcome grouping 保難度組成，trajectory geometry 在各層挑代表行為；兩者結合可在特定 SWE regression setting 降低估計誤差與長尾風險。 |
| **實驗觀察** | 10% Centroid Pooled 的 Multi-model median RMSE 0.0431，Multi-agent 0.0400；成本 sample 平均 10.48%；移除 outcome grouping 的 RMSE 增幅為 30–37%。 |
| **Bloss0m engineering synthesis** | 將小子集視為頻繁、低成本的 regression signal，同時排程較慢的 full run；以 error budget 決定哪些更新可先合併、哪些結果必須等待 full suite。這是部署建議，不是本文測得的 CI policy。 |
| **尚未建立** | 跨出程式修復任務的有效性、任意 agent framework／benchmark 的 10% 充分性、所有 config 下的普遍優越性、對新失敗類型的 recall、subset selection 替代 full evaluation。 |

## Bloss0m 工程判斷：什麼時候適合用？

**Bloss0m 工程化整理（非作者提出的額外流程）**：若團隊考慮把類似方法放入 CI，可先確認三項條件。其一，每次 subset 的歷史 full-run outcome、trajectory 和 benchmark version 可對齊，且只用時間上已存在的資料建 subset。其二，執行資料已依該 benchmark 具體移除顯式結果 token、repo identity 和 log boilerplate，並以分類器／抽樣檢查確認清理。其三，subset 與 full suite 定期做同 run 對照，監看 RMSE 之外的最大偏差、未涵蓋 task categories 和重大 regression；當模型／框架大改或偏差超過團隊門檻時重建子集。這些是實務化檢核，不是 paper 評估過的完整 production protocol。

適用條件是：有歷史完整 run、instance 集合可跨 run 對齊、未來目標仍是同一 benchmark 的 resolve rate，而且每個變更無法承受頻繁 full evaluation。相反地，如果 agent 已換成新工具／新框架、benchmark task domain 變化、資料沒有足夠的歷史 run、清理程序無法確認 outcome leakage，或目標是找罕見安全／品質失敗而非估計平均 resolve rate，就不要只依賴此 subset。可以把它當早期訊號，但應搭配 full run、任務分層 coverage、targeted regression tests 與明確 rollback 門檻。

## 公開資料與重現條件（截至 2026-09-24）

作者連結的 GitHub [replication package](https://github.com/SAILResearch/swe-agent-subset-selection) 公開可瀏覽。當日檢視 README 與 repository root：可見 `results/`、四個 RQ reproduction script、共用分析程式、`pipeline/`、entry-point `reproduce.py` 和 requirements；README 說明可直接從已提供 results 重製多數表格、圖與數值（`python reproduce.py results`），這不需下載原始 trajectories。這是可用的分析與 results artifact，但該 repository 的 `LICENSE` 目前寫明 replication package 尚未選定授權，因此不得假設可以自由再散布程式碼或資料。

若要重跑從 trajectory 到結果的 pipeline，README 另外要求下載各組 vectors、repository map 或 raw trajectories。2026-09-24 直接檢視 [vectors dataset card](https://huggingface.co/datasets/Mahmoud-queens/swe-agent-subset-selection-vectors) 可見三個向量檔案清單、MD5 manifests 與約 5.57 GB 總大小；卡片說明 embedding 檔案可下載，但沒有標出 vector dataset 的明確 reuse license，並指出原始 trajectories 仍受各來源條款約束。它列出的 multi-agent archive 有 3,499 個 vectors，少於 paper scenario 的 3,500 條 trajectories，原因是其中一條空 trajectory 無向量。[SWE-Rebench trajectory dataset](https://huggingface.co/datasets/nebius/SWE-rebench-openhands-trajectories) 頁面可瀏覽 67.1K rows、CC BY 4.0 與讀取範例；[SWE-bench experiments repository](https://github.com/SWE-bench/experiments) 也公開可瀏覽。本次沒有實際下載數 GB archives，也沒有端到端重跑，因此可確認公開列出與可檢視，不能報稱已重現整個 pipeline。README 估計部分全流程需數小時，embedding 還可能耗數十至數百小時。repo checkout 本身不等於所有 inputs 都一併附上，vector fetching、source-specific access 和長時間重算仍是額外依賴。

紙本圖表本身也要區分授權。arXiv v1 頁面標示的條款是 **arXiv.org perpetual non-exclusive distribution license**，不是明確的 CC BY figure reuse grant；repository LICENSE 同樣未選定。本文因此不複製論文原始 Figures 2、4、6，改用三張原創解釋圖，逐張連回 paper anchor，沒有重繪原圖 layout 或冒稱來源圖。這些圖是 Bloss0m 作者繪製的講解素材，不是新的實驗證據。

## 下一步閱讀與三個記憶點

如果你也在想 trajectory 訊號應如何解釋，可接著讀 [BTS AgentBench 的可重播 telemetry](/paper-reading/56-bts-agentbench-replayable-telemetry/)；若關心 Agent 工具過程是否可觀測，可對照 [Agentic RAG 因果失敗歸因](/paper-reading/57-agentic-rag-causal-failure-attribution/)。兩篇工作問題不同，但都提醒讀者：終局分數無法取代對過程資料與評估單位的仔細定義。

1. **技術想法**：歷史 pass-count 分層控制 subset 的 difficulty mix，trajectory embedding 只在 strata 內幫忙挑代表行為；這兩個選樣訊號不能互相代替。
2. **證據**：作者在 31,779 trajectories、58 runs、五種 frameworks 和 76 configurations 上做 future-run evaluation；10% Centroid Pooled median RMSE 在 Multi-model／Multi-agent 為 4.31%／4.00%，成本實驗的平均 tokens 下降約 90%，但不同資料與 subset size 有勝負變化。
3. **邊界**：這仍是 2026 arXiv v1、SWE-Bench Verified 與 SWE-Rebench 的 coding-agent regression study；它不能推出其它 agent task 可縮成 10%，也不能取代 full evaluation。

## Primary sources

- [Mahmoud Ayyad et al., Trajectory-Aware Benchmark Subset Selection for Cost-Efficient Software Engineering Agent Regression Testing, arXiv:2609.24928v1](https://arxiv.org/html/2609.24928)（submitted 2026-09-21；預印本，未同儕審查）。
- [arXiv abstract and license metadata](https://arxiv.org/abs/2609.24928)（arXiv.org perpetual non-exclusive distribution license）。
- [Author-linked SWE-agent subset selection repository](https://github.com/SAILResearch/swe-agent-subset-selection)（README、results、reproduction scripts、pipeline；repository LICENSE 尚未選定）。
- [SWE-Rebench trajectory dataset](https://huggingface.co/datasets/nebius/SWE-rebench-openhands-trajectories)；[published embedding vectors](https://huggingface.co/datasets/Mahmoud-queens/swe-agent-subset-selection-vectors)；[SWE-bench experiments](https://github.com/SWE-bench/experiments)。
