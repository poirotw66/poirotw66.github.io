---
title: "DRACO 論文精讀：用動態評分規準分配 Agent 訓練回饋"
description: "代理做了幾十步，卻只錯在其中一步，訓練時該怎麼給回饋？DRACO 依任務和實際操作產生評分準則，再依評分模型指出的步驟分配 GRPO 的優勢值。"
pubDate: 2026-09-09
updatedDate: 2026-11-16
tldr:
  - "DRACO 會根據任務內容和代理的執行紀錄調整評分準則，再把整次執行的訓練回饋分配給相關步驟。"
  - "各步驟分到的權重取決於表現，並按詞元數校正。這樣既能保留 GRPO 優勢值的總和與正負方向，也能避免某一步只因寫得長就得到更多權重。"
  - "在 Qwen3.6-27B 上，AppWorld test-normal 的 TGC/SGC 從 69.4/41.1 升至 85.3/70.6；在零樣本 tau-bench Banking 上 SR 從 15.8 升至 20.4。"
  - "作者沒有請人類評審校準分數，也未驗證評分模型指出的步驟是否真的決定任務成敗。"
audience:
  - "正在訓練代理執行多步工具任務，卻缺少標準答案可評分的工程師"
  - "需要評估動態評分與逐步分配回饋是否值得額外成本的研究與平台負責人"
tags: ["Paper Reading", "Agent Systems", "Agent Evaluation", "Reinforcement Learning", "Tool Use"]
image: "/paperReading/44-draco-dynamic-rubrics/title_image.webp"
field: "AI Engineering"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
  - agent-safety-governance
paper:
  title: "DRACO: Fine-Grained Credit Assignment with Dynamic Rubrics for Long-Horizon Agent Training"
  authors:
    - "Shubham Gandhi"
    - "Saurabh Goyal"
    - "Kiran Kate"
    - "Yara Rizk"
  year: 2026
  venue: "arXiv:2609.04094 v1（2026-09-03；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.04094v1"
    arxiv: "https://arxiv.org/abs/2609.04094"
series:
  id: "agent-training-rewards"
  title: "Agent 訓練與獎勵"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

代理花了幾十步處理一項任務，卻只在最後一步選錯工具。如果只看總分，訓練時可能連前面做對的決定也一起懲罰。DRACO 還多了一層限制。訓練期間，模型看不到 AppWorld 的成功測試或標準答案（outcome-blind），只能由另一個參數固定的模型依照文字準則評估整段操作。

- **問題**：無法直接驗證結果時，要怎麼給分？有了總分之後，又怎麼判斷哪幾步最需要調整？
- **核心洞見**：針對同一任務的多次執行，先產生一組共用的評分準則。評分模型除了判定是否通過，還要指出判斷依據來自哪些步驟。DRACO 再用公式把整段紀錄的優勢值分配到各步驟。
- **關鍵證據**：Qwen3.6-27B 的 AppWorld test-normal TGC/SGC 從 base 的 69.4/41.1 到 DRACO 的 85.3/70.6；在相同 base 與 budget 的 outcome-reward reference 上，DRACO 高 5.3/11.3 個百分點（Table 2、Section 4.2）。零樣本 tau-bench Banking SR 也由 15.8 到 20.4。
- **主要限制**：任務分數提高，仍無法確認評分正確、錯誤找對了地方。作者沒有請人類評審校準分數，同一個模型可能反覆犯同樣的評分錯誤。

**如果懷疑模型學得慢是因為每一步都收到相同的回饋，可以用 DRACO 做對照實驗。** 但在確認評分是否可靠、換一類任務後能否維持效果，以及工具操作可能造成哪些後果之前，仍要保留獨立的結果驗證機制。

> **花花的工程提醒**
>
> 分數變了，是代理進步了、評分模型變嚴了，還是剛好換了一批評分項目？要查清楚，就得一起保存模型版本、評分提示詞、準則、各項判定、引用步驟與訓練檢查點。

## 研究背景與兩個訓練難題

DRACO 是 Gandhi、Goyal、Kate 與 Rizk 的 arXiv v1 預印本，發布於 2026-09-03；截至本文撰寫日沒有可稱為 peer-reviewed venue 的資訊，因此本文把它標為 **未同儕審查的 arXiv preprint**。論文指定的 code artifact 是 `IBM/draco`；2026-11-16 複查未能取得公開來源，以下歷史紀錄不能當成目前仍可存取的保證。

第一個難題是「任務到底做對了嗎？」數學題可以比對答案，程式可以跑測試，客服、研究和跨工具操作卻很難用一套低成本的規則判定成敗。第二個難題是「哪一步該改？」標準 GRPO 將同一個優勢值 $A_i$ 套用到一次執行中每個回覆詞元。這表示選對 API、讀取無關資料和最後導致失敗的操作，都會乘上同樣的係數。

先前已有方法能依準則評估整段紀錄，也有方法能把回饋分配到個別步驟。DRACO 結合了兩者。訓練時用不到標準答案，也不必在每個位置重新評分或另外訓練一個負責歸因的模型。表 1 比較各方法是否依賴最終結果、能否動態調整準則、能否評估整段過程並指出相關步驟，以及歸因是否需要額外訓練。

相鄰的閱讀可以參考 [A²E：Agent auditing engine](/paper-reading/19-a2e-agent-auditing-engine)：A²E 問的是如何保存可重評的 trajectory 與 runtime evidence；[OSReward](/paper-reading/08-osreward-agent-evaluation) 則提醒 benchmark score、judge bias 與 platform failure 不能混成一個結論。DRACO 把關注點往前移到 training：你要先決定哪些 process criteria 能成為 reward，再決定它們如何改變 policy。

## 核心直覺：如何把總分分配給各個步驟

標準 GRPO 的流程：

`group of rollouts → 每條一個 reward → normalize 成 A_i → 所有 response tokens 都用 A_i`

DRACO 的流程：

`task + rollouts → dynamic rubric set → trajectory reward R_i → GRPO advantage A_i → criterion-to-step citations → step advantages a_j`

這裡有兩個互補的變動。

第一，評分準則會隨著實際執行情況調整。評分模型先讀任務說明，再查看同一任務的多次執行紀錄，補上只有實際操作時才會遇到的子目標、錯誤或安全要求。接著合併重複的準則。如果一項準則在這組紀錄中從未判定失敗，就移除它（discriminative dropout）。作者也要求準則彼此不重疊、合起來涵蓋整項任務（MECE），以免同一個錯誤被罰兩次。

第二，評分模型會逐項判定通過（PASS）、失敗（FAIL）或不適用（NOT APPLICABLE），同時指出相關步驟（relevant_steps）。DRACO 依照每一步被引用時的通過比例，估計這一步做得好不好。整體表現高於同組平均時，主要強化做得好的步驟。低於平均時，主要抑制出錯的步驟。

## 用兩個例子看懂回饋怎麼分

附錄 E 先用兩步算例說明長度校正，再用一段七步的實際紀錄說明如何分配權重。以下數字描述各步驟分到的回饋，無法直接判定任務是否完成。

### 兩步例子：品質相同，長度相差一倍

假設整段紀錄的優勢值 $A_i=1$，兩步的品質權重相同，$w_1=w_2=1$。第一步有 $n_1=2$ 個詞元，第二步有 $n_2=4$ 個詞元，所以 $N=6$。每一步中單一詞元的優勢值為：

$$
a_j=A_i\cdot\frac{Nw_j}{n_j\sum_k w_k}.
$$

因此 $a_1=1.50$、$a_2=0.75$，但兩步合計各得到 $n_1a_1=3$ 和 $n_2a_2=3$。第二步雖然長了一倍，分到的總量仍相同，只是每個詞元分到的量減半。

若第二步較好，改成 $w_1=0.5,w_2=1$，則 $a_1=a_2=1$，兩步的總量分別變成 2 和 4，恰好反映品質權重的比例。因此，想比較兩步對訓練的影響，要看 $n_ja_j$。只看單一詞元的 $a_j$，容易高估較短的步驟。

### 七步實例：為什麼負分也能勝出？

附錄 E.6 的執行紀錄共有七步，適用五項準則。其中 R1、R2、R3 未通過，R4、R5 通過，獎勵為 $(2-3)/5=-0.2$。雖然是負分，卻仍高於同組平均，所以 $A_i\geq0$，模型會優先強化做得好的步驟。

逐步計數後，Step 1/2 的 $Q=1.000$；Step 3/5 是 $0.500$；Step 4/6 是 $0.333$；Step 7 沒被任何 criterion 引用，繼承 cited steps 的平均值 $\bar Q=0.611$。因為是 winner，$w_j=Q_j$，所以早期的 Step 1/2 的 weight 是 Step 4/6 的三倍。作者再用一組明確標示為 illustrative 的 token counts $[40,40,30,50,30,60,60]$ 計算，七個 step 的 total push 加總為 $310=A_iN$；Step 1/2 各拿 72.47，Step 4/6 各拿 24.16。

**同組勝出只代表相對表現較好，任務仍可能失敗。** 還有一個容易忽略的問題。即使公式能確保分配前後總量相同，只要評分模型指錯步驟，訓練就可能強化錯誤行為。

## 技術機制：從動態評分到逐步分配回饋

### 1. GRPO 的 baseline

對 task $x$，policy $π_\theta$ 取 $G$ 條 trajectories $\{\tau_i\}_{i=1}^G$，每條得到 scalar reward $R_i$。群組標準化為：

$$
A_i=\frac{R_i-\operatorname{mean}(\{R_j\})}{\operatorname{std}(\{R_j\})}.
$$

標準 GRPO 的 policy-gradient 項目是：

$$
\nabla_\theta J=\mathbb E\left[\sum_t A_i\nabla_\theta\log\pi_\theta(y_{i,t}\mid y_{i,<t},x)\right].
$$

$A_i>0$ 會讓該 rollout 的 token 在相同 context 下更可能，$A_i<0$ 則反向；問題是同一個 $A_i$ 乘了所有 token。DRACO 不改 group normalization，也不重新發明 GRPO objective，只換掉 uniform multiplier。

### 2. 如何依動態準則計算獎勵

對 task instruction，judge 先生成 instruction-derived criteria；對每條 sampled trajectory，再生成 execution-derived criteria。這些候選 rubric 必須能被 trajectory-only evaluator 判斷，包含 title、description、evaluator instruction 與 criteria 的適用條件。接著將 group 中的候選合併成共享 set $\mathcal R=\{c_1,\ldots,c_K\}$，去掉重複與沒有 discriminative failure 的項目。

對 rollout $i$，令 $p_i$ 與 $f_i$ 為 applicable、surviving criteria 的 pass/fail 數：

$$
R_i=\frac{p_i-f_i}{p_i+f_i},
$$

若沒有任何 applicable criterion，$R_i=0$。NOT APPLICABLE 不進分子或分母；這讓不同 rollout 因為沒有走到某條 branch 而不會被免費算 pass。重要的是，$R_i$ 不含 task unit test、gold answer 或 outcome verifier，因此作者稱它為 outcome-blind reward。

### 3. 怎麼判斷每一步做得好不好

一步大致對應代理的一輪回應或一個程式碼區塊。工具回傳的文字和銜接各輪的詞元不屬於任何步驟，因此不分配回饋。若判定通過和失敗的準則中，分別有 $p_j$ 項和 $f_j$ 項引用第 $j$ 步，這一步的品質分數就是：

$$
Q_j=\frac{p_j}{p_j+f_j},\qquad Q_j\in[0,1].
$$

若沒有任何準則引用這一步，就以其他被引用步驟的平均值 $\bar Q$ 代替。這樣可以保留未被引用的步驟，但它的分數只是估計值。

令 $n_j$ 為第 $j$ 步的詞元數，$N=\sum_kn_k$ 為所有納入計算的詞元總數。若 $A_i\geq0$，以 $w_j=Q_j$ 優先強化表現好的步驟。若 $A_i<0$，以 $w_j=1-Q_j$ 優先抑制表現差的步驟。第 $j$ 步的每個詞元都分到同樣的優勢值：

$$
a_j=A_i\cdot\frac{Nw_j}{n_j\sum_kw_k}.
$$

$w_j$ 決定分配比例，$1/n_j$ 校正步驟長度，$N$ 讓分配前後的總和維持不變。如果沒有任何步驟被引用、權重總和為零，或遇到附錄 E.7 列出的極端情形，就退回標準 GRPO 的均勻分配方式。

最核心的形式性質是：

$$
\sum_j n_ja_j=A_iN.
$$

各步驟拿到的份額改變了，但所有詞元的優勢值加總，仍和標準 GRPO 相同。由於 $w_j\geq0$，$a_j$ 和 $A_i$ 不會正負相反。附錄 E 還討論沒有區分訊號時的均分、分配與正確率的單調關係、長度和獎勵尺度的影響，以及勝負兩種情況的對稱性。這些數學性質無法保證模型一定進步，也不保證評分合理。

![DRACO Figure 1：dynamic rubric generation、trajectory reward 與 step advantage reallocation 的完整流程](/paperReading/44-draco-dynamic-rubrics/paper/figure-1-overview.webp)

*Figure 1，論文 Section 1 的 overview：上半部從 task instruction 與 sampled trajectories 產生、合併並評分 rubric，得到 outcome-blind $R_i$；下半部先用 GRPO 得到 $A_i$，再依 criterion verdict 的 step citations 產生 $a_j$。[原始 Figure 1](https://arxiv.org/html/2609.04094v1#S1.F1) · [原始圖片端點](https://arxiv.org/html/2609.04094v1/figures/draco_image.png)。原始 arXiv HTML 標示 CC BY 4.0；本文保留作者、論文、圖號與來源連結，並將 PNG 轉為 WebP。*

## 如何解讀實驗結果：成績、成本與失敗原因

### 實驗設定與評測方式

作者在 AppWorld training split 的 90 tasks 上訓練，使用四種同一 base policy 的 outcome-blind variants：static rubric/no credit、static rubric/step credit、dynamic rubric/no credit，以及完整 DRACO。另有使用 AppWorld unit tests 的 outcome-aware reward reference。主要 ablation 用 Qwen3.6-27B；另報告 Qwen2.5-32B-Instruct。所有 run 都用 LoRA、GRPO、batch size 16、group size 6、8 張 H100，training-time rubric generation、union、scoring 與 credit reallocation 使用 GPT-5.4、temperature 0.1。

evaluation 包含 AppWorld test-normal（168 tasks）、test-challenge（417 tasks，含 unseen apps/compositions）與只在 AppWorld 訓練的 zero-shot tau-bench Banking（97 tasks）。AppWorld 的 TGC 是 unit-test task goal completion，SGC 是 full-scenario completion；tau-bench 用 state-matching success rate。$p^1,p^2,p^3$ 是三次 evaluation run 中「所有 $k$ 次都成功」的 consistency 指標，不能和 pass@k 的「至少一次成功」混用。作者訓練 Qwen3.6-27B 100 steps、Qwen2.5 75 steps，每個 checkpoint 做三次 evaluation，再取最後三個 checkpoint 的 mean。

### Figure 2 與 Table 2：比較不同模型和訓練方法

Qwen3.6-27B 的 Table 2 是最完整的 headline evidence：DRACO 在 AppWorld TN 的 TGC/SGC 為 85.3/70.6，而 base 為 69.4/41.1；AppWorld TC TGC 為 61.5，tau-bench SR 為 20.4，base 分別是 49.7 與 15.8。AppWorld TN 的 TGC gain 是 +15.9，SGC gain 是 +29.5；相對同 budget 的 outcome reward reference 80.0/59.3，DRACO 高 +5.3/+11.3。但這不是「rubric 一定比 verifier 更真實」的證明：reference 與 DRACO 使用不同 reward source，且 benchmark 的 success 只在 evaluation 時使用。

在 Qwen2.5-32B-Instruct，DRACO 也由 TN TGC/SGC 35.7/17.3 升到 62.9/42.3，顯示不是只依賴 Qwen3.6 的 starting point；但不同 base model 的數字不可直接當成 scaling law。$p^3$ 的增益尤其重要：TN TGC 從 47.6 到 72.8，代表 consistency 比 single-run discovery 更明顯改善；仍應記住這是 held-out benchmark protocol 的 consistency，不是 production reliability。

![DRACO Figure 2：AppWorld 與 tau-bench 的評測成本—效能 trade-off](/paperReading/44-draco-dynamic-rubrics/paper/figure-2-cost.svg)

*Figure 2，論文 Section 4.2/4.4 的 cost analysis：每個 benchmark 的橫軸是一次 full-split evaluation 的美元成本，縱軸是 Qwen3.6-27B $p^1$；左上較好代表較高分與較低成本。[原始 Figure 2](https://arxiv.org/html/2609.04094v1#S4.F2) · [原始圖片端點](https://arxiv.org/html/2609.04094v1/pareto_cost.svg)。原始 arXiv HTML 標示 CC BY 4.0；本文保留 attribution，直接使用轉存的 SVG。*

成本圖值得和 Table 3 一起看。AppWorld TN 上 DRACO 達 85.3 TGC、成本 8.27 美元，base 是 69.4、10.77 美元；TC 上 DRACO 是 61.5、38.03 美元，base 是 49.7、43.56 美元。每個 rubric setting 的 episode turns 也下降；DRACO TN 由 18.7 到 14.7，TC 由 22.9 到 20.7。可是 tau-bench 的 turns 反而略升，且 gain 更貴：這比較像 held-out domain 中少一點 give-up、多完成一些事情，而不是單純「更短所以更便宜」。

### Ablation：兩個零件要同時成立

Table 2 與 Section 4.3 的四-way ablation 是機制 evidence。Qwen3.6 的 AppWorld TN：在 per-trajectory rubric 上加入 step credit，TGC +3.2、SGC +5.7；相對固定 rubric，兩個元件合在一起是 +4.2 TGC、+10.7 SGC，到了 $p^3$ 則是 +8.1/+14.3。單獨加 dynamic 或單獨加 credit 的收益都小得多；在 test-challenge，固定 rubric 上的 step credit 甚至在 $p^3$ 造成 -3.7 TGC，而 dynamic rubric 上則 +1.4。

這組消融實驗固定了基礎模型、超參數和訓練方式。從結果來看，評分準則越能反映當次執行的具體情況，逐步分配回饋就越有幫助。其他任務是否也需要動態準則，仍要另做實驗。

### Figure 4：為什麼動態準則的通過率一直在變？

![DRACO Figure 4：static 與 dynamic rubric 的 pass rate 隨 training steps 變化](/paperReading/44-draco-dynamic-rubrics/paper/figure-4-rubric-passrate.svg)

*Figure 4，論文 Section 4.4 的 training-signal analysis：static rubric 的 aggregate pass rate 約在 25 steps 到 mid-90% 後飽和；dynamic settings 留在較低但持續變動的區域。虛線是把 DRACO rollout 用未參與訓練的 static rubric 重評。[原始 Figure 4](https://arxiv.org/html/2609.04094v1#S4.F4) · [原始圖片端點](https://arxiv.org/html/2609.04094v1/rubric_passrate.svg)。原始 arXiv HTML 標示 CC BY 4.0；本文保留 attribution，直接使用轉存的 SVG。*

static rubric 很快接近 ceiling，表示它不再提供有區分力的 learning signal；dynamic criteria 會依 policy 的 evolving failures 重新出題。DRACO 用 static held-out rubric 重評自己的 rollout 可回到 91.3%，接近 static runs 的曲線，支持「dynamic criteria 包含了 static criteria 的可用部分」這個作者解讀。可是這不代表 dynamic rubric 的 pass rate 越低越好：它只代表 generator 與 discriminative dropout 還在找到 policy 尚未穩定的檢查點。

Figure 3 的 termination analysis 補充了 failure mode：訓練初期 length、turn、server error 或沒有 action 等 non-normal termination 會很多；dynamic settings 最後大多能 submit answer，且 credit 讓這些模式更早消退。這支持「credit 改變了 rollout completion 行為」的解釋，但 figure caption 也提醒 termination mode 與 task correctness 是分開的，不能把正常結束直接當成功。

## Figure 10 與模型自評：成本降低了，評分還可靠嗎？

![DRACO Figure 10：static rubric 的 per-criterion pass rate 與 step credit 的差異](/paperReading/44-draco-dynamic-rubrics/paper/figure-10-per-rubric-credit.svg)

*Figure 10，論文 Appendix A 的 per-rubric analysis：把 Figure 4 的 aggregate static pass rate 拆成單條 criteria，顯示多數 criteria 很早接近 ceiling，`Protects secret values` 等 initially-hard criteria 仍能看出 step credit 的差異。[原始 Figure 10](https://arxiv.org/html/2609.04094v1#A1.F10) · [原始圖片端點](https://arxiv.org/html/2609.04094v1/per_rubric_credit.svg)。原始 arXiv HTML 標示 CC BY 4.0；本文保留 attribution，直接使用轉存的 SVG。*

Judge 是 DRACO 最大的訓練成本，所以作者以 policy model 自己當 judge，並在每條 trajectory 重複 scoring 三次、三次都 pass 才算 pass。100 steps 的 judge cost 由 \$1607 降到 \$316，約 5.1×；AppWorld TN 的 self-judge TGC/SGC 是 81.1/62.7，甚至高於 outcome-aware reference 80.0/59.3，tau-bench SR 21.1。

附錄 B 比較了 60,689 次評分。模型自評和 GPT-5.4 有 89.4% 的判定一致，高於一律判定通過的 72.0%。但自評明顯較寬鬆。GPT-5.4 判定失敗的項目中，自評有 30.4% 判為通過。反過來，GPT-5.4 判定通過的項目中，自評只有 1.3% 判為失敗。模型自行產生的準則較少，合併時留下的項目卻較多，能區分表現的準則比例也從 46.5% 降到 31.3%。因此，改用自評雖可降低成本，仍要檢查哪些錯誤更容易被放過。

## 證據地圖

- **論文直接支持**：公式 3–7 說明如何產生評分準則、計算總分與分配權重。表 2 比較不同訓練方法在 AppWorld 和 tau-bench 的成績。附錄 E 說明分配前後總量和正負方向不變，以及如何校正步驟長度。
- **作者的解釋**：評分準則隨模型能力調整，讓每一步收到的回饋更有針對性。作者認為這兩項做法相互配合，帶來了 AppWorld 上的進步。模型自行評分也能節省成本。
- **尚未驗證**：評分準則是否涵蓋任務要求？模型與人類評審是否一致？引用的步驟是否真的影響成敗？刪除缺乏區別力的項目後，訓練結果會不會更不穩定？換到其他領域或真實環境後是否仍然有效？
- **Bloss0m 工程判斷**：如果可以重播紀錄、追查評分模型的版本，也有具體的評分準則，就能測試逐步分配回饋有沒有幫助。最後仍要獨立驗證任務結果，並請人抽查評分是否合理。

## Artifact 與可重現性

2026-09-09 的審閱紀錄記載 `IBM/draco` 的 commit 為 `cfafd0f81f2c49aa36a4b25a2a7b6ac6e119f47b`，並有 training、evaluation 目錄與 Apache-2.0 授權檔。**2026-11-16 複查**：公開 repository 與 LICENSE 端點均回傳 404，論文仍指向相同 repository，未確認可用的新位置。這不能證明已刪除，但目前無法重新確認程式可用性、repository 狀態與授權內容。

先前紀錄也指出 model weights、AppWorld data、相容的 judge endpoint、GPU/container 與 tau-bench 環境是外部依賴。這些歷史資訊不代表現在能取得完整可執行套件；目前 artifact 狀態應列為 **公開來源無法取得，精確重現需等待程式與依賴可用**。

若來源恢復可用，應先確認 commit 與授權，再還原環境及 evaluation runbooks，保存 rubric JSON、criterion verdict、引用步驟、reward、checkpoint、seed、model/prompt version 與輸出。部分 pipeline smoke test 不應宣稱重現了論文分數。

## Bloss0m 工程判斷：什麼時候適合用？

**值得測試的情境：**

- 任務是十幾步以上的工具互動，只有稀疏或不可程式化的 outcome signal，且團隊能寫出可觀察、可版本化的 process criteria。
- 你想區分「policy 不會做」與「reward 太粗」：先以 static/dynamic、with/without credit 做四格 ablation，而不是直接相信單一 DRACO run。
- 你能保留 raw trajectory、judge prompt、rubric set、citation 與 policy checkpoint，並用獨立 evaluation verifier 只在測試時驗證結果。

**不要直接套用的情境：**

- 任務有可靠 unit test 時，不要因為 DRACO 的 outcome-blind 設定而丟掉 verifier；應把 verifier 當主訊號，rubric 當 process diagnostic 或輔助 reward。
- 涉及付款、權限、個資或不可逆操作時，如果缺少人工審核、操作限制和復原機制，就不能讓可能反覆犯同一種錯的模型成為唯一的評分依據。
- criteria 會重疊、step boundary 不穩、tool result 不能對齊 rollout，或你的 action 不是 judge 能引用的可定位事件時，$Q_j$ 的表面精度會掩蓋 attribution noise。
- 你沒有足夠 judge budget、版本治理或外部模型 access；self-judge 可以便宜，但論文自己的結果顯示它偏 lenient，不能只用 agreement percentage 宣稱等價。

決定是否採用前，先確認三件事。能否獨立查驗任務結果？每個判定能否對應到具體步驟？能否檢查評分和引用是否正確，並量測成本與資料分布改變後的影響？有一項做不到，我會先把 DRACO 留在實驗環境。

## 三個重點

1. **方法**：DRACO 用動態準則評估每次操作，再依據評分模型引用的步驟重新分配 $A_i$。分配時會校正步驟長度，保留原來的正負方向。
2. **證據**：在 AppWorld 上，同時使用動態準則和逐步分配回饋，效果通常比只用其中一項好。圖 4 和圖 10 也顯示，訓練進行一段時間後，許多固定準則就很難再區分表現。
3. **限制**：數學公式能保證分配前後總量不變，卻無法保證評分模型找對了出錯的步驟。實際採用時要保留評分依據和版本、校準評分模型，並獨立查驗結果與高風險操作。

## Primary sources

- [DRACO: Fine-Grained Credit Assignment with Dynamic Rubrics for Long-Horizon Agent Training（arXiv HTML，v1）](https://arxiv.org/html/2609.04094v1)
- [DRACO paper abstract and metadata（arXiv）](https://arxiv.org/abs/2609.04094)
- `IBM/draco`（論文指定的 repository 識別；2026-11-16 未能取得公開程式與授權來源）。
