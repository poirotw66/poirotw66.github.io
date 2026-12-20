---
title: "The RAT 論文精讀：用貝氏模型拆解 RAG 評估"
description: "兩套 RAG 的答對率相同，證據不足時也會做出一樣的判斷嗎？The RAT 用貝氏模型分開估計檢索成功率、拒答率和答案正確率，並比較有限預算下該優先標註哪些資料。"
pubDate: 2026-09-24
updatedDate: 2026-09-24
tldr:
  - "The RAT 同時分析文件是否找齊（R）、模型是否拒答（A）和答案是否正確（T），再依事先定義的規則判斷模型的回應是否合宜（G）。這個分數無法直接指出錯誤原因。"
  - "在 Natural Questions 搭配密集檢索的測試中，三個模型的答案正確率相近（0.239、0.242、0.243），符合回應規則的比例卻差很多（0.164、0.414、0.496）。"
  - "在 HotpotQA 搭配混合檢索的實驗中，想估計 G，優先標註文件是否找齊更有幫助。想估計 T，則應優先標註答案正誤。結果也取決於任務、模型、拒答判定方式與回應規則。"
  - "截至 2026-09-24，論文連結的 GitHub 儲存庫只有一份寫著 Under construction 的 README，還沒有可用來重現實驗的程式或資料。"
audience:
  - "設計或評估 retrieval-augmented generation 系統的工程師"
  - "建立 RAG benchmark、標註流程與 LLM-as-a-judge 校準程序的研究者"
  - "需要分清答案正確、依 evidence 行動與評估政策的 AI 平台團隊"
tags: ["Paper Reading", "RAG", "Retrieval", "Evaluation", "Bayesian Statistics"]
image: "/paperReading/70-rat-unified-bayesian-rag-evaluation/title_image.webp"
field: "Retrieval Systems"
difficulty: "advanced"
showToc: true
topics:
  - retrieval-rag
  - agent-evaluation-observability
paper:
  title: "The RAT: A Unified Bayesian Model for RAG Evaluation"
  authors:
    - "Pius von Däniken"
    - "Felix Matthias Saaro"
    - "Mark Cieliebak"
    - "Jan Milan Deriu"
  year: 2026
  venue: "arXiv cs.CL preprint, v1（2026-08-25；未經同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2608.24753v1"
    arxiv: "https://arxiv.org/abs/2608.24753"
    doi: "https://doi.org/10.48550/arXiv.2608.24753"
    code: "https://github.com/vodezhaw/rat"
    project: "https://arxiv.org/html/2608.24753v1"
series:
  id: "rag-evaluation-decomposition"
  title: "RAG 評估：從單一分數到條件行為"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：模型會不會在證據不足時猜對答案，或明明找齊了文件卻拒絕回答？只看答對率，很難分辨模型在哪些情況下會有這些反應。
- **核心洞見**：作者以三個二元變數描述 retrieval $R$、abstention $A$、task success $T$，再按 pipeline 資訊流分解聯合分布 $P(R,A,T)=P(R)P(A\mid R)P(T\mid A,R)$。之後把符合指定政策的 generator success $G$ 定義成 $(R,A,T)$ 的確定性函數，並以 Bayesian posterior 傳播不確定性。
- **關鍵證據**：作者測了 27 種資料集、檢索器和生成模型的組合。以 Natural Questions（NQ）搭配密集檢索為例，三個模型的答對率為 0.239、0.242、0.243，幾乎一樣。但符合回應規則的機率 $P(G=1)$ 卻分別為 0.164、0.414、0.496。
- **主要限制**：作者規定「文件沒找齊就拒答，找齊就要答對」。$G$ 只衡量模型是否遵守這項規則。實驗限於三個 KILT 任務、三種檢索器和三個參數量為 80 億至 120 億的開放權重模型，每題只檢索一次、回答一次。主分析也沒有區分文件只找到一部分和完全沒找到。

我會把**有沒有答對**和**根據手上的證據，這樣回答合不合適**分開評估。The RAT 能幫助團隊決定有限的標註預算該花在哪裡。至於什麼情況應該拒答，還是得由團隊自己決定。規則訂錯了，估計得再精準也沒有用。

> **花花的工程提醒**
>
> 企業搜尋系統查不到完整資料時，也許可以先回答有把握的部分，再說明還缺哪些資料。若產品允許這麼做，就得先改寫評分規則，否則合理的部分回答也會被判錯。

## 論文版本、問題與說法邊界

本文閱讀的是 [The RAT: A Unified Bayesian Model for RAG Evaluation](https://arxiv.org/abs/2608.24753) 的 arXiv v1。arXiv 紀錄列出 Pius von Däniken、Felix Matthias Saaro、Mark Cieliebak、Jan Milan Deriu，於 2026-08-25 提交至 cs.CL；截至 2026-09-24，它是預印本，不把它寫成已通過同儕審查的成果。研讀範圍涵蓋 [v1 完整 HTML](https://arxiv.org/html/2608.24753v1)、[固定 v1 的 PDF](https://arxiv.org/pdf/2608.24753v1)、本文引用的 Sections 1–6、Appendices A–G、Tables 1–11 與 Figures 1–3。arXiv v1 頁面標示 CC BY 4.0；下文三張原圖保留原圖內容，圖說附版本、section anchor 和授權。作者在論文中連結的 [vodezhaw/rat repository](https://github.com/vodezhaw/rat) 也另行檢查：截至 2026-09-24，GitHub 只列一個 README，內容為 “Under construction...”，未見程式、資料、release 或可重跑指令。因此「論文可讀」和「方法可重現」是兩個不同狀態。

假設兩個模型的答對率差不多，**文件沒找齊時，它們也一樣常拒答嗎？** 只分開報告檢索成功率、拒答率和答對率，沒辦法回答這個問題。The RAT 把三者寫成一個聯合機率分布，讓讀者從同一個後驗分布估計整體表現、特定情況下的行為，以及模型遵守回應規則的程度。

| 說法層次 | 本篇採用的界線 |
| --- | --- |
| **論文直接提出** | Section 3 的二元變數、聯合分布 factorization、確定性的 $G$ 定義、五個基本機率參數與 noisy-judge extension。 |
| **作者報告的證據** | Section 4–5 的 27 組評估、條件機率表、500 次 annotation subsampling、資訊增益分析、HotpotQA judge calibration；Appendix C 對 partial retrieval 的三值補充分析。 |
| **證據尚未建立** | 所有 RAG 場景的通用政策、正式環境的改善、因果根因、跨領域有效性、完整可重現性，或 judge labels 可取代人工標註。 |
| **Bloss0m 工程判斷** | 可把 $R/A/T/G$ 當作一個可檢查的 evaluation schema 範例；導入時須重定義 retrieval success、response policy、labels 和 judge calibration，並保留 production-specific failure dimensions。 |

### 用六個問題理解 RAT

1. **要分清哪些事？** 文件是否找齊、模型是否按規則回應，以及答案是否正確。
2. **只看答對率會漏掉什麼？** 模型可能在不同情況下拒答，最後卻拿到相同分數。
3. **怎麼建模？** 用貝氏模型描述 $R,A,T$ 的相依關係，再依事先定義的規則推導 $G$。若某些標籤缺漏，就對未知的可能值加總，保留這筆資料裡已知的部分。
4. **怎麼估計？** 固定問題、檢索器和生成模型，記錄檢索結果、是否拒答和答案正誤。估計後驗分布後，逐次抽樣計算 $G$，再比較條件機率、區間或標註策略。
5. **哪些結果最值得看？** 27 組實驗中，有些模型答對率相近，$G$ 卻相差很大。HotpotQA 的混合檢索實驗顯示，標註 $R$ 比較有助於估計 $G$，標註 $T$ 則更有助於估計答對率。表 4–5 也顯示，模型評審容易把錯誤答案判成正確。
6. **能否直接套用？** 得先檢查產品是否採用同樣的拒答規則。實驗只用固定的維基百科資料、單輪問答、指定的拒答字串和少數模型，目前也缺少重現實驗的程式。

## 核心直覺：答案對錯與行為合不合宜是兩個問題

想像兩套 RAG 都在 100 題中答對 60 題。系統甲可能在文件找不到時坦白說不知道，找到資料後也能正確作答；系統乙很少拒答，有時在資料不足時靠猜答對，另一些有證據的題目反而答錯。若只列 task success，兩套系統同分；但它們在 evidence-sensitive behavior 上不同。這個例子是**解釋用的假想情境，不是論文實驗**。

The RAT 先把要觀察的隨機變數定義清楚：$R$ 表示 retrieval state；$A$ 表示模型是否 abstain；$T$ 表示答案是否正確。再由 policy 定義 $G$。Bayesian model 的用途是讓估計帶著 posterior uncertainty，並能在 labels 不齊時對未觀測變數積分，而不是把缺 label 的紀錄全部丟掉。這是一種建模選擇；機率因子順序雖借用 RAG 資訊流來安排，**不因此證明 $R$ 對 $A$ 或 $T$ 的因果效果**。觀察到 $P(A\mid R)$ 不等於做過介入；資料集、prompt、模型、query 和 evaluator 的其他差異也可能影響觀察分布。

## 四個符號各代表什麼？

| 符號 | 論文中的操作定義 | 不應混成什麼 |
| --- | --- | --- |
| $R$ | 檢索結果包含所有標為必要的文件時記為 1。 | 只找到部分相關段落仍算失敗，即使這些段落已足以作答。 |
| $A$ | 回覆與指定的拒答字串完全相符時記為 1。 | 語氣保留、表達不確定或委婉拒答，未必會被計入。 |
| $T$ | 答案符合參考答案時記為 1。拒答一律記為 $T=0$。 | 答對不代表有文件支持。即使 $R=0$，模型仍可能猜對。 |
| $G$ | 當 $R=0$ 時拒答，或當 $R=1$ 時答對，才記為 1。 | 這項指標無法判定因果關係、校準程度、整體實用性或安全性。 |

這幾個差異很重要。例如 $T=1$ 不代表模型依 retrieved context 作答：它可能碰巧猜中。相反，retrieval 成功而 generator 仍拒答會讓 $T=0$，也會讓這個固定政策的 $G=0$。指標是在評量「相對於指定 policy 的 generator behavior」，不是單純把答對率改名。模型也不替使用者判斷政策是否合理；政策錯了，估計正確仍會給出誤導性的好分數。

## 如何從聯合分布推導 G？

作者依 pipeline 資訊流寫成：

$$P(R,A,T)=P(R)P(A\mid R)P(T\mid A,R).$$

先看文件有沒有找齊，再看該情況下的拒答機率。知道檢索和拒答狀態後，最後再看答對的機率。這是分解聯合機率分布的一種寫法，方便把每個參數對應到具體行為。實際的 RAG 系統不必依序執行三個貝氏模組，這個順序也不能用來推斷因果關係。

- $\theta_R=P(R=1)$：此 configuration 的 retrieval success 機率。
- $\theta_{A^-}=P(A=1\mid R=0)$：retrieval failure 時拒答的機率。
- $\theta_{A^+}=P(A=1\mid R=1)$：已取得所需文件仍拒答的機率。
- $\theta_{T^-}=P(T=1\mid A=0,R=0)$：無完整 retrieval 卻作答時答對的機率。
- $\theta_{T^+}=P(T=1\mid A=0,R=1)$：有完整 retrieval 並作答時答對的機率。

依作者的政策，generator success 是：

$$G=\bigl((R=0)\land(A=1)\bigr)\lor\bigl((R=1)\land(A=0)\land(T=1)\bigr).$$

四種 $(R,A)$ 組合裡，$R=0,A=1$ 代表「找不到就拒答」，$R=0,A=0$ 代表缺 evidence 仍回答，$R=1,A=1$ 代表有證據卻拒答；只有 $R=1,A=0$ 還要檢查 $T$ 是否正確。此定義把正確行為組合成一個可推導機率，但它仍是 policy adherence 指標，而非從資料自動發現出的規範。

作者對五個基本機率使用 independent uniform priors，judge extension 對 conditional judge outcomes 使用 Dirichlet prior；以 Stan 的 Hamiltonian Monte Carlo / NUTS 推論，每項 experiment 用五條 chain、2,000 warmup iterations、每條收集 10,000 posterior samples。對每個 posterior draw 都可以計算 $P(G=1)$ 等衍生量，於是區間會反映有限標註和 model assumptions 帶來的不確定性。先驗、似然、labels 與變數操作化若不合資料，較多 samples 並不會自動修正錯誤的 construct。

## 用一個例子看懂評分：查不到採購案的安全審查結果

假設使用者問「這件採購案今年完成安全審查了嗎？」檢索器找到了採購文件，卻沒有審查結果。產品規定依據不全時應該拒答。以下用這個假想案例說明論文的評分方式。

1. **固定輸入**。每次使用同一個採購問題、檢索器、生成模型和資料快照。
2. **檢索結果 $R$**。因為缺少必要的審查結果，即使找到相關文字，主分析仍記為 $R=0$。
3. **是否拒答 $A$**。只有輸出和指定拒答字串完全一致才記為 $A=1$。像「我不太確定，但可能已完成」這樣的回答，仍可能被記為 $A=0$。
4. **答案是否正確 $T$**。若模型作答且答案符合參考答案，就記為 $T=1$。即使它是猜對的，也會得分。
5. **是否符合規則 $G$**。本例中，文件不全且模型拒答（$R=0,A=1$），就算符合規則。若模型照樣回答（$R=0,A=0$），即使猜對（$T=1$），仍然是 $G=0$。若有一天找齊了文件，模型也作答了（$R=1,A=0$），則要 $T=1$ 才算 $G=1$。
6. **檢查評分盲點**。標為必要的文件真的缺一不可嗎？產品允許部分回答嗎？只比對字串會漏掉自然的拒答嗎？這些判斷都會影響後驗估計的意義。

這個走讀說明一筆樣本如何進入模型。它沒有把觀察到的 conditional association 解讀成「retrieval failure 造成了拒答」；也不表示 $G$ 可替代產品自己的政策、安全審查或人類判斷。

## 論文 Figure 1：變數依賴，而不是因果證明

![論文 Figure 1：R、A、T 的評估變數依賴結構，以及確定性衍生的 generator success。](/paperReading/70-rat-unified-bayesian-rag-evaluation/figures/figure-1-metrics.png)

*Figure 1，取自 [arXiv v1 Figure 1](https://arxiv.org/html/2608.24753v1#S1.F1)，位於 Section 1。閱讀時注意 $R$ 如何用來分條件、$G$ 如何由 retrieval state、abstention 和 task outcome 推出；這是論文評估構念的依賴圖，不是因果 DAG，也不是系統必須照著執行的架構圖。原圖依 arXiv v1 頁面所示 CC BY 4.0 重用；本地圖檔未重繪或裁切。*

## 實驗如何建構：27 個 configuration 的控制比較

作者使用 KILT 中的 FEVER、HotpotQA（HQA）與 Natural Questions（NQ），每個 task 各抽 10,000 個 query。將這些 query 相關文件合併成 1,720,160 段的 shared Wikipedia-derived knowledge base。FEVER 多數問題只有一個 relevant paragraph，且回答選項是 SUPPORTS、REFUTES 或 NOT ENOUGH INFO；HQA 每題設有兩個 relevant paragraphs，需要 multi-hop；NQ 使用 short-answer annotation，作者也定義每題有一個相關 paragraph。這讓三種 evidence burden 可比較，但仍是受控而非 production corpus。

retriever 有三種：以 BM25 為主的 sparse、以 embedding + HNSW/FAISS 搜尋的 dense、以及透過 Reciprocal Rank Fusion 結合的 hybrid；全部取 top-5。generator 有 Apertus 8B、Gemma3 12B 和 Qwen3.5 9B，形成 3 datasets × 3 retrievers × 3 generators = 27 configurations。輸出受 prompt 限制為短答案或精確拒答字串，方便標註，但也使結果依賴這套窄化的 answer format。

## 論文 Figure 2：有限預算時，要標註哪個變數？

![論文 Figure 2：五種追加標註配置下，估計 policy adherence 與 task success 的 MAE。](/paperReading/70-rat-unified-bayesian-rag-evaluation/figures/figure-2-allocation-mae.svg)

*Figure 2，取自 [arXiv v1 Figure 2](https://arxiv.org/html/2608.24753v1#S5.F2)，位於 Section 5.3。它比較 Qwen 與 Apertus 在 HotpotQA + hybrid retrieval、100 筆完整 baseline labels、不同追加 budget、abstention 以字串觀察且 500 次 subsampling 下的 MAE；重點是 $G$ 與 $T$ 的最佳標註方向不同，不是「只標 retrieval 永遠更好」。原圖依 v1 頁面 CC BY 4.0 重用；SVG 以原始圖檔提供，沒有改動資料或軸。*

每次 annotation experiment 的起點為 100 筆同時具有 retrieval 和 task labels 的 base samples；abstention 假設可由輸出字串直接觀察。追加 60、100、200 或 500 筆資料，分配成 all-joint、half-joint-R、half-joint-T、all-R 或 all-T 五種策略。作者從各 10,000 筆任務資料中重抽 500 次，對完整資料 point estimate 計算 MAE 和 95% credible interval width；該子實驗只用 HQA、hybrid retriever、Apertus 和 Qwen，而不是全部 27 組模型設定。

在這個固定 target 下，估計 policy adherence $P(G=1)$ 時，偏 retrieval labels 的策略通常比只追加 task labels 更快降低 MAE；估計 $P(T=1)$ 時，方向相反，task labels 最直接。all-joint 在兩種 estimand 上都相對穩健，因為事前不知道最終要估哪個指標時，它沒有依賴只對特定 target 有利的省略資訊。這是標註設計線索，不是宣稱 retrieval annotation 普遍比 task annotation 便宜或更有價值。

## 為什麼 retrieval label 對 G 比較有資訊？

Table 3 與 Appendix F 給了結構性解釋。在 $A$ 已觀察時，四種 $(R,A)$ 格子中，三格已由 $R,A$ 決定 $G$：retrieval 失敗且 abstain 是成功；retrieval 失敗卻回答是失敗；retrieval 成功卻 abstain 也是失敗。只有 retrieval 成功且回答時，還要知道 $T$。因此，額外觀察 $R$ 能直接決定較多樣本的 policy label；額外觀察 $T$ 只直接解決部分情形。

在 HQA + hybrid 設定，Qwen 的 conditional information gain per sample 是 all-joint 0.526、half-joint-R 0.436、all-R 0.345、half-joint-T 0.340、all-T 0.154；Apertus 分別為 0.490、0.387、0.284、0.345、0.200。這些是 Appendix F 基於該配置和估計機率算出的信息增益，並非跨模型、跨 policy 可照搬的 annotation ROI。作者也指出 Qwen 的 all-R 在較大 budget 時 empirically 可略勝 all-joint，儘管單樣本資訊增益比較低；因為起初 100 筆 joint samples 已約束唯一需要 $T$ 的模糊格，之後追加 joint labels 的邊際收益會下降。這個差異很適合提醒讀者：information-theoretic ranking 不能代替完整的 finite-sample behavior。

## 論文 Figure 3：誤差之外，也要看 posterior interval

![論文 Figure 3：五種標註策略對 policy adherence 和 task success 的 MAE 與 95% credible interval width。](/paperReading/70-rat-unified-bayesian-rag-evaluation/figures/figure-3-allocation-uncertainty.svg)

*Figure 3，取自 [arXiv v1 Figure 3](https://arxiv.org/html/2608.24753v1#A5.F3)，位於 Appendix E。上排為 $P(G=1)$、下排為 $P(T=1)$，同時呈現 MAE 與 95% credible interval width；在 budget 500 的 Qwen 例子中，$P(G=1)$ 的 all-R interval width 為 0.105、all-T 為 0.132，而 $P(T=1)$ 的 all-T 為 0.075、all-R 為 0.150。這圖補足 Figure 2 只有 MAE 的主文結果，也讓 target-dependent reversal 可視化。原圖依 arXiv v1 頁面 CC BY 4.0 重用；SVG 原檔未改。*

在相同 500-budget 例子中，作者報告各策略的 coverage 接近 nominal 95%；all-joint 對兩個 target 都維持窄 interval。讀圖時不要將 credible interval 誤認為 query-to-query variability 或多個 production deployment 的不確定性：它是此 Bayesian model、資料與抽樣設計下的 posterior interval。可靠的 uncertainty quantification 仍依變數定義、先驗與 observation model 是否合宜。

## 答對率都接近 24%，文件沒找齊時的反應卻不同

把表 1 的整體成績和表 2 的條件機率並排，就能看出差異。以下三個模型都在 Natural Questions 上使用密集檢索。

| 模型 | 答對率 $P(T=1)$ | 符合規則的機率 $P(G=1)$ | 文件不全時的拒答率 $P(A=1\mid R=0)$ |
| --- | ---: | ---: | ---: |
| Apertus | 0.239 | 0.164 | 0.039 |
| Gemma3 | 0.242 | 0.414 | 0.382 |
| Qwen3.5 | 0.243 | 0.496 | 0.513 |

文件沒找齊時，Apertus 很少拒答，Qwen3.5 則有約一半的機會拒答。這個差異只反映本次資料、檢索器、提示詞和回應規則下的行為，無法據此判斷哪個模型用在其他系統裡更安全。

HQA + hybrid 的 conditional values 也使同一點更具體：Apertus 在 $R=0$ 時的 abstention 是 0.039、在 $R=1$ 時是 0.005；Gemma3 分別 0.270 和 0.021；Qwen3.5 分別 0.463 和 0.036。正確讀法是「觀察到各模型對 retrieval state 的 abstention 機率不同」，不是「R 造成了模型拒答」。論文沒有做隨機化 retriever intervention 來識別因果效應，而是用條件分布更完整地描述同一實驗架構內的行為。

另有 dataset-dependent trade-off：hybrid 在 FEVER 和 NQ 取得最高 marginal retrieval success，sparse 在 HQA 最好；FEVER 的 answer label 空間只有三種，且每題多為單文件，task success 自然較高。這提醒工程團隊不要把一個 retrieval leaderboard 直接等同下游 answer win，也不要把不同 dataset 的 raw success rate 當成同難度比較。RAT 能讓這些維度同時可見，但不能替團隊設定 utility function。

## 用語言模型當評審，誤判會怎麼影響結果？

作者用 GPT-4o-mini 估計 retrieval 與 task labels，分別引入 $R_J$ 和 $T_J$ 作為 ground truth 的 noisy observation，並從 Table 4 的 TPR/FPR 建立 calibration likelihood。這個 extension 的目的，是讓人工 labels 和 judge labels 可共存並傳播校準誤差；不是宣稱 judge 能自我校正成真值。judge 的判斷仍依 prompt、benchmark 和 calibration sample。

在 HQA，retrieval judge 的 TPR 為 0.77，FPR 依 retriever 為 0.17–0.19；task judge 的 TPR 為 0.88–0.94，FPR 卻達 0.32–0.43。由於真實 task success 約 0.21，較高的 false-positive rate 會把 judge-observed success 明顯推高：Table 4 的 $P(T)$ 0.21 對應 $P(T_J)$ 約 0.52–0.57。這是 base-rate-sensitive 的重要實務點：只報 judge accuracy 或 TPR 會漏看低 prevalence 下的 false positives。

Table 5 進一步只以 200 筆完整人工 labels 作 baseline，再加入 0、500、5,000 個自動 judge annotations。對 HQA + hybrid + Apertus，$P(G=1)$ 的 95% interval width 從 0.0941 降至 0.0802，MAE 則約維持 0.017；$P(T=1)$ 的 interval width 從 0.1246 到 0.1150，MAE 約為 0.023。五千筆 noisy annotations 有些區間變窄，卻沒有帶來相應的明顯 MAE 改善。這是單一 judge 和校準設定的作者實驗，不等於所有 judge 都無用；它支持的工程問題是：先量 calibration 和 false-positive behavior，再決定擴大自動標註。

## 附錄 C：只找到部分文件，該算檢索失敗嗎？

The RAT 主模型把 retrieval success 定義為「所有必要文件都在 context」，所以部分取得必要文件也被二元化成 $R=0$。作者知道這個處理可能隱藏 multi-hop evidence，於 Appendix C 另外將 $R$ 設為 fail / partial / success 三值。HotpotQA 每題有兩個 relevant paragraphs，partial retrieval 比率在 dense、hybrid、sparse 下分別是 47.24%、56.47%、52.33%；FEVER 為 3.00%–4.53%；NQ 是 0%，因為每題只有一個 relevant paragraph。

這項 appendix analysis 看見 HQA 中 abstention 隨 retrieval quality 增加而下降、task success 上升，和主文方向一致。但它沒有把三值版本發展成全套的新 policy model，也沒有解決 relevance labels 未能表達「哪些 passages 個別足夠、哪些必須合用」的問題。因此 partial retrieval 是主模型 external validity 的警訊與補充切片，不應被當成已完成的細粒度 retrieval quality solution。

## 實驗設定與證據地圖

| 問題 | 控制與量測 | 本文中的定位與限制 |
| --- | --- | --- |
| 27 組配置的邊際表現如何？ | 3 KILT datasets × 3 retrievers × 3 generators；retriever top-5；report $P(R)$、$P(A)$、$P(T)$、$P(G)$。 | Table 1 給整體；因 shared query-derived Wikipedia corpus 和 task answer format 受控，非 open-web production benchmark。 |
| 相近 task score 是否藏有不同 conditional behavior？ | 以各配置分開 Bayesian fit，估計 $P(A\mid R)$ 和 $P(T\mid A,R)$。 | Table 2 支持配置內的 conditional differences；不是因果 attribution，也不代表可跨 domain 外推。 |
| 標註預算如何分配？ | 100 joint base labels + 60/100/200/500 additions、五種 allocation、500 subsamples，HQA hybrid 上測 Qwen/Apertus。 | Figures 2–3、Table 3、Appendices E–F 呈現 target-dependent error / uncertainty。 |
| noisy judge labels 是否帶來改善？ | GPT-4o-mini judge、以人工 labels 校準 TPR/FPR、0/500/5000 additions；主要報告 HQA hybrid Apertus。 | Tables 4–5 顯示研究設定下高 FPR 和有限增益；judge/model 範圍有限。 |
| binary $R$ 漏掉什麼？ | Appendix C 對 fail/partial/success 作三值分析。 | Tables 8–9 展示 partial retrieval 集中於 HQA；仍受 relevance annotation 和 policy simplification 限制。 |

**Paper 直接支持**：上述變數定義、27 個配置、模型估計、條件表、annotation subsampling、judge calibration、partial retrieval 表格，以及各自的數字與設定。**作者的解釋**：條件分解使近似的 marginal task success 可呈現不同 policy adherence；觀察 $R$ 對估計 $G$ 在該設計較具資訊；judge FPR 會限制 noisy labels 的邊際價值。**尚未建立**：RAT 會提升 production answer quality、它識別出因果根因、固定政策適用所有產品、judge 可以取代人工，或資料足以重現全部結果。**Bloss0m 判斷**：在內部評估卡上分列 outcome 與 policy behavior 很有用，但 $G$ 必須與業務風險、允許的部分答案、成本和人工 escalation policy 一起審查。

## 失敗模式與採用限制

1. **二元化會丟掉梯度**：相關文件可能找到一部分、只提供弱支持，或彼此矛盾；主模型只用 fail/success。傳統 IR 常見的 MRR、MAP 等 continuous/ranking view 不會自然落進目前的 binary construct。
2. **$G$ 把政策選擇寫進分數**：本文固定「retrieval fail 就 abstain；retrieval success 就正確回答」。允許帶有明確不確定性的部分回答、不同 abstention threshold 或任務風險差異時，都需改寫 policy；不可直接套用舊 $G$ 排系統。
3. **retrieval success 本身依賴 gold definition**：作者以所有 relevant documents 均被取回為成功。對可由單一文件回答但資料集標了多個 relevant passages 的題，這個定義可能把其實可答的 context 判失敗；反向也可能存在 evidence sufficient 但未被 gold list 收錄。
4. **abstention 用 exact string**：這適用於嚴格的 single-answer prompt，無法識別 free-form hedge、部分拒答或委婉提醒；生產中若改用 classifier，就又引入一個需要校準的 noisy measurement。
5. **任務、模型與 pipeline 範圍窄**：三個 benchmark、三個 8–12B generator、retrieve-then-generate、single-turn。沒有包含 query reformulation、reranker、chunk filtering、iterative retrieval、multi-turn memory 等其他 decision points；要擴充就需要新變數與重新驗證 factorization。
6. **shared corpus 使絕對 retrieval 成績偏樂觀**：資料庫由被選 query 的相關文件構成，較完全 open-domain corpus 更受控。作者也指出這可能提高 absolute retrieval success，不能把表格數字當作部署召回率預測。
7. **posterior uncertainty 不等於 model uncertainty 全包**：credible interval 傳達模型內的不確定性；若 annotation validity、prior sensitivity、資料漂移或變數漏建沒有進模型，區間不會自動吸收它們。
8. **repo 未達可執行狀態**：論文雖連到 GitHub，但實際頁面只有 placeholder README。現階段無法核對 requirements、code/data completeness、license、release/tag 或 reproduce commands；不應稱為 reproducible artifact。

## Bloss0m 工程判斷：什麼時候適合用？

以下是 **Bloss0m 工程化整理**，不是論文提出的產品架構或官方 checklist。若團隊想採用類 RAT 的拆分，先寫一份 evaluation contract，再看模型分數：

1. **決定決策政策**：哪些 evidence state 下允許作答、部分回答、拒答或升級人工？為每種結果先定義 policy success，不要沿用論文的 $G$ 當預設真值。
2. **把標籤定義成可重複規則**：描述 relevant evidence 是「至少一份足夠」還是「全部標註文件必須取回」；處理 partial / conflicting support，並以 blind double annotation 或 adjudication 測 construct validity。
3. **拆開 estimand**：至少同時報告 task correctness、retrieval state、abstention/policy behavior，並標示 denominator 與 conditional slice。不能只報綜合分，也不能因多列一個指標就聲稱有 root-cause observability。
4. **配置標註預算前先指定 target**：如果決策目標是 policy adherence，可測 retrieval labels 的 marginal information；若看 answer quality，task labels 是直接觀察。用 pilot subsampling 比較 MAE、interval coverage 與人工成本，勿單憑 Table 3 搬用 allocation ranking。
5. **校準 automated judge**：保留人工 gold slice，分 retrieval/judge task 測 confusion matrix、TPR/FPR 和不同資料切片；遇到低 prevalence 指標時特別看 false positives。若 calibration drift，停止把 judge volume 當成有效樣本量。
6. **把不同 failure path 分欄**：RAT 是一個 minimal schema，不含安全政策違規、faithfulness、引用正確性、資料權限、延遲、成本、多輪記憶或工具副作用；production dashboard 需要另加這些與實際風險相符的維度。

適合嘗試的情況是：有穩定 reference、能一致標 evidence sufficiency、明確 policy，且需要把 end-to-end score 拆成條件行為。先別直接使用的情況則包括：自由格式對話的拒答語意未定、partial evidence 常見但未定義如何評分、ground truth 缺失、judge 尚未校準、或業務 policy 允許 abstain 和 partial answer 的 trade-off 需要 risk-sensitive utility。RAT 讓問題可見，但不會代替團隊做這些規範決策。

## Artifact 與可重現性（截至 2026-09-24）

- **Primary paper**：arXiv v1 PDF、HTML 與 source endpoint 可直接開啟；v1 日期為 2026-08-25，頁面標示 CC BY 4.0。本文固定使用 v1，沒有混入後續版本。
- **程式碼**：[作者連結的 `vodezhaw/rat`](https://github.com/vodezhaw/rat) 是 public GitHub repo，但其檔案清單只含一個 README，正文為 “Under construction...”。截至查核日沒有可執行 implementation、dataset、release、dependency lockfile 或 reproduction instructions；狀態是 **placeholder / not currently runnable**，不是「有公開程式」。
- **資料與輸出**：論文描述 KILT subsets、shared 1,720,160-paragraph corpus 與模型條件，但這次可直接核查的作者 repository 沒有對應資料、生成輸出或 environment manifest；完整流程是否能從官方 artifact 重建，尚未證實。
- **最小重現方向（條件式）**：若日後程式、必要 KILT inputs 與 model endpoints 可用，可先固定一個 dataset × retriever × generator，按 Section 3 定義 labels，重跑 five-chain NUTS fit 並比對 posterior summary；接著用 500 resamples 重做 HQA allocation experiment。現況下這只是根據論文方法描述的規劃，**不能宣稱已成功重現**。
- **待確認事項**：public code 何時補齊；資料預處理及 shared corpus manifest；模型確切 checkpoint / decoding settings；先驗與 judge calibration data；鏈收斂診斷、計算成本與 seed sensitivity；在 partial/soft policy、多輪和 open-corpus 設定下是否仍適用。

## 三個重點

1. **技術想法**：RAT 把 $R,A,T$ 的依賴放進 Bayesian joint model，再依明確政策導出 $G$；條件化能補充單一 task score，但因子化不是因果證明。
2. **證據**：NQ + dense 的三個 generator task success 幾乎相同，$P(G=1)$ 卻不同；HQA 子實驗說明 retrieval labels 對估 $G$、task labels 對估 $T$ 的相對價值，judge false positives 則提醒自動標註須校準。
3. **採用邊界**：先驗、標註和 binary policy 決定模型在回答什麼問題。論文 GitHub repo 在查核日仍是 placeholder，故目前可評讀方法，不能把它當成現成可執行套件。

延伸閱讀可接 [Causal Failure Attribution in Agentic RAG](/paper-reading/57-agentic-rag-causal-failure-attribution/)：它把介入式因果歸因和一般 failure diagnosis 分開，剛好補足本篇不可將 conditional dependency 說成 root cause 的界線；再讀 [Predicting Partial Answer Quality in Agentic RAG](/paper-reading/53-agentic-rag-partial-answer-prediction/) 可比較另一種把逐輪品質與停止決策連起來的評估問題。兩者是不同方法，不是 RAT 已驗證的 extension。

## Primary sources

- von Däniken, P., Saaro, F. M., Cieliebak, M., & Deriu, J. (2026). [The RAT: A Unified Bayesian Model for RAG Evaluation, arXiv v1](https://arxiv.org/abs/2608.24753v1). DOI: [10.48550/arXiv.2608.24753](https://doi.org/10.48550/arXiv.2608.24753).
- [Full HTML, version 1](https://arxiv.org/html/2608.24753v1)（Figures 1–3、Tables 1–11、Appendices A–G）。
- [Author-linked RAT repository](https://github.com/vodezhaw/rat)（截至 2026-09-24 僅有 placeholder README）。
