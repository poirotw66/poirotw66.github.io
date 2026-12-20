---
title: "RAG 文件切塊論文精讀：複雜 Chunking 方法何時值得使用？"
description: "把文件切成固定長度、按句子切，還是每段都加摘要？這篇研究比較八種做法，看看哪一種更容易找到相關文件，建索引和查詢又要花多少時間與記憶體。"
pubDate: 2026-09-26
updatedDate: 2026-09-26
tldr:
  - "八種切法各有取捨。換個模型、資料集、文件數量或評分指標，排名都可能改變。"
  - "想把最相關的文件排進前十名，替每段加摘要有時有幫助。想在前一百名盡量找齊相關文件，按固定長度或句子切也很有競爭力。"
  - "把文件標題加在每段前面，不必另外請模型生成文字。如果標題能說明主題，這個便宜的做法在不少設定下都接近最高分。"
  - "論文只測檢索，沒有評估 RAG 最後生成的答案。部分方法也沒在最大的資料集上測試。本文引用作者數據，沒有獨立重跑。"
audience:
  - "設計向量檢索或 RAG 索引流程的工程師"
  - "需要兼顧檢索品質、索引重建時間、記憶體和查詢成本的平台團隊"
  - "研究文件切分方式、嵌入模型與資料規模如何影響檢索的研究者"
tags: ["Paper Reading", "RAG", "Retrieval", "Dense Retrieval", "Chunking", "Evaluation"]
image: "/paperReading/72-when-is-complex-chunking-worth-it/title_image.webp"
field: "Retrieval Systems"
difficulty: "intermediate"
showToc: true
topics:
  - retrieval-rag
paper:
  title: "When Is Complex Chunking Worth It? A Multi-Objective Evaluation of Chunking Methods at Scale"
  authors:
    - "Laura Caspari"
    - "Kanishka Ghosh Dastidar"
    - "Michael Dinzinger"
    - "Jelena Mitrović"
    - "Michael Granitzer"
  year: 2026
  venue: "ACM CIKM 2026 accepted paper (acceptance stated in arXiv v1; conference scheduled 2026-11-07 to 2026-11-11); arXiv cs.IR v1 submitted 2026-08-17"
  links:
    pdf: "https://arxiv.org/pdf/2608.16586v1"
    arxiv: "https://arxiv.org/abs/2608.16586"
    doi: "https://doi.org/10.48550/arXiv.2608.16586"
    code: "https://github.com/casparil/chunking-eval"
    project: "https://arxiv.org/html/2608.16586v1"
series:
  id: "retrieval-systems-indexing-and-chunking"
  title: "檢索系統：索引與 Chunking"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：長文件可能超出嵌入模型能處理的長度。切成短段落後，局部內容更容易被找到，代價是向量可能變多，建索引和查詢都更費力。過去的比較常只報檢索分數，忽略這些開銷。
- **核心洞見**：作者用兩套語料、三種嵌入模型和不同文件數量比較八種切法，同時測量檢索品質、索引建立速度、查詢速度和記憶體用量。
- **關鍵證據**：[Figure 1](https://arxiv.org/html/2608.16586v1#S3.F1) 的顯著勝率矩陣會隨 NDCG@10 或 Recall@100 改變；[Table 2](https://arxiv.org/html/2608.16586v1#S4) 的分數又會隨模型、資料和規模移動；[Figure 2](https://arxiv.org/html/2608.16586v1#S4.F2) 顯示品質相近的方法，吞吐與記憶體仍可能差很多。
- **主要限制**：實驗只測向量檢索，沒有評估最後生成的答案。部分成本高的方法沒有跑到最大規模，速度也受實作和硬體影響。

選切法前，先看搜尋結果接下來交給誰。直接顯示給讀者，和交給另一個模型重排，關心的指標可能不一樣。

> **花花的工程提醒**
>
> 讀者只看第一頁，就看最相關的文件能不能排在前面（NDCG@10）。如果下一步還會重排一百份文件，先看這一百份裡找回了多少相關文件（Recall@100）。第一輪漏掉的文件，下一輪再怎麼排也救不回來。

## 來源版本與論文地位

本文依據 [arXiv v1](https://arxiv.org/abs/2608.16586v1)，版本日期為 2026 年 8 月 17 日。作者為 Laura Caspari、Kanishka Ghosh Dastidar、Michael Dinzinger、Jelena Mitrović 與 Michael Granitzer。v1 註腳表示論文已獲 ACM CIKM 2026 接受；截至 2026 年 9 月 26 日，會議仍預定於 11 月 7–11 日舉行，因此這裡將它描述為「已接受」，不寫成 proceedings 已出版。

對系統維護者來說，還有個現實問題。假如每晚都要重建索引，多花幾小時替每段生成摘要，隔天早上真的能讓讀者更快找到答案嗎？論文裡，計算成本高的方法很少能在不同模型、不同規模的資料上都穩定勝出。

## 核心直覺：切分會改變檢索單位，也會改變成本

向量檢索會把問題和文件都轉成向量，找出彼此相近的候選。一整本手冊若只用一個向量表示，太長的部分可能被截掉，不同主題也會混在一起。切成小段，讀者就能直接找到其中一段，但同一本手冊也會產生更多向量，索引跟著變大。若還要為每段生成說明，建立索引就得花更多時間。

想像一本手冊裡有「帳號復原」和「重設雙因素驗證」兩章。每隔固定數量的 token 切一刀，可能把章名和操作步驟拆開。改在句尾切，句子完整了，卻還是看不出它屬於哪一章。加上書名，至少知道來自哪本手冊。加上全書摘要，則能補充整本手冊的主題。Contextual 更進一步，請模型參考全文，替每個片段各寫一段說明。

下表比較八種做法，看看每一種多做了什麼，又可能漏掉什麼。

| 方法 | 論文中的操作 | 額外工作與閱讀時要留意的地方 |
| --- | --- | --- |
| Token | 每段取固定數量的 token，相鄰片段可以重疊 | 建索引通常很快，但可能把一句話切成兩半。 |
| Sentence | 在預定切點附近找句尾 | 保留完整句子，但未必能保留同一主題或章節。句子長短也會影響處理速度。 |
| Late | 先編碼全文，再將各個 token 的向量分段，最後合併為各段的向量 | 編碼時能參考全文，但得暫存中間結果，可能占用更多記憶體。 |
| Enriched (Title) | 在每段前面加上文件標題 | 不必另外生成文字，效果取決於標題能提供多少線索。 |
| Enriched (Summary) | 在每段前面加上同一份全文摘要 | 每段都有全文概覽，但得先生成摘要。 |
| Contextual | 參考全文替每段生成專屬說明，再加到段落開頭 | 每段都要生成一次，速度和費用受生成服務影響。 |
| Summary | 只替整份文件的摘要建立索引 | 每份文件只存一個向量，查詢快，但可能找不到局部細節。 |
| Semantic | 依句子向量的相似度分組 | 需額外編碼句子，切在哪裡取決於嵌入模型和相似度門檻。 |

Token、Sentence、Late、兩種 Enriched 和 Contextual 都以每段 512 個 token、相鄰兩段重疊 25 個 token 為基準，再視方法補上標題、摘要或說明。Semantic 用檢索時的嵌入模型編碼句子，相似度低於第 95 百分位就另起一段。摘要與片段說明由本機的 8 位元量化模型 Qwen3-Next-80B-A3B-Instruct 生成。換嵌入模型時，能沿用的文字就沿用。這些是論文用來比較的設定，未必適合每一套系統。

## 用一筆查詢走完整個方法

假設讀者搜尋「我要怎麼重設雙因素驗證？」我們用這個例子看系統怎麼從手冊裡找答案。這是為了說明流程而設計的問題。

1. **先準備資料。** 固定手冊、查詢問題和標註為相關的文件，讓八種方法從同一批資料開始。
2. **切分文件。** Token 按長度切，Enriched (Title) 在每段加上書名。另一些做法會先生成摘要、補上段落說明，或根據相鄰句子的相似度選切點。
3. **建立索引。** 用指定的嵌入模型把每種方法產生的內容轉成向量，存進 FAISS。向量數量影響建索引的工作量，也影響查詢時要比對多少項目。
4. **找回手冊。** 系統取出排名靠前的片段，再把分數對應回所屬文件。NDCG@10 看前十名排得好不好，Recall@100 看前一百名找回了多少相關文件。
5. **比較結果。** 作者在相同設定下逐題比較，把各方法顯著勝出的比例整理成圖 1，再對照索引和查詢速度、記憶體用量。即使找到了正確手冊，生成模型最後有沒有引用正確步驟，這項實驗也沒測到。

## 方法流程與評估設計：兩種品質指標與三類系統成本

作者使用 CoRE 和 KILT 兩套語料，KILT 搭配 Natural Questions 的問題和相關性標註。CoRE 最多測到 100 萬份文件，依切法不同，約可產生 500 萬個向量。KILT 則從 1 萬、10 萬、100 萬一路測到約 600 萬份文件。三個嵌入模型的參數量都不到 10 億，分別是 Qwen-0.6B、EmbeddingGemma-300M 和 Snowflake-L V2。

NDCG@10 會考慮相關文件在前十名裡排第幾。Recall@100 看的是所有相關文件中，有多少比例進了前一百名。假設某份手冊從第 50 名升到第 1 名，前十名的排序品質可能大幅改善，但它原本就在前一百名裡，只要其他相關文件沒有進出，Recall@100 就不會變。

系統成本分三項記錄。每秒能替幾份文件建索引、每秒能處理幾次查詢，以及建立索引時最多占用多少記憶體。作者沒有把它們和檢索品質合成一個總分。統計上，作者在每組固定設定內，以每次查詢的分數做 10,000 次 Fisher 隨機置換，再對八種方法的 28 組兩兩比較做 Bonferroni 校正。

## 證據地圖：三個問題如何連起來

| 問題 | 主要證據 | 這些證據能支持什麼 |
| --- | --- | --- |
| 複雜方法是否穩定改善檢索？ | Figure 1 的顯著勝率、Table 2 的 Recall@100 切片 | 方法排名會隨指標、模型、資料和規模變動，沒有跨設定通用的品質冠軍。 |
| 品質差異是否值得額外成本？ | Figure 2 的單組實測結果、Table 3 的生成吞吐估算 | 檢索分數相近時，索引、查詢和記憶體成本仍不同；成本數字必須保留其實驗條件。 |
| 該怎麼選切法？ | 作者的 Practical Implications 與本文的工程綜合 | 簡單方法適合作為比較起點；是否升級要用目標工作負載驗證。 |

## 證據一：Figure 1 的勝率會隨檢索指標改變

![論文 Figure 1：NDCG@10 與 Recall@100 的方法兩兩顯著勝率矩陣。](/paperReading/72-when-is-complex-chunking-worth-it/figures/figure-1-dominance-scores.png)

*Figure 1（Methods §3.2，原圖錨點 [S3.F1](https://arxiv.org/html/2608.16586v1#S3.F1)）：上下兩個 panel 分別是 NDCG@10 與 Recall@100；每格表示跨報告設定中，列方法顯著勝過欄方法的比例。NDCG panel 的 0.71 代表 Enriched (Summary) 在 71% 的設定中顯著勝過 Late，不是品質提高 71 個百分點，也不是新 query 有 71% 機率獲益。這是 Caspari et al. 的 arXiv v1 原圖，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用；保留原始圖檔，未裁切或重繪。*

這張矩陣回答的是「跨多少比較設定觀察到顯著勝出」，不是哪個方法在所有流量上的絕對勝率。Enriched (Summary) 在 NDCG@10 對多種方法較有利，顯示文件層級脈絡有時能改善前段排序；但它很少勝過 Enriched (Title)，換成 Recall@100 後優勢也較弱。Token 與 Sentence 因而在第一階段候選檢索中仍有競爭力。

如果你打算讓另一個模型重排前一百份文件，先找齊候選可能比排好前十名更重要。若搜尋頁直接顯示前十名，就更值得關注 NDCG@10。

## 證據二：Table 2 是條件式結果，不是總排行榜

[Results §4 的 Table 2](https://arxiv.org/html/2608.16586v1#S4) 列出不同模型、語料和部分規模下的 Recall@100。以下取 CoRE 的幾個切片；分數方向是越高越好，數字用來讀出設定依賴，不能單獨代表統計顯著性。

| 模型與規模 | Token | Sentence | Enriched (Title) | Enriched (Summary) |
| --- | ---: | ---: | ---: | ---: |
| Gemma × CoRE，10K | 82.73 | 82.55 | 82.55 | 82.36 |
| Gemma × CoRE，1M | 57.09 | 56.00 | 57.27 | 55.64 |
| Qwen × CoRE，10K | 76.73 | 76.18 | 78.00 | 77.45 |
| Snowflake × CoRE，10K | 77.64 | 79.09 | 78.18 | 78.91 |

用 Gemma 搜尋 1 萬份文件時，Token 領先加標題的做法 0.18 分。增加到 100 萬份文件後，換成加標題領先 0.18 分。用 Snowflake 搜尋 1 萬份文件，則是 Sentence 排第一。表 2 標出了最高分和次高分，但要知道領先幅度是否達到統計顯著，還得搭配圖 1 看。

作者另觀察到，語料變大時方法之間的顯著差異通常增加，但趨勢不是單調：KILT 最大的約 6M 設定，顯著差異數比 1M 設定少。這提醒我們，放大 corpus 不等於每一種策略差距都按比例放大；模型、資料切片和 query 樣本仍會影響結果。更完整的表格由作者整理在[評估程式庫的 results.md](https://github.com/casparil/chunking-eval/blob/main/results.md)。

## 證據三：Figure 2 同時呈現建置、查詢與記憶體成本

![論文 Figure 2：Gemma 在 KILT 10K 上的文件吞吐、查詢吞吐與 indexing RAM。](/paperReading/72-when-is-complex-chunking-worth-it/figures/figure-2-runtime-pareto.svg)

*Figure 2（Results §4，原圖錨點 [S4.F2](https://arxiv.org/html/2608.16586v1#S4.F2)）：此圖只涵蓋 Gemma × KILT 10K。橫軸是 indexing 每秒處理的文件數，縱軸是每秒可處理的 query 數，圓圈大小代表建索引期間的 RAM。Summary-only 置於內嵌圖，因其 query throughput 較高，若與其他點共用尺度會壓縮差異。這是 Caspari et al. 的 arXiv v1 原始 SVG，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用，未裁切或重繪。*

在這組測試中，Token 建索引較快，也較省記憶體。Sentence 看似只多了找句尾的步驟，實測建索引還是慢了一些。Semantic 要額外編碼句子，Contextual 和摘要類方法要生成文字，都會拖慢建置。只存摘要的 Summary 查詢很快，但處理文件費時，檢索分數也較低。Late 得先暫存每個 token 的向量，再合成各段的向量，所以建立索引時占用較多記憶體。

圖 2 只測了 Gemma 搭配 KILT 的 1 萬份文件。更換嵌入模型、批次大小、FAISS 索引、硬體或生成服務，都可能改變速度和成本排序。估算自己的帳單前，要先用實際環境量一次。

[Results §4 的 Table 3](https://arxiv.org/html/2608.16586v1#S4) 則把 Contextual 與 Summary 的文件處理速度表示成生成吞吐的函數：若 LLM 平均生成 100、200、500、2,000 tokens/s，Contextual 對應約 0.26、0.53、1.31、5.26 documents/s；Summary 約為 0.77、1.57、3.93、15.74 documents/s。這是依平均輸出速度推算的文件吞吐，不是多家生成服務的實測基準。論文另外以當時 OpenRouter 價格估計，Contextual 在 KILT 10K 的生成成本約為 US$9.60–14.73，依 provider 而異；這是論文寫作時的例子，不是今日報價，更不能線性外推到更大的語料。

![Chunking 評估 Figure 3：不同模型與語料規模下，Token、Sentence、Enriched Title 與 Enriched Summary 的 Recall@100 對比。](/paperReading/72-when-is-complex-chunking-worth-it/figures/figure-3-recall-comparison.svg)

*Figure 3，依據論文 Section 4、Table 2 數據整理之 Recall@100 跨模型分佈示意：呈現各切分策略分數高度密集於 1–2 個百分點區間，簡單 Token 策略在多個設定中勝出或持平複雜生成式摘要，顯示昂貴策略缺乏穩定的召回優勢。[原論文 Table 2 anchor](https://arxiv.org/html/2608.16586v1#S4.T2)。依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用與整理公開數據。*

## Bloss0m 工程判斷：什麼時候適合用？

作者建議先試 Token。若希望句子完整，可以加測 Sentence。文件標題寫得清楚時，也值得試試把標題放在每段前面。替每段加摘要雖然在部分 NDCG@10 比較中領先，仍應先和成本較低的標題版比較。至於 Semantic、Contextual、Late 和只存摘要的做法，等有明確需求再測。

如果要替自己的文件庫選切法，我會做一輪小規模測試。

1. 先決定要排好前十名，還是要在重排前盡量找齊候選文件，再選主要和次要指標。
2. 用同一批文件和問題，先比較 Token、Sentence 和 Enriched (Title)，再挑一種有理由改善結果的高成本方法。不同嵌入模型的成績分開列。
3. 把品質和成本記在同一張表。除了 NDCG 和召回率，也記下建索引與查詢速度、尖峰記憶體、向量數、生成的 token 數和重建頻率。
4. 重跑幾次，看改善是否穩定。只有在更新時間、查詢延遲和資源用量都能接受的情況下，再把較貴的做法設為預設值。

這是我會採用的測試順序。假如服務約定了最長回應時間，超過時限的方法就算分數再高，也得先解決速度問題。如果每天都有大量文件更新，就要量每天重建要花多久。

## 限制與證據邊界

實驗使用 CoRE 與 KILT/NQ 的文件、問題和相關性標註。換成企業內部文件、多語資料、程式碼、表格密集的 PDF，或查詢時要先過濾權限，結果都可能不同。Contextual 在 CoRE 只測到 10 萬份文件，在 KILT 只測到 100 萬份，不能直接推算更大規模的表現。作者為了便於比較，固定了部分切分參數，沒有逐一替每種方法找到最佳設定。

就算 NDCG@10 提高了，生成模型也可能引錯段落或答錯問題。要評估整套 RAG，還得檢查生成的答案、引用來源，以及使用者最後有沒有完成任務。

## Artifact 與可重現性

截至 2026 年 9 月 26 日，作者的 [chunking-eval 程式庫](https://github.com/casparil/chunking-eval)可公開瀏覽，README 提供環境安裝與評估命令；GitHub repository metadata 沒有宣告程式授權。作者連結的 [KILT-NQ](https://huggingface.co/datasets/PaDaS-Lab/kilt-nq) 與 [CoRE](https://huggingface.co/datasets/PaDaS-Lab/CoRE) Hugging Face 頁面目前為 public、非 gated，並列出 corpus、queries 和 qrels 等檔案；API metadata 未列出明確 dataset license。EmbeddingGemma 依 repository 說明需先接受其模型授權條款。端點可見不代表每份大型檔案已下載，也不等於所有資料和程式都採相同授權。

本文呈現的是作者報告的實驗數據，沒有把它描述成獨立重現。讀者可由 README 的 uv 安裝方式與 CLI 範例開始，但應先檢查所選 corpus split、模型條款、磁碟與運算資源，再決定是否跑較大規模。若要核對 Table 2 或 Figure 2，還要記下 repository、dataset、model revision、chunk 設定、FAISS 參數和硬體；缺少這些條件，重跑結果不一定能逐數字相同。

## 三個重點

1. 切法會改變每次能搜到多長的段落、索引裡有多少向量，以及建置和查詢要花多少資源。
2. 前十名排得好，和前一百名找得齊，是兩個不同目標。換指標、模型或資料量，領先的做法也可能跟著換。
3. 先試固定長度、按句子切和加標題。再用自己的資料確認，多花時間生成摘要或段落說明值不值得。

## 延伸閱讀與主要來源

- [RAG-ANYTHING：多模態知識庫能否使用單一檢索方法？](/paper-reading/03-RAG-ANYTHING/)：檢索單位從純文字擴展到多模態資料時的設計取捨。
- [RAG-MCP：如何縮減工具選擇所需的上下文？](/paper-reading/04-RAG-MCP/)：比較檢索對象換成工具描述時的索引與召回問題。
- [論文 v1 HTML](https://arxiv.org/html/2608.16586v1) · [v1 PDF](https://arxiv.org/pdf/2608.16586v1) · [arXiv 摘要與版本記錄](https://arxiv.org/abs/2608.16586)
- [作者的 evaluation code](https://github.com/casparil/chunking-eval) · [KILT-NQ dataset](https://huggingface.co/datasets/PaDaS-Lab/kilt-nq) · [CoRE dataset](https://huggingface.co/datasets/PaDaS-Lab/CoRE)
