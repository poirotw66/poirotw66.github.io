---
title: "DocMemo 論文精讀：多模態文件的記憶引導檢索"
description: "第一次搜尋漏掉重要表格，下一輪要翻哪一頁？DocMemo 記住文件結構、各頁的相關程度和已找到的線索，逐輪調整搜尋方向。"
pubDate: 2026-08-12
updatedDate: 2026-11-16
tldr:
  - "DocMemo 每看完一批頁面，就根據已找到的線索和還缺的資料，重新決定下一輪要看哪幾頁。"
  - "DocMemo 用三層記憶、貝氏更新和湯普森抽樣選頁，必要時放大局部圖表。在三項測試中，平均答題準確率為 77.6。"
  - "研究顯示 DocMemo 能在長文件中找回遺漏的證據。用在企業文件上是否可靠、要花多少錢，還得另外測試。官方只公開了部分實作，套件、資料、模型和授權都有待確認。"
audience:
  - "處理長篇文件、多模態 RAG、檢索評測或引用追溯的 AI 工程師"
  - "想分辨系統漏看了關鍵頁面或表格，還是文件根本沒提供答案的平台團隊"
tags: ["Paper Reading", "RAG", "Retrieval", "Multimodal", "Evaluation", "AI Engineering"]
image: "/paperReading/21-docmemo-dynamic-evidence-discovery/title_image.webp"
field: "AI Engineering"
difficulty: "advanced"
showToc: true
topics:
  - retrieval-rag
  - agent-evaluation-observability
  - agent-memory-adaptation
paper:
  title: "DocMemo: Dynamic Evidence Discovery via Probabilistic Memory-Guided Retrieval for Multi-Modal Document Understanding"
  authors:
    - "Hanshu Yao"
    - "Jianfeng Zhong"
    - "Niu Lian"
    - "Jinpeng Wang"
  year: 2026
  venue: "arXiv 2608.07067 v1 (2026-08-07; not peer reviewed)"
  links:
    pdf: "https://arxiv.org/pdf/2608.07067v1"
    arxiv: "https://arxiv.org/abs/2608.07067"
    code: "https://github.com/Harrygof/DocMemo"
---

## 90 秒讀懂 / The paper in 90 seconds

- **問題**：回答一個問題，可能得讀完相隔幾十頁的正文、表格和圖片。如果一開始就選定幾頁，漏了關鍵段落，模型即使繼續推理，也看不到缺的資料。
- **核心直覺**：DocMemo 分開記錄三件事：文件有哪些章節、每一頁可能有多相關，以及這一題已經查到什麼、還要查什麼。
- **關鍵證據**：DocMemo 在 MMLongBench-Doc、LongDocURL、PaperTab 的答題準確率分別為 71.3、81.1、80.4，平均 77.6。Table 4 的消融實驗顯示，拿掉記憶或貝氏更新後，MMLongBench-Doc 的準確率從 71.3 分別降至 68.5 和 68.8。
- **主要限制**：作者用 GPT-4.1 判斷答案對錯。PDF 如何轉成影像、Qwen3.5-VL-9B、ColQwen2.5、MinerU 的設定和三項測試的標註都可能影響結果。研究沒有驗證企業文件的引用、權限、資料時效或總成本。

**每輪讀完後，更新各頁的相關程度，下一輪就有機會補看先前漏掉的頁面。** 這是 DocMemo 在長文件圖文問答中展示的效果。換成公司的文件和檢索系統，仍要重新驗證。

## 先建立地圖 / What to know first

把文件分段後只取排名前幾段，流程簡單、回應也快。代價是排錯一次，模型就可能一直看著錯的頁面。即使多搜幾次，如果每輪都忘了哪些頁面已經看過、哪些無關、哪些問法試過沒用，還是可能在原地打轉。

想了解系統怎麼表示圖文與文件之間的關係，可以對照 [RAG-ANYTHING](/paper-reading/03-rag-anything/) 和 [GraphRAG vs. RAG](/paper-reading/07-graphrag-vs-rag/)。[BM25 Wins at Scale](/paper-reading/13-bm25-wins-at-scale/) 和 [FinRank](/paper-reading/18-finrank-evidence-grounded-rag/) 則示範如何分開看檢索結果、容易混淆的段落與最終答案。

## 為什麼 static top-k 不夠 / Why the previous approach is insufficient

假設答案分散在第 37 頁和第 91 頁，第一輪卻只找回第 4、8、12 頁。模型可能根據手上的資料，拼出一個聽起來很完整的錯誤答案。如果第 4 頁有線索指向其他頁面，第 8 頁則已確定無關，下一輪就該利用這兩個發現，避免重查同一批頁面。

DocMemo 要解決的是，這一輪讀到的資訊，怎麼傳給下一輪？

## 核心直覺 / Core intuition

**第一輪先挑出可能有用的頁面。看完以後，根據找到的線索，調整下一輪選到每一頁的機會。**

三層記憶各有不同的用途：

1. **Document Schema Memory**：先整理文件類型、章節位置，並依結構初估各頁的重要性。這些資料可以在讀者提問前就備好。
2. **Page Belief Memory**：針對這一題，記錄每一頁可能有多相關。每讀完一輪，就依「有用」或「無關」的判斷更新估計值。
3. **Question Episodic Memory**：記錄這一題已找到的證據、還缺的資料和改寫後的查詢，讓下一輪接著查。

![DocMemo Figure 2：三層記憶如何引導系統逐輪搜尋。](/paperReading/21-docmemo-dynamic-evidence-discovery/figure-2-docmemo-overview.png)

*Figure 2（Section 3）展示三層記憶如何配合貝氏更新、湯普森抽樣與語言模型重排，決定下一輪讀哪幾頁，以及是否放大局部區域。[原始 figure](https://arxiv.org/html/2608.07067v1#S3.F2)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.07067v1/x3.png)。DocMemo arXiv 頁面標示 CC BY 4.0；本文保留 attribution，並附上 [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/)。*

讀這張圖時，可以從模型讀完文件後給出的回饋往回看。哪些頁面有用，會影響下一輪選頁。還缺什麼資料，則會影響下一輪怎麼問。

## 用一個例子看系統為什麼會漏頁 / A worked example

以下根據 Figure 4 和論文的方法說明，用一個跨頁問題示範搜尋過程。

1. **問題**：假設讀者想知道財報中某個指標的定義和數值。定義寫在正文裡，數字卻列在另一頁的表格中。
2. **第一輪**：系統依章節位置和頁面影像挑出幾個候選頁。讀完後，把「已找到定義，還缺表格數值」記到這一題的紀錄裡。
3. **更新判斷**：模型把看過的頁面分為有用、無關或尚未判定。系統用 Beta-Bernoulli 模型調高有用頁面的相關性估計，也稍微提高鄰近頁面的分數。再用湯普森抽樣，讓資訊還很少的頁面也有機會入選。
4. **第二輪**：系統重新選頁和排序。發現表格後，就裁出表格區域，讓視覺語言模型（VLM）看清數字，再結合定義回答。
5. **可能在哪裡出錯？** 如果第一輪把正確頁面判為無關，下一輪更不容易選到它。文字辨識、影像比對或鄰頁推估出錯時，系統也可能一直放大錯的頁面。

## 方法骨架 / Technical mechanism

### 1. Bayesian page belief update

每一頁 $p_i$ 都有一組 Beta 分布參數 $(\alpha_i,\beta_i)$。每輪結束後，將有用的頁面記為 $U_t$，無關的頁面記為 $V_t$，再依下式更新。

$$\alpha_i\leftarrow\alpha_i+\mathbb{I}[i\in U_t],\qquad\beta_i\leftarrow\beta_i+\mathbb{I}[i\in V_t]$$

這一頁的後驗平均值為：

$$\mu_i=\frac{\alpha_i}{\alpha_i+\beta_i}$$

$\mu_i$ 綜合歷次判斷，估計這一頁與問題有多相關。分數高，仍不保證答案就在這一頁。由於同一節的資料經常分布在相鄰頁面，正面回饋也會傳給半徑 $r$ 內的鄰頁，影響程度按 $\gamma$ 遞減。

### 2. Thompson sampling：不要太早鎖死

如果每次都挑後驗平均值最高的頁面，第一輪碰巧入選的頁面可能一再佔用名額。湯普森抽樣（Thompson sampling）從每頁的 Beta 後驗分布抽取分數，讓還沒看過的頁面也有機會入選。Appendix C.8 把抽樣改成每次都選平均值最高的頁面後，準確率從 71.28 降到 68.62。

### 3. Adaptive-granularity evidence access

看整頁可以掌握版面，但密密麻麻的數字很容易被忽略。DocMemo 用 MinerU 定位並裁出表格和圖片，讓模型近看細節。依照論文的實作說明與 Table 5，每題最多取 5 個表格區域，影像長邊上限為 1,500 像素。

### 4. 最多三輪的搜尋流程

1. 利用預先算好的頁面向量與文件結構摘要，挑出第一批候選頁面。
2. 檢索代理透過湯普森抽樣和語言模型重新排序，決定要讀哪些頁面。
3. 視覺語言模型讀取整頁與局部圖片，列出有用和無關的頁面，寫下答案、筆記和修改後的查詢。
4. 將結果寫回 Page Belief Memory 和 Question Episodic Memory。
5. 如果證據不足，就再搜尋、推理一次，最多跑 $T=3$ 輪。

## 如何讀結果 / How to read the evidence

### Table 3：三項測試的答題準確率

DocMemo 在 MMLongBench-Doc、LongDocURL、PaperTab 的準確率分別為 71.3、81.1、80.4，平均 77.6。SimpleDoc 分別為 60.6、72.3、65.4，平均 66.1。DocMemo 在這三項測試都答對更多題，但比較時沒有逐一排除前處理、影像向量、提示詞、模型版本和評分方式的影響。

### Figure 3：漏掉的頁面後來找到了嗎？

從第一輪到第三輪，系統找到的相關頁面比例（evidence recall）從 28.32% 升至 69.56%。找齊所有必要頁面的題目比例（all-hit rate）也從 12.90% 升至 58.05%。這兩條曲線直接反映系統補找了多少頁。找齊頁面以後，模型仍可能答錯或引錯資料。

![DocMemo Figure 3：iterative evidence discovery 與 relative efficiency。](/paperReading/21-docmemo-dynamic-evidence-discovery/figure-3-evidence-recall-efficiency.png)

*Figure 3，論文 Section 4.4 的 central result：左側呈現 evidence recall／all-hit rate 隨 retrieval–reasoning rounds 上升，右側比較 relative efficiency。[原始 figure](https://arxiv.org/html/2608.07067v1#S4.F3)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.07067v1/x4.png)。DocMemo source 標示 CC BY 4.0；本文保留 attribution 並依 [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/) 使用。*

### Table 4：移除哪些元件會影響答題表現？

完整模型在 MMLongBench-Doc 的準確率是 71.28。分別拿掉文件結構、頁面相關性和單題搜尋紀錄這三種記憶，準確率依序降到 70.16、68.80 和 69.02。三種全拿掉是 68.47。另三組實驗分別移除貝氏更新、湯普森抽樣和局部裁切，得到 68.80、69.89 和 69.91。單看這些測試，三層記憶中影響最大的是頁面相關性紀錄。

### 附錄：搜尋效率與人工複核

在 MMLongBench-Doc 上，DocMemo 平均每題搜尋並推理 1.24 輪，SimpleDoc 固定跑三輪。作者依呼叫語言模型和視覺語言模型的次數估算，DocMemo 的相對運算成本為 0.41，相對效率為 2.40。這些數字無法直接換算成帳單金額。作者主要用 GPT-4.1 判斷答案對錯，另抽 300 題人工複核（Appendix C.6）。兩者一致率為 96.7%，Cohen’s kappa 為 0.92。這次抽查只涵蓋部分題目。

![DocMemo Figure 4：memory-guided iterative retrieval 的 qualitative example。](/paperReading/21-docmemo-dynamic-evidence-discovery/figure-4-qualitative-retrieval.png)

*Figure 4，論文 Section 4.5 的 qualitative analysis：展示 retrieval feedback、belief update、query refinement 與後續 evidence access 的關係。[原始 figure](https://arxiv.org/html/2608.07067v1#S4.F4)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.07067v1/x5.png)。DocMemo source 標示 CC BY 4.0；本文保留 attribution 並依 [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/) 使用。*

## 證據地圖 / Evidence map

- **論文直接證據**：Table 3 列出三項測試的準確率，Table 4 比較移除各元件後在 MMLongBench-Doc 的成績。Figure 3 呈現每輪找回的頁面比例。附錄 C.5 按模型呼叫次數比較效率，C.6 則記錄了 300 題的人工複核結果。
- **作者的解釋**：三層記憶與貝氏更新讓下一輪能沿用上一輪的搜尋結果。遇到密集表格，放大局部尤其有用。證據足夠時提早停止，也能減少呼叫模型的次數。
- **尚未驗證**：在企業文件中，資料是否最新、權限和客戶資料是否確實隔離、答案是否忠於引用內容，以及實際費用和延遲，還要另做測試。
- **Bloss0m 工程判斷**：先記錄每輪查了哪些頁面、找齊了哪些資料。回答前再核對引用，證據不足時就說明還缺什麼，避免把「還沒找到」寫成「不存在」。

## 限制、效度威脅與未支持的解讀 / Limitations and unsupported interpretations

第一輪把相關頁面判錯，後面的貝氏更新可能放大錯誤。三項測試都以長文件圖文問答為主，也沒有涵蓋企業常見的存取權限、頻繁更新、版面雜訊和客戶資料隔離問題。此外，作者只抽查 MMLongBench 的 300 題來核對 GPT-4.1 的評分，成本也只按模型呼叫次數估算。

因此，DocMemo **尚未證明** 能普遍改善 RAG 的引用準確性、回應時間、資料時效或安全性。要驗證這些效果，必須另做測試，記錄資料版本、存取權限和實際支出。

## Artifact 狀態與可重現性 / Artifacts and reproducibility

2026-08-12 的審閱紀錄曾描述公開程式與操作流程。**2026-11-16 複查**：[官方 repository](https://github.com/Harrygof/DocMemo) 仍公開，但 README 現在明確標示為 **partial implementation（部分實作）**。目前目錄包含 `agent`、`modules`、`preprocess` 與 figures，先前引用的 `requirements.txt` 已無法取得；未確認等價依賴清單或完整安裝 runbook，因此不能把舊紀錄當作目前可直接執行的完整 release。

論文使用的 Qwen3.5-VL-9B、ColQwen2.5-v0.2、MinerU、vLLM、dataset PDFs、hardware、checkpoint hashes、prompt／judge version 與完整 results archive 仍需另外核對。repository 根目錄沒有可確認的 LICENSE endpoint；公開可讀不等於已確認軟體授權，也不代表完成 reproduction。

後續重現可先規劃小型 MMLongBench subset，對照 static retrieval 與 DocMemo，再測 evidence recall、all-hit rate 及 Table 4 ablation。但必須先取得缺少的實作與依賴資訊；這是評估規劃，不是已驗證可執行的操作流程或低成本 replication 承諾。

## Bloss0m 工程判斷：什麼時候適合用？

**適合使用**：文件很長、證據分散，一次檢索常常漏頁，而且團隊能記下每輪選了哪些頁面、如何改寫查詢、何時判定無法回答，以及答案引用哪一段。這時可以靠頁面相關性紀錄追查漏頁原因，無須把整份搜尋歷史塞進提示詞。

**不適合直接使用**：需要嚴格隔離不同客戶的資料、文件更新後仍沿用舊索引、沒有人抽查結果，或提示詞注入可能影響頁面判斷時，先處理這些風險。每輪搜尋都應檢查權限、記錄索引版本和資料來源，並訂好拒答條件與成本上限。

## 三個重點 / Three things to remember

1. **技術想法**：記下每輪看過的頁面與新發現，下一輪才能接著找缺的資料。
2. **證據**：三項測試的準確率、Table 4 的消融實驗、Figure 3 的頁面召回率，以及附錄的效率分析和人工複核，都有助於判斷保留搜尋紀錄是否有效。
3. **邊界**：在這批長文件問答測試中，系統找回了更多相關頁面。用到企業文件時，資料時效、權限、費用和引用是否忠於原文，仍得另外驗證。

## Primary sources

- [DocMemo full arXiv HTML（v1，2026-08-07）](https://arxiv.org/html/2608.07067v1)
- [DocMemo arXiv abstract and version record](https://arxiv.org/abs/2608.07067)
- [DocMemo official repository](https://github.com/Harrygof/DocMemo)
- [DocMemo README and release status](https://raw.githubusercontent.com/Harrygof/DocMemo/master/README.md)
- [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/)
