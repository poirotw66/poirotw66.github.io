---
title: "SWE-bench 論文精讀：用 GitHub 真實問題評測程式修復能力"
description: "SWE-bench 如何以真實 GitHub issue、完整 Python 倉庫與測試評測程式修復能力，並說明檢索方式、測試協議與解題率的關係。"
pubDate: 2026-08-27
updatedDate: 2026-08-27
tldr:
  - "SWE-bench 的評測單位是真實 GitHub issue + 完整 Python 倉庫 + 測試：模型必須產出能套用、且讓 fail-to-pass 與 pass-to-pass 測試都通過的 patch。2,294 題來自 12 個熱門 Python 套件。"
  - "Claude 2 使用 BM25 檢索、上下文上限為 13k 詞元時，解題率為 1.96%（表 2）。直接提供需要修改的檔案後，解題率升至 4.80%。同一設定下，GPT-4 的解題率為 1.74%，但只跑了 25% 的題目（表 18）。"
  - "每題只分通過或失敗，無法看出程式碼是否好維護，也無法檢查測試未涵蓋的行為。後來的 SWE-Bench ProMax 換了題目和任務類型，分數不能直接比較。"
audience:
  - "正在把 coding-agent 分數寫進內部報告、卻需要先問「這題測的是模型、檢索還是測試集合」的 AI 工程師。"
  - "想分辨 SWE-bench、ReAct、Toolformer 和 ProMax 各自在研究什麼的技術負責人。"
tags: ["Paper Reading", "Agent Systems", "Evaluation", "Software Engineering", "Benchmark"]
image: "/paperReading/26-swe-bench-github-issue-evaluation/title_image.webp"
field: "AI Engineering"
difficulty: "intermediate"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
paper:
  title: "SWE-bench: Can Language Models Resolve Real-World GitHub Issues?"
  authors:
    - "Carlos E. Jimenez"
    - "John Yang"
    - "Alexander Wettig"
    - "Shunyu Yao"
    - "Kexin Pei"
    - "Ofir Press"
    - "Karthik Narasimhan"
  year: 2024
  venue: "ICLR 2024 Oral（arXiv 2310.06770 v3）"
  links:
    pdf: "https://arxiv.org/pdf/2310.06770v3"
    arxiv: "https://arxiv.org/abs/2310.06770"
    doi: "https://doi.org/10.48550/arXiv.2310.06770"
    code: "https://github.com/SWE-bench/SWE-bench"
    project: "https://www.swebench.com/"
series:
  id: "swe-bench-github-issue-evaluation"
  title: "SWE-bench 深度精讀"
  part: 1
  totalParts: 1
---

想了解這篇論文和 ReAct 有什麼關係，可以先看 [Agent 方法閱讀指南](/blog/91-agent-method-foundation-reading-map/)。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：HumanEval 這類評測要求模型寫出能獨立運作的函式。實際修復程式時，工程師還得讀懂 GitHub issue、從數千個檔案中找出問題，再確認修改沒有破壞原有功能。
- **核心洞見**：模型收到真實的 GitHub issue 和相關原始碼，交出一份修補檔。評測程式用 Unix 的 `patch` 套用修改後，原先失敗的指定測試要改為通過（FAIL_TO_PASS），原本通過的也要繼續通過（PASS_TO_PASS）。
- **關鍵證據**：BM25 檢索、13k context 下，Claude 2 resolve **1.96%**（abstract、Section 1、Table 2）。同一協議的 Table 5 列 Claude 2 為 1.97%，並另外列入 Claude 3 Opus 3.79%。Oracle 檢索時 Claude 2 升到 4.80%（Table 18）。SWE-Llama 在 BM25 只有 0.70%，仍多半只解最簡單的題。
- **主要限制**：Python、issue-fix、binary 測試。Resolve 不測可維護性、未覆蓋行為或 review。BM25 與 oracle 是不同檢索條件。後續 SWE-bench Verified、SWE-agent 與 ProMax 採用不同設定，其分數不屬於本文表格。

核心工程結論：**SWE-bench 最值得保留的貢獻，是以真實 issue、完整 repository 與執行測試定義成功。1.96% 只代表 Claude 2 在當時檢索與一次生成設定下的結果，不能視為能力上限，也不能與後續 agent scaffold 分數直接相比。**

> **花花的一句話**
>
> 1.96% 先回答「這套協議難不難」，再回答「哪個模型比較強」。協議包含檢索、context 上限、patch 格式與測試集合；換其中一項，分數就不是同一個東西。

## 版本與閱讀範圍 / Version and reading scope

本文依據 [Jimenez et al., ICLR 2024 Oral](https://openreview.net/forum?id=VTF8yNQM66) 對應的 [arXiv:2310.06770 v3](https://arxiv.org/abs/2310.06770)（2023-10-10 首發，2024-11-11 更新），PDF 與 [arXiv HTML](https://arxiv.org/html/2310.06770v3) 標示 CC BY 4.0。

評測範疇涵蓋資料建構流程、任務形式定義、BM25 與 oracle 檢索設定、主要 resolve 結果、Sphinx 案例分析，以及附錄中的 fail-to-pass 判定與失敗類型分類。

截至 **2026-08-27**，[swebench.com](https://www.swebench.com/)、[SWE-bench/SWE-bench](https://github.com/SWE-bench/SWE-bench) 與 Hugging Face 的 [princeton-nlp/SWE-bench](https://huggingface.co/datasets/princeton-nlp/SWE-bench) 均可公開存取；`princeton-nlp/SWE-bench` GitHub 路徑會自動重新導向至目前的組織倉庫。

這篇論文入選 ICLR 2024 口頭報告。Claude 3 Opus 和 GPT-4-turbo 的結果都能在 v3 的表 5 查到。本文只討論論文裡的數據，後來的 SWE-agent、SWE-bench Verified 和 SWE-Bench ProMax 另有各自的評測設定。

## 讀者真正要回答的問題

當語言模型在 HumanEval 上已經「會寫函式」時，能否就此斷言它會修真實倉庫裡的 bug？SWE-bench 的回答是否定的：成功條件必須改成「針對一份真實 issue，在完整 codebase 上交出能通過測試的 patch」。

Claude 2 只解出不到 2% 的題目，問題出在哪裡？**模型可能沒找到該改的檔案，也可能找到卻改錯了。只看最後的通過率，分不出這兩種失敗。**

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接證據 / Direct paper evidence** | 2,294 題、12 個 Python 倉庫（Table 10）；BM25 13k 下 Claude 2 1.96%（Table 2）；Table 5 的 BM25 總表；Table 18 的 oracle 4.80%／1.74%；Figure 4 的倉庫切片；Table 22–23 的 No-Op／Regression。 |
| **作者因果解讀 / Author causal claim** | 真實軟體工程是下一代 LM 的可持續、可驗證測試場；當時的專有模型與 SWE-Llama 都只能解最簡單的 issue。 |
| **論文未證明 / Unsupported claims** | 1.96% 無法說明模型能力的上限。實務上很少能預先知道該改哪些檔案，測試全過也未必適合直接合併。後來的 Docker 評測環境和原論文的 conda 環境也有差異。 |
| **Bloss0m 工程化整理 / Bloss0m engineering synthesis** | 把 SWE-bench 當評測基板來讀。ReAct／Toolformer 教的是 agent 怎麼行動與學會工具；[ProMax](/paper-reading/22-swe-bench-promax/) 改的是分母。不要把後者的 41.2% 寫回這篇的表。 |

後文把數字、作者 claim 與工程判讀分開。「提升」只指論文報告的 setup。

## 先前方法為何不足 / Why the previous approach is insufficient

Section 1 把 2023 年的缺口寫得很清楚。HumanEval 這類基準吸引人，因為程式輸出可以用單元測試驗證；但題目多半是為基準特製、幾行就能解的自包含問題。真實修 bug 要在大型倉庫裡定位、理解跨檔案依賴、改一個小錯誤而不破壞既有行為。既有分數因此同時太容易飽和、又離產品工作太遠。

所以 SWE-bench 換了一個問題來測。給模型一份真實的錯誤報告，它能不能交出一份通過測試的修補檔？

## 核心直覺 / Core intuition

先不要看表格。想像一個工程師接到 Django 的 GitHub issue：某段文件字串在特定設定下格式錯誤。他不是在空白檔案裡寫一個函式，而是 clone 當下那份倉庫、讀 issue、改幾個檔、跑測試。測試通過，才算修好。

SWE-bench 把這個過程拆成四部分：

1. **Issue 文字** $P$：相關 GitHub issue 的標題與描述；PR 第一個 commit 之後的討論不進入題面，以免洩漏解法。
2. **倉庫快照** $C$：該 PR 的 base commit。平均 3,010 個非測試檔、438K 行（Table 1）。
3. **模型輸出**：一個 `.patch`，指出要改哪些行。
4. **判定器**：套用測試 patch $T$ 與預測 patch $\hat{\delta}$，跑測試。必須讓所有 FAIL_TO_PASS 與 PASS_TO_PASS 測試通過，才記 resolve。

Gold patch 平均改 1.7 個檔、3.0 個函式、32.8 行。40% 的題至少有兩個 fail-to-pass 測試；pass-to-pass 的中位數是 51。也就是說，成功不只是「讓新測試變綠」，還要「不要把舊行為弄壞」。

這與 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/) 不同：ReAct 改的是 prompt 裡下一步合不合法。這也與 [Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/) 不同：Toolformer 改的是訓練字串要不要插入一次 API。SWE-bench **不是新的 agent loop**；它是後來那些 loop 要被測量的基板。

> **花花的工程提醒**
>
> 看到 1.96% 與 4.80% 出現在同一段，先找檢索標籤。前者是 BM25，後者是把 gold patch 改過的檔直接塞進 context。工程師事前通常不知道該改哪些檔；oracle 是分析用的上界，不是產品預設。

![SWE-bench 論文 Figure 1：從真實 GitHub issue 與合併 PR 構造任務，模型產出 patch 再以測試判定。](/paperReading/26-swe-bench-github-issue-evaluation/paper/figure-1-teaser.webp)

*Figure 1，論文 Section 1：左邊是 issue 與倉庫快照，中間是模型生成的 patch，右邊是以真實測試判定 resolve。這張圖教的是評測單位，不是任何模型分數。原圖見 [Figure 1](https://arxiv.org/html/2310.06770v3#S1.F1)，SVG endpoint 為 [teaser.svg](https://arxiv.org/html/2310.06770v3/teaser.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

## 用一個例子看懂完整流程 / A worked example

以下是 Section 5.1 與 Figure 6 的 Sphinx 任務 `sphinx-doc__sphinx-8713`，在 **oracle 檢索** 下的 walkthrough。這是論文自己的定性例子，不是獨立實驗分數。

1. **Input**：issue 說 Sphinx 的 napoleon 擴充在 `napoleon.use_param=True` 時，沒有正確格式化文件關鍵字 `Other Parameters`。題面附了可疑原始碼位置、重現片段與套件版本。Oracle 設定會把 gold patch 改過的完整檔案放進 prompt，加上指令與一份 diff 範例。總輸入 1,558 行、20,882 tokens。
2. **Intermediate representation**：模型看到的不是「請寫一個函式」，而是 issue 文字 + 被選中的原始檔 + patch 格式說明。BM25 設定下，這些檔可能根本不是該改的檔（Table 3：27k limit 時，約一半題一份 oracle 檔都沒召回）。
3. **Model or system decision**：SWE-Llama 改了正確函式 `_parse_other_parameters_section`（`sphinx/ext/napoleon/docstring.py` 第 684 行），但把它改成**永遠**當成 `napoleon.use_param=True`，沒有先讀設定、也沒有複製 `_parse_parameters_section` 的分支，而 gold patch 做了這件事。
4. **Output**：一個看起來對得上檔案位置的 patch。套用成功之後，測試 `test_parameters_with_class_reference` 在 `napoleon_use_param=False` 的設定下比對產出文件，立刻抓到錯誤。任務 **unresolved**。
5. **Likely failure point**：改對函式、寫出可套用的 patch，仍可能因為忽略設定分支、程式風格或跨模組約束而失敗。Table 23 顯示，多數成功套用的 patch 是 No-Op（一個 F2P 都沒過）或 Regression（舊測試被弄壞）。Figure 6 這例屬於「改到了、但邏輯比 gold 更窄」的那一類。

這個例子裡，模型已經找到正確的函式，卻只處理了設定開啟時的情況。**只要另一種設定下的測試失敗，這一題就拿不到分。**

![SWE-bench 論文 Figure 6：Sphinx 任務的 issue、模型 patch 與測試 log。](/paperReading/26-swe-bench-github-issue-evaluation/paper/figure-6-case-study.webp)

*Figure 6，論文 Section 5.1：紅色為刪除、綠色為新增。模型改對函式，但忽略設定分支，被測試抓到。原圖見 [Figure 6](https://arxiv.org/html/2310.06770v3#S5.F6)，PNG endpoint 為 [case-study.png](https://arxiv.org/html/2310.06770v3/case-study.png)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

## 技術機制 / Technical mechanism

### 標籤怎麼造出來：三階段過濾

Figure 2／Section 2.1 把約 90,000 個 PR（Table 10 精確列為 93,139）收成 2,294 題：

1. **Repo selection and scraping**：從 2023 年 8 月下載量最高的 PyPI 套件對應的 12 個熱門 Python 倉庫抓 PR。熱門倉庫通常文件、貢獻規範與測試覆蓋較好。
2. **Attribute-based filtering**：只留 **已合併**、**解決至少一個 GitHub issue**（title／body／commit 出現 `fixes`／`closes`／`resolves` 這類連結）、且 **改到測試檔** 的 PR。這一步把 93,139 收成 11,407 個候選（Table 10）。
3. **Execution-based filtering**：在對應版本的 conda 環境安裝 $C$，先跑測試、再套 gold patch 再跑。必須至少有一個測試從 fail 變成 pass；安裝或 runtime 錯誤、以及測試去呼叫 gold patch **才剛引入的新函式／類別** 的題會被丟掉，因為那種命名對人類也不公平。最後留下 2,294。

Django 佔 850 題，Flask 只有 11 題（Table 10）。總分按題數計算，因此 Django 對結果的影響遠大於 Flask。

![SWE-bench 論文 Figure 2：從已合併、有解 issue、有改測試的 PR，再經執行過濾得到任務。](/paperReading/26-swe-bench-github-issue-evaluation/paper/figure-2-pipeline.webp)

*Figure 2，論文 Section 2.1：標籤不是「看起來像修 bug 的 commit」直接入列，而是 merged PR → 連結 issue 且改測試 → 至少一個 fail-to-pass。原圖見 [Figure 2](https://arxiv.org/html/2310.06770v3#S2.F2)，SVG 為 [collection-pipeline.svg](https://arxiv.org/html/2310.06770v3/collection-pipeline.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

問題敘述 $P$ 只聚合 PR 第一個 commit **之前** 的 issue 標題、本文與留言；`hints_text` 有蒐集，但本文實驗沒用。訓練集 SWE-bench-train 另從 **37 個不相交倉庫** 取約 19,000 對，不要求 PR 改測試；超過 30,000 tokens 的序列被丟掉後，有效訓練約 10,000 筆。這是為了降低訓練／測試倉庫重疊，不是保證預訓練語料沒看過這些套件。

### 評測時，一個輸入怎麼變成 0 或 1

Section 4 承認倉庫放不進 context（平均 438K 行），所以 baseline **不是 agent loop**，而是「檢索檔案 → 一次生成 patch」：

- **BM25**：用 issue 文字當 query，把檔案路徑 prepend 進文件。在 13k／27k／50k token 上限內盡量塞檔。Table 3：27k 時對 oracle 檔的 All-recall 39.83%，Any-recall 51.27%；約一半題一份 gold 檔都沒拿到。
- **Oracle**：直接給 gold patch 改過的檔（不含測試檔）。作者明說這比較不真實，也不完整——沒被改的檔仍可能是理解行為所需的 context。

Prompt 順序：指令、issue、檢索到的檔與文件、一份 patch 範例、再要求輸出 patch（Appendix D.3）。解碼是 greedy、每題只生成一次，對齊 Pass@1。

套用失敗時，harness 會試著刪多餘 context 行、重算 header 再套一次（Appendix A.4 Step 6）。再失敗或測試跑不起來，該題直接 0 分。

Resolve 的操作定義（Appendix A.4）：

$$
\mathrm{Resolved}(\hat{\delta})=
\begin{cases}
1 & \text{if every FAIL\_TO\_PASS and PASS\_TO\_PASS test passes after applying }\hat{\delta},\\
0 & \text{otherwise.}
\end{cases}
$$

增加 FAIL_TO_PASS，等於把「這份 issue 要的新行為」收得更緊；增加 PASS_TO_PASS，等於把「不能破壞的舊行為」收得更緊。把其中一類拿掉，分數會變鬆，也不再是論文的 Resolve。% Apply 只說 patch 套得進去，不說測試過了；Table 5 裡套用率遠高於 resolve 率，正是因為多數套用成功的 patch 仍是 No-Op 或 Regression。

![SWE-bench 論文 Figure 8：單題評測管線，從倉庫還原、套測試與預測 patch，到比對測試 log。](/paperReading/26-swe-bench-github-issue-evaluation/paper/figure-8-evaluation.webp)

*Figure 8，論文 Appendix A.4：評測時 Patch 是模型生成的。預測必須成功套用，並在 FAIL_TO_PASS／PASS_TO_PASS 上重現 gold 的通過集合。原圖見 [Figure 8](https://arxiv.org/html/2310.06770v3#A1.F8)，SVG 為 [pipeline-evaluation.svg](https://arxiv.org/html/2310.06770v3/pipeline-evaluation.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

SWE-Llama 7b／13b 用 LoRA 只訓 attention 子層，在 oracle 檔 + issue 上學 gold patch。7b 約 20 小時／4×A100，13b 約 47 小時／8×A100（Appendix B）。它被訓練成「context 裡出現的檔都該改」；換成 BM25 的雜訊檔，作者認為這就是它 BM25 分數特別差的原因。

## 如何解讀實驗結果 / How to read the evidence

共同協議比單一分數重要。主設定是 **frozen 模型 + 檢索到的檔 + 一次 greedy patch**，不是 SWE-agent 式多步工具迴圈。GPT-4（`gpt-4-32k-0613`）因預算只在 BM25 27k 與 oracle 上跑 **25% 隨機子集（574 題）**；GPT-4-turbo 出現在 v3 Table 5，口徑不同。ChatGPT-3.5 是 `gpt-3.5-turbo-16k-0613`。

### Table 2 與 abstract：headline 1.96% 是 BM25、13k

這張表問：在 BM25 下，加長 context 能不能靠更高檔案召回把 resolve 拉上來？控制住的是檢索器與 greedy 解碼；改的是 token 上限。

| Model | 13k | 27k | 50k |
| --- | ---: | ---: | ---: |
| Claude 2 | 1.96 | 1.87 | 1.22 |
| SWE-Llama 7b | 0.70 | 0.31 | 0.00 |
| SWE-Llama 13b | 0.70 | 0.48 | 0.00 |

三個模型都在 13k 的設定下表現最好。把上限提高到 50k，找齊所有需要修改檔案的題目比例升到 45.90%（表 3），Claude 2 的解題率卻降到 1.22%。作者推測，多出來的無關程式碼反而讓模型更難找出該改哪一行。

摘要和第 1、5 節都引用 13k 設定下的 1.96%，本文也沿用這個數字。

### Table 5：同一 BM25 協議的總表，含 v3 後加的模型

Table 5 問的是 BM25 主結果，並同時報 SWE-bench Lite（300 題、11／12 個倉庫、較自包含的 functional bug fix；Appendix A.7）。

| Model | Full % Resolved | Full % Apply | Lite % Resolved | Lite % Apply |
| --- | ---: | ---: | ---: | ---: |
| Claude 3 Opus | 3.79 | 46.56 | 4.33 | 51.67 |
| Claude 2 | 1.97 | 43.07 | 3.00 | 33.00 |
| GPT-4-turbo | 1.31 | 26.90 | 2.67 | 29.67 |
| SWE-Llama 13b | 0.70 | 53.62 | 1.00 | 38.00 |
| SWE-Llama 7b | 0.70 | 51.74 | 1.33 | 38.00 |
| ChatGPT-3.5 | 0.17 | 26.33 | 0.33 | 10.00 |

表 5 列出的 Claude 2 解題率為 1.97%，和摘要的 1.96% 相差 **0.01 個百分點**。論文未交代差異的原因，這裡保留兩處原值。Claude 3 Opus 的 3.79% 同樣來自 BM25 檢索後一次生成的設定。整體來看，約 26–54% 的修補檔能成功套用，最終解題率卻都不到 4%。多數修改仍沒通過測試。

這張表**支持**「在這個 BM25 協議上，當時最強的專有模型也只解個位數百分比」。它**不支持**用 Lite 3.00% 代替 full 1.96%，也不支持把 GPT-4-turbo 1.31% 與 Table 20 裡 GPT-4 在 25% 子集上的 BM25 0.00% 混成「GPT-4 的分數」。

### Table 18：預先告訴模型該改哪些檔案，能多解幾題？

| Model | Oracle % Resolved | % Apply |
| --- | ---: | ---: |
| Claude 2 | 4.80 | 62.82 |
| SWE-Llama 13b | 3.97 | 66.78 |
| SWE-Llama 7b | 3.01 | 65.52 |
| GPT-4∗ | 1.74 | 34.00 |
| ChatGPT-3.5 | 0.52 | 21.80 |

∗GPT-4 為 25% 子集。Claude 2 從 BM25 1.96 升到 oracle 4.80，說明 headline 有相當一部分是「找不到該改的檔」，不是單純「不會寫 patch」。SWE-Llama 13b 在 oracle 上與 Claude 2 接近（91 對 110 題），但在 SWE-Llama 解出的 91 題中，Claude 2 只解出了 42%。可見兩個模型擅長的題目不盡相同。Table 6 的 oracle-collapsed（只留 gold 編輯列 ±15 行）是輸入消融：再把 Claude 2 推到 5.93%、GPT-4 到 3.40%，說明即使給對檔，多餘行仍會干擾。Table 23 則是失敗模式分類，不是另一張排行榜。

這**支持**「檢索與定位是獨立混淆因素」。它**不支持**「給 oracle 檔就等於真實工程師條件」。

### Figure 4、Table 7、Table 23：切片、時間與失敗類型

![SWE-bench 論文 Figure 4：oracle 設定下 12 個倉庫的 resolve 率。](/paperReading/26-swe-bench-github-issue-evaluation/paper/figure-4-per-repo.webp)

*Figure 4，論文 Section 5：三個模型在各倉庫的趨勢相近，但 `psf/requests` 明顯較高、`seaborn` 為 0。原圖見 [Figure 4](https://arxiv.org/html/2310.06770v3#S5.F4)，SVG 為 [per_repo_oracle_fig.svg](https://arxiv.org/html/2310.06770v3/per_repo_oracle_fig.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

Table 19（對應 Figure 4）在 oracle 下：Claude 2 在 requests 15.91%，django 6.15%，sympy 1.94%，seaborn 與 flask 0%。32% 的 matplotlib 與 10% 的 seaborn 題在 issue 裡嵌了圖片；全體只有 2%。總分被 Django 的 850／2,294 題拉著走。

Table 7：oracle 下，2023 年前後 Claude 2 是 4.87 對 4.23，SWE-Llama 13b 是 3.98 對 3.85；GPT-4 子集則從 1.96 掉到 0.0。作者認為模型不太可能只靠「背更新版倉庫」作弊。這**不能**證明預訓練沒看過這些套件，只能說以「issue 建立年份」切開時，多數模型沒有單調變強或變弱。

Table 23 把成功套用的 oracle patch 分成六類。Claude 2：Applied 1,078，Resolved 110，No-Op 471，Regression 436。多數失敗連一個 F2P 都沒過。Binary Resolve 把「部分修對」記成 0；若產品在乎部分進度，這個指標會把訊號壓扁。

![SWE-bench 論文 Figure 5：Claude 2 的 resolve 隨總輸入長度與 issue 長度下降。](/paperReading/26-swe-bench-github-issue-evaluation/paper/figure-5-context-length.webp)

*Figure 5，論文 Section 5：左為總輸入長度、右為 issue 長度。更長 context 伴隨更低 resolve，與 Table 2「召回上升、分數下降」一致。原圖見 [Figure 5](https://arxiv.org/html/2310.06770v3#S5.F5)，SVG 為 [swellama-issue-length-tokens.svg](https://arxiv.org/html/2310.06770v3/swellama-issue-length-tokens.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

Section 7 的作者限制可以直接當工程清單：

1. **只有 Python。** 作者希望同一套收集程序能擴到其他語言；那是未來工作，不是這份證據。
2. **Baseline 是最直白的一次生成。** 作者明確不限制未來使用 agent 或工具增強；後續 scaffold 採用新的執行協議，不能直接與 Table 2 混為同一條進步曲線。
3. **只靠執行測試不夠。** 作者觀察模型生成常比人類解更不完整、更沒效率、更難讀。Figure 10 用 Cyclomatic complexity 說明：較短的 patch 仍可能把複雜度塞進熱路徑。

讀表時還要留下這些邊界：

- **1.96% 與 4.80% 都來自 Claude 2。** 前者用 BM25 找檔案，後者直接提供需要修改的檔案。
- **GPT-4 的 1.74% 帶星號。** 25% 子集；同一子集上 BM25 27k 的 GPT-4 是 0.00%（Table 20）。
- **Django 850 題。** 未分倉庫的總分不是 12 個生態系的均等樣本。
- **SWE-Llama 在 BM25 的 0.70% 是 distribution shift。** 它在 oracle 檔上微調。
- **論文當下的執行環境是 per-version conda，不是 Docker。** 官方 repo 在 2024-06-27 才改成 containerized harness。截至 2026-08-27，Docker 是**後續基礎設施**，原論文的 1.96% 是在 conda 環境下測得的。
- **後來的 Verified／Lite leaderboard／SWE-agent／ProMax 不是這篇的表。** Lite 的 300 題在 v3 已出現，可以用 Table 5 的 Lite 欄；Verified 500 題與 ProMax 170 題不行。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

什麼時候值得借用 SWE-bench？當你要測的是「模型能不能在真實倉庫裡交出通過測試的 patch」，而且願意把檢索、context、patch 格式與測試集合寫進協議說明。這時應分開記錄：BM25 還是 oracle、context 上限、% Apply 與 % Resolved、哪些原先失敗的測試仍然沒過，以及哪些原本通過的測試反而失敗。

哪些情況下不適合直接照著論文做？

- 需要 thought–action–observation 迴圈時，讀 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)。SWE-bench 的 baseline 沒有這條迴圈。
- 需要訓練側「何時呼叫工具」的過濾器時，讀 [Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)。
- 需要 mid-training 先教工具 affordance 時，讀 [MidTool](/paper-reading/23-midtool-agentic-tool-use/)。
- 需要把同一條執行軌跡留下、之後改指標重評時，讀 [A²E](/paper-reading/19-a2e-agent-auditing-engine/)。SWE-bench 的成功是終態測試，不保存 agent trace。
- 需要跨語言、跨檔案、行為保持的大型重構時，讀 [SWE-Bench ProMax](/paper-reading/22-swe-bench-promax/)。ProMax 涵蓋七種語言，每題平均涉及 11.4 個原始碼檔案，還比較了 OpenHands 和 mini-SWE-agent。它的 41.2% 是另一套題目的結果，無法用來計算模型在原本 2,294 題上進步了多少。

> **花花的判斷**
>
> 把 SWE-bench 當成評測契約：成功必須指出 issue、倉庫快照、檢索條件與測試集合。不要把它當成模型能力的終點，也不要把後來 scaffold 的分數寫進這張 2024 年的表。

## Artifact 與可重現性 / Artifacts and reproducibility

以下是 **2026-08-27** 逐一檢查各個連結的結果：

- **論文**：[arXiv abs](https://arxiv.org/abs/2310.06770)、[v3 PDF](https://arxiv.org/pdf/2310.06770v3)、[HTML](https://arxiv.org/html/2310.06770v3) 可讀，license 為 CC BY 4.0。OpenReview 論壇 id 為 [VTF8yNQM66](https://openreview.net/forum?id=VTF8yNQM66)。
- **Project page**：[swebench.com](https://www.swebench.com/) 可開啟；內容包含後來的 leaderboard 與變體，**不要**把頁面上的後期數字當成 v3 Table 2。
- **程式**：[SWE-bench/SWE-bench](https://github.com/SWE-bench/SWE-bench) 可存取，MIT License。`https://github.com/princeton-nlp/SWE-bench` 會轉到同一 repo。README 現在預設 Docker 評測；這是 2024-06-27 之後的 harness，論文 Appendix A.3 寫的是 per-version conda。
- **資料**：[princeton-nlp/SWE-bench](https://huggingface.co/datasets/princeton-nlp/SWE-bench) 可載入 `split='test'`。這是資料集 endpoint，不是「一條指令重跑 Table 2」。
- **SWE-Llama checkpoint**：[princeton-nlp/SWE-Llama-7b](https://huggingface.co/princeton-nlp/SWE-Llama-7b) 與 [13b](https://huggingface.co/princeton-nlp/SWE-Llama-13b) 可開啟。要重跑 Table 2 仍需要當時的 prompt、檢索快取與執行映像。
- **最小有用 reproduction**：載入一題、檢查 `FAIL_TO_PASS`／`PASS_TO_PASS` 欄位、在文件化環境套 gold patch 並確認測試由 fail 變 pass。這只能檢查判定器方向，不能宣稱重現 Claude 2 的 1.96%。

## 三個重點 / Three things to remember

1. **技術想法**：SWE-bench 把成功改成「真實 GitHub issue + 完整 Python 倉庫 + 測試通過的 patch」，而不是 HumanEval 式的單函式生成。
2. **證據**：BM25 13k 下 Claude 2 解 1.96%；oracle 才到 4.80%。套用率遠高於 resolve 率；SWE-Llama 在 oracle 上接近 Claude 2，在 BM25 上幾乎解不開。
3. **邊界**：論文只測了 Python 專案的問題修復，每題只有通過或失敗兩種結果。後來的代理框架、Verified 題組和 ProMax 重構任務各有不同的評測條件，分數要分開看。

## 延伸閱讀

SWE-bench 處理的是「什麼算 coding 成功」。接下來可依問題選讀：

- thought 與環境動作交錯：[ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)。
- 訓練時插入 API：[Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)。
- 終態測試與可重評 trace：[A²E](/paper-reading/19-a2e-agent-auditing-engine/)。
- 跨語言、跨檔案的行為保持重構：[SWE-Bench ProMax](/paper-reading/22-swe-bench-promax/)。

## Primary sources

- [Jimenez et al., “SWE-bench: Can Language Models Resolve Real-World GitHub Issues?,” ICLR 2024 Oral / arXiv:2310.06770 v3](https://arxiv.org/abs/2310.06770)
- [arXiv HTML with figure anchors](https://arxiv.org/html/2310.06770v3)
- [OpenReview forum VTF8yNQM66](https://openreview.net/forum?id=VTF8yNQM66)
- [Project page](https://www.swebench.com/)
- [Evaluation code (MIT)](https://github.com/SWE-bench/SWE-bench)
- [Hugging Face dataset](https://huggingface.co/datasets/princeton-nlp/SWE-bench)
