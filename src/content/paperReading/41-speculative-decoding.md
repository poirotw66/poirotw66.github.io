---
title: "推測解碼（Speculative Decoding）論文精讀：大小模型協作加速推論"
description: "Speculative decoding 如何讓小模型先打草稿、目標模型平行驗證，再用 rejection sampling 保持輸出分佈；並拆解加速成立的條件與成本。"
pubDate: 2026-08-28
updatedDate: 2026-10-30
tldr:
  - "小模型先寫幾個 token，大模型一次檢查整段。碰到第一個不接受的 token，就按修正後的機率重新抽樣。這樣可以保留大模型原本的輸出分布。"
  - "Algorithm 1 + Theorem 3.8：接受率 α 與草稿長度 γ 決定每輪目標模型呼叫產出幾個 token。Table 2：T5-XXL 11B + T5-small 77M，WMT EnDe 3.4X（temp=0）／2.6X（temp=1）；CNN/DM 3.1X／2.3X；batch=1、單顆 TPU-v4、對 T5X baseline。"
  - "推測解碼需要合適的草稿模型和閒置的運算資源。系統如果大部分時間都花在等記憶體傳輸，就有機會利用這段時間多做一些計算。"
audience:
  - "想了解如何在不改變輸出分布的前提下加快推論的開發者。"
  - "想評估 T5 實驗中 2 到 3 倍的加速效果，能否在自己的服務上重現的技術主管。"
tags: ["Paper Reading", "Speculative Decoding", "Inference", "Transformer", "NLP", "Deep Learning"]
image: "/paperReading/41-speculative-decoding/title_image.webp"
field: "NLP"
difficulty: "intermediate"
showToc: true
topics:
  - sequence-modeling-foundations
paper:
  title: "Fast Inference from Transformers via Speculative Decoding"
  authors:
    - "Yaniv Leviathan"
    - "Matan Kalman"
    - "Yossi Matias"
  year: 2023
  venue: "ICML 2023 (arXiv 2211.17192 v2)"
  links:
    pdf: "https://arxiv.org/pdf/2211.17192v2"
    arxiv: "https://arxiv.org/abs/2211.17192v2"
    doi: "https://doi.org/10.48550/arXiv.2211.17192"
    project: "https://arxiv.org/abs/2211.17192v2"
series:
  id: "speculative-decoding"
  title: "Speculative Decoding 原始論文精讀"
  part: 1
  totalParts: 1
---

讀法可搭配 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。在本站的基礎方法主線中，本篇接在 [InstructGPT](/paper-reading/40-instructgpt-human-feedback/) 之後。InstructGPT 處理 post-pretraining 對齊；Speculative Decoding 則在凍結目標模型權重的前提下，用「草稿＋平行驗證」加速推論，並以牆鐘加速比與接受率 $\alpha$ 作為核心證據。

[YOLO](/paper-reading/38-yolo-you-only-look-once/) 同樣把延遲視為一級指標，但兩篇的實驗不能混用：本篇證據來自 T5-XXL 解碼，不是 VOC mAP。更早的基礎篇章可由 [AlexNet](/paper-reading/01-alexnet-paper-reading-part-1/)、[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 與 [Transformer](/paper-reading/39-attention-is-all-you-need/) 依序讀起。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：大型自迴歸 Transformer 要產生 $K$ 個 token，通常就得依序執行 $K$ 次前向運算。每一步都可能花不少時間等記憶體傳輸，這時處理器還有餘力做其他運算（Section 1）。
- **核心洞見**：**Speculative Decoding**——小模型 $M_q$ 先自迴歸產生 $\gamma$ 個草稿 token，目標模型 $M_p$ **一次平行** 計算 prefix 到各草稿位置的分佈 $p_1,\ldots,p_{\gamma+1}$，再用 **speculative sampling**（接受／拒絕判定 + 殘差分佈修正）決定接受幾個草稿：首次拒絕時從殘差分佈補一個修正 token，全接受時則從目標下一步分佈多抽一個 token。控制點是 **無損平行驗證** 對 **逐步單模型解碼**；輸出分佈與只用 $M_p$ **完全相同**（Algorithm 1、Appendix A.1）。
- **關鍵證據**：T5-XXL **11B** 作 $M_p$，現成 T5-small **77M** 作 $M_q$，對 T5X baseline、**batch=1**、**單顆 TPU-v4**（Table 2）：WMT EnDe **3.4X**（temp=0，$\gamma=7$，$\alpha=0.75$）／**2.6X**（temp=1，$\alpha=0.62$）；CNN/DM **3.1X**／**2.3X**。摘要與 Section 4 亦報告相對 T5X 的 **2X–3X** 區間。
- **主要限制**：需要 **符合任務的 draft model**，硬體也必須能在一輪目標模型計算中平行驗證多個草稿位置；總 **算術操作數可能上升**（Section 3.4、6）。論文在 Google 的 T5X 上測試，其他推論框架和硬體還得另測。

**推測解碼能保留目標模型的輸出分布，卻不保證每次都會加速。** 小模型寫草稿也要時間。如果大模型經常在第一個 token 就不接受，反而會比直接解碼更慢。

> **花花的一句話**
>
> 假如小模型連寫三個 token，大模型一次就全接受，還能順手多產生一個。這一輪只等大模型算一次，就得到四個 token。

## 版本與閱讀範圍 / Version and reading scope

本文讀的是 [Leviathan et al., ICML 2023](https://proceedings.mlr.press/v202/leviathan23a.html) 對應的 [arXiv:2211.17192 v2](https://arxiv.org/abs/2211.17192v2)（2023-05-18 修訂）。arXiv v2 頁面標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。作者順序以 v2 為準：**Yaniv Leviathan、Matan Kalman、Yossi Matias**（**Leviathan 與 Kalman 同等貢獻**）。

除摘要外，本文核對 Section 2 演算法與 speculative sampling、Section 3 接受率／牆鐘分析（Theorem 3.8、Figure 2–5、Table 1）、Section 4 T5-XXL 實驗（Table 2–3）、Section 6 限制，以及截至 **2026-08-28** 的論文 PDF 可讀性。GPTQ／AWQ、FlashAttention TFLOPS、vLLM、Medusa、EAGLE、Lookahead 數字，**都不**回填。

## 讀者真正要回答的問題

當你已有一個訓練好的大型自迴歸模型 $M_p$，解碼延遲是產品瓶頸時，該繼續 **逐步用 $M_p$ 取樣**，還是用 **較小 $M_q$ 打草稿再讓 $M_p$ 平行驗證**？Leviathan et al. 選後者，並用 **分佈等價證明** 與 **T5-XXL 牆鐘表** 同時報告取捨。

**為什麼讓小模型先猜，最後仍能保留大模型的輸出分布？** 先看抽樣規則，再把接受率 $\alpha$、草稿長度 $\gamma$ 和草稿成本放進公式，算算每輪平均能產生幾個 token、實際能省多少時間。

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接支持** | Figure 1 無條件生成示意（綠=接受草稿、紅=拒絕、藍=修正）；Algorithm 1；Equation (1) 期望產出 token 數；Theorem 3.5 $\beta=1-D_{LK}(p,q)$、Corollary 3.6 $\alpha=E(\min(p,q))$；Theorem 3.8 牆鐘加速公式；Table 1 理論 speed/ops；Table 2 T5-XXL 實測；Table 3 多任務 $\alpha$；Figure 5 encoder-decoder trace。 |
| **作者主張** | 大模型解碼可透過 speculative execution 加速且 **不改輸出分佈**；記憶體頻寬瓶頸下額外並行划算；現成小 Transformer 作 $M_q$ 即可 2X–3X；n-gram 等 negligible-cost draft 仍有非零 $\alpha$。 |
| **論文未證明** | 任意硬體上的 vLLM／TensorRT-LLM SLA；GPTQ／AWQ 量化品質；Medusa／EAGLE 學習式 draft head；FlashAttention 核心優化；需重訓或改架構的 adaptive computation 在 **相同分佈** 下的優勢。 |
| **Bloss0m 工程判斷** | 把本篇放在基礎方法主線的無損推論效率段落，接在 InstructGPT 之後。延遲的比較方式可參考 [YOLO](/paper-reading/38-yolo-you-only-look-once/)；模型架構與後續程序的差異則可對照 [InstructGPT](/paper-reading/40-instructgpt-human-feedback/)。GPTQ WikiText、vLLM tokens/s 與 Medusa 接受率不屬於 Table 2。 |

## 先前方法為何不足 / Why the previous approach is insufficient

標準自迴歸解碼每產生一個 token，就要呼叫一次 $M_p$。產生 $K$ 個 token 得依序呼叫 $K$ 次。即使每一步的運算量不大，反覆讀取權重與 KV 快取也可能佔去大部分時間（Sections 1、5）。

常見加速路線與本篇差異：

- **蒸餾／量化／改架構**（Hinton et al.、Hubara et al.、So et al.）：通常 **改模型或重訓**，輸出分佈 **不保證** 與原 $M_p$ 相同。
- **Adaptive computation / early exit**（Han et al.、Schwartz et al.）：用啟發式跳步，**不保證** 與 $M_p$ 相同分佈。
- **Blockwise Parallel Decoding、SAD**（Stern et al.、Sun et al.）：需 **額外訓練** 或限制於 greedy／複製輸入，非一般 stochastic 無損設定。
- **只用 $M_p$ 的 greedy／nucleus 解碼**：分佈正確但 **無法** 把多 token 驗證併到一次 $M_p$ 呼叫。

[InstructGPT](/paper-reading/40-instructgpt-human-feedback/) 解的是 **對齊訓練**；[Transformer](/paper-reading/39-attention-is-all-you-need/) 解的是 **序列轉換架構**——它們都沒處理 **不改權重的解碼牆鐘**。

> **花花的工程提醒**
>
> 「用小模型幫忙」若走蒸餾，你得到的是 **另一個分佈**；Speculative Decoding 的賣點是 **接受／拒絕與殘差修正共同保持 $M_p$ 分佈**——但 Table 2 仍是 T5 任務，不是 ChatGPT 產品延遲。

## 核心直覺 / Core intuition

先不要背 Algorithm 1。想像目標模型 $M_p$ 正在續寫一段英文摘要：

**標準解碼**：$M_p$ 算一步 → 取樣 token $t_1$ → 再算一步 → $t_2$ → … 每步都要等 $M_p$ 完整前向。

**Speculative Decoding**：便宜得多的 $M_q$（例如 T5-small）先 **連猜** $\gamma$ 個 token $x_1,\ldots,x_\gamma$；接著把整段草稿交給 $M_p$，在 **一次可平行化的目標模型計算** 中取得各位置的分佈 $p_1,\ldots,p_{\gamma+1}$。再對每個 $x_i$ 做 rejection test：以機率 $\min(1, p_i(x_i)/q_i(x_i))$ 接受；第一個被拒的 $i$ 處，從調整分佈 $p'=\mathrm{norm}(\max(0,p-q))$ 再抽一個修正 token。**拒絕條件下的 $p'$ 本身不等於 $p$；接受與拒絕兩條路徑合起來，才得到 $p$ 的邊際分佈**（Appendix A.1）。全接受則再從 $p_{\gamma+1}$ 抽一個額外 token。

要比較這三種做法，先看最後由誰決定輸出。

- **只用 $M_p$ 逐步解碼（baseline）**：分佈正確，牆鐘 = $K$ 次序列 $M_p$。
- **Speculative Decoding（本篇）**：分佈仍正確（Appendix A.1），牆鐘取決於每輪 **接受幾個草稿**。
- **蒸餾成小模型單獨部署**：可能更快，但 **不再是 $M_p$ 的分佈**；與本篇問題定義不同。

## 用一個例子看懂完整流程 / A worked example

以下用簡化 **T5 英→德翻譯** 走 **Algorithm 1 一輪**（Bloss0m 教學例，非 Table 2 列號）。

1. **Input**：encoder 已編碼英文句；decoder prefix 為 `<s> Die`（已生成部分德文）。
2. **Intermediate representation**：$M_q$=T5-small 自迴歸產生 $\gamma=3$ 個草稿，例如 `Katze / schläft / gut`；同時準備好各步 $q_i$。
3. **Model or system decision**：$M_p$=T5-XXL **平行** 計算 $p_1,p_2,p_3,p_4$。假設 `Katze`、`schläft` 通過 rejection test（$r_i \le p_i(x_i)/q_i(x_i)$），第三個 `gut` 被拒；從 $p'=\mathrm{norm}(\max(0,p_3-q_3))$ 抽得修正 token `friedlich`。
4. **Output**：新 prefix `<s> Die Katze schläft friedlich`（本輪 **2 個接受的草稿 + 1 個修正 token**）。
5. **Likely failure point**：若 $M_q$ 與 $M_p$ 分佈差太遠（$\alpha$ 低），幾乎每輪只產 **1 個** token，還要付 $M_q$ 的 $\gamma$ 次成本——**比 baseline 更慢**（Corollary 3.9：在該理論模型下，$\alpha>c$ 保證存在能加速的 $\gamma$，不是任意 $\gamma$ 都會更快）。draft 與 target 的**任務分佈不匹配**也可能壓低 $\alpha$。Algorithm 1 則要求 $p$、$q$ 定義在同一 token 詞彙空間；不同 tokenizer 的機率不能未經對齊就直接代入接受率與殘差公式（Section 2、Appendix A.1）。

## 技術機制 / Technical mechanism

### Speculative sampling（Section 2.3）

要從 $p(x)$ 取樣，改從 $q(x)$ 提案 $x$：若 $q(x)\le p(x)$ 則接受；若 $q(x)>p(x)$ 則以機率 $1-p(x)/q(x)$ 拒絕，並從 $p'(x)=\mathrm{norm}(\max(0,p(x)-q(x)))$ 重抽。Appendix A.1 證明邊際分佈仍為 $p(x)$。

### Algorithm 1：一輪解碼（Section 2.1–2.3）

- 輸入：$M_p, M_q, prefix$。
- $M_q$ 自迴歸產生 $x_{1..\gamma}$ 與 $q_i$。
- $M_p$ **平行** 計算 $p_1,\ldots,p_{\gamma+1}$。
- 令 $n$ 表示這一輪連續接受的草稿數：若第 $i$ 個草稿首先被拒，則 $n=i-1$；若全部通過，則 $n=\gamma$。
- 若 $n<\gamma$，從調整後的 $p_{n+1}$ 抽修正 token $t$；否則從 $p_{\gamma+1}$ 抽 $t$。
- 輸出：prefix + 接受的 $x_{1..n}$ + $t$（至少產生 **1** 個新 token；整個抽樣流程保持目標分佈）。

### 接受率與期望產出（Section 3.1–3.2）

接受率 $\beta_{x_{<t}} = \Pr[\text{接受 } x_t \sim q]$；$\alpha = E(\beta)$。在 i.i.d. 簡化下，每輪期望產出 token 數：

$$
E(\#\ \text{generated tokens}) = \frac{1-\alpha^{\gamma+1}}{1-\alpha}
$$

Theorem 3.5：對固定 prefix，$\beta=\sum_x\min(p(x),q(x))=1-D_{LK}(p,q)$；此處 $D_{LK}$ 為總變異距離，而不是 KL divergence。Corollary 3.6 再對 prefix 取期望，得到 $\alpha=E[\beta]$——**$M_q$ 越貼近 $M_p$，接受率通常越高**。

### 牆鐘加速（Theorem 3.8，Section 3.3）

設 $c$ = 單次 $M_q$ 步驟時間／單次 $M_p$ 步驟時間。沿用 i.i.d. 接受率假設，並假設驗證多個位置不增加單次目標模型牆鐘時間；在足夠長的生成下，每輪 Algorithm 1 成本 $\approx T(c\gamma + 1)$，期望產出上式 token 數，得牆鐘改善因子：

$$
\frac{1-\alpha^{\gamma+1}}{(1-\alpha)(\gamma c + 1)}
$$

Section 3.3 討論草稿成本很小的情況，但 $c$ 必須依模型與實作量測。Appendix A.3／Table 4 對 T5-XXL 報告 T5-small 的 $c=0.02$、T5-base 的 $c=0.04$、T5-large 的 $c=0.11$；因此不能把 $c<0.05$ 套到所有草稿模型。

![Speculative Decoding 論文 Figure 1：無條件語言模型生成示意，綠色為 $M_q$ 被 $M_p$ 接受的草稿。](/paperReading/41-speculative-decoding/paper/figure-1-speculative-illustration.webp)

*Figure 1，論文 Section 1：speculative decoding 示意（綠=接受、紅=拒絕、藍=修正）。原圖見 [arXiv PDF Figure 1](https://arxiv.org/pdf/2211.17192v2#page=2)。圖檔裁自 arXiv v2 PDF，保留完整示意與原圖說；原作為 Leviathan、Kalman、Matias，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，此處僅裁去頁面其他內容。*

![Speculative Decoding 論文 Figure 2：Algorithm 1 期望產出 token 數隨 $\alpha$ 與 $\gamma$ 變化。](/paperReading/41-speculative-decoding/paper/figure-2-expected-tokens-vs-alpha.webp)

*Figure 2，論文 Section 3.1：$E(\#\ \text{tokens})$ vs $\alpha$（Equation 1）。原圖見 [arXiv PDF Figure 2](https://arxiv.org/pdf/2211.17192v2#page=3)。擷取與授權說明同 Figure 1。*

## 如何解讀實驗結果 / How to read the evidence

### Table 2：T5-XXL 牆鐘（Section 4.1）

**問題**：相對 **T5X baseline**，現成小 T5 作 $M_q$ 能否在維持輸出分布的前提下，讓速度提高到原來的 **2–3 倍**？**控制**：$M_p$=T5-XXL **11B**；任務 WMT EnDe 與 CNN/DM 摘要；**batch=1**；**單顆 TPU-v4**；既有 checkpoint；argmax（temp=0）與標準取樣（temp=1）。**觀察**：T5-small（77M）整體最佳——EnDe **3.4X**（$\gamma=7,\alpha=0.75$）／**2.6X**（$\gamma=7,\alpha=0.62$）；CNNDM **3.1X**（$\gamma=5,\alpha=0.65$）／**2.3X**（$\gamma=5,\alpha=0.53$）。T5-large $\alpha$ 更高但 $c$ 更大，speedup 反而較低（兩個任務、兩種溫度合計 **1.4X–2.2X**）。**邊界**：**Google 內部 T5X 實作**；不是開源 vLLM 預設；LaMDA 137B 僅報 $\alpha$（Table 3），非 Table 2 牆鐘。

![Speculative Decoding 論文 Table 2：T5-XXL 11B 實測加速（節錄）。](/paperReading/41-speculative-decoding/paper/table-2-t5-xxl-speedups.webp)

*Table 2，論文 Section 4.1：T5-XXL empirical walltime。原表見 [arXiv PDF Table 2](https://arxiv.org/pdf/2211.17192v2#page=6)。保留表頭、全部十二列與原表說。授權說明同 Figure 1。*

### Table 3 與 Figure 1 小模型實驗

**問題**：$\alpha$ 如何隨 $M_q$ 大小與取樣溫度變化？**觀察**：GPT-like **97M** $M_p$ + **6M** $M_q$ 在 lm1b 上 $\alpha \approx 0.88$–**0.89**（Table 3）；Figure 1 例句 **38 token** 僅 **9** 次 $M_p$ 序列呼叫。**邊界**：lm1b 無條件生成 **不等於** 生產對話 SLA。

### Figure 5：encoder-decoder trace（Section 3.5）

**問題**：草稿長度 $\gamma$ 如何影響兩個模型各自花的時間？**觀察**：相對標準解碼（整段紫色 $M_p$），$\gamma=3$／$7$ 以多段藍色 $M_q$ 換較少的紫色 $M_p$ 區塊。**邊界**：示意圖，不是 benchmark 表。

![Speculative Decoding 論文 Figure 5：encoder-decoder 堆疊的簡化 trace（$\gamma=3$ vs $7$ vs baseline）。](/paperReading/41-speculative-decoding/paper/figure-5-trace-diagram.webp)

*Figure 5，論文 Section 3.5：簡化 trace diagram。原圖見 [arXiv PDF Figure 5](https://arxiv.org/pdf/2211.17192v2#page=6)。保留完整 trace、圖例與原圖說。授權說明同 Figure 1。*

### Table 1：理論 speed vs ops（Section 3.5）

**問題**：高 $\alpha$ 與大 $\gamma$ 的 **代價**？**觀察**：例如 $\alpha=0.9,\gamma=10$ 理論 speed **6.86X** 但 ops **1.60X**。**邊界**：假設 $c=\hat{c}=0$；實機需代入 Theorem 3.8。

## 消融與設計選擇 / Ablations

- **草稿模型的大小**：表 2、3、4 顯示，較大的草稿模型通常能提高接受率 $\alpha$，但每次產生草稿的相對成本 $c$ 也會增加。在表 2 的 T5-XXL 實驗中，T5-small 帶來最大的加速幅度。
- **草稿長度 $\gamma$**：先估計接受率 $\alpha$ 和相對成本 $c$，再試算哪種長度能省下最多時間。當成本不變時，接受率越高，通常就越值得多寫幾個 token（第 3.5 節、圖 3）。
- **取樣溫度**（Table 2）：**temp=0（argmax）** 的 $\alpha$ 與 speedup **高於** temp=1——分佈越尖銳，草稿越易與 $M_p$ 一致。
- **Negligible-cost draft**（Section 3.6）：EnDe bigram $M_q$ 仍有 $\alpha \approx 0.2$，理論 **1.25X**（$\gamma=3$）——低但 **非零**。

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

1. **算力前提**：硬體需能在一輪 $M_p$ 計算中 **平行驗證 $\gamma+1$ 個位置**；若系統已受算力而非記憶體頻寬限制，額外工作可能無法換得牆鐘加速（Section 6）。
2. **總操作數**：低 $\alpha$ 時 **浪費** $M_p$ 平行計算與 $M_q$ 草稿（Theorem 3.11）。
3. **Draft 品質**：$M_q$ 必須使用相容的 token 空間，並在目標任務上近似 $M_p$ 的分佈；演算法不要求兩者同一架構，但論文主要測試同一家族模型，跨模態或跨任務未驗證。
4. **硬體年代**：**單顆 TPU-v4**、T5X——2026 GPU 叢集需重測。
5. **不要混入後續結果**：vLLM、TensorRT-LLM、GPTQ、Medusa、EAGLE、FlashAttention 的 benchmark **不屬於本 PDF**。
6. **與對齊／CV 分開**：InstructGPT 勝率、WMT BLEU（Transformer）、YOLO mAP **不能** 寫進 Table 2。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

**何時借用本篇？** 當 **(a)** 你必須保留 $M_p$ 的 **確切取樣分佈**，**(b)** 解碼受 **記憶體頻寬** 限制而算力有餘，**(c)** 有 **同族小 checkpoint** 可作 $M_q$，且延遲是產品指標（呼應 [YOLO](/paper-reading/38-yolo-you-only-look-once/) 把成本放上表）。

**何時不要照搬？**

- 如果首要目標是省記憶體，而且可以接受輸出分布改變，可考慮蒸餾或量化。
- 找不到合適的草稿模型 $M_q$，或預估接受率 $\alpha$ 太低，省下的時間抵不過產生草稿的成本。
- GPU 的算力已經用滿，同時驗證多個位置也無法縮短實際等待時間。
- 服務需要保證 p99 延遲。表 2 的 3.4 倍加速是在單顆 TPU-v4 上用 T5X 做英德翻譯的結果，實際部署時仍須另測。
- 混淆 **Medusa/EAGLE 學習式 draft** 與本篇 **speculative-sampling 無損契約**。

> **花花的判斷**
>
> 「無損」指的是每個可能的輸出仍有相同的機率出現。**即使機率完全相同，兩次隨機抽樣也可能寫出不同的句子。**

## Artifact 與可重現性 / Artifacts and reproducibility

截至 2026-10-30：

- **論文**：[arXiv abs](https://arxiv.org/abs/2211.17192v2)、[PDF v2](https://arxiv.org/pdf/2211.17192v2)、[ICML 2023 proceedings](https://proceedings.mlr.press/v202/leviathan23a.html) 可讀。
- **程式**：論文使用 T5X 實作（Section 4.1），但未在原文提供獨立實驗套件的下載連結。公開 [T5X](https://github.com/google-research/t5x) 是模型訓練與推論框架，不能據此推定可直接重現 Table 2 的全部設定。
- **模型**：[T5X 官方模型目錄](https://github.com/google-research/t5x/blob/main/docs/models.md) 提供 T5 v1.1 checkpoint 位置；預訓練 checkpoint 不等於論文全部下游任務微調 checkpoint，T5-XXL 11B 仍需相應資源。

先用小型 GPT 或 T5 實作演算法 1。多跑幾輪，記錄每輪連續接受的草稿長度 $n$，再測目標模型能否同時驗證多個位置。若要重現表 2 在 WMT 英德翻譯上測得的 3.4 倍加速，還得用相同的 T5-XXL、T5-small、單顆 TPU-v4 和 T5X 基準，將批次大小設為 1、溫度設為 0，每輪產生 7 個草稿 token。

## 三個重點 / Three things to remember

1. **技術想法**：小模型 $M_q$ 先寫草稿，目標模型 $M_p$ 一次驗證多個位置。推測取樣的接受與修正規則能保留 $M_p$ 原本的輸出分布。
2. **證據**：表 2 在單顆 TPU-v4 上以 T5X 為基準，批次大小為 1。T5-XXL 搭配 T5-small 時，在溫度 0 和 1 下，英德翻譯分別加速 3.4 倍和 2.6 倍，CNN/DM 摘要則為 3.1 倍和 2.3 倍。圖 2 和定理 3.8 解釋了接受率、草稿長度和相對成本如何影響速度。
3. **邊界**：方法需要 draft model 與並行算力，且不是 GPTQ／vLLM／Medusa。基礎方法主線從 CV、序列轉換、對齊走到本篇，這裡處理的是**推論效率**。

## 延伸閱讀

若尚未讀過對齊節點，回到 [Transformer](/paper-reading/39-attention-is-all-you-need/) 與 [InstructGPT](/paper-reading/40-instructgpt-human-feedback/)。讀法見 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。若要對照 **把延遲寫進證據表** 的 CV 類比，讀 [YOLO](/paper-reading/38-yolo-you-only-look-once/)。

## Primary sources

- [Leviathan et al., “Fast Inference from Transformers via Speculative Decoding,” ICML 2023 / arXiv:2211.17192 v2](https://arxiv.org/abs/2211.17192v2)
- [ICML 2023 proceedings entry](https://proceedings.mlr.press/v202/leviathan23a.html)
- [DOI 10.48550/arXiv.2211.17192](https://doi.org/10.48550/arXiv.2211.17192)
