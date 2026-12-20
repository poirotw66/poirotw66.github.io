---
title: "EvoOntology 論文精讀：資料 Agent 的自我演化本體層"
description: "同一張卡在不同賽制下可能有不同的禁用規定。EvoOntology 如何讓 Agent 找對欄位、套用正確的篩選條件，並從查詢錯誤中修正規則？"
pubDate: 2026-09-16
updatedDate: 2026-09-16
tldr:
  - "EvoOntology 透過 MCP 伺服器提供查詢服務。Agent 可以按需查詢名詞定義、資料欄位和使用條件，省去每次都讀完整份資料說明的成本。"
  - "建置時，系統先用真實資料核對名詞定義和欄位對應。之後再從失敗紀錄找出原因，每次只修改一層，並用同一個模型測試新舊版本。分數達到門檻才採用新版。"
  - "作者在三個 benchmark、六個 backbone 的主要表格與四個 backbone 的深入分析中報告：DDR-Bench 平均 Traj-Wise 由 69.5 → 81.8 → 89.5，InsightBench 由 53.2 → 54.0 → 54.2，BIRD EX 由 63.6 → 68.7 → 72.4。"
  - "針對一個模型調整過的規則，換模型後效果可能會變差。作者公開了程式碼和示範影片，重跑實驗還得另備測試資料、本體和模型。"
audience:
  - "設計 text-to-SQL、table/file agent、semantic layer 或 data-agent platform 的 AI 工程師"
  - "需要治理 ontology freshness、演化 gate、跨模型 transfer 與資料血緣的 data platform owner"
tags: ["Paper Reading", "Agent Systems", "RAG", "Knowledge Graph", "AI Engineering", "Evaluation"]
image: "/paperReading/50-evoontology-self-evolving-ontology/title_image.webp"
field: "Data Agents"
difficulty: "advanced"
showToc: true
topics:
  - tool-use-coding-agents
  - agent-memory-adaptation
  - agent-evaluation-observability
paper:
  title: "EvoOntology: A Self-Evolving Ontology Layer for Data Agents"
  authors:
    - "Meiduo Chong"
    - "Shaolei Zhang"
    - "Ju Fan"
    - "Xiaoyong Du"
  year: 2026
  venue: "arXiv 2609.15779 v1（2026-09-14；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.15779v1"
    arxiv: "https://arxiv.org/abs/2609.15779"
    doi: "https://doi.org/10.48550/arXiv.2609.15779"
    code: "https://github.com/ruc-datalab/EvoOntology"
    project: "https://arxiv.org/html/2609.15779"
series:
  id: "self-evolving-data-agent-ontology"
  title: "Data Agent 的自演化本體層"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：同一個業務概念可能分散在多份檔案和資料表中。即使知道欄位名稱，Agent 也未必知道該串接哪些表格、套用哪些篩選條件。每次重新探索費時又容易出錯，寫死在提示詞裡的說明則可能過長或過時。
- **核心洞見**：EvoOntology 將名詞、欄位和規則之間的關係整理成本體（ontology），透過 MCP 伺服器提供查詢。建置時先核對原始資料，之後再從失敗紀錄找出問題。每次只改內容（Content）、結構（Schema）或工具（Tool）其中一層，並用同一模型比較修改前後的表現。
- **關鍵證據**：圖 2 說明三層架構，圖 4 顯示四個模型在多輪更新後分數逐步提高。表 5–7 分別檢查診斷、歸因、驗證、各層修改與不同內容類型的貢獻。附錄 B 表 8 顯示，每輪輸入雖然變長，但每項任務平均從 14.6 輪縮短到 8.4 輪，總用量也從 52.6K 降到 42.0K tokens。
- **主要限制**：主要結果涵蓋六個模型，後續分析只選了四個。各項測試的評分方式也不同。作者只公開了程式碼和示範影片，沒有附上完整的測試資料、預先建好的本體或模型權重。

**如果 Agent 反覆弄錯同一組欄位，值得把正確的對應關係整理成可查詢的規則。** 但如果欄位常改名、權限隨時變動，或多個模型共用規則，得先想清楚怎麼追蹤來源、淘汰過時資訊，以及如何確認換模型後規則仍然適用。

> **花花的工程提醒**
>
> 每個名詞都要能查到對應欄位、適用條件和資料依據。每次接受修改前，先問三件事。哪一次失敗讓我們發現這個問題？用哪個模型和哪批保留資料驗證過？資料更新後，誰負責撤下過時的規則？

## 版本、來源與讀者問題

本文讀的是 [EvoOntology](https://arxiv.org/abs/2609.15779) v1，arXiv 顯示於 2026-09-14 提交，作者為 Meiduo Chong、Shaolei Zhang、Ju Fan 與 Xiaoyong Du。它是 arXiv preprint，未經同儕審查；本文把作者報告的 benchmark score 視為 paper evidence，不把它寫成已被外部 replication 證明的 universal gain。研讀範圍涵蓋[完整 arXiv HTML](https://arxiv.org/html/2609.15779)、[PDF](https://arxiv.org/pdf/2609.15779v1)、全部 Figure 1–8、Tables 1–8、Appendices A–D、builder/evolution method，以及作者的 [EvoOntology repository](https://github.com/ruc-datalab/EvoOntology) 和其使用說明。

本文想回答的問題是**如何讓 Agent 知道某個業務概念該查哪個欄位，又不用每次都讀完整份資料說明？** 這個問題接在 [VikingRAG 的結構化 evidence navigation](/paper-reading/48-vikingrag-structured-document-retrieval/)、[DocMemo 的 dynamic evidence discovery](/paper-reading/21-docmemo-dynamic-evidence-discovery/) 與 [MidTool 的 tool-use control](/paper-reading/23-midtool-agentic-tool-use/) 後面讀很合適：EvoOntology 把探索結果、語義結構與 tool interface 綁成一個可演化的中介層。

## 證據地圖：論文主張、實驗結果與 Bloss0m 的判斷

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **Paper 直接支持** | Content／Schema／Tool 三層；四種 Content node families 與兩種 edge families；builder 的 probe-and-verify initialization；trajectory analysis、attribution、typed patch 與 backbone-conditional paired gate；三個 benchmark、六個 backbone、四-backbone analyses；主要 tables、ablations、cost、transfer 與 case study。 |
| **作者主張** | Interactive ontology layer 能讓 agent 以語義方式查詢 heterogeneous data；self-evolution 能從 execution trajectories 找出缺口並逐輪提升 benchmark performance；相較 static semantic layer，typed gate 能避免不受控的 rewrite regression。 |
| **Evidence 沒有建立** | 所有企業 data source 的 domain transfer、跨模型共用 ontology 的最佳策略、production freshness／ACL 變更下的安全性、無 provider cost 的實際 TCO、外部獨立 replication，以及 repo clone 後可直接重現論文所有數字。 |
| **Bloss0m 工程判斷** | 把 ontology 當成 versioned data-agent control plane；把 accepted patch、rejected patch、evidence、benchmark split 與 serving backbone 一起留在 lineage 中，並讓 gate 的 failure 成為可觀測訊號。 |

## 核心直覺：把業務用語對應到實際欄位

原始資料的表格、欄位和紀錄維持原樣。本體提供四種資訊，幫助 Agent 把使用者的問題轉成查詢。

- **Term**：領域名詞，例如「參賽資格狀態碼」（Legality Status Code）或某項業務指標。
- **Mapping**：這個名詞對應的實際欄位、資料表串接方式或紀錄之間的關係。
- **Constraint**：適用條件，例如哪些值可以一起出現，或哪些篩選條件必須一起使用。
- **Evidence**：支持這項解釋的證據，例如欄位值的分布、資料表結構或查詢結果。

結構層規定每類物件有哪些欄位、能建立哪些關聯。工具層讓 Agent 查到當下需要的資訊。如果執行紀錄顯示某項規則不完整，系統會先提出局部修改，再測試新版。

### 既有方法為什麼不夠

直接讀取試算表、檔案或執行 SQL 時，Agent 每次都要重新判斷資料放在哪裡。跨來源查詢時，可能漏掉關聯，或誤以為兩個同名欄位代表同一件事。事先整理名詞和欄位能省下這些探索，但整份說明可能太長，也得有人持續維護。

EvoOntology 透過 MCP 伺服器提供 browse 和 resolve 兩個工具，讓 Agent 只查需要的部分。系統還會分析 Agent 的操作紀錄，找出需要修正的規則，逐版測試。

## 從原始資料到通過驗證的本體更新

### 1. State 與三層架構

在 evolution round t，論文把 ontology state 寫成 $L_t=(S_t,\Gamma_t,R_t)$：Content Layer 是 $S_t$，Schema Layer 是 $\Gamma_t$，Tool Layer 是 $R_t$。三者切開有兩個好處：agent 可以只取與當前問題相關的內容，evolution agent 也能區分「缺一個 Term」「schema 不允許某種 relation」與「tool manifest 沒有把既有內容 expose 出來」。

Figure 2 展示完整 overview：typed content graph 在中間，object schema 規定可接受的形狀，runtime tool interface 讓 data agent browse/resolve。Builder agent 以 evidence-grounded initial state 開始；evolution agent 讀 historical interaction trajectories，改動 content、schema 或 tool 的其中一層。

![EvoOntology 三層架構與 MCP tool interface，原論文 Figure 2](/paperReading/50-evoontology-self-evolving-ontology/paper/figure-2-model.png)

*Figure 2（Section 3, anchor Sx3.F2）：原論文 overview，展示 typed content graph、object schema、runtime tool interface，以及 builder/evolution agent 的分工。原始圖：[arXiv HTML Figure 2](https://arxiv.org/html/2609.15779#Sx3.F2)。License/reuse restriction：原文標示 arXiv.org perpetual non-exclusive license；本文保留原圖、附來源供研究閱讀，任何再散布請依原始授權與引用要求確認。*

### 2. Builder：先以 probe 把語義接到資料

 給定 workload W 與 raw data D，builder 先提出 concepts C；對每個 concept 做 probe(c,D)，再驗證 type、filter、value distribution 或 reference 是否真的在 D 中成立。只有 verify(probe(c,D))=1 的概念才進入 C+，最後建構 S0=construct(C+,D;Γ0)，得到 L0=(S0,Γ0,R0)。

每個名詞都要附上依據。即使模型的解釋聽起來合理，如果找不到對應欄位、數值模式或關聯紀錄，建置時就不採用。這樣仍可能漏掉難以辨識的概念，但讀者能查到每筆定義的根據。

### 3. Runtime：browse 與 resolve 讓 agent 選擇性取語義

Tool layer 主要提供兩類介面：

- browse(q,k,n) 回傳 query q 的 top-n semantic matches，讓 agent 先找到可能相關的 Terms 或概念；
- resolve(I,c) 根據 identifiers 與 context c 回傳 linked records 以及 compact manifest，詳細 records 再按需取得。

這種設計避免把整個 ontology 直接注入 prompt。agent 可以先 browse「banned card format」或「customer churn」，再 resolve 具體 Term 的 Mapping、Constraint 與 Evidence，接著回到原始資料做 query。Tool layer 不是只做搜尋；它也是 ontology 的 exposure contract，決定 agent 看見哪些欄位、哪些 relation、哪些 evidence。

### 4. Evolution：diagnose、attribute、patch、gate

每一輪演化使用 trajectory set T_t：

1. **Diagnose**：分析 interaction trajectories，找出 agent 重複失敗、錯誤 mapping、缺漏 constraint 或 tool exposure gap。
2. **Attribute**：把失敗歸因到 Content、Tool 或 Schema level，形成可檢查的 hypothesis。
3. **Patch**：針對一個 level 產生 typed candidate L'_t=patch(L_t,σ,α(σ))；不是把整份 ontology 改寫。
4. **Gate**：以同一 backbone m 在 held-out validation V 比較 candidate 與 parent；只有當 φ(L',V;m)−φ(L,V;m)≥τ 才接受，否則保留 parent 並記錄 rejection。

Gate 是 backbone-conditional 的：不同 backbone 對同一 ontology 的使用方式不同，論文讓各 backbone 獨立演化。這會換來較好的 in-backbone score，也引入 cross-backbone transfer 問題，後面 Figure 5 會看到。

## 實驗設計：三個 benchmark、六個 backbone、兩種 evaluation scope

作者使用三個 data-agent benchmark：

- **DDR-Bench 10-K**：同時報 Message-Wise、Trajectory-Wise 與 Overall，重點是多輪 data-agent workflow；
- **InsightBench**：報 Insight、Summary 與 Overall，測資料探索後的洞見與摘要；
- **BIRD with Oracle Knowledge**：報 EX 與 VES，聚焦 text-to-SQL 在 oracle knowledge 設定下的執行與語義分數。

主要 tables 報告六個 backbone：GPT-5.5、GPT-5.6-sol、Claude-Sonnet-5、Claude-Opus-4.8、DeepSeek-V4-Flash 與 Qwen3.5-Flash。深入 analysis（Figure 3–7 與多數 Appendix summary）則固定四個 backbone：GPT-5.5、GPT-5.6-sol、Claude-Sonnet-5、Claude-Opus-4.8。這兩個 scope 不可混成「所有結果都只測四個」或「所有分析都涵蓋六個」。

Baseline 是 ReAct；另有 Baseline + SL 的 static semantic layer，以及 DDR 上的 ReAct + Memory。作者採 reciprocal two-fold protocol：A→B、B→A；約 70% 用於 ontology construction、trajectory 與 candidate，剩下 30% 做 paired validation；選定的 ontology freeze 後才進 test。作者也說明 held-out validation 不使用 gold answer 或 evaluator feedback 來建構 ontology。

## 結果一：先看總體 gain，再看它從哪裡來

下表取自論文圖 3 和附錄，列出四個模型的平均分數。各欄依序為基準、建好初始本體後，以及根據失敗紀錄更新後的結果。

| Benchmark / primary metric | Baseline | Initial | Evolved | Paper reading |
| --- | ---: | ---: | ---: | --- |
| DDR-Bench / Traj-Wise | 69.5 | 81.8 | 89.5 | 初版已經提高分數，後續修正又進一步改善。 |
| InsightBench / Insight | 53.2 | 54.0 | 54.2 | 兩個階段合計只提高 1 分。 |
| BIRD / EX | 63.6 | 68.7 | 72.4 | 兩個階段都提高了 SQL 執行正確率。 |

在 DDR 的 full six-backbone Table 1，EvoOntology 相對 ReAct 的 Overall 也呈現 backbone 差異：GPT-5.5 為 82.5（+20.1）、GPT-5.6-sol 為 85.9（+19.6）、Claude-Sonnet-5 為 79.9（+6.5）、Claude-Opus-4.8 為 85.2（+11.7）、DeepSeek-V4-Flash 為 44.9（+16.7）、Qwen3.5-Flash 為 20.1（+4.8）。只看進步幅度可能誤判。例如 DeepSeek-V4-Flash 雖提高 16.7 分，最後仍只有 44.9 分。

Table 2 將 DDR 的四-backbone平均與 ReAct + Memory 放在一起：Baseline 69.5，ReAct + Memory 75.8，EvoOntology 89.5。Memory 可以保存 episodic history，但 ontology layer 提供的是可查詢、可結構化、可被 mapping/constraint/evidence 支持的 semantic state；兩者不是同一種記憶。

從圖 3 可以分辨兩階段各自的貢獻。DDR 初版提高 12.3 分，後續更新再提高 7.7 分。Insight 只提高 0.8 分和 0.2 分，BIRD EX 則分別提高 5.1 分和 3.7 分。可見初始建置和後續修正都有幫助，但不同任務受益的程度相差很大。

## 結果二：演化真的逐輪收斂嗎

![EvoOntology accepted evolution rounds 的 primary metrics，原論文 Figure 4](/paperReading/50-evoontology-self-evolving-ontology/paper/figure-4-evo-trajectory.svg)

*Figure 4（Section 5, anchor Sx5.F4）：原論文把 DDR Traj-Wise、InsightBench Insight 與 BIRD EX 沿 accepted evolution rounds 畫在一起；GPT-5.6-sol 在五輪後達 93.5 Traj-Wise，Claude-Opus-4.8 在四輪後達 92.3，後段曲線趨平。原始圖：[arXiv HTML Figure 4](https://arxiv.org/html/2609.15779#Sx5.F4)。License/reuse restriction：原文標示 arXiv.org perpetual non-exclusive license；本文使用未改動的原圖並保留引用，其他用途請先依 arXiv 授權條件確認。*

圖 4 顯示，多次通過驗證的修改累積起來，分數逐步提高，但越到後期，單次改善幅度越小。逐輪保留紀錄也便於回查，這次修正了哪一層、舊版得幾分、新版又是靠哪些測試通過驗證。

圖中的一輪代表一次通過驗證的修改，無法直接換算成天數。上線後，使用者的問題一變，修改通過的頻率和品質也可能改變。如果驗證題目太相似，系統也可能反覆測到同一個問題。雙向交叉評估和固定測試版本能降低資料外洩到測試流程的風險，卻無法回答規則長期變動後，系統還能否跟上。

## 結果三：evolved ontology 是否跨 backbone 通用

![四個 backbone 的 evolved store Term overlap，原論文 Figure 5(a)](/paperReading/50-evoontology-self-evolving-ontology/paper/figure-5-store-divergence.png)

*Figure 5(a)（Section 5, anchor Sx5.F5.sf1）：原論文比較四個 backbone 的 evolved stores 中 accepted Term identifiers 的 pairwise Jaccard overlap；最大約 0.62，GPT-5.5/GPT-5.6 約 0.61，兩個 Claude 約 0.55。原始圖：[arXiv HTML Figure 5](https://arxiv.org/html/2609.15779#Sx5.F5)。License/reuse restriction：原文標示 arXiv.org perpetual non-exclusive license；本文保留 panel 與原始 figure numbering，請依來源授權與引用規範再利用。*

![evolved ontology store 的 cross-backbone transfer matrix，原論文 Figure 5(b)](/paperReading/50-evoontology-self-evolving-ontology/paper/figure-5-transfer-matrix.png)

*Figure 5(b)（Section 5, anchor Sx5.F5.sf2）：原論文把每個 backbone fit 出的 evolved store 交叉服務給其他 backbone；每一欄 diagonal 都最高，off-diagonal 相對同 backbone 至少下降 6.6 points，平均 column drop 約落在 −6.6 到 −10.9。原始圖：[arXiv HTML Figure 5](https://arxiv.org/html/2609.15779#Sx5.F5)。License/reuse restriction：原文標示 arXiv.org perpetual non-exclusive license；本文使用原圖 panel、未製作衍生圖，其他散布請先確認原始條款。*

圖 5 顯示，即使用相同的原始資料和初始本體，各模型最後選出的名詞、欄位說明、SQL 範例和工具可查詢的內容仍然不同。光看名詞代碼重疊多少，無法判定兩份本體的意思是否相同。交叉測試則顯示，每個模型使用為自己調整的版本時表現最好。

團隊可以為每個模型分別維護一套本體，記下版本和每輪通過的修改。若希望多個模型共用，就得在接受修改前，逐一測試這些模型的表現有沒有退步。論文主要測了第一種做法。

## 消融、失敗模式、成本與轉移

### 拿掉新舊版本的比較，分數下降多少？

Table 5 的四-backbone DDR average：

| Variant | Traj-Wise | 相對 Full |
| --- | ---: | ---: |
| Full evolution loop | 89.5 | — |
| w/o Gate | 78.3 | −11.2 |
| w/o Attribution | 83.2 | −6.3 |
| w/o Diagnose | 84.7 | −4.8 |
| w/o typed patch，改成 free-form rewrite | 87.8 | −1.7 |

拿掉新舊版本的比較，平均分數下降 11.2 分，是表 5 中影響最大的一項。省略歸因也會下降 6.3 分。舉例來說，如果資料已經存在，只是查詢工具沒有顯示，改寫內容可能無濟於事。這些數字來自四個模型在 DDR 上的結果，其他任務仍得另測適合的門檻。

### Editable level ablation：Tool、Content、Schema 互補

Table 6 顯示 Baseline 69.5；Content-only 78.2（+8.7）；Tool-only 82.7（+13.2）；Schema-only 73.1（+3.6）；Full 89.5（+20.0）。Tool-only 強，可能表示 agent 不只缺內容，也缺少如何取得內容的 exposure；Schema-only 較弱，則表示限制格式本身不一定能補足 missing concept。Full 的 gain 不應簡化成把三個數字相加，但它支持三層的互補性。

Table 7 再拆 Content object families：Full 89.5；移除 Mappings 76.1（−13.4）；移除 Evidence 80.8（−8.7）；移除 Constraints 86.0（−3.5）；移除 Relations 87.4（−2.1）。這個 failure analysis 把「有 Terms」和「能正確落到 data」分開：Mappings 是最大的 single removal drop，Evidence 次之。Constraint 與 Relation 仍重要，但在此 setup 的邊際影響較小。

### 每輪輸入變長，整項任務反而省下約兩成 token

Appendix B Table 8 的四-backbone DDR average：

| Metric | Baseline | Initial | Evolved |
| --- | ---: | ---: | ---: |
| Input tokens / turn (K) | 3.2 | 4.1 | 4.6 |
| Output tokens / turn (K) | 0.4 | 0.4 | 0.4 |
| Turns / task | 14.6 | 11.2 | 8.4 |
| Total tokens / task (K) | 52.6 | 50.4 | 42.0 |
| Traj-Wise | 69.5 | 81.8 | 89.5 |

Evolved ontology 讓每一輪 input context 從 3.2K 增至 4.6K，但 turns/task 從 14.6 降到 8.4，total tokens/task 約比 baseline 低 20%。這支持「語義 context 換取較少的重複探索」的 paper claim；它不等於 provider billing 一定低 20%，因為 ontology build/evolve、tool latency、cache、prompt serialization、parallelism 與 human review 都可能是額外成本。

### Content growth 與 attribution

Appendix A Figure 6 在 GPT-5.6-sol 上顯示 Terms 由 initial 61 增至五輪後 80；round 3 後各 tracked element 的 per-round growth 低於 5%，曲線與 Traj-Wise 一起趨平。Appendix C Figure 7 將累積 gain 分成 Tool 57%（六個 accepted rounds）、Content 34%（十一輪）、Schema 9%（三輪）。因此 Tool edit 的數量不必最多，仍可能帶來最大的累積效用；Schema edit 較少但可能處理 content 無法解決的 representation gap。

## 實例：這張卡在指定賽制下能用嗎？

![card-legality ontology evolution case study，原論文 Figure 8](/paperReading/50-evoontology-self-evolving-ontology/paper/figure-8-case-study.png)

*Figure 8（Appendix C, anchor A3.F8）：原論文 case study 的 Initial state 有 Card 與 Legality 等一般語義，但沒有解釋 legality status；accepted content patch 新增 Legality Status Code Term、對 legalities.status 的 Mapping、Evidence，以及把 status 與 requested format 綁在一起的 Constraint。原始圖：[arXiv HTML Figure 8](https://arxiv.org/html/2609.15779#A3.F8)。License/reuse restriction：原文標示 arXiv.org perpetual non-exclusive license；本文使用未改動原圖並保留 appendix provenance，其他再利用請依原始授權條件確認。*

把這個例子走完：

1. 使用者想知道某張卡在指定賽制下能不能用。初版雖然收錄了 Card 和 Legality，卻沒說明狀態碼和賽制之間的關係。
2. 從執行紀錄可以看到，Agent 雖找到了資料，卻可能漏掉狀態或賽制的篩選條件。這時要補的是內容，工具和資料結構未必有問題。
3. 新版加入「Legality Status Code」，對應到 legalities.status 欄位，並附上數值分布等證據。新規則還要求，看到 Banned（禁用）時，必須確認這筆紀錄對應哪個賽制。
4. 系統用相同的驗證資料比較兩版。新版通過後，Agent 就能用 browse 找到狀態碼，再用 resolve 查到對應欄位、依據和適用條件，最後執行 SQL 核對原始資料。

如果只看到「禁用」就下結論，可能把其他賽制的規定套到使用者詢問的賽制。本體告訴 Agent 要一起查哪些欄位，答案仍取決於查詢結果。

## Artifact audit：code、data、model、demo 分開判斷

截至 2026-09-16，我直接檢查了作者的 [EvoOntology GitHub repository](https://github.com/ruc-datalab/EvoOntology)。repository 公開、MIT license、未 archived；主分支當時可核對的 commit 為 ace8ff695f6b1752240cb0e0322f65667d7016eb。

1. **Code：可取得。** repository 有 core framework、Content/Schema/Tool layer、builder/evolution loop、plugin integration、benchmark adapters、configs、docs 與 tests/usage material；README 與 USAGE 說明可由 Claude/Codex client 透過 marketplace 使用，預設 workspace 為 .evoontology。
2. **Data：不完整。** BIRD、DDR-Bench、InsightBench 的 raw benchmark data 不隨 repo 提供；README/benchmark instructions 期待使用者自行準備 data path。prebuilt ontology 也沒有作為完整可直接重跑的 artifact 發布。
3. **Model/checkpoint：未提供。** paper 使用多個 backbone/provider，但 repository 沒有作者訓練的 checkpoint。重現 benchmark 需要對應 model access、API credentials、prompt/config、資料與成本預算。
4. **Demo：可觀看但不是完整 reproduction。** repository 有 evoontology-demo.mp4，以及 README 對應的 GitHub user-attachment video endpoint；這能檢查互動產品形態，不能代替 benchmark data、model credentials 或 prebuilt ontology。

因此 artifact 的結論是「code 可讀、demo 可看、benchmark data 與模型環境仍需補齊」。要做最小 smoke test，可以依 benchmark README 準備對應資料與 API key；要重現 Table 1–8，還要鎖定 split、backbone、版本化 ontology workspace、evolution rounds、paired gate threshold、token accounting 與 provider response。不要把 public repository 的存在誤讀成 end-to-end reproducibility 已完成。

## Bloss0m 工程判斷：什麼時候適合用？

**Paper limitations：**

- 主要表格雖含六個 backbone，深入演化、transfer 與 cost analysis 以四個 backbone 為主，不能推出所有新模型都同樣受益；
- evolved store 對 backbone 有明顯 specificity；Jaccard identifier overlap 也不能直接當 semantic equivalence；
- 三個 benchmark 與 reciprocal two-fold 能降低部分 leakage，但沒有證明長期資料更新、schema migration、ACL 變動或新 domain 的 freshness；
- gate 依賴同一 backbone 與 held-out validation，threshold τ、trajectory quality、diagnosis correctness 都是系統設計選擇；
- repo 沒有附完整 benchmark raw data、prebuilt ontology 或 checkpoint，因此外部重現需要額外 provider 與資料條件；
- cost table 衡量 token/turn/task，不等於完整金額 TCO、wall-clock latency 或 maintenance cost。

**什麼時候不要使用 EvoOntology 當成解法？** 如果資料 schema 本身不穩定到每小時都重寫、權限會依 user/session 即時變動、ontology 不能安全保存跨租戶 evidence，或任務只做一次且沒有重複 schema gap，演化 layer 的 build、review、invalidation 成本可能超過收益。如果需要一份跨 backbone、跨 provider 完全相同的 semantic contract，先做 portability gate 與 schema standardization，不要把 local evolved store 當成 universal knowledge。

**Bloss0m engineering decision：** 先為一個窄 workload 建立 versioned ontology；記錄每個 Term 的 mapping、constraint、evidence、source freshness 與 owner；將 accepted/rejected patch 放進 audit log；用 frozen validation、shadow traffic 與 cross-backbone regression 做 canary；最後才決定是否讓 evolution agent 自動接受。若不能查清楚「這個 patch 讓哪個 failure mode 下降」，就維持 human review。

## 下一步閱讀

下一步讀 [VikingRAG：結構化文件的 URI evidence navigation](/paper-reading/48-vikingrag-structured-document-retrieval/)，比較 hierarchy-preserving storage 與 ontology-mediated data access；讀 [DocMemo](/paper-reading/21-docmemo-dynamic-evidence-discovery/) 看 agent 如何從歷史 trace 找 evidence；若要把 MCP tool exposure 與 failure diagnosis 接起來，讀 [MidTool](/paper-reading/23-midtool-agentic-tool-use/)。

## 三個重點

1. **按需查詢**：內容層記錄名詞與欄位的關係，結構層定義哪些關聯有效，工具層讓 Agent 查到當下需要的部分。
2. **先驗證再更新**：找出錯誤原因、提出局部修改，再用同一個模型比較新舊版本。拿掉這道檢查，DDR 上四個模型的平均分數下降了 11.2 分。
3. **換模型後要重測**：四個模型各自使用為自己調整的本體時表現最好。上線後要一起記錄模型、本體版本、資料來源和更新日期，並持續檢查表現有沒有退步。

## 原始來源與延伸資料

- [arXiv abstract and metadata](https://arxiv.org/abs/2609.15779)
- [Full arXiv HTML, including Figures 1–8 and Tables 1–8](https://arxiv.org/html/2609.15779)
- [Versioned PDF](https://arxiv.org/pdf/2609.15779v1)
- [EvoOntology code, usage, and demo assets](https://github.com/ruc-datalab/EvoOntology)
- [arXiv license information](https://info.arxiv.org/help/license/index.html)
