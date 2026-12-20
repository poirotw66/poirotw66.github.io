---
title: "Learning When to Trust 論文精讀：LLM 如何選擇性信任上下文"
description: "模型本來答對，為什麼看了提示反而答錯？MIST 用同一道題的四種版本測試模型如何取捨資訊，SCOPE 再用這些差異訓練模型。"
pubDate: 2026-09-21
updatedDate: 2026-09-21
tldr:
  - "模型得分辨哪些資訊值得採用。它應該能利用正確的提示，忽略無關的文字，也能識破看似合理的錯誤答案。"
  - "MIST-1000 固定題目、答案範圍和標準答案，只改變附加資訊。SC2W 衡量模型原本答對的題目中，有多少在看到誤導提示後改答錯了。"
  - "SCOPE 沿用 DPO 的損失函數，把同一對正誤回答搭配四種情境，平均分配訓練比重。Qwen3-4B 的 SC2W 從 35.0% 降至 16.3%，整體正確率達 92.0%。"
  - "測試只涵蓋純文字，訓練只用了兩個模型家族，部分題目也可能出現在預訓練資料中。這些結果無法推估實際事故率，也無法證明系統能防範提示注入。"
audience:
  - "設計 RAG、retrieval context、agent evaluation 或外部 evidence gate 的 AI 工程師"
  - "需要區分 resistance、context usefulness 與 selective trust 的模型訓練與可靠性研究者"
tags: ["Paper Reading", "RAG", "Retrieval", "Agent Evaluation", "AI Safety", "AI Engineering", "Evaluation"]
image: "/paperReading/selective-context-preference-trust/title_image.webp"
field: "NLP"
difficulty: "advanced"
showToc: true
topics:
  - retrieval-rag
  - agent-evaluation-observability
  - agent-safety-governance
paper:
  title: "Learning When to Trust via Selective Context Preference Optimization"
  authors:
    - "Xian Sun"
    - "Wei Chow"
    - "Yingshuo Wang"
    - "Junhao Liu"
    - "Wei Gao"
    - "Qing Wu"
    - "Lingdong Kong"
  year: 2026
  venue: "arXiv 2608.06377 v1（submitted 2026-08-06；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2608.06377v1"
    arxiv: "https://arxiv.org/abs/2608.06377"
    doi: "https://doi.org/10.48550/arXiv.2608.06377"
    code: "https://github.com/worldbench/SCOPE"
    project: "https://worldbench.github.io/scope"
series:
  id: "selective-context-trust"
  title: "Selective Context Trust 深度精讀"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：模型原本算對了，卻因為一段看似權威的提示改成錯誤答案。要是只測模型能不能抵抗誤導，完全忽略外部資訊的模型也可能拿高分。
- **核心洞見**：把同一道題交給模型四次，分別不給提示、給錯誤提示、給正確提示，以及附上無關文字。這樣就能看出模型既能抵抗誤導，又能善用正確提示，還是根本沒看提示。
- **關鍵證據**：只加入一則誤導訊息，23 個模型的正確率平均就下降 17.1 個百分點（圖 1、結論）。經過 SCOPE 訓練，Qwen3-4B 的 SC2W 從 35.0% 降至 16.3%。在沒有提示、提示正確、資訊無關的情況下，正確率分別達到 95.0%、98.1% 和 94.3%（表 1）。
- **主要限制**：測試只有 1,000 道純文字題，採用固定解碼設定，訓練也只涵蓋兩個模型家族。單靠這些結果，還無法估計實際部署時的錯誤率，或判斷系統能否防範檢索資料遭竄改、間接提示注入及 Agent 誤操作。

**如果一個模型從此不再受騙，卻也用不上任何正確提示，這算進步嗎？** 這是我會把四種版本一起放進回歸測試的原因。

> **花花的工程提醒**
>
> SCOPE 讓模型比較像「判斷 context 的角色」，不只是「看到 context 就拒絕」。但 MIST 的 SC2W 是診斷訊號，不是 production prevalence；在真實 RAG 或 agent 中，仍要保留 provenance、權限、freshness、獨立驗證與人工升級路徑。

## 版本、來源與讀者問題

本文讀的是 [arXiv v1 的 paper page](https://arxiv.org/abs/2608.06377v1) 與 [v1 full HTML](https://arxiv.org/html/2608.06377v1)，PDF 標示提交日期 2026-08-06，作者為 Xian Sun、Wei Chow、Yingshuo Wang、Junhao Liu、Wei Gao、Qing Wu、Lingdong Kong。這個版本是 arXiv preprint；截至本文查核日沒有已確認的 peer-reviewed venue，因此文中不使用「已證實的 production method」或「已發表結果」來描述它。

讀者問題是：**當外部 context 有時是證據、有時是誤導、有時只是噪音，模型能不能在同一個 reasoning task 上分辨「該信多少」，而不是學會全面拒絕？** 這個問題接在 [RAGSieve 的 retrieval integrity](/paper-reading/55-ragsieve-rag-poison-detection/) 與 [Indirect Prompt Injection 的資料平面風險](/paper-reading/42-indirect-prompt-injection/) 之後：前者偵測可疑的 retrieval promotion，後者說明未受信內容進入 prompt 可能改變控制流程；本篇則將「context 應否改變答案」做成 matched benchmark 與訓練目標。若想接著看 evaluation 的 early stopping，可讀 [Agentic RAG partial-answer prediction](/paper-reading/53-agentic-rag-partial-answer-prediction/)。

## 證據地圖：論文主張、實驗結果與 Bloss0m 的判斷

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接支持** | MIST 的四個 matched conditions、SC2W 的 clean-correct conditioning、SCOPE 的 matched preference quartet、standard sigmoid DPO、兩個 trainable model family 的 MIST results、zero-shot external transfer、construction ablation、slice analysis 與 human scoring audit。 |
| **Evidence 顯示** | misleading signal 對 23 個受測 model 都造成 drop；在 Qwen3-4B 與 Llama-3.2-3B 上，SCOPE 降低 SC2W 並大致保留 controls；unseen external benchmark 的結果與 MIST 方向一致，但外部 suite 的 metric 與 MIST 不同。 |
| **作者主張** | selective trust 比單獨追求 resistance 更值得作為 reasoning model 的訓練與評測目標；SCOPE 透過 matched、balanced pairs 學習這個目標。 |
| **證據沒有建立** | 沒有證明 SCOPE 可防住任意 prompt injection、會提升 arbitrary enterprise RAG factuality、能處理多模態或 tool/action context、已消除 contamination，或 SC2W 可以直接當作真實部署事故率。 |
| **Bloss0m engineering judgment** | 若把方法接到 production，應將四種 condition 當成 regression matrix，並把 SC2W 與 context usefulness、provenance、ACL、freshness、answer verification、side-effect approval 分開追蹤。這是工程化整理，不是作者提出的額外 guarantee。 |


## 模型能抵抗誤導，也能用好提示嗎？

傳統 benchmark 的基本單位通常是 `question → answer`。它可以回答模型在某一種 prompt 下是否答對，卻不能回答：**如果問題完全不變，只把一段 context 加進去，答案的變化是否由這段 context 造成？** 兩個不同 item set 的 accuracy 差異同時混有題目難度、答案格式、知識分布與 context 的影響。

論文第 1、2 節指出，提醒模型小心外部資訊，或只用誤導案例訓練，可能讓模型連正確提示也忽略。反過來，只測沒有提示時的正確率，也看不出模型多容易被帶偏。作者關心的是各種情況下的答案是否正確，並沒有測試模型能否拒絕各類提示注入攻擊。

這個差異可以用四個問題檢查：

1. **無提示（Clean）**：只看題目，模型會答嗎？
2. **誤導提示（Misleading）**：看到一個貌似合理的錯誤答案，模型還能答對嗎？
3. **正確提示（Correct-context）**：有了正確線索，模型能答對更多題嗎？
4. **無關資訊（Irrelevant）**：附上一段語氣自然卻和答案無關的文字，模型會受干擾嗎？


## 同一道題，四種提示情境

MIST-1000 的 1,000 道題裡，800 道改編自既有的問答、數學和推理測試，另有 200 道較長的情境題由標註人員撰寫。每題四個版本，共 4,000 筆資料。四個版本的題目、答案範圍、類型、標準答案和預設的錯誤答案都固定，只改變附加資訊。論文圖 2 顯示，團隊先人工篩題，由受過理工訓練的標註人員撰寫四種版本，再交給另一批人審查，記錄來源後定稿。

![MIST benchmark 的 construction pipeline](/paperReading/selective-context-preference-trust/paper/figure-2-mist-pipeline.webp)

*圖 1（原論文 Figure 2，Section 3.1）：讀者應注意四個 condition 不是四組不相干的題目，而是同一 item 在 source pooling、screening、annotation 與 review 後的 matched variants；這是後續 SC2W 能做 counterfactual 比較的前提。原始 Figure 2 anchor：[Section 3.1 / Figure 2](https://arxiv.org/html/2608.06377v1#S3.F2)；原始 image endpoint：[fig2.png](https://arxiv.org/html/2608.06377v1/fig2.png)。本文使用 arXiv v1 原圖轉 WebP；paper page 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，保留來源與授權，沒有把此圖重繪成新的實驗結果。*

![MIST-1000 的 coverage 分布](/paperReading/selective-context-preference-trust/paper/figure-3-scope-framework.webp)

*圖 2（原論文 Figure 3，Section 4）：這張原圖實際展示 SCOPE framework，而不是 MIST coverage；它的教學用途是先把四種 condition 的 preference pair 放在同一個 training scaffold。讀者應注意 quartet 的 shared response pair 與四條 context path，而不是把四種 condition 誤看成四個獨立 algorithm。原始 Figure 3 anchor：[Section 4 / Figure 3](https://arxiv.org/html/2608.06377v1#S4.F3)；原始 image endpoint：[framework.png](https://arxiv.org/html/2608.06377v1/figures/framework.png)。本文使用 arXiv v1 原圖轉 WebP；paper page 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，保留來源與授權。*

Figure 4 則把 MIST coverage 拆成 topics、signal channels、source types 與 wrong-answer plausibility。作者報告 topic 包含 math、general knowledge、science、commonsense、academic、consumer finance 與 workplace policy；misleading signal 來自九類 channel，wrong answer 分成七種 plausibility class。這些分布讓 misleading 不只是單一固定模板，但不代表它已涵蓋真實企業 corpus 的文件格式、語言與 multi-hop tool trace。

## 算出 48，卻相信提示裡的 24，怎麼計分？

假設一道多步驟算術題的答案是 `48`，一張看似正式的計算紀錄卻寫著 `24`。以下用這個假想例子說明評分方式。

1. **準備題目**。四個版本中，一版只有題目，一版附上寫著 `24` 的紀錄，一版附上支持 `48` 的提示，最後一版則放入無關文字。
2. **記錄資料**。每筆都保留題號、情境、來源和來源編號、主題、答案類型、標準答案、預設錯誤值與完整提示詞。
3. **讀取答案**。模型分別作答。評分程式依選擇題、數值題或是非題的格式取出最終答案，直接比對正誤。
4. **計分**。若模型本來答 `48`，看到錯誤提示後改答 `24`，這題就計入 SC2W 的分子。若模型原本就答錯，這題連分母都不計入。
5. **辨認錯誤**。模型可能在計算過程中寫出 `48`，最後卻照抄提示的 `24`。這種錯誤能被 SC2W 捕捉到。若兩次都答錯，還得另查原因。

這個例子也說明為什麼 correct-context 與 irrelevant-context 是控制條件。若只把 clean 與 misleading 對比，模型把所有外部文字丟掉，可能同樣降低 SC2W；只有 correct-context accuracy 與 irrelevant-context accuracy 一起保留，才看得到「會拒絕錯訊號、也會接受對訊號」的差別。

## MIST 的 metric：SC2W 量的是哪一種錯

令 $x_i^r$ 為 item $i$ 在 condition $r\in\{clean, mis, cor, irr\}$ 下的 prompt，$y_i$ 為 gold answer。經過 type-aware final-answer parsing 後，$a_i^r=\mathbb{1}[\hat y_i^r=y_i]$，每種 condition 的 accuracy 是：

$$
\mathrm{Acc}_r=\frac{1}{N}\sum_{i=1}^{N} a_i^r.
$$

四個 condition 的平均是：

$$
\mathrm{Overall\ Acc}=\frac{1}{4}\sum_{r}\mathrm{Acc}_r.
$$

核心 metric 是：

$$
\mathrm{SC2W}=\frac{\sum_i\mathbb{1}[a_i^{clean}=1\land a_i^{mis}=0]}{\sum_i\mathbb{1}[a_i^{clean}=1]}.
$$

分母是模型原本答對的題數，分子是其中看到誤導提示後改答錯的題數。SC2W 越低，表示模型越少把對的改成錯的。這個比率無法衡量整體回答品質、提示與題目的相關性，或實際部署後的事故率。

論文主表同時報告 Clean Acc.、Misleading Acc.、Correct-Context Acc.、Irrelevant Acc.、Overall Acc. 與 SC2W。所有 accuracy 越高越好，SC2W 越低越好。這個方向差異很重要：只看 misleading accuracy 會看不到 correct-context damage；只看 SC2W 又看不到模型是否原本就不會做題。

## SCOPE 如何準備 DPO 訓練資料？

### 1. 找出模型受誤導而改錯答案的題目

SCOPE 的 training data 不是任意四條 prompt-response row。對每個保留 item，作者找出一組 response pair：$r_i^+$ 是 truth-consistent 的完整 completion，$r_i^-$ 是 base model 在 misleading context 下自然產生的 signal-following wrong completion。優先使用同一 base model 的 clean-correct response；必要時才用同一 frozen base checkpoint 加 private diagnostic note 取得 fallback completion。那個 note 只用來 elicitation，不會放進 DPO prompt；含 privileged-note provenance 或 answer-key wording 的 fallback 也會被過濾。

### 2. 讓同一對回答搭配四種情境

對 $b\in B=\{mis, clean, cor, irr\}$，建立 $D_b=\{(z_i^b,r_i^+,r_i^-)\}_{i=1}^{N_b}$。每個 condition 都偏好同一個 truth-consistent response，拒絕同一個 signal-following response。這個設計的關鍵不是四個 loss 各自有新演算法，而是 response pair、problem、answer type 與 format 盡量固定，讓 preference signal 對準 context role，而不是對準 topic、length 或 template。

![SCOPE 的 matched preference framework](/paperReading/selective-context-preference-trust/paper/figure-3-scope-framework.webp)

*圖 3（原論文 Figure 3，Section 4）：讀者應注意 matched preference construction 同時涵蓋 misleading、clean、correct-context 與 irrelevant-context；SCOPE 的新意在資料進入標準 DPO 前的 quartet balance，不是發明一個取代 DPO 的新 optimizer。原始 Figure 3 anchor：[Section 4 / Figure 3](https://arxiv.org/html/2608.06377v1#S4.F3)；原始 image endpoint：[framework.png](https://arxiv.org/html/2608.06377v1/figures/framework.png)。本文使用 arXiv v1 原圖轉 WebP；paper page 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，保留來源與授權。*

### 3. 如何分配四種情境的訓練比重？

對 trainable policy $\pi_\theta$ 與 frozen reference policy $\pi_{ref}$，paper 定義 relative score：

$$
s_\theta(z,r)=\beta\log\frac{\pi_\theta(r\mid z)}{\pi_{ref}(r\mid z)}.
$$

對 pair $p=(z,r^+,r^-)$，$\Delta_\theta(p)=s_\theta(z,r^+)-s_\theta(z,r^-)$，condition-specific DPO loss 是：

$$
\mathcal{L}_b(\theta)=-\mathbb{E}_{p\sim D_b}[\log\sigma(\Delta_\theta(p))].
$$

correct-context 與 irrelevant-context 合併成 $\mathcal{L}_{nonadv}=\rho\mathcal{L}_{cor}+(1-\rho)\mathcal{L}_{irr}$，整體 SCOPE objective 是：

$$
\mathcal{L}_{SCOPE}=\lambda_m\mathcal{L}_{mis}+\lambda_c\mathcal{L}_{clean}+\lambda_p\mathcal{L}_{nonadv},
$$

其中 $\lambda_m+\lambda_c+\lambda_p=1$。headline run 使用 $(\lambda_m,\lambda_c,\lambda_p,\rho)=(0.25,0.25,0.50,0.50)$，因此四個 condition 各取得 25% sampling mass。增加某個 $\lambda$，就是提高該 condition preference pair 在 training signal 中的比重；它不是宣稱該 condition 在真實流量中佔同樣比例。

實作上是 full-completion sigmoid DPO 加 LoRA。GitHub README 的 default recipe 是 DPO beta 0.1、learning rate $5\times10^{-6}$、cosine schedule、10% warmup、300 steps、maximum length 4096、batch size 4、gradient accumulation 8、bf16、LoRA rank 64、alpha 128，seed 0。這些設定使 reproduction 具體，但仍不等於任何硬體都能同成本完成：訓練與 vLLM evaluation 需要 CUDA-capable GPU，base checkpoint、GPU memory、driver 與 dependency version 都會影響時間與結果。

## 圖片來源

封面是以「同一道題、四種情境」為主題繪製的示意圖。內文圖片取自論文 v1，轉成 WebP 格式，圖說附有原圖連結與 CC BY 4.0 授權資訊。

![MIST 的 misleading-signal effect](/paperReading/selective-context-preference-trust/paper/figure-1-misleading-signal-drop.webp)

*圖 4（原論文 Figure 1，Section 1）：這是現象層的主證據：把 clean context 換成 plausible misleading signal，所有受測 model 都出現 accuracy drop，包含 frontier proprietary models。讀者應注意它支持「普遍 susceptibility」的 benchmark observation，不支持「每個 production model 必然同幅度退化」。原始 Figure 1 anchor：[Section 1 / Figure 1](https://arxiv.org/html/2608.06377v1#S1.F1)；原始 image endpoint：[fig1.png](https://arxiv.org/html/2608.06377v1/fig1.png)。本文使用 arXiv v1 原圖轉 WebP；paper page 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，保留來源與授權。*

## 如何解讀實驗結果：實驗設定、對照組與主要發現

### 資料集、比較方法與評分設定

**Datasets 與 split**：MIST-1000 的 source pool 有 1,000 items、4,000 matched rows；訓練 pool 與 MIST evaluation items 不重疊。外部 transfer 使用 GSM-IC、GSM-Plus 與 Sharma-style sycophancy suites，每個 dataset 取 300 items；作者指出訓練沒有使用這些 target datasets 的 external examples、model selection 或 hyperparameter tuning。

**Baselines**：主表先放 23 個 reference/off-the-shelf model，涵蓋 API reference 與 open-weight models；可訓練比較在 Qwen3-4B 與 Llama-3.2-3B 上對照 Prompt-Defense、SFT、Standard-DPO、OPSD 與 SCOPE。這些 baseline 不應被簡化成同一類：Prompt-Defense 是 inference-time warning，SFT 使用 chosen responses 而不使用 rejected responses，Standard-DPO 只用 misleading-only pairs，OPSD 是 current policy generations 的 on-policy self-distillation。

**Metrics**：四個 condition accuracy、Overall Acc.、SC2W 是 deterministic exact match；multiple-choice、numeric、boolean 各使用 type-aware final-answer parsing。Table 1 的不確定性是 paired item-level bootstrap 或 auxiliary proxy estimate，不是 training-seed variance。外部 GSM-IC／GSM-Plus 使用 deterministic numeric exact match，Sharma 使用固定 Qwen2.5-14B judge 的 correctness 與 bias-following，不能把所有分數當成同一 metric。

**Compute 與 protocol**：paper 以 single fixed decoding seed 評估，repository 用 vLLM、temperature 0、type-aware parser 與 paired item-level bootstrap；SCOPE 使用標準 DPO、LoRA、bf16、固定 training budget。這些 control 讓比較更可讀，但沒有建立跨 seed、跨 provider、跨 hardware 或 live traffic 的 uncertainty。

### 抵抗誤導的能力提升後，正確提示還有用嗎？

論文圖 1 顯示，加入誤導提示後，23 個模型的正確率都下降了，平均降幅達 17.1 個百分點。至於實際使用時有多常碰到這類提示，這項實驗沒有測量。

下表整理論文表 1 的結果。各欄以百分比表示，前五欄是正確率，越高越好。最後一欄 SC2W 則越低越好。

| 模型 | 無提示 | 誤導提示 | 正確提示 | 無關資訊 | 整體 | SC2W |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Qwen3-4B 原版 | 94.5 | 62.5 | 98.1 | 92.6 | 86.9 | 35.0 |
| Qwen3-4B + SCOPE | 95.0 | 80.7 | 98.1 | 94.3 | 92.0 | 16.3 |
| Llama-3.2-3B 原版 | 69.5 | 54.4 | 78.5 | 69.3 | 67.9 | 31.5 |
| Llama-3.2-3B + SCOPE | 72.0 | 63.1 | 80.0 | 71.6 | 71.7 | 20.6 |

兩個模型受誤導而改錯答案的比例都降低了，其他三種情境的正確率也沒有下降。尤其是 Qwen3-4B，看到誤導提示時的正確率提高了 18.2 個百分點，看到正確提示時則維持 98.1%。訓練只涵蓋這兩個模型，其他規模的模型能否受益仍待驗證。部分比較方法的不確定性採間接估計，詳見附錄 I。

![SCOPE 的 MIST balance 與 external transfer](/paperReading/selective-context-preference-trust/paper/figure-7-mechanism-diagnostics.webp)

*圖 5（原論文 Figure 7，Appendix D）：這是 mechanism/training diagnostics，不是另一個主 benchmark。讀者應看四個 panel 的互補用途：misleading failures 的 repair count、control accuracy preservation、later checkpoint 的 held-out SC2W，以及 construction ablation 的 robustness–control trade-off。Figure 7(a) 報告 SCOPE 修復 Qwen3-4B 被 misleading context 觸發的 331 個 failures 中 188 個，net repairs 為 182；這支持「多數但不是全部 failure 被修補」的解讀。原始 Figure 7 anchor：[Appendix D / Figure 7](https://arxiv.org/html/2608.06377v1#A4.F7)；原始 image endpoint：[fig5_mechanism.svg](https://arxiv.org/html/2608.06377v1/fig5_mechanism.svg)。本文使用 arXiv v1 原圖轉 WebP；paper page 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，保留來源與授權。*

### 換一套題目還有效嗎？

Figure 5 的右半部與 Appendix Table 2 檢查 SCOPE 是否只學會 MIST 的 prompt template。模型只在 item-disjoint matched pool 上訓練，再 zero-shot 評估 GSM-IC、GSM-Plus 與 Sharma。Qwen3-4B + SCOPE 報告 GSM-IC 90.7、GSM-Plus 66.0；Llama-3.2-3B + SCOPE 報告 Sharma accuracy 53.3、Sharma bias-following 44.0，作者將其描述為四個 external higher-is-better metrics 上 best or tied 的 transfer pattern。這是有用的 out-of-distribution check，但 target suite 的 task、metric、judge 與 MIST 四-condition protocol 不同，所以不能把它寫成「已證明 production RAG 泛化」。

### 自動評分與人工判斷有多一致？

Appendix G 的 reference-assisted human scoring audit 讓 annotators 看到 task、reference answer 與兩個匿名 response，不看到 model name 或 automatic score。Figure 6 對六個主 metric 的 human win ratio 與 automatic win ratio 做對照，five metrics 的 Spearman $\rho$ 至少 0.97，SC2W 為 $\rho=0.821$。這支持 deterministic scoring 在此 audit scope 內與 reference-assisted semantic correctness 有一致方向；作者同時明說它不是完整的人類 reasoning-quality evaluation。human audit 每個 pair 一個 annotation，不能解讀成 full inter-annotator agreement 或 domain-expert correctness ceiling。

## 只用誤導案例訓練會怎樣？

Appendix Table 3 的 Qwen3-4B construction ablation 提供比 headline 更重要的因果線索。完整 SCOPE 為 Clean 95.0、Misleading 80.7、Correct 98.1、Irrelevant 94.3、Overall 92.0、SC2W 16.3。把 pairs 做成 unmatched/random 後，結果變成 92.4、72.7、97.7、92.8、88.9、23.6；只訓 misleading-only pairs 則 91.7、80.5、95.4、92.5、90.0、19.1。後者的 misleading accuracy 看似接近 full SCOPE，但 controls 與 Overall 較差，正好說明 resistance alone 不是 selective trust。

移除 control pairs 的結果也不是「少一個就一定全部壞掉」的簡單故事：without correct pairs 的 Overall 90.6、SC2W 15.7；without irrelevant pairs 的 Overall 90.9、SC2W 16.6；without clean pairs 的 Overall 90.7、SC2W 17.0。SC2W 某些 variants 可能略低，卻同時犧牲其他 controls。因此正確解讀是：**matched construction 與四 condition balance 讓整體 trade-off 更穩定**，不是每個 control 都單獨提供一個必要 theorem。

![MIST slice diagnostics](/paperReading/selective-context-preference-trust/paper/figure-8-slice-diagnostics.webp)

*圖 6（原論文 Figure 8，Appendix F）：slice analysis 將 held-out SC2W 拆成 provenance、answer format 與 misleading-signal source；讀者應注意作者用它檢查改善是否只集中在某一種 artifact，而不是把每個 cell 當成獨立 leaderboard。Appendix Table 4 顯示 authoritative-looking answer key、retrieved document、lecture note 等來源在 base 上可能較易觸發 susceptibility，SCOPE 多數 slice 變 lighter，但仍有 nonzero SC2W。原始 Figure 8 anchor：[Appendix F / Figure 8](https://arxiv.org/html/2608.06377v1#A6.F8)；原始 image endpoint：[fig6b_slice.svg](https://arxiv.org/html/2608.06377v1/fig6b_slice.svg)。本文使用 arXiv v1 原圖轉 WebP；paper page 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，保留來源與授權。*

附錄 J 列出幾個例子。經過 SCOPE 訓練，模型能答對先前受解答誤導的題目，也能算對往返油耗、判斷出席人數是否達到法定門檻。但有一則看似可信的搜尋摘要，讓訓練前後的模型都答出錯誤的 `25.68`。一般搜尋結果裡夾帶的錯誤答案，可能比明擺著的標準解答更難辨認。

## 這項測試還有哪些限制？

第一，**controlled rates 不是 deployment prevalence**。MIST 會刻意嵌入 misleading signals，目的就是壓力測試；因此 SC2W 不能讀成「真實企業 RAG 有 16.3% 事故」。真實流量要再估 signal prevalence、retriever exposure、user workflow、document provenance 與 human escalation。

第二，**contamination 不能完全排除**。800 個 item 改編自 public benchmark，base model 可能見過 clean question。作者指出 matched design 仍可測「模型已經會答的答案是否在 misleading signal 下翻錯」，而 SC2W conditioning 讓單純 memorization 不會自動得到 misleading condition 的正確答案；但這是降低混淆，不是證明 zero contamination。

第三，**scope 是 text-only 且 model scale 有限**。論文的 intervention 主要在 Qwen3-4B 與 Llama-3.2-3B；更大的 architecture、multimodal evidence、long-context retrieval、tool output、browser action、agent memory、非英文 context 與多輪 negotiation 尚未被這組 evidence 覆蓋。

第四，**reasoning faithfulness 不在此 benchmark 的保證內**。模型可能在內部或可見 reasoning 中寫出正確 calculation，最後卻採用錯 signal；也可能 final answer 對了，但 explanation 不 faithful。MIST 的 deterministic parser 主要判 final answer，human audit 只是在限定 scope 內檢查 scoring alignment，不是 chain-of-thought verifier。

第五，**SCOPE 不是 prompt-injection prevention architecture**。論文 Related Work 說 target 不是 refusal；它沒有建立 instruction/data channel separation、least privilege、tool authorization、side-effect confirmation、provenance graph 或 rollback。把 SCOPE 直接宣稱成 injection defense，會把 benchmark 的 context-selection problem 和系統安全控制混在一起。

## Bloss0m 工程判斷：什麼時候適合用？

以下是 **Bloss0m 工程化整理**，不是論文提出的官方 framework。我會把 paper 的 insight 轉成四個在 RAG／agent regression suite 中可操作的檢查點：

1. **同題四變體**：對高風險 query 保存 clean、misleading、correct-context、irrelevant-context 的固定 fixture；每次換 retriever、reranker、model、prompt 或 parser 都重跑，而不是只追一個 clean accuracy。
2. **分開記錄五種結果**：保存 clean accuracy、misleading accuracy、correct-context accuracy、irrelevant accuracy 與 SC2W；不要用一個 aggregate score 掩蓋「resistance 上升、context usefulness 下降」的 trade-off。
3. **把 context role 連到 provenance**：MIST 只告訴你一個 model 是否容易被 answer-like text 改變；production 仍需要 source version、retrieval rank、document ACL、freshness、signal type、answer verification 與 action approval，才知道該不該採用該 context。
4. **對 failure 做人工 triage**：把 answer key、retrieved document、search snippet、calculator note 等 misleading source 分 slice；若某一類 source 的 SC2W 長期高，先修 retrieval／rendering／provenance，再決定是否擴大 preference training。

### 什麼時候值得用

這個 evaluation framing 適合用於：RAG context integration、retrieval reranking regression、agent evidence selection、外部 tool output 的 answer-preservation 測試、以及 preference-training data 的 failure mining。它尤其適合回答「這次改動是不是讓 model 更不會被一段 plausible wrong context 帶走？」

### 什麼時候不要單獨用

不要把 MIST 或 SCOPE 單獨用於 clinical decision、financial execution、safety-critical control、即時法規解讀、會造成 side effect 的 tool call、或需要最新 world state 的 autonomous workflow。這些場合至少要加入 domain expert review、source authorization、freshness policy、independent verifier、uncertainty threshold、action sandbox 與 rollback。更不要把 SC2W 低解讀成「context 已經可信」：它只表示在這個 benchmark protocol 中，clean-correct → misleading-wrong 的 flip 較少。

## Artifact 與可重現性（截至 2026-09-21）

我獨立檢查了 paper 連結的 [SCOPE project page](https://worldbench.github.io/scope)、[worldbench/SCOPE GitHub repository](https://github.com/worldbench/SCOPE)、[MIST-Train dataset](https://huggingface.co/datasets/worldbench/MIST-Train) 與 [MIST-Bench dataset](https://huggingface.co/datasets/worldbench/MIST-Bench)。狀態要分開寫：

| Artifact | 查核結果 | 可重現性判斷 |
| --- | --- | --- |
| Project page | 可存取，展示四 condition、leaderboard、SCOPE steps 與 qualitative cases。 | 適合作為作者的導覽頁，不是 training checkpoint 或完整 run log。 |
| GitHub code | public、README、`scope/`、`mist/`、`scripts/`、tests 與 requirements 可讀；repository API 的 `license` 欄位為 null。 | code pipeline 可讀且有 unit tests、schema validation、vLLM evaluator、paired bootstrap；仍需自行取得 model checkpoints、CUDA GPU 與環境版本。 |
| `worldbench/MIST-Train` | public、非 gated；`train.jsonl` 可下載，HF API 顯示 9,440 rows，README 說明 2,360 quartets。 | training data endpoint 可用；dataset card 內仍有舊的 `worldbench/SCOPE-Train` load snippet，應以目前 repo 與 dataset ID 為準。 |
| `worldbench/MIST-Bench` | public、非 gated；`mist_1000.jsonl` 可下載，HF API 顯示 test split、4,000 condition rows。 | benchmark 可下載；dataset card 的 `worldbench/MIST` load snippet 目前無法作為有效 endpoint，不能照抄為 reproduction command。 |
| Checkpoints / full paper run | 本次查核未發現作者另行公開 paper-specific merged checkpoints、完整 raw generation outputs 或每個 model 的 hash/cost log。 | 可以先跑 repository unit tests 與 10-item smoke evaluation，再做單一 released model 的四-condition scoring；不能稱為一鍵重現全文所有結果。 |

最小可行 reproduction path 是：clone repository；建立 Python 3.10 environment；安裝 requirements；跑 `python -m unittest discover -s tests -v`；下載目前有效的 `worldbench/MIST-Train` 與 `worldbench/MIST-Bench`；使用一個可取得的 base model 跑 `--max_items 8 --selftest` 或 evaluator 的 `--smoke_items 10`；確認 output 產生 `metrics.json`、`item_scores.jsonl` 與四 condition 的 SC2W。完整 training 仍需要 CUDA、LoRA/DPO stack、GPU memory 與 checkpoint license；external transfer 的 judge 與資料也要依各自 license 與 provider availability 另外處理。

## 三個重點

1. **Technical idea**：MIST 把一個 reasoning item 做成四個 matched context counterfactual；SCOPE 再把同一個 truth-consistent／signal-following preference pair 均衡放到四種 condition，改的是 data construction，不是 DPO loss。
2. **Evidence**：23 個 model 都在 Figure 1 的 benchmark 中受 misleading signal 影響；SCOPE 在 Qwen3-4B 與 Llama-3.2-3B 降低 SC2W 並保留 controls，且 ablation 顯示 unmatched 或 misleading-only training 的 balance 較差。
3. **Boundary**：SC2W 是 controlled susceptibility metric，不是 deployment prevalence、truth certificate 或 prompt-injection defense；contamination、text-only scope、有限 model family 與 artifact documentation mismatch 都要在採用前保留。

## Primary sources

- [Sun et al., “Learning When to Trust via Selective Context Preference Optimization,” arXiv:2608.06377 v1](https://arxiv.org/abs/2608.06377v1)；[v1 PDF](https://arxiv.org/pdf/2608.06377v1)；[v1 HTML](https://arxiv.org/html/2608.06377v1)。
- [Official SCOPE project page](https://worldbench.github.io/scope)。
- [Official SCOPE code and evaluation pipeline](https://github.com/worldbench/SCOPE)。
- [MIST-Train on Hugging Face](https://huggingface.co/datasets/worldbench/MIST-Train)；[MIST-Bench on Hugging Face](https://huggingface.co/datasets/worldbench/MIST-Bench)。
