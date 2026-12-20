---
title: "FinRank 論文精讀：金融文件檢索與重排序評測"
description: "兩份財報的用詞幾乎一樣，檢索系統能找對公司和年份嗎？從 FinRank 看候選段落、容易混淆的負例和篩選規則如何影響金融文件檢索。"
pubDate: 2026-08-11
updatedDate: 2026-08-11
tldr:
  - "同一家公司的舊年報、別家公司的財報附註，都可能用上問題裡的關鍵字。FinRank 測試檢索器能否分辨這些看似正確的段落。"
  - "把不同公司的段落放在一起檢索，e5-mistral-7b-instruct 的 Recall@10 為 44.8，BM25 為 32.1。先用文件欄位篩選，BM25 可達 55.0，代價是可能把正確段落也排除。"
  - "FinRank 測試檢索器找不找得到正確段落、能否分辨相似的錯誤段落。生成的答案是否忠於原文、系統上線後表現如何，還要另外測試。"
audience:
  - "正在建置企業搜尋、金融 RAG 或文件問答平台的 AI 與資料工程師"
  - "負責評估召回率、文件篩選規則、負例難度與資料切分風險的技術主管"
tags: ["Paper Reading", "RAG", "Information Retrieval", "Enterprise AI", "Benchmark"]
image: "/paperReading/18-finrank-evidence-grounded-rag/title_image.webp"
field: "NLP"
difficulty: "intermediate"
showToc: true
topics:
  - retrieval-rag
paper:
  title: "FinRank: A Financial Document Retrieval Benchmark for Evaluating Embedding and Reranking Models"
  authors:
    - "Sasan Mansouri"
    - "Daniel Saad"
    - "Mark Wahrenburg"
    - "Manu Weissel"
    - "Fabian Woebbeking"
  year: 2026
  venue: "arXiv 2608.07400 v1 (2026-08-07; not peer reviewed)"
  links:
    pdf: "https://arxiv.org/pdf/2608.07400v1"
    arxiv: "https://arxiv.org/abs/2608.07400"
    code: "https://github.com/datanxt/FinRank"
series:
  id: "finrank"
  title: "金融檢索評測"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文 / The paper in 90 seconds

- **問題：** 問的是今年營收，找回來的卻是去年的數字。同一個詞可能出現在不同公司、年度或財報附註裡。就算先按文件欄位篩選，也可能誤刪正確段落。FinRank 要測的是，檢索器能否從這些相似段落中找出真正支持答案的那一段。
- **核心想法：** 作者整理了 1,185 組人工撰寫的問答、5,230 個不重複的段落和 6,021 個容易混淆的負例（hard negatives）。接著換公司、換年份、改寫問題，看看檢索器還能不能找對資料。
- **最重要證據：** 在混合語料庫裡，e5-mistral-7b-instruct 的 Recall@10 為 44.8，BM25 為 32.1。先篩選文件再用 BM25，分數升到 55.0，但也可能因為只記錄段落第一次出現時的來源而誤刪正確段落（Section 7.1）。把隨機負例換成容易混淆的負例後，成對比較的正確率下降了 13.0–20.5 個百分點（Section 7.3）。
- **主要限制：** 論文沒有檢查生成的答案是否正確、引用是否恰當、內容是否忠於原文。資料主要來自 2024–2025 年美國公司的 10-K 和 10-Q 文件，各版本對資料分布的描述也有出入。

## 先知道什麼 / What to know first

每個問題都有一段能支持答案的原文。Recall@10 看的是這一段有沒有排進前十名。成對比較正確率（pairwise accuracy）則把正確段落和容易混淆的錯誤段落放在一起，看檢索器能不能把正確的排在前面。兩項指標都不檢查最後生成的答案。

你也需要區分三種資料：

1. **In-record candidates：** 同一份申報文件內的候選段落，較接近「在一份文件內找答案」。
2. **Pooled corpus：** 把不同公司的文件放在一起搜尋，看看系統還能不能找對公司和年份。
3. **Hard negatives：** 用詞與問題高度相似，卻無法支持答案的段落。這類負例比隨機挑選的段落更接近實際使用時會碰到的錯誤。

[BM25 精讀](/paper-reading/13-bm25-wins-at-scale)討論語料庫變大時，檢索方法的表現如何改變。[RubricRanker 精讀](/paper-reading/17-rubric-ranker-deep-research)則討論評分規則如何影響排序。FinRank 接著問：如果把最容易選錯的段落也放進來，原本的排名還站得住腳嗎？

## 既有方法為什麼不夠 / Why the previous retrieval approach is insufficient

只在小型文件集裡隨機挑錯誤段落，模型可能憑關鍵字就拿到高分。換成另一家公司同一年的財報，還能答對嗎？總分也無法告訴你問題出在哪一步。可能一開始就沒收錄正確段落，也可能是篩選時誤刪了，或排序時輸給了別的段落。

## 核心直覺 / Core intuition

一般相似度檢索的直覺是：問題與段落越像，段落越可能是答案。FinRank 的挑戰是把這個直覺推到它會失效的地方：

- **公司對嗎？** 「operating segments」可能在多家公司的 10-K 中都出現，但問的是 JNJ，不是 LLY。
- **年度對嗎？** 同一家公司不同年度的財務數字都合理，卻不一定回答當年的問題。
- **段落出處對嗎？** 財報附註、風險因素與管理層討論可能共享詞彙，只有其中一段真正承載答案。
- **改寫後還是同一個問題嗎？** 69% 的問題有改寫版本。改寫能補充口語問句漏掉的細節，也可能不小心改了公司、年份或要查的欄位。

比較向量檢索和 BM25 前，先問三件事。候選段落裡有正確答案嗎？排序器能把它排到前面嗎？生成器能忠實引用它嗎？FinRank 主要回答前兩個問題。

> **花花的工程提醒**
>
> 把今年的財報換成同一家去年的財報，檢索器還分得出來嗎？看到很高的 Recall@10，先查查每個段落出自哪家公司、哪一年、哪份文件，再看測試裡有多少這種容易選錯的例子。

## 走一個例子 / Worked example

論文 Appendix E 的例子問的是「J&J（JNJ）在 2024 會計年度有哪些營運部門？」答案在 JNJ 的公司概覽裡，但另一家公司 LLY 的財報附註 19 也用了類似的詞。檢索器會選哪一段？

1. **輸入問題**：就算要改寫查詢，也得保留公司代號 JNJ 和會計年度 FY2024。
2. **找出候選段落**：JNJ 和 LLY 的段落都可能提到「segments」，年份和業務用語也可能相同。
3. **排序**：除了語意相似度，也要核對公司、期間和原始文件。若篩選器只看段落第一次出現時的來源，正確的 JNJ 段落可能在排序前就被刪掉了。
4. **檢查輸出**：JNJ 那段有排進前十名嗎？這是 Recall@10 要看的。它排在 LLY 那段之前嗎？這才是成對比較要看的。
5. **找出錯因**：只認得「segments」的模型可能選中 LLY。篩選器也可能把 JNJ 那段先排除了，剩下的選項雖少，卻沒有正確答案。

即使找到了 JNJ 的公司概覽，生成器還是可能引錯段落、抄錯數字，或在資料互相矛盾時硬給答案。這些都超出 FinRank 的評測範圍。

## 技術機制 / Technical mechanism

FinRank 的資料與評測流程可以拆成四步：

1. **編寫問題並標註段落**：作者從 22 家美國製藥、石油天然氣和汽車公司在 2024–2025 年提交的 10-K 和 10-Q 文件中，整理出 1,185 組問答，逐題標出支持答案的原文，另挑出 6,021 個容易混淆的負例。

![FinRank Figure 1：依公司、文件和年度將 6,021 個容易混淆的負例分類。](/paperReading/18-finrank-evidence-grounded-rag/figure-1-hardneg-taxonomy.svg)

*Figure 1，論文 Section 3.3 的 Hard Negatives 分類法：依據負例來源段落與原問題實體、申報年度及披露主題的語義關係劃分，呈現跨公司、跨年度與同文檔不同 Note 的混淆維度。[原始 Figure 1 anchor](https://arxiv.org/html/2608.07400v1#S3.F1)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.07400v1/fig_hardneg_taxonomy.svg)。原論文標示為 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 授權。*

2. **合併語料**：保留每題原有的候選段落，再去除重複內容，合併成 5,230 段的語料庫。這樣就能比較兩種搜尋難度：已知正確文件時在裡面找答案，以及混合多家公司文件後再找答案。

![FinRank Figure 2：FinRank 1,185 筆問答記錄在產業、難度與推理類型上的分佈構成。](/paperReading/18-finrank-evidence-grounded-rag/figure-2-composition.svg)

*Figure 2，論文 Section 4 的資料集構成分析：展示 1,185 筆金融檢索任務在 (a) 產業領域（醫療、能源、汽車等）、(b) 難度等級、(c) 推理類型（數值計算、事實對比、條款引用等）的完整分佈。[原始 Figure 2 anchor](https://arxiv.org/html/2608.07400v1#S4.F2)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.07400v1/fig_composition.svg)。原論文標示為 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 授權。*

3. **比較檢索器**： Section 6.1 比較 TF-IDF、BM25、all-mpnet-base-v2、cross-encoder、bge-large、finance-adapted embedder 與 e5-mistral-7b-instruct 等基線；文中也固定 512-token truncation，避免不同模型看見不同長度的輸入。
4. **分組比較**：作者用了五種資料切分方式，並比較改寫問題前後、BM25 加上欄位篩選前後，以及隨機負例和困難負例之間的差異。

這些比較讓人看得出，換了候選段落、提高負例難度，或在排序前先篩選文件，哪一步最影響結果。

## 如何讀證據 / How to read the evidence

### Pooled retrieval：Recall@10 到底回答什麼

Section 3.6 將不同文件的段落放在一起。各模型面對相同的問題、標準答案和候選段落。e5-mistral-7b-instruct 的 Recall@10 為 44.8，BM25 為 32.1（Section 7、Figure 3、Table 4）。也就是說，在相同的截斷設定下，前者更常把正確段落排進前十名。換了公司、語言或長文件的切分方式，差距可能改變。

![FinRank Figure 3：已執行的 retrieval baseline 與 hard-negative 對比](/paperReading/18-finrank-evidence-grounded-rag/figure-3-executed-baselines.png)

*圖｜原文 Figure 3（Section 7）：上半部是 pooled retrieval 的 Recall@k，下半部是 curated hard negatives 與 random negatives 的 pairwise accuracy。來源：[FinRank v1 Figure 3](https://arxiv.org/html/2608.07400v1#S7.F3)；原論文標示為 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。*

### Metadata filter：高分是否可能是風險訊號

Section 7.1 中，BM25 先依文件欄位篩選，Recall@10 就升到 55.0。大量不相關的段落先被排除，排序自然容易些。但同一段文字可能出現在多份文件裡。如果系統只保留它第一次出現時的來源，後來查其他文件時就可能誤刪這一段。因此還要看兩個數字：有多少段落的來源欄位完整？多少正確段落被誤刪？

### Hard negatives：接近生產錯誤的壓力測試

把隨機負例換成刻意挑選的相似段落，成對比較的正確率下降了 13.0–20.5 個百分點（Section 7.3、Table 5）。這表示關鍵字相同時，模型仍可能分不清公司、年份和段落出處。分數差距反映的是測試難度改變，不能直接拿來估算上線後的出錯率。

### Generalization 與資料品質

論文主文說 10-K 約佔 87%，公開資料摘要則寫 88%，兩者的版本差異還待釐清（Appendix A、Sections 3.2–3.5）。約 75% 的資料來自 2025 年，約四分之三的問題屬於質性問題。資料只由一人標註，無法比較不同標註者的判斷是否一致。另外，442 個困難負例（約 7.3%）與其他題目的正確段落逐位元組相同。切分資料時要檢查這些段落是否橫跨訓練集和測試集，否則很難判斷測試是否獨立。

## 證據地圖 / Evidence map

- **論文直接支持：** FinRank 的資料規模、pooled corpus、baseline 清單、Recall@10、pairwise accuracy、五種 split 與 hard-negative 對比；定位點是 Sections 3.6、6.1、7、7.1、7.3，以及 Appendix A。
- **作者的解讀：** 相似的錯誤段落更容易暴露排序問題。按文件欄位篩選雖然能提高召回率，也可能誤刪正確段落。
- **論文未驗證：** 作者沒有測試生成答案、引用正確性、是否忠於原文、讀者偏好、線上延遲或金融決策風險。因此不能從檢索分數判斷哪個模型上線最安全。
- **Bloss0m 工程判斷：** 我會在每次報告召回率時，一併記錄公司、年份、原始文件、候選段落版本、負例類型，以及篩選器誤刪了哪些正確段落。

### Limitations 與 unsupported interpretations

FinRank 的結果只適用於這批資料和測試設定。採用前，先核對年報佔比、標註方式和重複段落，再用自己的文件測試篩選規則。任何一個模型在這裡領先，都不能保證換一批財報仍會領先。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-08-11**（as of 2026-08-11），作者的 [FinRank repository](https://github.com/datanxt/FinRank) 可直接連線，包含 `FinRank.jsonl`、`baselines/`、splits、validation script、repair log、hard-negative taxonomy 與 summary。README 說明資料集以 CC BY-NC 4.0 提供，完整 SEC filing 原文不隨 repo 重新散布；因此 artifact repository 可用於檢查 schema、跑 smoke-level validation 與理解 reported results，但不是拿到所有外部文件後就能無條件重現論文。

重跑至少要固定：repo commit、`FinRank.jsonl` 版本、五種 split、模型 checkpoint、512-token truncation、query-rewrite 狀態、metadata filter 規則，以及 raw filing 的取得方式。若缺少 SEC 原始文件、模型權重或相同 preprocessing，應報告「partial reproduction」而不是「reproduced」。

## Bloss0m 工程判斷：什麼時候適合用？

**值得使用的情境：**

- 你正在做企業財報、法務或合規 RAG，需要把「候選召回」和「回答正確」拆成兩個 gate。
- 資料包含多家公司、年度和文件版本，想知道按欄位篩選會不會誤刪正確段落。
- 每次更新檢索器或重排模型後，想用容易混淆的負例檢查表現有沒有退步。

**不要直接套用的情境：**

- 你要驗證生成答案、數字計算、引用範圍或拒答；FinRank 沒有這些結果。
- 你的資料是多語、即時市場資料、表格與圖形密集文件；本文只把表格與圖形文字化，不能假設視覺證據已被涵蓋。
- 系統嚴格按欄位篩選，卻沒記錄誤刪情況。先查清楚篩選時漏掉了哪些段落，再解讀 55.0 這個分數。
- 想比較上線後的延遲、API 費用或金融決策風險。這篇預印本沒有提供這些資料。

先按自己的文件來源調整 FinRank 的欄位，再分別加入公司、年度或文件類型不同的負例。確認候選清單有收錄正確段落後，才檢查生成器如何使用前幾名的段落，以及引用是否正確。只看最終答案調參，容易錯過檢索階段的問題。

## 三個要記住的點 / Three things to remember

1. **技術想法：** 即使用詞完全相同，段落也可能來自別家公司、其他年度或不相干的附註。
2. **證據：** 候選段落與負例的選法會影響排名。欄位篩選提高了 Recall@10，仍要檢查有沒有誤刪正確段落。
3. **邊界：** FinRank 只測檢索。答案是否忠於原文、延遲和金融安全要另外驗證。要重跑實驗，也得先取得外部文件並確認版本。

## Primary sources

- [FinRank arXiv abstract and v1 metadata](https://arxiv.org/abs/2608.07400)
- [FinRank v1 HTML, Sections 3.6, 6.1, 7 and Appendix A](https://arxiv.org/html/2608.07400v1)
- [FinRank artifact repository](https://github.com/datanxt/FinRank)
- [BM25 Wins at Scale paper reading](/paper-reading/13-bm25-wins-at-scale)
- [RubricRanker paper reading](/paper-reading/17-rubric-ranker-deep-research)
