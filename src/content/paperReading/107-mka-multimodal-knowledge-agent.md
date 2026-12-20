---
title: "MKA 精讀：多模態 Agent 如何完成專業工作"
description: "讀完兩張人力配置圖，Agent 能整理出一份正確的試算表嗎？從 Google DeepMind 的 MKA 看評分方式、看圖工具的作用，以及哪些結果還無法重現。"
pubDate: 2026-11-16
updatedDate: 2026-11-16
essence:
  - ["問題", "模型答得出圖表裡的數字，能不能把多份文件裡的數字整理成一份可用的試算表？"]
  - ["核心想法", "針對 200 個跨產業任務逐項檢查成果，把舊模型經常失手的項目另列一組。"]
  - ["證據", "作者報告模型 WSR 和 Gemini 4 Carbon 視覺工具消融；移除工具使 Climb WSR 下降 5.94 個百分點。"]
  - ["邊界", "完整 200 題未公開；每模型每題只跑一次，視覺消融只測一個模型，評分器檢查限於 50 題。"]
tldr:
  - "MKA 要求 Agent 比對文件、圖表和網頁，再交出能實際檢查的檔案，例如人力規劃試算表。"
  - "作者報告中，Gemini 4 Carbon 拿掉視覺工具後，MKA Climb WSR 下降 5.94 個百分點；在 GDPval Overall 的差異只有 0.08 點。視覺能力的價值會隨任務而變。"
  - "完整 200 題評測集未公開；公開的是 10 題 Showcase。每模型每題只跑一次、視覺消融只測一個模型，因此分數不是穩定性或全體工作場景的保證。"
audience:
  - "設計多模態 Agent、工具使用與工作產物評估的研究者和工程師"
  - "需要判讀 AI 工作能力基準及其重現限制的技術讀者"
tags: ["Paper Reading", "AI Agent", "Agent Systems", "Evaluation", "AI Research"]
topics:
  - agent-evaluation-observability
  - computer-vision-foundations
image: "/paperReading/107-mka-multimodal-knowledge-agent/title_image.webp"
imageAlt: "原創概念封面：文件、圖表與表格的視覺訊號匯入同一條工作流程，象徵多模態 Agent 將不同來源組合成專業交付物；不是論文結果圖。"
field: "AI Systems"
difficulty: "intermediate"
paperType: "empirical"
showToc: true
paper:
  title: "MKA: Evaluating Multimodal Knowledge Agents on end-to-end professional tasks"
  authors:
    - "Anima Singh"
    - "Suhas Yogin"
    - "Weicheng Kuo"
    - "Ivor Rendulic"
    - "Ivan Jurin"
    - "Antoine Yang"
    - "Oran Kelly"
    - "Rohan Doshi"
    - "Hammad Ayyubi"
    - "Ioana Bica"
    - "Sergi Caelles"
    - "Matthew Conniff"
    - "Dan Graur"
    - "Anastasija Ilić"
    - "Ahmet Iscen"
    - "Chao Jia"
    - "Tomasz Kępa"
    - "Chunyuan Li"
    - "Noah Ó Donnaile"
    - "Filip Pavetic"
    - "Goran Petrovic"
    - "Khalid Salama"
    - "Zhicheng Wang"
    - "Polina Zablotskaia"
    - "Yiqian Zhang"
    - "Ming Zhao"
    - "Benjamin Caine"
    - "Mario Lučić"
    - "Melvin Johnson"
    - "Radu Soricut"
    - "Jean-Baptiste Alayrac"
  year: 2026
  venue: "Google DeepMind technical report (2026-11-10; not peer reviewed)"
  links:
    pdf: "https://storage.googleapis.com/deepmind-media/papers/mka_tech_paper.pdf"
    project: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/multimodal-knowledge-agent-benchmark/"
    code: "https://github.com/ArtificialAnalysis/Stirrup"
    dataset: "https://huggingface.co/datasets/google/multimodal-knowledge-agent"
---

<!-- paper-reading-no-body-figures: The technical report states © 2026 Google, All rights reserved; no permission to reuse its original figures was provided. -->

## 讀懂兩張流程圖，就能排出正確的人力表嗎？

不少多模態基準會問模型看懂一張圖沒有，或能否根據文件回答一題。專業工作卻常需要連續做多步：讀取簡報和 PDF、比較圖表、找出衝突、計算數字，再交付一份可供他人使用的試算表、文件或簡報。MKA（Multimodal Knowledge Agent）把這種端到端任務當成評估單位，觀察 Agent 能否在資料分散、形式不同的情況下完成要求，而不是只看文字答案是否正確。

論文是 Google DeepMind 於 2026 年 11 月 10 日發布的技術報告，尚非同儕審查論文。原文 Figure 4 的 workforce planning 範例有助理解：Agent 需要從兩張不同的流程圖讀取人力安排資訊，綜合後建立試算表。這裡的難點不是單張圖辨識，而是把視覺線索帶進跨來源推理，並留下符合需求的工作產物（§3、Figure 4）。

本文依原報告解釋測試設計與作者結果。原文聲明 © 2026 Google、保留所有權利；沒有找到允許重製圖表的授權，因此以下用文字與原創流程圖講解，不複製論文圖表。完整基準資料也不公開，公開 Showcase 僅有 10 個任務範例。

## 從資料夾到交付物：任務為何需要多模態

MKA 包含 200 個專業任務，橫跨 10 個產業領域和 83 種職業，輸入總計 1,459 個檔案；88% 的任務要求產生可獨立使用的交付物（§3、Table 1）。輸入可包括文件、表格、簡報、圖片和網頁等。研究者為任務提供一個資料夾與工作指示，Agent 在其中檢查來源、使用工具、整理資訊並輸出成果。

以 workforce planning 為例，兩張流程圖可能各自呈現團隊或職務的一部分。若只依 OCR 文字回答「總共需要幾人」，可能忽略圖中的連線、階層或分組；若把每個文件分開摘要，也不一定能將它們合併到正確的表格列。任務結果因此同時受到視覺閱讀、來源整合、工具選擇與交付品質影響。這是原文案例在方法上的意義，不代表每一題都要求相同的視覺推理。

```mermaid
flowchart LR
  A[多種來源檔案] --> B[Agent 讀取與視覺檢查]
  B --> C[跨來源整理與計算]
  C --> D[文件或試算表交付物]
  D --> E[按任務標準評分]
```

此圖是本文對論文任務流程的概念整理，不是論文圖，也不代表每個任務都採用完全相同步驟。

以 Figure 4 為例，假設 Agent 把第一張圖的一條連線看錯，將某個職務歸到別的部門。它可能把每一欄都加得很準，卻算錯各部門需要的人數。反過來說，即使兩張圖都讀對了，交出的試算表也可能少了一個必填欄位。這是我根據任務設計舉的兩種可能錯誤，作者沒有公布這一題的逐步執行紀錄或個別錯誤的測試結果。

## WSR 與 Climb：不只計算一個總分

評分者逐項檢查交付物是否符合要求，再按每項要求的權重計算達成率（WSR）。例如，一份人力表可能排對了大部分班次，卻漏掉一項重要的交接限制。這時得分會受那項限制的權重影響。WSR 衡量的是達成了多少要求，不能解讀成完成了多少任務，也不代表使用者滿意度。Overall WSR 計入全部要求，Climb WSR 則只看先前那批模型還無法穩定做到的部分（§3.2、表 2–3）。

作者先讓四個上一代模型各做三次。針對同一項要求，四個模型都要各自至少通過兩次，才會把它歸入 Regression。例如，前三個模型即使次次都通過，只要第四個模型僅通過一次，這項要求就歸入 Climb。如果整組模型反覆遇到上下文容量不足，該任務的所有要求都歸入 Climb。依這套規則，180 題中有 6,396 項要求歸入 Regression，全部 200 題共有 7,888 項歸入 Climb。這個分類取決於選用的模型和門檻（第 3.2 節）。

| 指標 | 在回答什麼問題 | 不能直接解讀成什麼 |
| --- | --- | --- |
| Overall WSR | 模型符合整體任務準則的加權程度 | 完整任務成功率或生產力提升比例 |
| Climb WSR | 舊模型常失手的項目，新模型拿到多少加權分數？ | 通用推理能力或所有職務上的表現 |
| Regression WSR | 舊模型已能穩定做到的項目，新模型還做得到嗎？ | 這些任務以後都不用再測 |

> **花花的工程提醒**：WSR 是多個準則加權後的表現；判讀分數時，也要看哪些高權重要求沒有達成。

論文 Table 3 報告的代表結果中，Fable 5.2 得到 56.56% Climb WSR 與 73.26% Overall WSR；Gemini 4 Carbon 為 54.34% 與 71.89%；Claude Opus 為 53.01% 與 70.98%；GPT-6 Astra 為 50.24% 與 69.34%。這些都是作者在同一 benchmark 設定下的結果，不應直接推論為一般辦公工作中的模型排名或整體產品優劣。每個模型每道題只執行一次，故也沒有從重複執行估計 Agent 本身的波動。

回到人力表的例子。假設「各部門人數正確」的權重很高，「欄名格式正確」的權重很低，那麼即使欄名全對，也未必能補回人數算錯的失分。同一份試算表裡，有些要求可能屬於 Climb，另一些則屬於 Regression。分類的單位是每一項要求。

替自己的團隊選模型時，還要比對工作內容、出錯的代價、隱私規範、工具權限和人工複核流程。這些因素都會影響你願意給各項要求多少權重。

MKA 的 200 題涵蓋多種職業，題目的比例卻未必符合某個職場的實際工作量。88% 指的是要求獨立提交成果的題目比例，不能解讀成有這麼多成品已經通過客戶驗收。

## 證據地圖：結果支持什麼，還有哪些是推論

**論文直接支持**：Table 1 描述任務規模與交付物類型；Table 3 報告模型在 Overall、Climb 與 Regression 等準則集合上的 WSR；Table 5 比較移除 Gemini 4 Carbon 視覺工具前後的分數及 token、回合變化；§6 說明每題單次執行、評分器和視覺消融範圍等限制。以上是作者在報告設定中的測量結果。

**作者的主張**：MKA 將基準推向多模態、端到端的專業工作，使評估不只看文字問答，而可檢查 Agent 處理真實形式輸入和交付物的能力。任務數量、模型比較與消融為此提供實證支持，但不能由此證明基準涵蓋所有職業或任務。

**Bloss0m 的工程推論**：把來源、工具軌跡、計算和交付物一併保留下來，能讓團隊更容易定位 Agent 的錯誤類型；這是根據 MKA 的評估設計推導的做法，論文並未直接比較「保存完整軌跡」是否改善生產系統除錯。

## 視覺工具消融揭示任務差異

作者在 Gemini 4 Carbon 上進行視覺工具消融：移除 `view_image` 後，MKA Climb WSR 下降 5.94 個百分點，Overall WSR 下降 4.58 個百分點。執行回合數增加到 1.28 倍，輸出 token 為 1.40 倍、輸入 token 為 1.85 倍（§4.3、Table 5）。這組結果支持一個具體觀察：在 MKA 的任務和這個 Agent 設定中，可直接查看圖像與圖表的工具有助於表現，也可能降低以文字往返補救的成本。

同樣的視覺工具移除，在 GDPval Overall WSR 上只差 0.08 個百分點，作者稱差異不顯著。這個對照很重要：視覺工具不是每個 benchmark 都帶來相同收益；MKA 的多來源工作中確有依賴視覺資料的任務，而以其他型態工作為主的基準可能不會呈現同樣效果。這項消融只測 Gemini 4 Carbon，不能代表其他模型或所有視覺工具。

光看平均分數，還不知道差距來自哪一種圖片、哪一道題，或哪一步推理。團隊若要決定哪些任務需要看圖，可以先把自己的工作按類型分組，再分別測試開啟和關閉看圖工具的效果。

此外，表中的分數是按 criteria 加權的 WSR，回合與 token 是成本觀察值。它們不等於工作耗時、金錢成本或人類完成時間；不同模型與工具的價格、並行方式及產物審查成本，都還需要另行測量。單看準確率或 token，無法判定哪一種配置對某個團隊最划算。



對實作者來說，消融還提示了工具介面的問題：若 Agent 只能取得 OCR 文字，流程圖的箭頭、空間排列和分組資訊可能在輸入端就已經遺失；若可呼叫視覺工具，則仍要確認它實際看了哪張圖、是否放大重要區域，以及整理後的資料是否保留來源。這些是根據任務形式提出的設計檢查點，MKA 沒有逐一比較不同 OCR 或視覺工具，因此不應把它們說成論文已驗證的最佳做法。

## 評分如何連接交付物與研究結論

MKA 使用任務專屬 rubric 評估輸出，再以自動評分流程彙整準則結果（§3.2）。作者報告以 50 個任務進行人工與自動評分一致性研究，並說明其抽樣和比較方式；這是評分器品質的有限檢查，不足以保證所有 200 題、所有準則或不同領域都同樣可靠。論文亦指出評分者可能受交付物呈現影響，且某些格式或內容需要更細緻的判斷（§5）。

例如，試算表少了一欄，評分器能每次都抓到嗎？抽查 50 題可以幫助判斷自動評分和人工評分是否一致，但仍有可能兩者都沿用了定義不清的評分規則。



### 重現與外推的界線

MKA 的完整 200 題集合並未公開。Google DeepMind 提供 10 個 Showcase 任務，可用來理解任務風格，但不能重建整體 benchmark 分布或重算完整分數。作者使用的 Stirrup harness 有公開程式碼；Artificial Analysis 也表示以相同 harness 獨立評估 MKA。這些資源能支持部分方法檢視與有限的外部評測，但不是完整私有測試集的獨立重跑。

實驗還有幾個直接影響解讀的限制（§6）：每個模型在每個任務上只跑一次，信賴區間反映任務抽樣而非執行間波動；自動評分器本身仍可能有誤差；視覺消融只覆蓋一個模型；允許網路存取時，Agent 可能取得資料夾外的資訊。因此，分數能比較報告中的設定，卻不能量化同一 Agent 重跑的穩定性，也不能單獨證明 Agent 只靠任務輸入完成了工作。

截至 2026 年 11 月 16 日，公開的 Showcase 資料集可讀取，授權標示為 Apache 2.0，範圍為 10 個任務；Stirrup 程式碼倉庫公開，報告記載使用 v0.2.1。它們足以讓讀者查看部分任務與執行框架，但不包含完整 200 題評測集，也不代表可精確重算報告中的所有總分。Artificial Analysis 的頁面提供外部評估入口，屬額外的外部檢查；其具體結果與資料可用性應以頁面當前說明為準，不能視作完整私有集合的獨立複製實驗。

## 對多模態 Agent 工程的啟發

MKA 把「看懂圖片」放進一個更接近工作流程的問題：Agent 能否把圖像證據與其他材料接起來，最後產生可檢查的結果。對系統設計者而言，這表示評測不應只收集最後一句文字答案，也要保存中間來源、工具呼叫、計算過程與交付物，才能辨別錯誤出在視覺擷取、資料整合、計算還是輸出格式。

但這是由論文設計推導出的工程建議，而非作者直接驗證的部署準則。實務採用前，可先用公開 Showcase 了解任務形狀，再建立符合自身文件、圖表、權限與審查要求的內部測試；重複執行、人工抽查與網路隔離也應依工作風險另外設計。不要把一個 benchmark 分數當成 Agent 已可獨立承接工作的證明。

若答案漏掉圖表證據，先看 [RAG-Anything](/paper-reading/03-rag-anything/) 如何索引圖文，再用 [Agentic RAG 失敗歸因](/paper-reading/57-agentic-rag-causal-failure-attribution/) 追查證據在哪一步消失。

## 主要來源與延伸閱讀

- [MKA 技術報告 PDF](https://storage.googleapis.com/deepmind-media/papers/mka_tech_paper.pdf)，Google DeepMind，2026-11-10，§3、Table 1–3、§4.3/Table 5、§6。
- [Google DeepMind 專案介紹](https://blog.google/innovation-and-ai/models-and-research/gemini-models/multimodal-knowledge-agent-benchmark/)，介紹 MKA 與公開範例。
- [公開 MKA Showcase 資料集](https://huggingface.co/datasets/google/multimodal-knowledge-agent)，10 個任務範例；不是完整 200 題測試集。
- [Stirrup 評測 harness](https://github.com/ArtificialAnalysis/Stirrup)，論文使用的 Agent 執行工具，報告記載版本 v0.2.1。
- [Artificial Analysis 的 MKA 評測頁](https://artificialanalysis.ai/evaluations/mka)，外部評測入口；其方法與完整資料可用性應按該頁說明個別判讀。

原文 Figure 4 的 workforce planning 範例提供具體任務脈絡；本文的流程圖是 Bloss0m 依論文流程自製的概念示意，沒有重製原圖。由於原文聲明保留所有權利，本文不嵌入原始論文圖表。
