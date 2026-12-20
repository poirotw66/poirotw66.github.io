---
title: "Attention Is All You Need 精讀：Transformer 與自注意力機制"
description: "解讀 Transformer 原始論文的多頭自注意力、位置編碼與編碼器－解碼器架構，並解析機器翻譯實驗、訓練效率與方法限制。"
pubDate: 2026-08-28
updatedDate: 2026-10-30
tldr:
  - "Transformer 用自注意力讓句子中相隔很遠的詞直接交換資訊。訓練時，可以同時處理多個位置，再用位置編碼保留詞序。"
  - "Base 設定 N=6、d_model=512、h=8 heads、d_ff=2048；8 張 P100 上 base 訓練約 12 小時（100K steps）。Table 2：Transformer (big) WMT 2014 newstest2014 EN-DE 28.4 BLEU、EN-FR 41.8 BLEU，訓練 FLOPs 低於 GNMT／ConvS2S ensemble。"
  - "原論文主要測試英德、英法翻譯。後來 BERT、GPT、T5 和 ViT 的訓練目標不同，評測成績也要分開看。"
audience:
  - "讀過 AlexNet、ResNet 和 YOLO，想從影像分類與偵測轉向序列模型的開發者。"
  - "想知道當年的翻譯分數與訓練成本，對評估今天的語言模型有多少參考價值的技術主管。"
tags: ["Paper Reading", "Transformer", "Attention", "Machine Translation", "NLP", "Deep Learning"]
image: "/paperReading/39-attention-is-all-you-need/title_image.webp"
field: "NLP"
difficulty: "intermediate"
showToc: true
topics:
  - sequence-modeling-foundations
paper:
  title: "Attention Is All You Need"
  authors:
    - "Ashish Vaswani"
    - "Noam Shazeer"
    - "Niki Parmar"
    - "Jakob Uszkoreit"
    - "Llion Jones"
    - "Aidan N. Gomez"
    - "Łukasz Kaiser"
    - "Illia Polosukhin"
  year: 2017
  venue: "NeurIPS 2017 (arXiv 1706.03762 v7)"
  links:
    pdf: "https://arxiv.org/pdf/1706.03762v7"
    arxiv: "https://arxiv.org/abs/1706.03762"
    doi: "https://doi.org/10.48550/arXiv.1706.03762"
    code: "https://github.com/tensorflow/tensor2tensor"
    project: "https://arxiv.org/abs/1706.03762"
series:
  id: "attention-is-all-you-need"
  title: "Transformer 原始論文精讀"
  part: 1
  totalParts: 1
---

讀法可搭配 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。在本站的基礎方法主線中，本篇接在 [AlexNet（上）](/paper-reading/01-alexnet-paper-reading-part-1/)／[（下）](/paper-reading/02-alexnet-paper-reading-part-2/)、[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 與 [YOLO](/paper-reading/38-yolo-you-only-look-once/) 之後。前三篇處理 CV 分類與偵測；Transformer 則讓序列轉換只依賴 attention、不再依賴 recurrence，核心證據包括訓練並行度與 WMT BLEU。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：2017 年以前，常見的翻譯模型以 RNN、LSTM 或 GRU 組成編碼器和解碼器。每個位置得等上一個位置算完，長句尤其難以平行處理。Bahdanau 等人雖然加入注意力機制，仍保留了這種循序計算（Sections 1–2）。
- **核心洞見**：**Transformer** 的編碼器和解碼器都由多頭自注意力與逐位置前饋網路（FFN）組成，另用正弦和餘弦函數編碼位置。即使兩個詞相隔很遠，資訊也能在一層自注意力中直接傳遞，路徑長度為 $O(1)$（Table 1）。
- **關鍵證據**：WMT 2014 newstest2014（Table 2）：**Transformer (big) EN-DE 28.4 BLEU**（超越先前含 ensemble 的最佳結果）、**EN-FR 41.8 BLEU**；big 在 8 張 P100 上訓練 **3.5 天**（300K steps）。Base 模型 EN-DE **27.3 BLEU**，訓練 FLOPs **$3.3\times10^{18}$**，低於 GNMT+RL 的 **$2.3\times10^{19}$**。硬體段落：base **12 小時**／100K steps、每 step **0.4 秒**（Section 5.2）。
- **主要限制**：主要實驗使用成對的原文與譯文，評估的是**監督式機器翻譯**。這些成績無法預測後來的 BERT、GPT、ViT 或 ChatGPT 在其他任務上的表現。

**自注意力讓相隔很遠的詞直接交換資訊，也讓訓練可以平行進行。** 實際能省多少時間，仍取決於輸入長度、模型大小和硬體。

> **花花的一句話**
>
> 翻譯一句英文時，RNN 要一步步傳遞前面讀到的資訊。Transformer 的編碼器則能讓句尾的詞直接參考句首的詞。

## 版本與閱讀範圍 / Version and reading scope

本文讀的是 [Vaswani et al., NeurIPS 2017](https://papers.nips.cc/paper/7181-attention-is-all-you-need) 對應的 [arXiv:1706.03762 v7](https://arxiv.org/abs/1706.03762)（2023-08-02 修訂；論文發表於 2017 年）。PDF 與 [arXiv HTML](https://arxiv.org/html/1706.03762v7) 標示 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)；Google 另授權在學術評論中重製圖表。作者順序以 v7 為準（**隨機排列、同等貢獻**）：**Ashish Vaswani、Noam Shazeer、Niki Parmar、Jakob Uszkoreit、Llion Jones、Aidan N. Gomez、Łukasz Kaiser、Illia Polosukhin**。

討論範圍涵蓋 Section 3 架構與 attention 機制、Section 4 與 RNN/CNN 複雜度對照（Table 1）、Section 5 訓練設定，以及 Section 6 的翻譯與句法分析結果（Table 2–4、附錄 Figure 3–5 視覺化），並聚焦於 2017 原始論文的架構與實驗邊界。BERT、GPT-2/3、T5、ViT 與 LLaMA 等後續模型數據，均不回填至本篇。

## 讀者真正要回答的問題

當你要做 **序列到序列** 轉換（本篇是英德／英法翻譯）時，該繼續用 RNN encoder–decoder + Bahdanau attention，還是把 recurrence 整段換成 self-attention？Vaswani et al. 選後者，並用 WMT BLEU **與** 訓練 FLOPs／牆鐘時間同時報告取捨。

讀下去時，先留意一件事。**能同時計算更多位置，是否也代表整體運算量更少？** 句子變長時，這兩個問題的答案可能不同。

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接證據 / Direct paper evidence** | Figure 1 encoder–decoder 堆疊；Figure 2 scaled dot-product 與 multi-head attention；Equation (1) attention、Equation (2) FFN；Table 1 路徑長度與並行度；Table 2 WMT BLEU 與訓練 FLOPs；Table 3 base/big 消融；Table 4 句法分析 F1；附錄 Figure 3–5 attention 視覺化。 |
| **作者因果解讀 / Author causal claim** | 完全依賴 attention 的 transduction 模型品質更好、可並行化、訓練更快；self-attention 路徑短，利於長距依賴；可泛化到 constituency parsing。 |
| **論文未證明 / Unsupported claims** | 雙向預訓練 LM（BERT）；decoder-only 生成式預訓練（GPT）；視覺 Transformer（ViT）；instruction tuning／RLHF；任意長度推理的產品 SLA。 |
| **Bloss0m 工程化整理 / Bloss0m engineering synthesis** | 把本篇放在基礎方法主線的序列轉換段落。CV 起點可讀 [AlexNet](/paper-reading/01-alexnet-paper-reading-part-1/)／[ResNet](/paper-reading/37-resnet-deep-residual-learning/)／[YOLO](/paper-reading/38-yolo-you-only-look-once/)。BERT GLUE、GPT-3 少樣本與 ViT ImageNet 的結果不屬於原始 Transformer 表。 |

## 先前方法為何不足 / Why the previous approach is insufficient

Section 1–2 把脈絡寫清楚。**RNN/LSTM/GRU seq2seq**（Sutskever et al.、Cho et al.）沿時間步更新 $h_t=f(h_{t-1},x_t)$，本質上 **序列計算**，長序列時 batch 內並行受限。**Bahdanau et al.** 在 encoder–decoder 上加 **additive attention**，讓 decoder 對 encoder 全位置加權，但 **recurrence 仍是骨幹**。**ConvS2S、ByteNet** 用卷積並行，但遠距依賴需堆疊多層或 dilated conv，路徑長度仍隨距離成長（Table 1）。

[YOLO](/paper-reading/38-yolo-you-only-look-once/) 解的是 **整圖偵測一次迴歸**；[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 解的是 **ImageNet 分類深度**——它們都沒處理 **可變長符號序列的 transduction 與 MT BLEU**。

> **花花的工程提醒**
>
> 「有 attention」不等於「沒有 recurrence」。Bahdanau 的 attention 是掛在 RNN 上；Transformer 則用 **self-attention 負責不同位置之間的資訊交換**，不再依賴 RNN 傳遞 hidden state——但 WMT BLEU 仍是翻譯任務分數，不是 GLUE 或 MMLU。

## 核心直覺 / Core intuition

想像你要把一句英文翻成德文。RNN 編碼器逐步讀入英文，解碼器再逐詞產生德文，過程中可以回頭查看原句。Transformer 的編碼器則讓每個英文子詞都能直接參考整句英文。解碼器產生下一個德文子詞時，可以讀取完整的英文原句，但在德文這側，只能看到已經產生的部分。這就是遮罩自注意力（masked self-attention）的作用。

這三種做法容易混淆。看看模型接下來會做什麼，就能分辨：

- **Bahdanau seq2seq + attention**：attention 連接 encoder/decoder，但兩側仍是 RNN。
- **Transformer（本篇）**：encoder/decoder 堆疊 **self-attention + FFN**；順序靠 **positional encoding**。
- **後續方法**：BERT 雙向 MLM、GPT decoder-only 預訓練、T5 text-to-text、ViT patch attention——**數字與任務都不屬於 2017 PDF**。

## 用一個例子看懂完整流程 / A worked example

以下用簡化英→德片段走 **推論** 一步（Bloss0m 教學例，非論文表格編號）。

1. **Input**：英文子詞序列，例如 `The / cat / sat`（實際為 BPE，約 37K 詞表，Section 5.1）。
2. **Intermediate representation**：每個 token embedding（$d_{\text{model}}=512$）加上 positional encoding → 進入 **6 層 encoder**；每層先 **8-head self-attention**（每頭 $d_k=d_v=64$），再 **FFN（512→2048→512）**，殘差 + LayerNorm（Section 3.1–3.3）。
3. **Model or system decision**：decoder 已生成 `Die / Katze`；下一步對 **masked self-attention**（只看左側已生成）與 **encoder–decoder attention**（對全部英文）輸出下一 token 分布；beam search（beam=4，$\alpha=0.6$，Section 6.1）選擇下一子詞。
4. **Output**：一種可能的譯文是 `Die Katze saß`（對應英文 sat）。
5. **Likely failure point**：句子變長時，self-attention 的計算與記憶體成本隨序列長度呈 $O(n^2)$ 成長；罕見詞被切成多個 BPE 子詞後，翻譯也可能失準。附錄 Figure 3–5 只顯示部分 attention head 的定性模式，不能據此推論模型已可靠掌握句法或指代。

## 技術機制 / Technical mechanism

### Encoder–decoder 堆疊（Figure 1、Section 3.1）

- **Encoder**：$N=6$ 層；每層 = multi-head self-attention + FFN；殘差 + LayerNorm；輸出維度 $d_{\text{model}}=512$。
- **Decoder**：$N=6$ 層；每層 = masked self-attention + encoder–decoder attention + FFN。
- **Big 模型**（Table 3 末行）：$d_{\text{model}}=1024$、$d_{ff}=4096$、$h=16$、300K steps、$P_{drop}=0.3$ 為 Table 3 的 EN-DE 設定；EN-FR 改用 **0.1**（Section 6.1）。

### Scaled dot-product attention（Equation 1、Figure 2）

$$
\mathrm{Attention}(Q,K,V)=\mathrm{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V
$$

$Q,K,V$ 來自線性投影；除以 $\sqrt{d_k}$ 避免大 $d_k$ 時 softmax 飽和。增大某 key 與 query 的相容性 → 該 value 權重升高 → 輸出更偏向該位置的表示。

### Multi-head attention（Section 3.2.2）

$h=8$ 頭，$d_k=d_v=64$；各頭學不同子空間的依賴（附錄視覺化顯示句法／指代等分工）。**Encoder–decoder attention** 讓 decoder 位置查詢 encoder 全序列。

### Positional encoding（Section 3.5）

正弦／餘弦函數注入位置；因 **無 recurrence**，順序資訊必須顯式加入。Table 3 row (E)：學習式位置 embedding 與 sin 版 **幾乎相同** BLEU。

![Transformer 論文 Figure 1：encoder–decoder 堆疊，含 multi-head attention 與 FFN。](/paperReading/39-attention-is-all-you-need/paper/figure-1-transformer-architecture.webp)

*Figure 1，論文 Section 3：Transformer 架構。原圖見 [arXiv PDF Figure 1](https://arxiv.org/pdf/1706.03762v7#page=3)。圖檔為 NeurIPS 2017 論文之 arXiv v7 PDF 頁面擷取；Google 授權學術重製，見 [arXiv HTML 頁首](https://arxiv.org/html/1706.03762v7)。本頁擷取含周邊正文，細節以 PDF 為準。*

![Transformer 論文 Figure 2：scaled dot-product attention 與 multi-head attention。](/paperReading/39-attention-is-all-you-need/paper/figure-2-attention.webp)

*Figure 2，論文 Section 3.2：attention 機制。原圖見 [arXiv PDF Figure 2](https://arxiv.org/pdf/1706.03762v7#page=4)。擷取與授權說明同 Figure 1。*

## 如何解讀實驗結果 / How to read the evidence

### Table 2：BLEU 與訓練成本（Section 6.1）

**問題**：能否在 **更低訓練 FLOPs** 下超越 GNMT／ConvS2S（含 ensemble）？**控制**：WMT 2014 **newstest2014**；beam=4、length penalty 0.6；big 平均最後 20 checkpoints。**觀察**：Transformer (big) **EN-DE 28.4**、**EN-FR 41.8** BLEU；訓練 FLOPs big EN-DE **$2.3\times10^{19}$**，低於 GNMT+RL ensemble 的 **$1.8\times10^{20}$**。**邊界**：這是 **2014 MT test set**，不是 MMLU／HumanEval；**41.8** 來自 Table 2 欄位（與 abstract 一致）；v7 的 Section 6.1 正文另寫 **41.0**，屬同一版本內的數值不一致，本文保留這項差異，不將它解讀為另一組實驗。

### Table 1：為何敢拿掉 RNN（Section 4）

**問題**：self-attention 在 **並行度與路徑長度** 上相對 RNN/CNN 的代價？**觀察**：self-attention 每層 **$O(1)$ sequential ops**、最大路徑 **$O(1)$**；RNN 為 **$O(n)$**。**邊界**：每層複雜度 **$O(n^2 d)$**——長序列仍貴，論文計畫未來做 restricted attention（Section 4 末段）。

### Table 3：消融（Section 6.2）

**問題**：heads、層數、$d_{\text{model}}$ 如何影響 BLEU？**觀察**：base（6 層、8 頭）dev newstest2013 **25.8 BLEU**；單頭 **24.9**；$N=2$ 僅 **23.7**；$d_{\text{model}}=1024$ 升至 **26.0**。**邊界**：全在 **EN-DE dev**，不是 EN-FR test。

### 附錄 Figure 3–5：attention 視覺化（Section 4 末、Appendix）

**問題**：head 是否學到可解釋結構？**觀察**：encoder layer 5 對 **making…difficult** 長距依賴；部分 head 處理 **指代**。**邊界**：視覺化是 **定性** 支持，不是額外 BLEU 增益。

![Transformer 論文附錄 Figure 5：兩個 encoder self-attention head 的不同句子結構模式。](/paperReading/39-attention-is-all-you-need/paper/figure-3-attention-visualization.webp)

*Figure 5，論文 Appendix：兩個 attention head 對同一句子的不同注意力模式（layer 5 of 6）。原圖見 [arXiv PDF 附錄](https://arxiv.org/pdf/1706.03762v7#page=15)。擷取含頁面其他內容；顏色區分不同 head，以 PDF 為準。擷取與授權說明同 Figure 1。*

### Table 4：句法分析轉移（Section 6.3）

4-layer Transformer 在 WSJ **91.3 F1**（僅 WSJ 訓練），semi-supervised **92.7**——顯示架構可轉移，但 **以 MT base 為起點，另選 dropout、learning rate 與 beam size**，不是 parsing 專用 SOTA 產品。

## 消融與設計選擇 / Ablations

- **Head 數**（Table 3A）：8 與 16 頭同為 25.8 BLEU；1 頭或 32 頭較低。
- **$d_k$ 縮小**（Table 3B）：模型較難用內積分辨哪些位置比較相關。
- **層數 $N$**（Table 3C）：6 層優於 2／4 層。
- **Dropout／label smoothing**（Table 3D）：$P_{drop}=0.1$、$\epsilon_{ls}=0.1$ 為 base 預設。
- **Checkpoint averaging**：base 平均最後 5 個、big 最後 20 個（Section 6.1）。

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

1. **任務邊界**：監督式 **MT**；不是 zero-shot LLM、不是檢索增強生成。
2. **$O(n^2)$ attention**：長文／高解析度輸入需別的近似（論文自述 future work）。
3. **訓練硬體**：作者使用 8 張 P100，訓練基本版花了約 12 小時，大型版花了約 3.5 天。換用其他硬體或改變模型規模，都要重新測量。
4. **不要混入後續結果**：BERT、GPT-2／3、T5、ViT、LLaMA、ChatGPT 的 benchmark **不屬於本 PDF**。
5. **與 CV foundations 分開記**：ResNet/YOLO 的 ImageNet／VOC 數字 **不能** 寫進 MT 證據表。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

**何時借用本篇？** 當系統需要 **序列元素之間的全域依賴**、且能接受 $O(n^2)$ attention 成本時，encoder–decoder Transformer 仍是教科書級起點。實作上先量 **單層 attention 的記憶體與延遲**，再談 BLEU 或下游分數。

**何時不要照搬？**

- 需要 **雙向上下文預訓練**（BERT 路線）或 **純 decoder 生成式預訓練**（GPT 路線）——任務與目標函數不同。
- 需要 **影像 patch 序列**（ViT）——模態與 inductive bias 不同。
- 想用英德翻譯的 **28.4 BLEU** 預測聊天產品的回答品質。
- 打算直接用 **tensor2tensor** 重跑實驗，卻還沒核對套件版本與資料前處理方式。

> **花花的判斷**
>
> 看 YOLO 時，我們同時看速度和偵測品質。看 Transformer 也一樣，除了翻譯得好不好，還要看花多少時間和算力才能訓練出來。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-10-30**：

- **論文**：[arXiv abs](https://arxiv.org/abs/1706.03762)、[PDF v7](https://arxiv.org/pdf/1706.03762v7)、[NeurIPS 2017 頁面](https://papers.nips.cc/paper/7181-attention-is-all-you-need) 可讀。
- **程式**：論文指出官方訓練與評估程式碼釋出於 [tensorflow/tensor2tensor](https://github.com/tensorflow/tensor2tensor)（Section 7）。該倉庫 README 目前標示 **deprecated**；歷史程式仍可閱讀，使用時須配合原始依賴與資料處理設定。本文的 WMT 數據採作者報告，並非獨立重跑；現代框架的移植版也不等同原始訓練環境。
- **資料**：WMT 2014 EN-DE（約 4.5M 句對）、EN-FR（36M 句）；需自行申請／下載當年預處理管線。

可以先拿幾組原文和譯文，讓編碼器和解碼器跑一次，再檢查解碼器能不能偷看後面的答案。這能驗證遮罩有沒有生效，離重現 28.4 BLEU 還有一段距離。

## 三個重點 / Three things to remember

1. **技術想法**：seq2seq transduction 用 **stacked self-attention + FFN** 取代 recurrence；positional encoding 補順序；控制點是 **並行 global attention**。
2. **證據**：Table 2——Transformer (big) **EN-DE 28.4**、**EN-FR 41.8 BLEU**；base **12 小時**／big **3.5 天**（8 張 P100）；訓練 FLOPs 低於多數 RNN/CNN SOTA。
3. **邊界**：這是 **MT encoder–decoder**，不是 BERT／GPT／ViT。AlexNet→ResNet→YOLO→Transformer 這條基礎方法主線，依序處理 CV 訓練、殘差網路、即時偵測與序列轉換。

## 延伸閱讀

若尚未讀過 CV 起點，可回到 [AlexNet（上）](/paper-reading/01-alexnet-paper-reading-part-1/)、[（下）](/paper-reading/02-alexnet-paper-reading-part-2/)、[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 與 [YOLO](/paper-reading/38-yolo-you-only-look-once/)。讀法見 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。本篇只討論**原始 Transformer**；下一篇 [InstructGPT](/paper-reading/40-instructgpt-human-feedback/) 處理預訓練後的人類回饋對齊，而不是新架構。BERT、GPT、T5、ViT 等後續方法刻意不展開。

## Primary sources

- [Vaswani et al., “Attention Is All You Need,” NeurIPS 2017 / arXiv:1706.03762 v7](https://arxiv.org/abs/1706.03762)
- [NeurIPS 2017 proceedings entry](https://papers.nips.cc/paper/7181-attention-is-all-you-need)
- [DOI 10.48550/arXiv.1706.03762](https://doi.org/10.48550/arXiv.1706.03762)
- [tensor2tensor repository](https://github.com/tensorflow/tensor2tensor)
