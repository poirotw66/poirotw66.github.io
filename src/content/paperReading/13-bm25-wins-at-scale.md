---
title: "BM25 Wins at Scale 論文精讀：大規模語料下的 RAG 檢索比較"
description: "深讀 Wang 等人的 arXiv v3 研究：在固定問題、證據與對抗文件的 28 層企業型語料梯度上，BM25 如何跨過約 1,000 萬語料 token 的交叉點，以及為什麼 agent 應該接在全域候選排序之後。"
pubDate: 2026-08-07
updatedDate: 2026-08-09
tldr:
  - "這不是 BM25 在所有場景都贏，而是研究中的準確率—成本曲線在約 1,000 萬語料 token 之後轉向 BM25。"
  - "在完整 511,959 份文件的配對重測中，Agent+BM25 得分 69.4，原始檔案 agent 僅得 36.9；前者每題約 101K token，後者約 895K。"
  - "有些測試規模下，圖索引沒能建完，不能當作答錯。這篇研究建議先從全部文件中找出候選，再讓 Agent 比對證據。"
audience:
  - "正在設計企業搜尋、RAG 或知識助理的 AI／平台工程師"
  - "需要同時評估檢索品質、延遲、token 成本與索引建置成本的技術負責人"
tags: ["Paper Reading", "RAG", "Information Retrieval", "Enterprise AI", "Benchmark"]
image: "/paperReading/13-bm25-wins-at-scale/title_image.webp"
field: "NLP"
difficulty: "intermediate"
showToc: true
topics:
  - retrieval-rag
paper:
  title: "BM25 Wins at Scale: A Scaling Study of Retrieval-Augmented Generation Paradigms"
  authors:
    - "Pengyu Wang"
    - "Benfeng Xu"
    - "Shaohan Wang"
    - "Mingxuan Du"
    - "Xin Zeng"
    - "Huarui Wu"
    - "Lei Zhang"
    - "Licheng Zhang"
  year: 2026
  venue: "arXiv 2607.26497 v3 (revised 2026-07-31; not peer reviewed)"
  links:
    pdf: "https://arxiv.org/pdf/2607.26497v3"
    arxiv: "https://arxiv.org/abs/2607.26497"
series:
  id: "retrieval-systems"
  title: "Retrieval Systems 精讀"
  part: 2
  totalParts: 3
---

## 90 秒掌握論文 / The paper in 90 seconds

- **問題（Problem）**：檢索增強生成（RAG）的範式比較長期被限制在單一且偏小的語料規模下，掩蓋了準確率、索引建置開銷、查詢 token 消耗與推論延遲隨語料擴展時的非線性變化。
- **核心洞見（Core insight）**：在包含 28 個嚴格巢狀語料層級（1,144 到 511,959 份文件，即 1.7M 至 600.8M tokens）的 EnterpriseRAG-Bench 上，固定評測基準底座（bedrock）與 reader/judge；在約 1,000 萬語料 token 之前，無索引的 File-System Agent 略佔優勢，但在跨過約 10M token 交叉點後，傳統 BM25 展現了穩健的全域候選發現能力，準確率全面領先 DenseRAG 與 File-System Agent。
- **最強證據（Strongest evidence）**：在 511,959 份文件的完整語料配對重測（matched 150-question resweep）中，將檔案探索工具替換為 BM25 候選檢索的 Agent+BM25 得分達 69.4，而原始 File-System Agent 僅 36.9，且每題查詢 token 從 895K 驟降至 101K（約節省 89%）；原生 BM25 的全語料官方得分為 50.5，顯著高於 File-System Agent 的 30.7 與 DenseRAG 的 29.9（Section 4.2、Section 5.1、Figure 3、Table 1、Table 4）。
- **主要邊界（Main boundary）**：EnterpriseRAG-Bench 為合成且具企業特徵的語料（500 題與單一主 reader/judge）；問答包含精確命名實體與對抗性陷阱，天然有利於詞彙檢索；且截至查核日期未確認官方端對端執行環境與資料完整包，結果支持「全域檢索與 agent 推理分層」，而非「BM25 在所有語義任務中皆優於一切」。

當企業知識庫從幾千份文件擴展到數十萬份時，究竟誰該負責全域候選發現，而代理式推理（agentic reasoning）又該從哪裡介入？過去的架構直覺往往認為，隨著語言模型與工具調用能力的進步，讓 agent 在檔案樹中自主巡覽或直接構建知識圖譜是終極解法；然而，Wang 等人的這項擴展性研究表明，全域檢索的瓶頸往往不是推理，而是候選曝光。本文依據 arXiv:2607.26497v3（2026-07-29 提交，2026-07-31 修訂；為未經同儕審查的預印本）進行深入剖析。

> **花花的一句話**
>
> 大語料的第一個瓶頸不是 agent 會不會推理，而是它能不能先碰到正確的文件；把 agent 接在 BM25 的全域候選排序後面，通常比讓它在檔案樹裡逐步摸索更可控。

## 理解前需要知道什麼 / What to know first

在閱讀這項研究的實驗數據之前，必須先釐清本文涉及的評測維度、檢索基質與既有研究的限制：

1. **巢狀語料層級（Nested Corpus Ladder）**：評測基準並非隨機採樣不同規模，而是建立一個固定的「基準底座（bedrock）」，內含 500 個評測問題、722 份 gold documents、326 個 traps（語意相似但事實錯誤的干擾文檔）與 99 個 lures（無答案查詢的誘餌文檔），最小層級去重後為 1,144 份文件。在此之上，以約 1.25 倍幾何級數按固定來源與雜訊分層逐步注入背景干擾文件，形成 28 個嚴格巢狀層級，最高達 511,959 份文件（600.8M tokens）。
2. **四種核心檢索範式（Four Retrieval Paradigms）**：
   - **詞彙檢索（Lexical）**：以 BM25 倒排索引為代表，零生成式建置成本。
   - **密集檢索（Dense）**：以 DenseRAG 為代表，採用 Qwen3-Embedding-0.6B 將切塊（chunk）映射至向量空間進行最近鄰搜尋。
   - **圖檢索（Graph-based）**：包含 HippoRAG 2、MS-GraphRAG、LightRAG 與 LinearRAG，它們都把實體與關係整理成圖。LinearRAG 使用本機的實體辨識與向量模型，不需要生成式 LLM。
   - **代理式檢索（Agentic / File-System Agent）**：不預先建立全域索引，由 LLM policy 透過 `ls`、`grep`、`view` 等檔案系統工具進行多輪互動式走訪。
3. **配對替換控制（Retrieval-Swap Control）**：為了驗證效能差異究竟來自「檢索基質（retrieval substrate）」還是「推理策略（agent policy）」，研究設計了對照實驗：保持完全相同的 agent harness、模型、系統提示詞與 80 次調用上限，僅將底層工具由原始檔案搜尋替換為 BM25 top-5 檢索工具（Agent+BM25）。

### 既有方法的評測盲點：為什麼單一規模的基準不夠

如果只用一種大小的語料庫評估 RAG，很容易忽略三件事。
- **建置索引要花多久？** 在數千份文件上測試 GraphRAG 時，抽取實體的成本也許還能接受。文件增至數十萬份時，光建索引就可能超出時間和算力預算。
- **檔案多了，Agent 還找得到嗎？** 目錄小時，Agent 可能只用幾次 `ls` 和 `grep` 就找到目標。目錄變大後，一開始走錯資料夾，就可能把大部分搜尋時間花在無關的檔案上。
- **相似文件會不會擠掉正確答案？** 語料中多了許多意思相近、事實卻不同的文件後，向量搜尋排在前幾名的結果可能不再包含正確的證據。

因此，單一規模的測試無法回答真實系統架構中最關鍵的決策：隨著數據量增長，各範式的成本—準確率曲線何時會發生交叉？

## 核心直覺 / Core intuition

先把搜尋拆成兩件事，從全部文件中挑出可能相關的候選，再從候選中找出足以回答問題的證據。

假設使用者問的是某項補貼的最新規定。Agent 即使能分辨草案和正式版，只要一直在舊資料夾裡搜尋，就沒有機會讀到新版。

三種做法的差別就在這裡。
1. **直接瀏覽檔案**：在 511,959 份文件中逐層尋找，前幾步如果被檔名誤導，接下來的工具呼叫可能都花在錯誤的目錄上。
2. **先用 BM25 找候選**：倒排索引能直接查出哪些文件包含特定詞彙。BM25 再根據詞頻、反向文件頻率和文件長度排序，讓含有特定專案代號、條款編號的文件更容易排到前面。
3. **讓 Agent 比對候選**：拿到幾份可能相關的文件後，Agent 可以核對版本、檢查條款是否完整，並找出相互矛盾的說法。

**Agent+BM25 把這兩項工作分開。BM25 先縮小搜尋範圍，Agent 再比對文件中的證據。**

## 用一個例子看懂完整流程 / A worked example

以下用虛構的公司補貼政策示範。金額和簽核規定都是為了方便說明。

1. **輸入（Input）**：
   - 查詢問題：「在 Acme 企業內部規範中，2025 年第三季針對遠距辦公同仁的居家網路資安設備補貼，其申請例外流程與最高額度為何？」
   - 語料環境：511,959 份混合企業文檔（包含 Jira 工單、Slack 溝通紀錄、Wiki 頁面、已廢棄的 2024 年草案、惡意干擾的 trap 文檔以及真正的 2025 Q3 政策正式核定版）。
2. **中間表徵（Intermediate representation）**：
   - *BM25 檢索層*：將查詢分詞為「Acme」、「2025 Q3」、「遠距辦公」、「網路資安設備」、「補貼額度」、「例外流程」。在倒排索引中快速定位包含這些關鍵詞的文檔，藉由 IDF 權重壓低常見詞，拉高「2025 Q3」與「資安設備補貼」的權重，產生全域 top-5 候選片段。
   - *原始檔案系統層（對照組）*：文檔被組織在深層目錄結構中（例如 `/company/it/security/policies/2025/`、`/hr/benefits/remote/archive/` 等）。
3. **決策與轉換（Decision or transformation）**：
   - *原始 File-System Agent 的行為*：Agent 首先調用 `ls("/company/policies")`，看到多個資料夾；它猜測應屬於 HR 部門，因而調用 `cd("/hr/benefits")`；在其中發現了一份名為 `remote_stipend_guidelines.md` 的文件，但那是 2024 年的舊版；Agent 接著在該目錄下搜尋，被檔名類似的 decoy 吸引，耗費了 25 次 LLM 工具呼叫。在經歷多次 context 膨脹與局部探索後，因達到最大調用限制（80 次 calls）或被 trap 文檔誤導，做出截斷或錯誤結論。
   - *Agent+BM25 的行為*：Agent 的首次檢索工具調用被強制傳入原始查詢，BM25 直接自 511,959 份文件中精準撈回 5 份候選（包含 2025 Q3 正式核定版、一份相似但事實相反的 trap 文檔、以及相關申請表格）。Agent 接收到這 5 份候選後，利用其 reasoning 能力進行比對，迅速指出 trap 文檔上的簽署人未經授權，並從正式核定版中提取出「最高額度 1,500 美元」與「需由資安副總專案核可」的正確例外條款。
4. **輸出（Output）**：
   - 系統回答「最高可申請 1,500 美元，例外申請須經資安副總核准」，並說明 2024 年草案已經失效。
5. **可能失敗點（Likely failure point）**：
   - *詞彙鴻溝（Vocabulary Mismatch）*：若使用者提問使用了完全不同的口語或同義詞（例如「在家上班 wifi 路由器報銷」），而企業內部正式文檔嚴格使用「遠端作業資訊通信硬體津貼」，BM25 的詞彙匹配可能在 top-5 中完全落空。此時若無語義擴展或 Dense/Hybrid 補足，後續的 Agent 將無從推理。

## 技術機制 / Technical mechanism

Wang 等人的研究在實驗設計上有極高的控制標準，其技術核心主要由以下四個模組組成：

### 1. 語料梯隊與巢狀階梯設計（Corpus Ladder Architecture）

評測基準 EnterpriseRAG-Bench 構建了一個可精確追蹤的合成企業語料庫：
- **Bedrock（基準底座）**：由 500 個評測問題、722 份 gold documents、326 個語意誘騙 traps、99 個 not-found lures 以及兩個組織架構概覽構成。在移除跨類別重複後，基底大小為 $N_0 = 1,144$ 份文檔（約 1.7M tokens）。
- **巢狀擴展階梯**：定義階梯集合 $\{T_i\}_{i=0}^{27}$，文檔數量按幾何級數遞增：
  $$ N_i \approx N_0 \times (1.25)^i $$
  從階梯 0 的 1,144 份文件擴展至階梯 27 的 511,959 份文件（600.8M tokens）。所有 500 個問題及其 gold/trap/lure 文檔在每一階梯中嚴格保持固定，僅依據預先定義的來源（wiki、email、ticket、chat、meeting 等）與噪聲分層注入背景干擾文檔。這種設計保證了跨階梯的準確率變化純粹反映「語料規模擴展帶來的干擾」，而非測試集內容的漂移。

### 2. BM25 評分機制與參數配置

BM25 在系統中作為稀疏檢索基線。對於查詢 $Q = \{q_1, q_2, \dots, q_m\}$ 與語料庫中的文檔 $D$，其相關性評分計算如下：

$$ \text{Score}(D, Q) = \sum_{i=1}^{m} \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)} $$

其中反向文件頻率採用標準形式：

$$ \text{IDF}(q_i) = \ln \left( \frac{N - n(q_i) + 0.5}{n(q_i) + 0.5} + 1 \right) $$

- $f(q_i, D)$ 為查詢詞 $q_i$ 在文檔 $D$ 中的出現頻率。
- $|D|$ 與 $\text{avgdl}$ 分別為文檔長度與語料庫平均文檔長度。
- 實驗中設定參數 $k_1 = 1.5, b = 0.75$。出現在越多份文件中的詞，IDF 就越低。因此，罕見的專案代號通常比常用詞更有助於區分文件。

### 3. 七種原生檢索範式

論文橫跨四個技術方向部署了七種原生 pipeline：
- **BM25**：經典倒排索引，top-5 chunks 直接送入 reader。
- **DenseRAG**：採用 Qwen3-Embedding-0.6B，以 1,200 tokenizer-token 切塊、100 token 重疊進行向量檢索，取回 top-5 chunks。
- **HippoRAG 2**：結合神經網絡與海馬體記憶機制的圖檢索。
- **MS-GraphRAG**：微軟開源的圖檢索框架，使用 LLM 進行實體關係抽取與社群摘要。
- **LightRAG**：輕量化雙層圖檢索。
- **LinearRAG**：不調用生成式 LLM 進行建置，改採本機 NER 與 embeddings 構建圖結構。
- **File-System Agent**：以 Qwen3.6-27B 為 policy 模型，提供專屬 tools（`ls`、`grep`、`view`），每題給予最多 80 次 LLM 調用預算。

### 4. 共享評測 Harness 與計量標準

為了避免 reader 能力成為干擾變因，所有檢索範式（除 File-System Agent 需自主探索外）均接入同一個共享 Reader：
- **模型**：Qwen3.6-27B，透過 vLLM 部署，推論設定 temperature = 0，thinking disabled。
- **官方評測指標（Official Combined Score）**：由獨立的 LLM Judge 進行兩階段判定。第一階段驗證生成的答案是否與 gold answer 在語義上對齊（alignment）；若對齊，第二階段逐一檢驗原子事實的完整度（completeness）。若第一階段被判定不對齊，completeness 評分直接歸零。
- **Document Recall**：在可回答問題上，計算系統檢索出的文檔 ID 集合與 gold document IDs 的精確集合交集率。
- **成本與延遲計量**：將建置生成 tokens、建置 embedding tokens、查詢 tokens、LLM API 調用次數以及單執行緒在空載伺服器上的推論延遲（latency）全面分開記帳。

## 如何解讀實驗結果 / How to read the evidence

解讀這篇論文的實驗數據，不能只看單一排名的勝負，而必須將準確率、階梯規模、建置代價與題型切片綜合觀察：

### 1. 主階梯準確率與交叉點（Section 4.2、Table 1、Figure 3）

在基準底座（$N_0 = 1,144$）上，File-System Agent 取得了 77.4 的點估計，高於 BM25 的 74.7；然而兩者的 95% 信賴區間分別為 73.9–80.8 與 71.4–77.9，彼此重疊，這證明在極小規模下 BM25 並沒有絕對優勢。

然而，隨著語料庫階梯上升，兩條曲線在約 1,000 萬語料 tokens（約 $N = 8,750$ 份文件）附近發生交叉。在完整 511,959 份文件的全語料尺度下，BM25 的官方得分維持在 50.5，而 File-System Agent 下跌至 30.7，DenseRAG 跌至 29.9。

![Figure 3：nested corpus ladder 上的 official combined score](https://arxiv.org/html/2607.26497v3/x3.png)

*圖 1（原文 Figure 3，§4.2）：官方 combined score 與 95% confidence bands；曲線在約 10M token 附近交叉，圖方法在各自最大可行 tier 結束。來源：[arXiv HTML Figure 3](https://arxiv.org/html/2607.26497v3#S4.F3)，圖像依 [arXiv perpetual, non-exclusive distribution license](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html) 提供，保留作者與來源標示。*

解讀此圖時需注意：
- 「約 10M tokens」是 Appendix D 明確說明的整數化區間標記（rounded regime marker），代表相鄰已測量階梯的點估計排序改變，並非經過回歸擬合的剛性物理閾值。
- 圖方法的曲線提早中斷（HippoRAG 2 止於 131,876 文件，MS-GraphRAG 止於 8,750 文件，LightRAG 止於 2,254 文件）。表格中的破折號代表**未能完成索引建置或評測**，絕不應解讀為得分為零。

### 2. 索引建置成本的冪律壁壘（Section 4.4、Table 2、Figure 4）

圖檢索在大語料下的最大障礙不是檢索準確度，而是部署前的建置代價。論文利用冪律公式 $C(x) = a \cdot x^b$ 對已完成的階梯進行 token 消耗擬合：

![Figure 4 左圖：construction token scaling](https://arxiv.org/html/2607.26497v3/x4.png)

*圖 2（原文 Figure 4 左圖，§4.4）：建置 token 與 fitted power laws；embedding-only builder 的 hollow marker 不應被讀成零 CPU 或零儲存成本。來源：[arXiv HTML Figure 4](https://arxiv.org/html/2607.26497v3#S4.F4)，圖像依 [arXiv perpetual, non-exclusive distribution license](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html) 提供，保留作者與來源標示。*

- HippoRAG 2 的建置成本近似線性（$b = 1.01$），外推至全語料需消耗約 2.9B 生成 tokens，約折合 3 個單實例天（single-instance days）。
- MS-GraphRAG 外推至全語料需約 7.9B 生成 tokens（約 50 個實例天）。
- LightRAG 由於其密集的兩層抽取（$b = 1.36$），外推至全語料將消耗驚人的 102B tokens，相當於 4 個實例年（instance-years）。
- 必須強調：LinearRAG 與 DenseRAG 在生成 tokens 上標記為空心點（0 token），但 DenseRAG 在全語料建置中仍消耗了 659.4M 的 embedding tokens。零生成 token 不等於零硬體運算、零儲存或零前處理開銷。

### 3. 查詢成本與調用耗盡分析（Section 4.4、Table 3）

在查詢階段，BM25、DenseRAG 與 HippoRAG 2 每題消耗的 query tokens 穩定維持在 5.8K、4.9K 與 6.5K 左右，主要由傳入 Qwen3.6-27B reader 的 top-5 chunks 上下文主導。

相反地，File-System Agent 的每題查詢 token 從基準底座的 226K 劇增至 $N=21,614$ 階梯的 343K（達 BM25 的 60 倍）。當語料擴大時，agent 的探索深度加劇，其預算耗盡率（達到 80 次調用上限）在 $N=131,876$ 時達到 15%，在全語料下高達 31%。更關鍵的是，作者在過濾掉所有耗盡預算的問題後進行單獨評估，發現 File-System Agent 的準確率依然明顯下降，可見超過呼叫上限只能解釋部分退步。

### 4. 題型細分：BM25 不是萬能解（Section 4.5、Figure 5）

在 $N=42,587$ 階梯上針對 9 種問題類型的細分評測（Figure 5 右圖）提供了極具價值的反例：

![Figure 5 右圖：依問題類型的 official combined score](https://arxiv.org/html/2607.26497v3/x7.png)

*圖 3（原文 Figure 5 右圖，§4.5）：(N=42{,}587) 的 question-type slice；圖中標出各題型題數，且 MS-GraphRAG／LightRAG 在此 tier 無法完成建置。來源：[arXiv HTML Figure 5](https://arxiv.org/html/2607.26497v3#S4.F5)，圖像依 [arXiv perpetual, non-exclusive distribution license](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html) 提供，保留作者與來源標示。*

- File-System Agent 在四種題型中依然顯著勝過 BM25：**文檔內整合（intra-document）**、**專案關聯（project-related）**、**事實完整度（completeness）** 與 **衝突資訊對比（conflicting-information）**。特別是在 completeness 題型上，Agent 得分 56，遠高於 BM25 的 27。
- BM25 則在單點事實查找、明確實體查詢等其餘 5 種題型中領先或打平。
- 此外，BM25 在「查無此資訊（not-found）」題型上獲得高分，主要是因為 one-shot reader 在檢索證據不足時傾向於拒答（abstention）；而 agent 反覆探索時更容易做出未經證實的過度承諾。

### 5. 配對替換控制：隔離檢索基質與代理（Section 5.1、Table 4）

全篇論文最具工程指導價值的數據來自 Table 4 的配對替換實驗。在相同的 150 個問題上，研究者將 File-System Agent 的底層工具換成 BM25 top-5 檢索，其全語料尺度下的官方重測結果如下：

| 檢索基質與配置 | Bedrock 得分 | Full-scale 得分 | Full-scale 文件召回率 | 平均調用次數／題 | 平均 Token 消耗／題 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 原生 BM25（單次 Reader） | 81.3 | 54.8 | 65.6% | 1.00 | 5.8K |
| 原始 File-System Agent | 87.1 | 36.9 | 36.8% | 36.12 | 895K |
| **Agent + BM25 候選工具** | **90.1** | **69.4** | **72.4%** | **5.79** | **101K** |

表 4 的結果可以從兩個角度看。
- 當 File-System Agent 被賦予 BM25 作為候選檢索工具後，得分從 36.9 躍升至 69.4，文件召回率從 36.8% 倍增至 72.4%，而每題查詢 token 用量減少約 89%。
- 更具啟發性的是「條件命中分析」：在兩者「至少找到一份 gold document」的問題子集上，原始 File-System Agent 的答案得分為 85.9，甚至高於 BM25 的 73.8！然而在全語料下，File-System Agent 找到至少一份 gold document 的機率跌至 39.0%，而 BM25 依然高達 71.6%。
- **找不到正確文件是 Agent 在大語料庫中失分的重要原因。** 兩種方法找到的文件和答對的題目可能不同，不能據此斷定推理能力完全沒有變化。

## 證據地圖 / Evidence map

為了避免將局部 benchmark 的結論過度外推，我們將本篇研究的論述嚴格拆解為四個邊界分明的部分：

### 論文直接證據 / Direct paper evidence

以下為論文實驗數據在特定條件下直接支持的事實：
1. 在 EnterpriseRAG-Bench 的 28 層巢狀語料梯隊中，BM25 與 File-System Agent 的官方得分曲線在約 1,000 萬語料 tokens 處發生交叉；大於此規模時，BM25 顯著優於 File-System Agent 與 DenseRAG（Section 4.2、Table 1、Figure 3）。
2. 在 511,959 份文件的全語料尺度下，將相同的 Agent harness 接入 BM25 候選檢索工具（Agent+BM25），其得分（69.4）與召回率（72.4%）大幅超越純檔案探索（36.9 與 36.8%），每題查詢 tokens 從 895K 降至 101K（Section 5.1、Table 4）。
3. 圖檢索系統（MS-GraphRAG、LightRAG）隨語料增長呈現嚴苛的生成式建置 token 冪律擴展，導致其在較大階梯上無法完成索引構建（Section 4.4、Table 2、Figure 4）。
4. 在 $N=42,587$ 階梯的細分題型中，File-System Agent 在 completeness、conflicting-information 與 intra-document 題型上得分超越 BM25（Section 4.5、Figure 5）。

### 作者因果解讀 / Author causal claims

以下為論文作者基於上述數據提出的解釋性觀點與機制假說：
1. 作者認為無索引的檔案探索之所以隨規模擴展而崩潰，主因是「循序決策政策（sequential policy）在龐大狀態空間中的誤差級聯」，且前置錯誤導致在無關局部樹中過度消耗 token。
2. 作者將 BM25 在大語料下的勝出，歸因於倒排索引提供了無狀態、可預測且計算開銷固定的全域候選發現能力。
3. 作者認為圖檢索在企業落地中的首要阻礙是「建置期可完成性（build feasibility）」，若無有效的分區或增量索引機制，其高階梯評估在工程上難以成立。

### 論文未證明 / Unsupported claims

以下四種說法都超出了實驗能回答的範圍。
1. **未證明「BM25 在所有企業環境與所有查詢下皆勝過 Dense 或 Graph」**：EnterpriseRAG-Bench 題型包含高比例的精確命名實體，對抗樣本亦以事實性陷阱為主，這天然放大了詞彙檢索的優勢。論文並未證明在大量同義詞改寫、口語化模糊搜尋或多語言情境下 BM25 仍能勝出。
2. **未證明「GraphRAG 完全不具生產價值」**：圖方法在高階梯的缺失純粹是計算預算與單實例建置限制的結果；若企業具備充足離線算力或採用增量抽取架構，圖檢索在複雜實體關聯上的潛力並未被否定。
3. **未證明「Agentic 檢索方法應被廢棄」**：在 150 題的全語料配對重測中，Agent+BM25 得到 69.4 分，高於只用 BM25 搭配單次閱讀的 54.8 分。
4. **未證明真實生產環境中的端對端表現**：基準測試採用合成企業文檔，未涵蓋真實系統中的即時動態更新、複雜 ACL 角色權限過濾、網路波動與多租戶併發隔離。

### Bloss0m 工程化整理 / Bloss0m engineering synthesis

基於上述證據邊界，Bloss0m 提出以下面向生產系統的架構整理：
- **職責分離原則**：將 RAG 系統劃分為「全域候選發現（Layer 1）」與「深度證據推理（Layer 2）」。Layer 1 應採用確定性高、開銷低、易於快取與水平擴展的索引（如 BM25 + 向量雙路檢索）；Layer 2 再調用具備 agentic loop 的模型進行衝突消除與事實綜合。
- **題型感知路由**：對於事實檢索與單點定義查詢，直接由 BM25 + Reader 提供低延遲服務；對於跨文檔聚合與衝突比對，觸發 Agentic 推理層。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-08-09** 的公開端點查核狀態如下：
- **論文原始文檔**：arXiv v3 的 [PDF](https://arxiv.org/pdf/2607.26497v3)、[HTML](https://arxiv.org/html/2607.26497v3) 與 [TeX source archive](https://arxiv.org/src/2607.26497v3) 均可公開存取，包含完整的論文主體、附錄與七張原始圖表素材。
- **基準測試代碼與問題集**：EnterpriseRAG-Bench 的 [GitHub repository](https://github.com/onyx-dot-app/EnterpriseRAG-Bench) 公開可用（採用 MIT 授權），內含評測架構、`questions.jsonl`、快速上手指南與資料集下載說明。
- **語料數據端點**：EnterpriseRAG-Bench 在 [Hugging Face](https://huggingface.co/datasets/onyx-dot-app/EnterpriseRAG-Bench) 上託管了資料集；截至查核日期，檔案清單與部分文檔預覽可存取，但其網頁端預覽工具偶有伺服器不穩定情形，可透過官方腳本直接下載 zip/release 包。
- **論文專屬執行封裝**：作者在 Appendix L/M 中提及的特定內部實驗路徑（如 `results/...`、`scripts/...`）以及 exact serving images 未隨 arXiv 來源包完整釋出。
- **獨立重現範疇**：本文所引述之所有數值均為作者在 arXiv:2607.26497v3 中報告之數據，本文未在本地重跑完整 28 層階梯之 GPU 評測。工程團隊若欲在內部進行最小化驗證，建議自官方 GitHub 下載資料集後，抽取 3 到 4 個具代表性的階梯（如 1K、10K、50K 文件），固定模型與 reader 進行 BM25 與 Agent 的配對重測。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

基於論文的嚴格控制與邊界分析，Bloss0m 提出以下工程落地判斷與防禦性決策規則：

### 1. 什麼時候應優先採用「BM25 候選發現 + 後置 Agent」架構？
- **語料特徵具有高密度命名實體**：例如企業內部的 API 文檔、故障排除工單、料號清單、法規政策條款。這些場景中精確的專有名詞是天然的定位錨點，BM25 能以極低成本在毫秒級內精準曝光候選。
- **嚴格限制營運成本與查詢延遲**：可以先用 BM25 挑出五個片段，再交給模型一次讀完。論文的單次閱讀平均每題用了約 5.8K tokens，實際延遲和用量仍要在自己的系統上量測。
- **需要精確的權限過濾（ACL Filtering）**：倒排索引在企業級搜尋引擎（如 Elasticsearch、OpenSearch）中能極其高效地與布林權限標籤結合，避免向量空間或自主探索中出現的越權洩露問題。

### 2. 不適用條件：什麼時候不要只依賴 BM25？
- **嚴重的詞彙鴻溝（Vocabulary Mismatch）**：使用者查詢充滿口語、同義改寫或跨語言提問（例如用中文查詢英文代碼庫），BM25 的召回率會急劇退化。此時必須部署 Dense 向量檢索或以 HyDE（Hypothetical Document Embeddings）進行前置查詢擴展。
- **複雜的多跳實體推理（Multi-hop Relational Reasoning）**：當問題的答案散落在不同系統的五份關注文檔中，且必須依循「A 的負責人是 B，B 參與了專案 C，C 依賴模組 D」此種關係鏈時，BM25 單純基於詞頻的排序無法將整條鏈路完整召回，此時應審慎評估圖檢索（GraphRAG）或結構化知識庫。
- **跨文檔事實完整度（Completeness）要求極高**：正如 Figure 5 所展示，在 completeness 題型上，純 BM25 表現落後於具備自主翻閱能力的 Agent。若任務需求是「匯整全公司所有關於某專案的開會結論」，系統必須引入多輪 agentic 閱讀或聚合查詢機制。

> **花花的工程提醒**
>
> 把「可完成性」與「已答錯」分開記錄。圖索引沒有建完，是 deployment coverage 問題；找到證據卻答錯，是 synthesis 或 judge 問題。兩者混成一個 0 分，會讓架構決策失真。

## 三個重點 / Three things to remember

1. **技術思想（Technical idea）**：全域候選發現（Global Candidate Discovery）與證據推理（Agentic Evidence Reasoning）在工程上必須明確分層；切勿讓 LLM agent 在無索引的檔案樹中盲目巡邏，而應將 agent 部署於確定性檢索所縮小的高品質候選集之上。
2. **核心證據（Evidence）**：在 511,959 份文件的配對實驗中，Agent+BM25 取得了 69.4 分與 72.4% 召回率，每題消耗 101K tokens；相較之下，原始檔案 agent 僅得 36.9 分，每題消耗高達 895K tokens。另一次規模測試中，約 1,000 萬 tokens 是原生 BM25 與檔案 Agent 的分數曲線交叉處。
3. **適用邊界（Boundary）**：本研究的絕對分數受限於合成企業語料與特定實體題型分佈；圖索引的中斷反映了建置壁壘而非性能失效；在面對跨語言、口語化改寫與深層實體關聯時，依然需要混合檢索（Hybrid）與語義重排（Reranker）的協同支持。

## Primary sources

- **Wang et al., BM25 Wins at Scale: A Scaling Study of Retrieval-Augmented Generation Paradigms**：
  - [arXiv:2607.26497 record](https://arxiv.org/abs/2607.26497)
  - [arXiv:2607.26497v3 full HTML](https://arxiv.org/html/2607.26497v3)
  - [arXiv:2607.26497v3 PDF](https://arxiv.org/pdf/2607.26497v3)
  - [arXiv:2607.26497v3 TeX source archive](https://arxiv.org/src/2607.26497v3)
  - [arXiv non-exclusive distribution license](https://arxiv.org/licenses/nonexclusive-distrib/1.0/license.html)
- **EnterpriseRAG-Bench 評測基準**：
  - [EnterpriseRAG-Bench GitHub Repository](https://github.com/onyx-dot-app/EnterpriseRAG-Bench)
  - [EnterpriseRAG-Bench Hugging Face Dataset](https://huggingface.co/datasets/onyx-dot-app/EnterpriseRAG-Bench)
- **Bloss0m 延伸閱讀**：
  - [RAG vs. GraphRAG 的系統性評估](/paper-reading/07-GraphRAG-vs-RAG/)
  - [Enterprise RAG 實作指南](/blog/65-enterprise-rag-guide/)
  - [Agentic RAG 架構實踐](/blog/07-agentic-rag/)
