---
title: "BioPhys-Bridge 論文精讀：結合物理與生物機制的科學推理評測"
description: "BioPhys-Bridge 如何檢查模型引對了哪些證據？從 500 個生物物理學案例，看引用評分能告訴我們什麼，以及哪些科學判斷仍需專家複核。"
pubDate: 2026-09-21
updatedDate: 2026-09-21
tldr:
  - "BioPhys-Bridge 收錄 500 個案例、1,517 項任務，涵蓋六個生物學領域和九類物理模型。每個案例都能從原始證據一路追溯到研究決策。"
  - "所有案例都通過格式、證據、數值、授權、單位與重複資料檢查，但只有 81 例有專家標註。"
  - "在 154 道測試題中，初篩找出 267 個標準證據編號中的 234 個，127 題找齊所有編號。DeepSeek v4 Flash 的證據編號 F1 為 0.360，反映模型挑選證據的表現。"
  - "第 8 節說資料將於同儕審查後公開，但截至 2026-09-21，GitHub 與 Hugging Face 都已可瀏覽。完整 JSONL 只放在 Hugging Face，原始 PDF、MinerU 中間資料與模型回覆未公開。"
audience:
  - "設計 scientific RAG、paper agents 或 AI-for-Science benchmark 的研究與平台工程師"
  - "需要區分 evidence attribution、數值一致性、機制正確性與下一步實驗可行性的評測團隊"
tags: ["Paper Reading", "Retrieval", "RAG", "Scientific AI", "Benchmark", "Agent Evaluation", "Biophysics"]
image: "/paper-reading/biophys-bridge-scientific-grounding/title_image.webp"
field: "AI Engineering"
difficulty: "advanced"
showToc: true
topics:
  - retrieval-rag
  - agent-evaluation-observability
paper:
  title: "BioPhys-Bridge: A Benchmark for Interdisciplinary Scientific Reasoning in Physics-Grounded Biological Research"
  authors:
    - "Qingyang Xu"
  year: 2026
  venue: "arXiv 2609.19180 v1（2026-09-15；workshop version）"
  links:
    pdf: "https://arxiv.org/pdf/2609.19180v1"
    arxiv: "https://arxiv.org/abs/2609.19180"
    doi: "https://doi.org/10.48550/arXiv.2609.19180"
    code: "https://github.com/qyxu1994/BioPhys-Bridge"
    project: "https://huggingface.co/datasets/qyxu1994/BioPhys-Bridge"
series:
  id: "scientific-grounded-rag"
  title: "Scientific Grounded RAG"
  part: 1
  totalParts: 1
---

本文讀的是 [BioPhys-Bridge: A Benchmark for Interdisciplinary Scientific Reasoning in Physics-Grounded Biological Research](https://arxiv.org/abs/2609.19180) 的 arXiv v1。record 顯示它在 2026-09-15 提交，是作者自己稱為 workshop version 的研究；這不是已完成 peer review 的正式期刊或會議定稿。我讀過完整 HTML／PDF、Sections 1–10、Tables 1–9、Figures 1–3、Appendices A–C、quality-control 說明與 limitations，並獨立查看了作者的 [GitHub repository](https://github.com/qyxu1994/BioPhys-Bridge) 與 [Hugging Face dataset endpoint](https://huggingface.co/datasets/qyxu1994/BioPhys-Bridge)。

模型引用了正確的段落，卻把數值變化的方向看反了。這樣的回答該拿幾分？**BioPhys-Bridge 讓我們分開檢查模型找到了哪些證據，又如何解讀這些證據。** 目前論文報告的分數主要回答第一個問題。

## 90 秒掌握論文

- **問題**：許多科學問答系統只要求模型指出引用的段落或論文。在生物物理學裡，讀者還得確認數值、單位和方程式是否正確，模型的假設是否成立，以及證據是否足以支持所提的機制。
- **核心洞見**：BioPhys-Bridge 不把 case 壓成單一 question-answer，而是明確保存 `evidence[]`、`quantitative_evidence[]`、`biophysical_model`、`physical_interpretation`、`biological_mechanism`、`sci_evo_trajectory[]` 與 `agent_tasks[]`。評測輸出同時要有 answer 和 supporting evidence IDs。
- **關鍵證據**：500 cases、1,517 tasks，分成 400/50/50 且 train、validation、test 不共享 source paper；在 154 個 held-out tasks 上，DeepSeek v4 Flash evidence-ID F1=0.360，優於 lexical retrieval 的 0.188。
- **主要限制**：每個案例的證據區塊數中位數是 206。系統先按字詞比對選出 48 個區塊，模型只能從中挑選。初篩就漏了 267 個標準編號中的 33 個，因此模型即使選對所有可用證據，也無法拿到滿分。

我最想沿用的是這套資料格式。它讓審查者逐步追查錯誤，分辨模型是漏引了證據、弄錯單位、忽略物理假設，還是把一種可能的解釋寫成了定論。**目前還沒有專家依完整評分標準逐項核對，單看 0.360 分無法判斷模型是否理解了背後的科學。**

> **花花的工程提醒**
>
> 引用編號能告訴你模型指的是哪一段。方程式有沒有代對、方向有沒有看反、結論有沒有超出證據範圍、實驗是否可行，都得另行檢查。

## 這篇論文評估了什麼？

作者提出一套資料集和評測方法，想回答兩個問題。公開的生物物理學文獻能否整理成案例，讓讀者看出證據、方程式、機制與研究決策之間的關係？模型看不到標準答案、證據編號解答和專家標註時，能否從候選資料中選出支持回答的證據？

下表區分論文報告的結果、作者的解讀、仍待驗證的推論，以及我自己的建議。

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **Paper 直接支持** | 500 cases、1,517 tasks、六個 biological domains、九個 physical model families、deterministic 400/50/50 split、81 expert-annotation cases、schema／evidence／quantitative／license／unit／duplicate gates、154-task no-scaffold evaluation，以及 evidence-ID F1。 |
| **作者解讀** | evidence blocks 與結構化 fields 能讓 attribution 超越 passage retrieval；benchmark 可研究 faithfulness、hallucination reduction 與 experiment design。 |
| **Evidence 尚未建立** | evidence-ID F1 等於 scientific correctness、所有 500 cases 都被專家完整審查、模型能可靠做新物理推導、或 benchmark 結果會轉移到真實實驗室。 |
| **Bloss0m 工程化整理** | 將回答管線拆成 evidence → quantitative value → physical model → mechanism → next decision 五個可留存的 audit checkpoints；這是工程解讀，不是論文宣稱的額外 guarantee。 |

### 用六個問題讀懂評測方法

1. **它解決什麼問題？** 它要評估 RAG／LM 是否能把文獻中的 source evidence 連到數值與單位、物理模型、模型假設、生物機制與下一步決策，而不只生成一段貌似相關的文字。
2. **為什麼既有方法不夠？** PaperQA、LitQA 或一般 scientific QA 常以 passage、paper citation 或 answer 作為主要單位；它們不一定把 equation、unit、assumption、mechanism link 和 decision 一起變成可評估欄位。
3. **核心技術想法是什麼？** 把一個研究 case 做成有穩定 evidence IDs 的結構化物件，讓每個 quantitative record 引用 evidence，讓 task 同時要求答案與 supporting IDs，再用 de-leaked prompt 和 scorer 分開量 attribution。
4. **一個 input 怎麼走？** source paper → MinerU parse → normalized evidence blocks → regex-first numeric／equation candidates → evidence-only structuring → schema／integrity／unit／license／duplicate／content gates → task prompt + 48 candidates → model JSON answer + IDs → scorer。
5. **哪些結果支持作者的主張？** 附錄 B 交代 500 個案例如何分成訓練、驗證和測試集。表 7、8 列出證據編號 F1 及各題型的表現。這些數據能評估模型挑選證據的能力，還無法判定它對機制的解釋是否正確。
6. **哪些問題還沒回答？** 這次測試只用了 154 道公開題目，先按字詞篩選候選資料，再以溫度 0、JSON 模式作答。論文沒有提供人類作答成績、隱藏測試、重複抽樣結果或完整的專家評分。

## 從原文到研究決策，資料集記錄了什麼？

一般 RAG 可以簡化成 `query → retrieved chunks → answer`。BioPhys-Bridge 把中間的科學語意拆開：`evidence block` 是可定位的 citation atomic unit；`quantitative_evidence` 記錄 metric、value、unit 和引用 IDs；`biophysical_model` 記錄 model family、equation、variables、assumptions、validity conditions；`physical_interpretation` 說 derived quantity、directionality、caveats；`biological_mechanism` 才是把物理結果連回 biology 的解釋；`sci_evo_trajectory` 則保存從 research question 到 observation、interpretation 和 next step 的階段。

![BioPhys-Bridge 論文 Figure 1：case 的 evidence-to-decision 結構](https://arxiv.org/html/2609.19180v1/figure1_case_structure.png)

*圖 1（原論文 Figure 1，Section 3.1）：讀者應注意箭頭不是「retrieved text 直接變答案」，而是 evidence 先落到 quantitative value，再受 physical model 與 assumptions 約束，才進入 mechanism 與 next decision。[原始 Figure 1 anchor](https://arxiv.org/html/2609.19180v1#S3.F1) · [原始 image endpoint](https://arxiv.org/html/2609.19180v1/figure1_case_structure.png)。arXiv v1 頁面標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；本文下載 v1 原圖轉 WebP，保留來源與授權，並非重新繪製的實驗結果。*

這個拆分也讓「正確」不再只有一種意思。例如模型引用了正確的 evidence ID，但把 `k_off` 的方向讀反，attribution 可能算對而 physics interpretation 算錯；又或者它引用了 binding assay 的段落，卻從中推導出未被該 paper 測試的 cellular mechanism。這正是 paper 在 Section 7 與 Section 9 要求讀者不要把 evidence-ID F1 當成 scientific correctness 的原因。

## 推理的每一步都可能出錯

以前的 pipeline 可能只問：「哪幾段文字支持這個答案？」BioPhys-Bridge 改問五個連續問題：

```text
source evidence
      ↓
quantitative value + unit
      ↓
physical model + assumptions
      ↓
biological mechanism + caveat
      ↓
next experiment or computation
```

檢索可能漏掉證據，解析文件時可能讀錯單位。模型可能在適用範圍之外套用方程式、把相關寫成因果，或在提出下一步計畫時漏掉控制變因。資料集為這些步驟各自保留欄位，方便日後請專家逐項評分。目前各欄位的標註依據仍有強弱之別。

這個 conceptual move 和 [RAGSieve 的 retrieval integrity](/paper-reading/55-ragsieve-rag-poison-detection/) 不同：RAGSieve 更關注 context 是否被污染或扭曲；BioPhys-Bridge 把「找到什麼」往後延伸到「數值如何被物理模型解讀」與「是否導出下一步」。它也可以和 [Agentic RAG partial-answer prediction](/paper-reading/53-agentic-rag-partial-answer-prediction/) 接在一起讀：partial answer detector 可以在 evidence chain 尚未閉合時先阻止 agent 產生過度完整的結論。

## 用一個 gold case 走完整個方法

Appendix A 的 Figure 3 是作者提供的真實 case schematic；它把 source provenance、evidence-linked measurements、physical model、mechanism、caveat 與 task 放在一起，而不是只留一個 QA pair。

![BioPhys-Bridge 論文 Figure 3：gold case 的完整結構](https://arxiv.org/html/2609.19180v1/figure2_golden_case.png)

*圖 2（原論文 Figure 3，Appendix A）：這個 case 的教學重點是欄位之間的 provenance chain，而不是某個特定生物結論；source、evidence IDs、量化數值、模型、mechanism 與 caveat 都必須能互相指回。[原始 Figure 3 anchor](https://arxiv.org/html/2609.19180v1#A1.F3) · [原始 image endpoint](https://arxiv.org/html/2609.19180v1/figure2_golden_case.png)。原文標示 CC BY 4.0；本文使用 v1 原圖作教學引用，沒有把 schematic 當作獨立驗證。*

用 paper 的欄位順序描述一個 input：

1. **Input**：agent 收到 task type、research question、domain 與一組 ranked candidate evidence blocks；gold answer、gold IDs、expert annotation 和 structured equation fields 被藏起來。
2. **Intermediate representation**：每個 evidence block 有 stable ID 和 source location；quantitative record 保存 value／unit；model record 保存方程、變數、假設與 validity；trajectory 把 observation 與 next step 分開。
3. **Decision**：模型必須判斷哪些 candidate IDs 真正支持答案，並以 JSON 回傳 `answer` 和 `supporting_evidence_ids`。它可引用 evidence，但不能把未在 candidate set 裡的 ID 憑空產生。
4. **Output**：scorer 以 gold supporting IDs 計算 evidence-ID precision、recall 和 F1，另以 token overlap 計算 answer token F1。這兩個分數是在不同層次回答不同問題。
5. **Likely failure point**：若 lexical candidate stage 先漏掉關鍵 ID，後面的 LLM 不可能從 48 個候選中引用它；若候選命中但 model 只寫 plausible prose、不輸出可解析 IDs，則 attribution score 仍會接近零。

這個例子是對 benchmark protocol 的忠實簡化，不是我重新執行的生物推理。它故意把「輸入給模型的 evidence」和「評分器事後使用的 gold labels」分開。

## 技術機制：curation、schema 與 de-leaked evaluation

### 1. Curation pipeline 把 paper 變成可追蹤的 record

作者從有 DOI／PMCID provenance 和 release-compatible license 的 open-access papers 開始，批次追蹤 domain 與 model-family coverage。MinerU 解析 PDF，保留 text、table、formula、figure/caption 等 evidence modalities；raw PDFs 和 MinerU intermediate payloads 不放進 public release。regex-first pass 先抓 numeric values、equations、units、model keywords，再由 evidence-only LLM（shipped release 使用 gpt-4o）結構化 quantitative evidence、interpretation、mechanism 和 agent tasks。prompt 要求只能使用 supplied evidence，不支援的欄位留空，fabricated IDs 由 validator 移除。

![BioPhys-Bridge 論文 Figure 2：curation pipeline 與 release gates](https://arxiv.org/html/2609.19180v1/figure3_pipeline.png)

*圖 3（原論文 Figure 2，Section 4）：主線是 open-access source → MinerU → evidence blocks → structured case → validation／quality gates → release；任何中間步驟都不是「LLM 生成了就自動是真實」。[原始 Figure 2 anchor](https://arxiv.org/html/2609.19180v1#S4.F2) · [原始 image endpoint](https://arxiv.org/html/2609.19180v1/figure3_pipeline.png)。原文標示 CC BY 4.0；本文下載 v1 原圖轉 WebP，保留 attribution。*

### 2. 資料檢查通過，還有哪些問題需要專家判斷？

500/500 通過 Pydantic／JSON Schema；evidence-ID referential integrity、quantitative grounding、source-license coverage、unit normalization、duplicate check 和 content gate 都報告 100% 或 0 duplicates。490 cases 使用 CC-BY-4.0，10 cases 使用 CC0-1.0。這些 gate 很適合回答「資料能不能被程式讀、ID 是否存在、數值是否在引用文字中出現、license 是否記錄」；但它們不等同於「物理方程用對了」或「生物機制由專家確認」。

尤其要注意，`quality.manual_review_status = reviewed` 只表示通過發布前的審查。500 個案例中，只有 81 個另有 `expert_annotation`。論文列出 50 個測試案例、10 個競賽標準案例、30 個擴充標準案例和 1 個舊版案例。這些數字加起來是 91，若要核對 81 例的總數，還得確認各組是否重疊。

### 3. Evaluation 量的是 attribution 與 output compliance

每個 test task 顯示 48 個 candidate evidence blocks；候選排序只看 task type、task question、research question、domain 和 source evidence text，不看 gold supporting IDs、equation、directionality、mechanism 或 quantitative records。gold labels 只在 scorer 階段出現。LLM 使用 temperature 0 與 JSON mode，confidence interval 是 task-level nonparametric bootstrap 95% CI。

這裡有三個重要的數學讀法：

- **Candidate recall**：test set 267 個 gold supporting IDs 中，lexical candidate generator 包含 234 個，recall=`234/267=0.876`；154 tasks 中只有 127 tasks 的所有 gold IDs 都在 candidate set。這是 retrieval ceiling 的一部分，不是 model 的 final score。
- **Evidence-ID F1**：在 candidate set 已給定的條件下，計算預測 IDs 與 gold IDs 的 overlap。它能抓出 attribution 是否對，但不能檢查引用段落中的方程代入、單位轉換、因果機制與實驗設計是否科學上成立。
- **Answer token F1**：與 gold answer 的 token overlap 只被作者稱為 rough sanity check。它可以因措辭相似而上升，也可以因 open-ended 的正確 paraphrase 而下降；它不是 scientific quality 分數。

作者還計算 `overall_score = 0.7 × answer token F1 + 0.3 × evidence-ID F1` 作診斷，但沒有把它當 main paper metric，因為 token F1 對 open-ended scientific answers 太弱。這個取捨是對的：把兩個弱訊號線性相加不會自動產生 correctness。

## Release statistics 與內部不一致：四個數字要放回上下文

### 500 cases、1,517 tasks、81 annotations

Table 3 的 release headline 是 500 cases、1,517 agent tasks、400/50/50 split；Table 4 的 domain counts 188+126+91+52+22+21=500，Table 5 的 task counts 480+403+355+279=1,517。這部分內部一致。81 則是「有 expert annotation 的 cases」，不是 annotation 過的 task labels 數，也不是全量 manual review。另有 107 cases 有 explicit failure/revision stage，這是第三個互不相同的 coverage 欄位。

### 為什麼 50 個測試案例會有 154 題？

同一個案例可以出好幾道題。作者先按案例切分資料，再按題目計分，所以測試集有 50 個案例，表 7 計算模型分數時用的是 154 道題。

### Candidate recall 與「最高可達 F1」

234/267 gold IDs 的 0.876 recall，和 mean maximum achievable evidence-ID F1=0.916，是兩個不同的 summary。前者是 ID-level coverage；後者先在每個 task 考慮 candidate set 對 F1 的上限，再取 mean，因此不會簡單等於 0.876。127/154 tasks 全部命中也不能保證其他 27 tasks 的 score 為零，因為它們可能仍有部分 gold IDs。

### Evidence-ID F1 與 release timing

論文 abstract／Conclusion 說 public code and data are available，正文 Section 8 又寫「public dataset and code repository will be released after peer review」。這在 v1 的敘事上是不一致的。到 2026-09-21，作者 GitHub repository 已是 public，Hugging Face 也能看到 train／validation／test viewer；但完整 500-case JSONL 不在 GitHub，而是由 HF endpoint 提供。最精確的寫法是：**以本文查核日為準，public artifacts 已可訪問，但正文的 release-timing wording 應視為尚未更新的 pre-release 描述，不能把它改寫成「peer-reviewed release」或推定所有 supplementary files 都已公開。**

## 模型挑選證據的表現如何？

Table 7 問的是：「在固定 154 tasks、固定 48-candidate lexical pre-filter、no-scaffold prompt 下，模型能否選出和 gold overlap 的 evidence IDs？」controls 是相同 test tasks、相同 candidate generator、temperature 0 和 JSON output；observation 是 lexical 0.188、DeepSeek v4 Flash 0.360、Qwen 0.316、GPT-4o-mini 0.294。這支持「某些 LLM 在 attribution／reranking 上高於 lexical floor」，而不是「DeepSeek 已經懂物理」。

DeepSeek v4 Flash 的 95% CI 是 [0.309, 0.412]，Qwen 是 [0.273, 0.359]，GPT-4o-mini 是 [0.251, 0.339]。相對 lexical 的 paired bootstrap delta 分別是 +0.172、+0.127、+0.106，且 CI 都高於 0。Claude Opus 的增益較小（+0.050，CI [0.005, 0.094]），Claude Sonnet 的 CI 跨 0（+0.035，[-0.010, 0.081]）。這些 intervals 說明同一 test set 的 paired uncertainty，但不替代跨 seed、跨 corpus 或 expert judgement。

Table 8 再把 39 derivation、31 discrepancy、46 mechanism、38 next-experiment tasks 拆開。Flash 在 derivation=0.475、discrepancy=0.404、mechanism=0.352，但 next experiment=0.216；後者比較像 open-ended decision task，分數下降並不等於「模型不知道生物學」，也可能反映 gold evidence set 與 task formulation 對新決策的限制。每個 cell 僅 31–46 tasks，應讀成 diagnostic slice，不是穩定排名。

Gemini 2.5 Pro 的結果點出評分方式的一個限制。答案文字的 token F1 是 0.099，但 154 份回答中有 151 份讀不出證據編號，導致證據編號 F1 只有 0.010。即使內容部分正確，漏填編號也會失分。反過來說，編號全對的回答也可能把物理機制解釋錯。要分辨這兩種錯誤，還需要另一套評分標準。

### 作者主張、證據、尚未證明

| 問題 | 論文 evidence 支持什麼 | 仍不能推出什麼 |
| --- | --- | --- |
| 能否引用對的來源？ | Evidence-ID F1 與 candidate coverage 可量 attribution。 | 不等於引用內容已被正確解釋。 |
| 能否產生像樣的答案？ | Answer token F1 是粗略 overlap sanity check。 | 不等於 numerical／mechanistic correctness。 |
| 能否做物理推導？ | derivation slice 提供較具體的 diagnostic。 | 沒有 full expert rubric 驗證每一步方程。 |
| 能否設計下一個實驗？ | next_experiment task 有 403 tasks，且 score 最高也只有 0.216（Flash）。 | 沒有證明設計真的可執行、控制混雜或值得做。 |
| release 是否可靠？ | schema、ID、unit、license 與 duplicate gates 全量通過。 | 不等於 500 cases 全部 expert-checked，亦不等於無 OCR／parser artifacts。 |

## 評測的四項限制與資料公開情況

第一個限制是 **grounding ontology 的 correctness 尚未完整落地**。81 cases 有 expert annotations，但 50 test cases 的 notes 不是 independent parallel task-level labels，因此作者不報 supporting-ID 的 inter-annotator agreement；也沒有 full rubric-based scoring 物理模型使用、數值一致性、mechanism correctness、uncertainty handling 或 experimental feasibility。這是為什麼 evidence-ID F1 必須被稱為 attribution metric。

第二個限制是 **retrieval ceiling 與 contamination**。candidate generator 只看 lexical inputs，48 candidates 來自每 case 中位數 206 blocks；它不是完整 corpus retrieval。test set 又是 public，長期容易被 benchmark contamination 影響；未來應有 hidden test 或 contamination-aware protocol。

第三個限制是 **data and source bias**。source pool 只收 open-access、release-compatible papers，六個 domain 是 weighted coverage 而不是 balanced sampling；最後三個 physical families 各只有 6、2、2 cases，作者明說它們是 future expansion coverage，不適合獨立評測。

第四個限制是 **pipeline provenance 與 parser artifacts**。OCR 或 table parsing 錯誤可能留在 evidence text 裡，因為作者優先保 traceability；raw PDF、MinerU payload、LLM responses 不公開，讀者不能完整重建每一個 extraction decision。release audit 也從 reviewed candidate set 開始，沒有完整 exploratory source pool 或 parser-failure counts，因此 Appendix B 是 shipped funnel，不是全體 rejection funnel。

Artifact 方面，GitHub code／schema／tests／sample cases／aggregate reports 可瀏覽；Hugging Face dataset page 可看到三個 splits 與公開 viewer，完整 release JSONL 依 README 位於 HF 而非 GitHub。可重現性仍有條件：讀者需要自己安裝 Python package、取得 dataset、依 `PYTHONPATH=src` 跑 validation／pytest，若要重跑模型 baseline 還需要 provider credentials。這不是「一鍵重現所有 paper 結果」。本文的 availability 判定以 2026-09-21 為準。

## Bloss0m 工程判斷：什麼時候適合用？

以下是 **Bloss0m 工程化整理**，不是作者宣稱的官方 framework。若要把 BioPhys-Bridge 的精神帶進 scientific RAG，我會要求每個 answer trace 至少保存五個 checkpoint：

1. **Evidence**：原始 paper version、evidence ID、source location 和 license。
2. **Quantitative value**：raw value、normalized value、unit、conversion rule，以及引用是否真的包含該數字。
3. **Physical model**：equation、variables、assumptions、validity conditions 和 directionality；若沒有這些欄位，讓 model 明確回答「unknown」，不要補一個看似合理的 model。
4. **Mechanism**：把物理量連到生物機制時，分開 measured、derived、hypothesized；禁止把 citation presence 當因果證明。
5. **Next decision**：下一個 experiment／computation 的 independent variable、control、expected observation、failure interpretation 和 feasibility。

這五站的好處不是保證正確，而是讓 reviewer 能說清楚錯在哪一站。Evidence-ID F1 可以放在第一站；數值 parser、unit checker、symbolic relation checker 放第二與第三站；domain expert rubric 放第四與第五站。只用一個 aggregate score 會把這些 failure 混在一起。

### 什麼時候適合用、什麼時候不要用

適合用在需要 paper provenance、跨 evidence modalities、且可以保存 intermediate fields 的 literature QA、hypothesis triage、benchmark development 或 research-assistant prototype。不要直接用在 clinical decision、wet-lab protocol、safety-critical engineering 或需要即時最新 evidence 的流程，除非另有 domain expert sign-off、source version pinning、freshness policy 和 independent correctness checks。

也不要把它當成通用 physics solver benchmark：它的 equation 與 mechanism 來自 curated literature case，並非 controlled simulation ground truth。若產品問題是「哪個模型最準確預測分子動力」，PDEBench 或實驗測量比較更直接；若問題是「回答是否真的引用到正確 paper evidence，並保留假設與下一步」，BioPhys-Bridge 的 schema 才比較對位。

## 公開資料與重現條件

截至 **2026-09-21**：

- **Paper**：arXiv v1 的 HTML、PDF、figures 與 CC BY 4.0 attribution 可直接取得。
- **Code**：[GitHub repository](https://github.com/qyxu1994/BioPhys-Bridge) public；包含 schema、validator、evaluation code、tests、small samples 與 aggregate reports。完整 release JSONL 不在 GitHub。
- **Data**：[Hugging Face dataset](https://huggingface.co/datasets/qyxu1994/BioPhys-Bridge) public，頁面顯示 train/validation/test viewer；完整 JSONL release 由 HF 提供，需依 repo 說明載入。
- **Missing inputs**：raw PDFs、raw MinerU payloads、LLM responses、完整 exploratory rejection history 不公開；模型 baseline 仍需要各 provider 的 credentials。
- **Status caveat**：paper Section 8 的「after peer review」與目前 public endpoints 不一致；這裡報告的是查核日的可存取狀態，不把它升格成 peer-reviewed reproducible release。

## 三個重點

1. **技術想法**：BioPhys-Bridge 把 case 做成 evidence → quantitative value → physical model → mechanism → next decision 的結構化橋，讓中間推理欄位可以被保存與稽核。
2. **關鍵證據**：在 154-task、48-candidate 的 held-out protocol 中，部分 LLM 提高 evidence-ID F1；但這首先是 attribution／format-compliance 結果，不是 scientific correctness benchmark 的終點。
3. **採用邊界**：500 cases 的 release gates 很強地說明資料結構與 provenance integrity，81 expert-annotation cases 卻提醒我們全量科學正確性尚未被驗證；下一步必須是 expert rubric、independent labels、hidden evaluation 與數值／機制 consistency checks。

## Primary sources

- [BioPhys-Bridge arXiv v1 full HTML](https://arxiv.org/html/2609.19180v1)
- [BioPhys-Bridge arXiv record](https://arxiv.org/abs/2609.19180)
- [Author GitHub repository](https://github.com/qyxu1994/BioPhys-Bridge)
- [Hugging Face dataset endpoint](https://huggingface.co/datasets/qyxu1994/BioPhys-Bridge)
