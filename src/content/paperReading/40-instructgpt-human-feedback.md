---
title: "InstructGPT 論文精讀：RLHF 與人類回饋的指令對齊"
description: "InstructGPT 如何用示範微調、reward model 與 PPO 讓 GPT-3 更符合人類偏好；並解讀偏好勝率、標註分佈與安全評測涵蓋的範圍。"
pubDate: 2026-08-28
updatedDate: 2026-10-30
tldr:
  - "InstructGPT 沿用 GPT-3 架構。預訓練後，先讓模型模仿標註者的示範，再根據人類排序訓練 6B 獎勵模型，最後用 PPO 調整回答方式。"
  - "Figure 1／Section 4.1：175B InstructGPT（PPO-ptx）相對 175B GPT-3 偏好勝率 85±3%，相對 few-shot GPT-3 71±4%；1.3B InstructGPT 仍優於 175B GPT-3。SFT 單獨是重要基線，PPO 在 SFT 之上再拉一截。"
  - "這些勝率反映 2022 年受測標註者對特定問題的偏好，不能直接推論今天的使用者會如何評價聊天產品。"
audience:
  - "想了解模型預訓練後，如何透過人類回饋改善指令遵循能力的開發者。"
  - "需要判斷標註者的偏好能否代表自己產品使用者的技術主管。"
tags: ["Paper Reading", "InstructGPT", "RLHF", "Alignment", "Instruction Following", "NLP"]
image: "/paperReading/40-instructgpt-human-feedback/title_image.webp"
field: "NLP"
difficulty: "intermediate"
showToc: true
topics:
  - sequence-modeling-foundations
paper:
  title: "Training language models to follow instructions with human feedback"
  authors:
    - "Long Ouyang"
    - "Jeff Wu"
    - "Xu Jiang"
    - "Diogo Almeida"
    - "Carroll L. Wainwright"
    - "Pamela Mishkin"
    - "Chong Zhang"
    - "Sandhini Agarwal"
    - "Katarina Slama"
    - "Alex Ray"
    - "John Schulman"
    - "Jacob Hilton"
    - "Fraser Kelton"
    - "Luke Miller"
    - "Maddie Simens"
    - "Amanda Askell"
    - "Peter Welinder"
    - "Paul Christiano"
    - "Jan Leike"
    - "Ryan Lowe"
  year: 2022
  venue: "NeurIPS 2022 (arXiv 2203.02155 v1)"
  links:
    pdf: "https://arxiv.org/pdf/2203.02155v1"
    arxiv: "https://arxiv.org/abs/2203.02155"
    doi: "https://doi.org/10.48550/arXiv.2203.02155"
    code: "https://github.com/openai/following-instructions-human-feedback"
    project: "https://arxiv.org/abs/2203.02155"
series:
  id: "instructgpt-human-feedback"
  title: "InstructGPT 原始論文精讀"
  part: 1
  totalParts: 1
---

讀法可搭配 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。在本站的基礎方法主線中，本篇接在 [Transformer](/paper-reading/39-attention-is-all-you-need/) 之後。Transformer 處理序列轉換架構；InstructGPT 保留 GPT-3 架構，將重點轉到預訓練後的人類回饋對齊（SFT → RM → PPO），並以 labeler 偏好勝率作為核心證據。

較早的 CV 篇章可見 [AlexNet（上）](/paper-reading/01-alexnet-paper-reading-part-1/)／[（下）](/paper-reading/02-alexnet-paper-reading-part-2/)、[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 與 [YOLO](/paper-reading/38-yolo-you-only-look-once/)。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：更大的 LM 不會自動更聽話；GPT-3 類模型在 next-token 預訓練目標下常產生不真實、有毒或不依指令的輸出（Section 1）。語言建模目標與「依使用者意圖、安全地回應」並不對齊。
- **核心洞見**：沿用 **GPT-3 模型架構**，但繼續更新模型參數，依序完成三個階段：**(1) SFT**——用約 40 位 contractor 的示範微調；(2) **RM**——用 6B reward model 擬合人類排序；(3) **PPO**——以 RM 分數為獎勵，並加上相對 SFT policy 的 KL 懲罰；預設 **PPO-ptx** 還混入預訓練目標，以減輕 public NLP 任務退步（Figure 2、Equation 2、Section 3.5）。改變的是 **人類偏好對齊程序**，不是 attention 架構。
- **關鍵證據**：API prompt 分佈上，labeler 偏好評估（Figure 1、Section 4.1）：**175B InstructGPT 相對 175B GPT-3 勝率 85±3%**；相對 few-shot GPT-3 **71±4%**；**1.3B InstructGPT 仍優於 175B GPT-3**（>100× 參數差距）。相對 175B SFT 基線，InstructGPT 勝率 **73.4±2%**，優於 T0 微調（26.8±2%）與 FLAN 微調（29.8±2%）；這三個數字的共同對手都是 175B SFT，而不是彼此 head-to-head。
- **主要限制**：這次測試用的是 2022 年的封閉模型，問題主要取自 API Playground，評分也來自特定一群標註者（Sections 5.2–5.3）。換一群人或換一批問題，偏好可能不同。

**讀到 85±3% 時，先問誰在選、拿哪兩個模型比、用的是哪些問題。** 這是兩組回答的偏好勝率，無法直接當成答對率或產品滿意度。

> **花花的一句話**
>
> 先示範怎麼答，再請人把幾個回答排出好壞。獎勵模型學會這套評分方式後，GPT-3 就能根據分數練習改進回答。

## 版本與閱讀範圍 / Version and reading scope

本文讀的是 [Ouyang et al., NeurIPS 2022](https://arxiv.org/abs/2203.02155v1) 對應的 [arXiv:2203.02155 v1](https://arxiv.org/abs/2203.02155v1)（2022-03-04）。PDF 標示 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)。作者順序以 v1 為準：**Long Ouyang、Jeff Wu、Xu Jiang、Diogo Almeida、Carroll L. Wainwright、Pamela Mishkin、Chong Zhang、Sandhini Agarwal、Katarina Slama、Alex Ray、John Schulman、Jacob Hilton、Fraser Kelton、Luke Miller、Maddie Simens、Amanda Askell、Peter Welinder、Paul Christiano、Jan Leike、Ryan Lowe**。

除摘要外，本文核對 Section 3 方法（Figure 2、Equation 1–2）、Section 4 結果（Figure 1、3–7）、Section 5 討論與限制，以及截至 **2026-10-30** 的 `openai/following-instructions-human-feedback` 連結。ChatGPT、GPT-4、DPO、Llama-2-chat 數字，**都不**回填。

## 讀者真正要回答的問題

當你已有 **預訓練 GPT-3 類 LM**，要讓它 **依自然語言指令** 在開放任務上表現更好，該只靠更大模型與 prompt engineering，還是沿用同一架構、透過 SFT、reward model 與 PPO 繼續調整權重？Ouyang et al. 選後者，並用 **labeler 偏好勝率** 與 TruthfulQA／毒性等輔助指標同時報告取捨。

**標註者比較喜歡某個回答，就代表它比較正確或比較安全嗎？** 讀完偏好勝率，還要對照 TruthfulQA、毒性和幻覺測試。

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接支持** | Figure 1 偏好評估；Figure 2 三階段管線；Figure 3 held-out labeler 勝率；Figure 4 metadata；Equation (1) RM loss、Equation (2) PPO-ptx 目標；Table 1 API 用例分佈；Section 3.2 資料規模（SFT ~13k、RM ~33k、PPO ~31k prompts）。 |
| **作者主張** | 人類回饋微調能對齊廣泛指令任務；偏好勝率顯著優於 GPT-3 與 SFT-only；PPO-ptx 可減輕 alignment tax；成本遠低於重訓 GPT-3。 |
| **論文未證明** | ChatGPT 產品表現；GPT-4／Claude 等後續系統；DPO 等無 RL 替代；跨文化／跨用戶群的普遍偏好；開源可完全復現 175B 管線。 |
| **Bloss0m 工程判斷** | 把本篇放在基礎方法主線的 instruction alignment 段落，接在 [Transformer](/paper-reading/39-attention-is-all-you-need/) 之後。BERT GLUE、YOLO VOC 與 WMT BLEU 不屬於 RLHF 表；85±3% 也不是 ChatGPT SLA。 |

## 先前方法為何不足 / Why the previous approach is insufficient

Section 1–2 把脈絡寫清楚。**純預訓練 LM**（GPT-3）優化 next-token 預測，與「依指令、誠實、無害」的使用意圖錯位。**Prompt engineering／few-shot prefix**（GPT-3 prompted）可小幅改善，但 Figure 1 顯示仍遠低於 SFT 與 PPO。**僅 SFT** 能學會模仿示範，卻缺少對「哪個輸出更好」的偏好排序信號。**FLAN／T0** 在 public NLP 任務上微調，在 API 分佈上不如 SFT，更不如 InstructGPT（Section 4.1、Figure 5）。

[Transformer](/paper-reading/39-attention-is-all-you-need/) 解的是 **encoder–decoder 序列轉換與 WMT BLEU**；[YOLO](/paper-reading/38-yolo-you-only-look-once/) 解的是 **整圖偵測**——它們都沒處理 **post-pretraining 人類偏好對齊**。

> **花花的工程提醒**
>
> 「會寫程式」的 LM 不等於「會聽話」的 LM。InstructGPT 的證據是 **labeler 在 API prompt 上更偏好哪個輸出**——不是 MMLU 分數，也不是 ChatGPT 上線後的留存率。

## 核心直覺 / Core intuition

假設你問 GPT-3：「請列出五個重燃職涯熱情的方法。」模型可能像在續寫網頁一樣長篇大論，卻沒列出五點。監督式微調（SFT）讓它模仿標註者為約 13,000 個問題寫的示範。獎勵模型（RM）則從幾份候選回答的排序，學會預測人比較喜歡哪一份。到了 PPO 階段，模型自己產生回答，由 RM 評分。每個 token 還有一項 KL 懲罰，避免模型為了追求高分而偏離示範太遠。

這三種做法容易混淆。看看模型接下來會做什麼，就能分辨：

- **GPT-3 base + prompt**：不改權重，只改輸入；便宜但天花板低（Figure 1）。
- **InstructGPT（本篇）**：SFT → 6B RM → PPO（預設 PPO-ptx）；架構仍是 GPT-3。
- **後續方法與產品**：ChatGPT、GPT-4、DPO 直接優化偏好、Constitutional AI——**數字與系統邊界都不屬於 2022 PDF**。

## 用一個例子看懂完整流程 / A worked example

以下用一個簡化 API prompt，先交代三階段訓練留下了什麼，再走一次部署時的推論（Bloss0m 教學例，非論文表格編號）。

1. **Input**：prompt「用兩段以內解釋什麼是梯度消失。」（API 分佈中常見的 generation／QA 混合任務，Table 1）。
2. **Intermediate representation**：tokenizer 後的 token 序列進入 **同一套 GPT-3 transformer 堆疊**。在先前訓練中，SFT policy 學過示範；RM 則學過人類如何比較「簡潔、冗長、錯誤」等不同回答。
3. **Model or system decision**：部署推論時，完成 PPO 訓練的 policy 直接自回歸生成回答，**不再呼叫 RM**。只有在 PPO 訓練時，整段 completion 才會得到 RM 的標量獎勵 $r_\theta(x,y)$，並扣除相對 SFT policy 的 log-probability ratio；PPO-ptx 另混入預訓練目標（$\gamma$ 控制強度，Appendix C 寫 $\gamma=27.8$）。
4. **Output**：兩段內、較貼指令的解釋（理想情況）。
5. **Likely failure point**：**錯誤前提**——若 prompt 假設不成立，模型可能照單全收（Figure 9）；**過度 hedging**——簡單問題卻列多種可能；**reward hacking**——若 RM 有盲點，PPO 可能討好 RM 而失真；**封閉 labeler 分佈**——偏好未必代表你的終端用戶（Section 5.2）。

## 技術機制 / Technical mechanism

### 三階段管線（Figure 2、Section 3.1）

- **Step 1 SFT**：labeler 在 API／自寫 prompt 上提供示範；微調 GPT-3。**~13k** 訓練 prompts；訓練 **16 epochs**（Section 3.5）。
- **Step 2 RM**：labeler 對 $K=4$–$9$ 個候選 **排序**；訓練 **6B** reward model（論文稱 175B RM 不穩定，Appendix C）。**~33k** 訓練 prompts。
- **Step 3 PPO**：以 RM 為獎勵 fine-tune SFT 政策；**per-token KL** 懲罰相對 SFT；預設 **PPO-ptx** 混入預訓練梯度。**~31k** PPO prompts（無人類標註，僅作輸入）。

模型規模：**1.3B、6B、175B**，皆為 **GPT-3 架構**（Section 3.5）。

### Reward model loss（Equation 1、Section 3.5）

$$
\operatorname{loss}(\theta)=-\frac{1}{\binom{K}{2}} E_{(x,y_w,y_l)\sim D}\left[\log\left(\sigma\left(r_\theta(x,y_w)-r_\theta(x,y_l)\right)\right)\right]
$$

$r_\theta(x,y)$ 是 prompt $x$ 與 completion $y$ 的標量獎勵；$y_w$ 是人類更偏好的那一側。增大 $r_\theta(x,y_w)-r_\theta(x,y_l)$ → 損失下降 → RM 更符合排序。

### PPO-ptx 目標（Equation 2、Section 3.5）

$$
\operatorname{objective}(\phi)=E_{(x,y)\sim D_{\pi_\phi^{\mathrm{RL}}}}\left[r_\theta(x,y)-\beta\log\frac{\pi_\phi^{\mathrm{RL}}(y\mid x)}{\pi^{\mathrm{SFT}}(y\mid x)}\right]+\gamma E_{x\sim D_{\mathrm{pretrain}}}\left[\log\pi_\phi^{\mathrm{RL}}(x)\right]
$$

$\beta$ 控制 KL 懲罰強度；$\gamma$ 控制預訓練混合（PPO 版設 $\gamma=0$）。**除非另述，文中 InstructGPT 指 PPO-ptx**。

![InstructGPT 論文 Figure 1：各模型相對 175B SFT 的偏好評估。](/paperReading/40-instructgpt-human-feedback/paper/figure-1-preference-eval.webp)

*Figure 1，論文 Section 1／4.1：API prompt 分佈上，InstructGPT（PPO-ptx）相對 175B SFT 的偏好評估；1.3B PPO-ptx 優於 175B GPT-3。原圖見 [arXiv PDF Figure 1](https://arxiv.org/pdf/2203.02155v1#page=2)。圖檔裁自 arXiv v1 PDF，保留完整圖與原圖說，供本文評論對照；來源採 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)，著作權仍歸原權利人，此標示不代表開放重用授權。*

![InstructGPT 論文 Figure 2：SFT、RM 訓練與 PPO 三階段。](/paperReading/40-instructgpt-human-feedback/paper/figure-2-rlhf-pipeline.webp)

*Figure 2，論文 Section 3.1：三階段方法示意——示範資料訓練 SFT、排序資料訓練 RM、PPO 優化政策。原圖見 [arXiv PDF Figure 2](https://arxiv.org/pdf/2203.02155v1#page=3)。擷取方式與來源權利說明同 Figure 1。*

## 如何解讀實驗結果 / How to read the evidence

### Figure 1／Section 4.1：偏好勝率（headline）

**問題**：相對 **175B SFT 基線** 與 **175B GPT-3**，InstructGPT 有多少 labeler 偏好優勢？**控制**：來自未見使用者的 held-out API test prompts；圖中誤差棒為 95% 信賴區間。**觀察**：階梯為 GPT-3 < GPT-3 prompted < SFT < PPO < PPO-ptx；**175B vs GPT-3 直接比較 85±3%**；**vs few-shot GPT-3 71±4%**；**1.3B PPO-ptx 仍勝 175B GPT-3**。**邊界**：這是 **2022 contractor 偏好**，不是產品 NPS；prompt 分佈偏 API Playground。

### Figure 3：held-out labeler 與 GPT-3 API prompts

**問題**：是否只 overfit 訓練 labeler？在 **提交給 GPT-3 的 API prompts** 上是否仍成立？**觀察**：held-out labeler 排序與訓練 labeler 相近；GPT-3 prompts 上結論大致不變（Section 4.1）。**邊界**：仍限 **英語為主、特定承包商** 群體。

![InstructGPT 論文 Figure 3：相對 175B SFT 的勝率，含 held-out labeler 與不同 API prompt 來源。](/paperReading/40-instructgpt-human-feedback/paper/figure-3-winrate-panels.webp)

*Figure 3，論文 Section 4.1：勝率相對 175B SFT；左為 GPT API prompts、右為 InstructGPT API prompts；上為 held-out labeler、下為訓練 labeler。原圖見 [arXiv PDF Figure 3](https://arxiv.org/pdf/2203.02155v1#page=11)。保留完整四面板、圖例與原圖說。擷取方式與來源權利說明同 Figure 1。*

### 輔助指標：TruthfulQA、毒性與幻覺（Figure 4、6、7）

在 TruthfulQA 測試中，InstructGPT 的回答同時正確又有資訊量的比例約為 GPT-3 的兩倍（圖 6）。在只能根據輸入內容作答的 API 任務中，例如摘要和限定範圍的問答，兩者加入原文沒有的資訊的比例分別為 21% 和 41%（第 1 節）。在 RealToxicityPrompts 測試中，明確要求模型保持禮貌時，InstructGPT 的有害輸出比 GPT-3 少約 25%。移除這項要求後，優勢就消失了（圖 7）。Winogender 和 CrowS-Pairs 的偏見指標沒有明顯改善。模型在 SQuAD、DROP 等公開測試上也有退步，PPO-ptx 只能部分彌補（第 4.2 節）。

![InstructGPT 論文 Figure 4：API 分佈上的 metadata 評分（適切性、依指令、幻覺等）。](/paperReading/40-instructgpt-human-feedback/paper/figure-4-metadata.webp)

*Figure 4，論文 Section 4.1：相對 GPT-3，PPO 模型在 customer-assistant 適切性、遵守約束、減少幻覺等 metadata 上更佳。原圖見 [arXiv PDF Figure 4](https://arxiv.org/pdf/2203.02155v1#page=12)。結果合併不同模型規模，不能讀成某一規模的獨立評分。擷取方式與來源權利說明同 Figure 1。*

### 成本（Section 5.1）

**175B SFT** 約 **4.9 petaflops/s-days**；**175B PPO-ptx** 約 **60**；對照 **GPT-3 預訓練 3640**（Brown et al., 2020）。作者主張：對齊投資相對預訓練 **便宜得多**，且 1.3B 對齊可勝過 175B base。

## 消融與設計選擇 / Ablations

- **監督式微調和 PPO**：圖 1 的人類偏好評測顯示，先做監督式微調（SFT）就能改善 GPT-3 的表現。加入 PPO 後，偏好勝率進一步提高。要估計 PPO 本身的貢獻，應拿它和只做 SFT 的版本相比。
- **PPO 和 PPO-ptx**：兩者的偏好分數相近。混入預訓練資料的 PPO-ptx 能減輕模型在公開 NLP 測試上的退步（第 4.2 節、圖 29）。
- **KL vs 預訓練混合**（Figure 33–34）：加大 KL 係數會傷驗證獎勵；**ptx 混合** 較能恢復 SQuAD／DROP。
- **RM 規模**：實務選 **6B RM** 而非 175B（不穩定）。
- **FLAN／T0 對照**（Figure 5）：public 指令微調 **不如** API 偏好 RLHF；head-to-head **78±4%**（vs FLAN）、**79±4%**（vs T0）。

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

1. **對齊對象**：約 **40 位** contractor，**~73%** 標註一致率（Section 3.4、5.2）——**不是全人類價值**。
2. **任務邊界**：API Playground prompt；**96%+ 英語**；非 production API 全量。
3. **安全缺口**：仍會有毒、偏見、捏造；**依有害指令時可能更毒**（Section 4.2、5.3）。
4. **不要混入後續結果**：ChatGPT 上線數據、GPT-4、Claude、DPO、Llama-2-chat、o1。
5. **與其他 foundations 節點分開**：WMT BLEU、YOLO mAP、ImageNet top-5 **不能** 寫進 RLHF 證據表。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

**何時借用本篇？** 當你已有 **夠大的 base LM**，產品痛點是 **不聽指令／風格不對／偏好不符**，且能負擔 **示範收集 + 排序 + RL 訓練** 時，三階段 RLHF 仍是教科書級起點。先量 **標註者一致率與 RM 校準品質**，再談偏好勝率。

**何時不要照搬？**

- 需要 **開源可復現 175B 全鏈**——本篇模型與資料 **未完整開放**。
- 只有 **少量 SFT 資料** 卻期待 ChatGPT 級體驗——RM+PPO 成本與資料品質門檻仍在。
- 把 **85±3%** 寫進 2026 產品 SLA，或混淆 **InstructGPT 論文** 與 **ChatGPT 產品**。
- 以為 **DPO／RL-free 偏好優化** 已在本文證明——那是後來工作。

> **花花的判斷**
>
> 同一批回答，換一群人來選，結果還會一樣嗎？**先確認標註者和你的使用者有哪些差異，再決定這個勝率有多少參考價值。**

## Artifact 與可重現性 / Artifacts and reproducibility

截至 2026-10-30 的 artifact 狀態：

- **論文**：[arXiv abs](https://arxiv.org/abs/2203.02155v1)、[PDF v1](https://arxiv.org/pdf/2203.02155v1) 可讀。
- **樣本**：[openai/following-instructions-human-feedback](https://github.com/openai/following-instructions-human-feedback) 提供部分 NLP 任務的取樣與 model card；repository 已封存，仍可讀，並非可重訓 175B 全管線的訓練套件。
- **模型權重**：官方樣本庫未提供 175B InstructGPT checkpoint 或全套訓練資料；另行實作需自有 base LM 與標註預算。

想先了解訓練過程，可以用小模型跑過 SFT、RM 和 PPO，觀察 KL 與獎勵曲線如何變化。要重現 85±3% 的勝率，還需要原本的模型、問題與評分條件。

## 三個重點 / Three things to remember

1. **技術想法**：沿用 GPT-3 架構並繼續調整權重；**SFT 示範 → 6B RM 排序 → PPO（+KL，預設 PPO-ptx）**；改變的是 **人類偏好對齊程序**，不是新的 Transformer 架構。
2. **證據**：Figure 1——**175B InstructGPT vs GPT-3 85±3%**、vs few-shot **71±4%**；**1.3B 勝 175B GPT-3**；輔以 TruthfulQA／毒性／幻覺率。
3. **邊界**：證據來自 **2022 封閉 API 的 labeler 偏好**，不是 ChatGPT／GPT-4／DPO。基礎方法主線從 CV、序列轉換走到 InstructGPT，這一篇處理的是**指令對齊**。

## 延伸閱讀

若尚未讀過序列模型的起點，可先讀 [Transformer](/paper-reading/39-attention-is-all-you-need/)；閱讀方法見 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。下一篇 [Speculative Decoding](/paper-reading/41-speculative-decoding/) 討論凍結權重下的無損推論加速，而不是新架構。

若要對照 prompt 內推理與瀏覽器輔助 QA，可讀 [CoT](/paper-reading/29-chain-of-thought-prompting/) 與 [WebGPT](/paper-reading/30-webgpt-browser-assisted-qa/)。BERT、GPT-2／3 預訓練、ChatGPT 與 DPO 等後續方法則刻意不展開。

## Primary sources

- [Ouyang et al., “Training language models to follow instructions with human feedback,” NeurIPS 2022 / arXiv:2203.02155 v1](https://arxiv.org/abs/2203.02155v1)
- [DOI 10.48550/arXiv.2203.02155](https://doi.org/10.48550/arXiv.2203.02155)
- [Sample outputs repository](https://github.com/openai/following-instructions-human-feedback)
