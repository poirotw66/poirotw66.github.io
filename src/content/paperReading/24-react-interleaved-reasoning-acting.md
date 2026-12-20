---
title: "ReAct 論文精讀：結合推理與行動的語言模型提示方法"
description: "ReAct 如何把自然語言推理與環境行動交錯，讓模型在問答與互動任務中規劃、觀察再修正；並解析搜尋失敗、幻覺與評測設定。"
pubDate: 2026-08-27
updatedDate: 2026-08-27
tldr:
  - "ReAct 讓模型交替寫下推理和執行動作。寫下計畫只會更新上下文，真正查詢工具後才會收到新資料。"
  - "在 HotpotQA 上，PaLM-540B 單用 ReAct 的完全匹配率為 27.4，低於 CoT 的 29.4。HotpotQA 的 35.1 和 FEVER 的 64.6 都來自 ReAct 和 CoT-SC 之間的切換。"
  - "摘要中的兩項進步來自不同任務。ALFWorld 上，ReAct 六次最佳成功率為 71%，BUTLER 八次最佳為 37%。WebShop 上，ReAct 成功率為 40.0%，IL+RL 為 28.7%。"
audience:
  - "正在把 ReAct 迴圈接上工具、瀏覽器或企業 API 的 AI 工程師。"
  - "需要逐步追查模型寫了什麼、執行了什麼動作，以及工具回傳了什麼的技術負責人。"
tags: ["Paper Reading", "Agent Systems", "Tool Use", "Chain-of-Thought", "Prompting"]
image: "/paperReading/24-react-interleaved-reasoning-acting/title_image.webp"
field: "NLP"
difficulty: "intermediate"
showToc: true
topics:
  - tool-use-coding-agents
  - agent-evaluation-observability
paper:
  title: "ReAct: Synergizing Reasoning and Acting in Language Models"
  authors:
    - "Shunyu Yao"
    - "Jeffrey Zhao"
    - "Dian Yu"
    - "Nan Du"
    - "Izhak Shafran"
    - "Karthik Narasimhan"
    - "Yuan Cao"
  year: 2023
  venue: "ICLR 2023（arXiv 2210.03629 v3）"
  links:
    pdf: "https://arxiv.org/pdf/2210.03629v3"
    arxiv: "https://arxiv.org/abs/2210.03629"
    doi: "https://doi.org/10.48550/arXiv.2210.03629"
    code: "https://github.com/ysymyth/ReAct"
    project: "https://react-lm.github.io/"
series:
  id: "react-reasoning-acting"
  title: "ReAct 深度精讀"
  part: 1
  totalParts: 1
---

想了解 ReAct 和其他代理方法的關係，可以先看 [Agent 方法閱讀指南](/blog/91-agent-method-foundation-reading-map/)。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：LLM 的推理（Chain-of-Thought）與行動（WebGPT、SayCan）被當成兩條分開的線。CoT 不接觸環境；Act-only 能查外部，卻沒有高層計畫與例外處理。
- **核心洞見**：模型每一步都可以先用文字整理計畫（Thought），也可以實際採取行動（Action）。只有與環境互動，才會收到新的觀察結果（Observation）。
- **關鍵證據**：在 ALFWorld，ReAct 和 Act 各測六次，最佳成功率分別為 71% 和 45%。BUTLER 八次中最好的一次為 37%。在 WebShop，ReAct 成功率為 40.0%，IL+RL 為 28.7%。研究者也在 HotpotQA 各抽查 50 筆錯答，將其中 56% 的 CoT 錯答歸因於幻覺，ReAct 則為 0%（表 2–4）。
- **主要限制**：在 HotpotQA 上，PaLM-540B 單用 ReAct 的完全匹配率為 27.4，低於 CoT 的 29.4。較高的 35.1 和 64.6 來自兩種方法的切換。論文只用了少量示範，維基百科介面也只有搜尋、頁內查找和提交答案三個動作。

**我認為 ReAct 最值得借用的地方，是可以逐步核對模型的計畫、實際動作和工具回傳的結果。** 論文只用了 1 至 6 筆人工示範，問答任務的工具也只有三種動作。真要部署，還得另外處理權限和錯誤復原。

> **花花的一句話**
>
> 模型寫下「我要查一下」時，其實還沒查。要是答案得靠外部資料確認，就去看紀錄裡有沒有真正的搜尋動作，以及搜尋回來的內容。

## 版本與閱讀範圍 / Version and reading scope

本文依據 [Yao et al., ICLR 2023](https://openreview.net/forum?id=WE_vluYUL-X) 對應的 [arXiv:2210.03629 v3](https://arxiv.org/abs/2210.03629)。v3 PDF 與 [arXiv HTML](https://arxiv.org/html/2210.03629v3) 標示 CC BY 4.0。

閱讀範圍涵蓋 Section 2 的 action-space 定義、Section 3 的 Wikipedia API 與 Table 1–2、Section 4 的 ALFWorld 與 WebShop 決策任務，以及 Appendix A–E 的 GPT-3 比較、人工校正與 Colorado orogeny 完整軌跡。截至 **2026-08-27**，[project page](https://react-lm.github.io/) 與 [ysymyth/ReAct](https://github.com/ysymyth/ReAct) 公開儲存庫仍可存取。

這篇論文已在 ICLR 發表，主要說明如何設計提示詞和評估結果。實際執行代理所需的系統規格，仍要由開發團隊決定。

## 讀者真正要回答的問題

當一個語言模型既會「想」又會「做」時，應不應該把它們拆成兩套系統？ReAct 的回答是否定的：同一條 few-shot 軌跡裡，模型要交替產生 verbal thought 與環境動作。

表 1 顯示，ReAct 在 HotpotQA 上輸給了 CoT。我更想知道的是，**模型拿到搜尋結果後，能不能據此修正計畫？如果工具找不到資料、步數用完，或模型一直重複同一個動作，又會怎麼失敗？**

## 證據地圖 / Evidence map

| 層次 | 核心主張與邊界 |
| --- | --- |
| **論文直接證據** | 第 2 節把可選動作擴充為 $\hat{\mathcal{A}}=\mathcal{A}\cup\mathcal{L}$。表 1 比較 PaLM-540B 在不同提示下的表現。表 2 分析 200 筆人工標註的 HotpotQA 作答紀錄，說明模型為何答對或答錯。表 3、4 分別列出 ALFWorld 和 WebShop 的結果。圖 3 比較 8B 和 62B 模型微調後的表現。 |
| **作者的解釋** | 交替推理和行動，讓模型有機會依據查到的資訊修正判斷，也讓讀者更容易追蹤模型如何做決定。摘要的 +34% 和 +10% 分別指 ALFWorld 和 WebShop 的成功率差距。 |
| **論文未證明** | few-shot ReAct 不是可部署 Agent runtime；Wikipedia 三動作不是企業 tool 介面；PaLM-540B 的完整實驗一般讀者無法重跑；HotpotQA 純 ReAct 並未勝過 CoT。 |
| **Bloss0m 工程化整理** | 把 ReAct 當成 auditable thought–action–observation 契約來實作；不要把 Wikipedia 的 search／lookup／finish 接到有副作用的工具。 |

後文把直接證據、作者因果解讀與工程整理分開。「提升」只指論文報告的 setup。

## 先前方法為何不足 / Why the previous approach is insufficient

Section 1 把 2022 年的兩條線寫得很清楚。

**只推理**：Chain-of-Thought 讓模型產生多步 thought，但整個過程是靜態黑箱。模型只用內部 representation，沒有外部 grounding，因此難以依環境回饋修正，也容易把幻覺事實一路傳到答案（Figure 1(1b)）。

**只行動**：WebGPT、SayCan 這類工作把觀察轉成文字、再讓語言模型產生 domain-specific action。它們通常不要求模型用語言維持高層目標或 working memory。Inner Monologue 有一點 verbal feedback，但論文認為它主要是複述環境狀態與尚未完成的子目標，不是彈性的內部推理。

ReAct 讓模型在每一步都能選擇接下來該整理線索，還是該採取行動。例如，剛查到的資料和預期不符，模型可以先修改計畫，再換個關鍵字搜尋。

## 核心直覺 / Core intuition

想像你剛切完菜，心想「該燒水了」。這句話不會把爐火點著。你得走到爐前，轉開開關，才看得到火有沒有點著。用 ReAct 的術語來說，這三步分別是推理、行動和觀察。

回到模型的執行紀錄，這三者各有不同的作用。

- **Thought**：對當前 context 做計畫、抽取、常識推理、例外處理。環境不變。
- **Action**：search、走路、點擊商品。環境會回傳動作的結果。
- **Observation**：唯一能把外部事實寫進 context 的通道。

CoT 只有第一種下一步，所以答錯時常常是「自信地編造」。Act-only 只有第二種，所以即使 Wikipedia 已經把關鍵句找出來，模型仍可能無法合成最終答案。Figure 1 的 Apple Remote 例子就是這個對比：Act 找到了 Front Row，最後卻答錯了；ReAct 則整理了查到的線索，答出「鍵盤功能鍵」（keyboard function keys）。

> **花花的工程提醒**
>
> 不要把 Wikipedia 這三個讀取動作，直接接到會寄信、改檔、下單或呼叫付費 API 的工具。論文的 action space 被故意做弱，而且 Ethics Statement 也寫明 WebShop 不能真的買東西、模型也不能編輯 Wikipedia。

## 用一個例子看懂完整流程 / A worked example

以下是 Appendix C.1 的人工 exemplar，不是獨立實驗結果。題目是 HotpotQA：*What is the elevation range for the area that the eastern sector of the Colorado orogeny extends into?* 標準答案是 `1,800 to 7,000 ft`。

1. **Input**：只有這句問題。沒有 support paragraph。Wikipedia API 的合法環境動作只有 `search[entity]`、`lookup[string]`、`finish[answer]`。
2. **Intermediate representation**：context $c_t$ 是到目前為止的 Thought／Action／Observation 字串。Thought 1 先把問題拆成「先找 Colorado orogeny，再找 eastern sector 延伸到哪，再找該地區海拔」。這句話**不送進 Wikipedia**，只附加到下一步的 prompt。
3. **Model or system decision**：Action 1 `Search[Colorado orogeny]` 才碰環境。Observation 1 只回 wiki page 的前五句，沒提到 eastern sector。Thought 2 決定改 `Lookup[eastern sector]`。Observation 2 說 eastern sector 延伸到 High Plains。Thought 3 決定 `Search[High Plains]`，但 Observation 3 是消歧義頁（兩個不同地區）。Thought 4 因此改搜 `High Plains (United States)`。
4. **Output**：Observation 4 寫出 High Plains 海拔約 1,800 to 7,000 ft。Thought 5 合成答案，Action 5 `Finish[1,800 to 7,000 ft]`。
5. **Likely failure point**：若模型在 Observation 3 的消歧義頁就 Finish，或 lookup／search 回空、回不相關句子，軌跡就會脫軌。Table 2 把這類失敗記成 search result error（ReAct 失敗案例的 23%）。另一個論文點名的失敗是重複生成同一組 thought／action，被算進 reasoning error（47%）。

同一個 Appendix C.1 裡，Act-only exemplar 最後也能 Finish 出同一段海拔。所以這條 Colorado 軌跡教的是**機制怎麼走完**，不是「沒有 thought 就一定失敗」。要看 thought 改變終局，應回到 Figure 1 的 Apple Remote，或 Appendix D.2 的 ALFWorld knife：Act 找到刀子後，沒先走到 sinkbasin 就嘗試 clean，接著卡在重複指令。

## 技術機制 / Technical mechanism

Section 2 從一般 agent 寫起。時刻 $t$，agent 收到 observation $o_t\in\mathcal{O}$，並依政策 $\pi(a_t\mid c_t)$ 選動作 $a_t\in\mathcal{A}$。context 是到目前為止的軌跡：

$$
c_t=(o_1,a_1,\ldots,o_{t-1},a_{t-1},o_t).
$$

如果很難從目前的紀錄直接判斷下一步該做什麼（$c_t\mapsto a_t$），模型就可能卡住。圖 1(1c) 中，Act 已經拿到三次查詢結果，仍然答錯。圖 1(2a) 中，模型沒看出水槽裡沒有胡椒罐，於是一再嘗試拿取。

ReAct 的核心改動是擴張 action space：

$$
\hat{\mathcal{A}}=\mathcal{A}\cup\mathcal{L}.
$$

符號怎麼運作：

- $\mathcal{A}$：與環境互動的任務動作。HotpotQA／FEVER 是 Wikipedia 的 search／lookup／finish；ALFWorld 是 go to／take／clean／put；WebShop 是 search／click。
- $\mathcal{L}$：自由語言空間。其中一個元素 $\hat{a}_t\in\mathcal{L}$ 稱為 thought。
- thought **不影響外部環境**，因此**沒有環境 observation**。它做的是對 $c_t$ 做推理，再把自身寫回 context：

$$
c_{t+1}=(c_t,\hat{a}_t).
$$

- 環境動作才會讓 Wikipedia、房間或商品頁回傳 $o_{t+1}$，並把 $o_{t+1}$ 接進下一輪 $c_{t+1}$。

增加 thought 的次數，等於把更多可檢查的工作記憶寫進 prompt；這可以提高計畫與例外處理的空間，但也拉長 context，並讓 greedy decoding 更容易陷入「重複同一句 Thought／Action」的迴圈。減少 thought、只留 $\mathcal{A}$，就是 Act-only：環境訊號還在，但模型沒有合法的「對自己更新計畫」這一步。

論文還依任務密度調整 thought 出現方式。知識推理任務用**密集**的 thought–action–observation 交替，因為每一步都要決定查什麼。決策任務動作可能超過 50 步，thought 改成**稀疏**，由語言模型自己決定何時 think、何時 act。Inner Monologue 式的 ReAct-IM ablation 把 thought 限縮成環境回饋與當前子目標，結果 ALFWorld best-of-6 從 71 掉到 53（Table 3），說明「有內在獨白」不等於「有能改計畫的 thought」。

### Wikipedia 三動作：作者為什麼刻意限制 $\mathcal{A}$？

Section 3.1 的環境不是 BM25，也不是 dense retriever：

1. `search[entity]`：若頁面存在，回傳該 entity wiki page 的**前五句**；否則回 Wikipedia search engine 的 **top-5 similar entities**。
2. `lookup[string]`：在當前頁找出包含該字串的下一句，模擬瀏覽器 Ctrl+F。
3. `finish[answer]`：結束任務並交出答案。

作者明說這比當時的 lexical／neural retriever 弱很多：大多只能依精確頁名取回一小段。目的是模擬人怎麼查 Wikipedia，並強迫模型用語言說明下一步為什麼要查。截至 2026-08-27，公開的 [`wikienv.py`](https://github.com/ysymyth/ReAct/blob/master/wikienv.py) 會對 `https://en.wikipedia.org/w/index.php?search=` 發 live request；`think[]` 只回 `"Nice thought."`，不改頁面狀態。HotpotQA 主實驗的 prompt 格式則是 `Thought n` / `Action n` / `Observation n`，thought 走 $\mathcal{L}$，不必假裝自己是 Wikipedia 動作。

Prompt 規模也很小：HotpotQA 6 條、FEVER 3 條人工軌跡；ALFWorld 每種任務 3 條，再從中取 2 條做 6 種排列以測 prompt 穩健性；WebShop 是 one-shot。作者寫更多 exemplar 不會再提升 QA 表現。解碼主結果用 greedy；CoT-SC 才用 temperature 0.7 抽 21 條。

![ReAct 論文 Figure 1：Standard、CoT、Act-only 與 ReAct 在 HotpotQA 與 ALFWorld 的軌跡對照。](/paperReading/24-react-interleaved-reasoning-acting/paper/figure-1-method.webp)

*Figure 1，論文 Section 1：左半是同一道 HotpotQA 題，CoT 在內部知識裡幻覺、Act 查到 Front Row 卻無法正確 Finish，ReAct 用 thought 把 observation 收成答案；右半是 ALFWorld，Act 卡在「Nothing happens」，ReAct 用稀疏 thought 改搜尋地點。原圖見 [Figure 1](https://arxiv.org/html/2210.03629v3#S1.F1)，SVG endpoint 為 [teaser-new.svg](https://arxiv.org/html/2210.03629v3/teaser-new.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

## 如何解讀實驗結果 / How to read the evidence

四個 benchmark 問的不是同一件事。HotpotQA 與 FEVER 是 question-only：模型看不到 gold paragraph，只能靠內部知識或 Wikipedia API。ALFWorld 是 134 個 unseen text game，專家政策可能超過 50 步。WebShop 有 1.18M 商品與 12k 人類指令，在 500 條 test instruction 上報 average score 與 success rate。

主模型是凍結的 PaLM-540B。QA 的 baseline 由同一組 ReAct 軌跡剝除欄位而成：Standard 去掉 thought／action／observation，CoT 去掉 action／observation，Act 去掉 thought。這讓 Table 1 比較的是**同一條人工軌跡的不同可見部分**，不是四套獨立標註。

### Table 1：在 HotpotQA 上，單用 ReAct 的分數低於 CoT

這張表問：在 PaLM-540B、few-shot prompting 下，只想、只做、交錯，或兩者切換，EM／Acc 會怎麼變？控制住的是模型與 exemplar 來源；改的是 prompt 裡看不看環境、看不看 thought。

| Prompt method | HotpotQA EM | FEVER Acc |
| --- | ---: | ---: |
| Standard | 28.7 | 57.1 |
| CoT | 29.4 | 56.3 |
| CoT-SC | 33.4 | 60.4 |
| Act | 25.7 | 58.9 |
| ReAct | 27.4 | 60.9 |
| CoT-SC → ReAct | 34.2 | 64.6 |
| ReAct → CoT-SC | 35.1 | 62.0 |
| Supervised SoTA | 67.5 | 89.5 |

觀察：ReAct 穩定高於 Act（27.4 vs 25.7；60.9 vs 58.9），支持「thought 有助合成最終動作」。FEVER 上 ReAct 高於 CoT（60.9 vs 56.3），符合「SUPPORTS／REFUTES 可能只差一點，需要查新事實」。HotpotQA 上純 ReAct 27.4 **低於** CoT 29.4，也低於 Standard 28.7。最佳 prompting 列是切換：HotpotQA 的 35.1 是 ReAct→CoT-SC，FEVER 的 64.6 是 CoT-SC→ReAct。兩者都遠低於 supervised SoTA 67.5／89.5。

切換規則在 Section 3.2：ReAct→CoT-SC 是 ReAct 在步數上限內交不出答案就退回 CoT-SC（HotpotQA 7 步、FEVER 5 步）；CoT-SC→ReAct 是 $n$ 個 CoT-SC sample 的多數答案出現次數少於 $n/2$ 時改走 ReAct。何時切換由作者事先訂好規則，無須另外訓練模型。

這張表**不能**支持「ReAct prompting 在多跳 QA 全面勝過 CoT」，也**不能**把 35.1／64.6 寫成純 ReAct。

![ReAct 論文 Figure 2：HotpotQA EM 與 FEVER Acc 隨 CoT-SC sample 數變化。](/paperReading/24-react-interleaved-reasoning-acting/paper/figure-2-cot-sc.webp)

*Figure 2，論文 Section 3.3：左為 HotpotQA EM、右為 FEVER Acc。兩條 ReAct↔CoT-SC 曲線在多數 sample 數上高於純 CoT-SC；虛線是純 ReAct 與純 CoT 的水平基準。原圖見 [Figure 2](https://arxiv.org/html/2210.03629v3#S3.T1.fig2)，取自 [cots_scale.svg](https://arxiv.org/html/2210.03629v3/cots_scale.svg) 與 [fever_cots_scale.svg](https://arxiv.org/html/2210.03629v3/fever_cots_scale.svg)。arXiv HTML 標示 CC BY 4.0。*

### Table 2：ReAct 在 HotpotQA 得分較低，為什麼幻覺反而較少？

表 2 針對 HotpotQA 做人工分析。作者分別從 ReAct 和 CoT 抽出 50 筆答案完全相符（EM）的紀錄和 50 筆答錯的紀錄，共 200 筆。他們想知道，答對時推理是否也正確，答錯時又錯在哪一步。

| HotpotQA 結果 | 人工判定類別 | ReAct | CoT |
| --- | --- | ---: | ---: |
| Success | True positive | 94% | 86% |
| Success | False positive（幻覺推理或事實仍被判對） | 6% | 14% |
| Failure | Reasoning error | 47% | 16% |
| Failure | Search result error | 23% | — |
| Failure | Hallucination | 0% | 56% |
| Failure | Label ambiguity | 29% | 28% |

在這批 HotpotQA 樣本中，CoT 答錯的案例有 56% 出現幻覺，ReAct 則為 0%。答對的案例中，推理或事實仍有錯的比例分別是 14% 和 6%。ReAct 的失敗案例有 47% 屬於推理錯誤，另有 23% 是搜尋沒有結果或結果無用。作者把反覆生成同樣步驟也歸為推理錯誤，推測可能與貪婪解碼有關。

這張表**支持**「交錯環境能降低幻覺」；它**不支持**「ReAct 的推理結構比較強」。它也無法外推到有副作用的 tool call：這裡的 search error 最多是查錯頁，不是誤刪資料。

### Table 3：ALFWorld 的 34 個百分點是怎麼算的？

研究者用 134 個模型沒見過的家務遊戲測試 ALFWorld。每類任務先標註三段示範，再從中選兩段、調換順序，組成六種提示。ReAct 的示範偶爾會寫出推理過程，Act 則用相同示範，刪掉推理文字。兩者都用貪婪解碼。另一個對照組 BUTLER 用模仿學習，每類任務以約 $10^5$ 段專家示範訓練，測試時採用束搜尋。

表 3 的 All 欄列出 ALFWorld 成功率。Act 六次最佳為 45%，ReAct 平均為 57%、六次最佳為 71%，ReAct-IM 六次最佳為 53%，BUTLER 八次最佳為 37%。摘要所說的 +34% 指的是 71% 減去 37%，相差 34 個百分點。即使是 ReAct 表現最差的一次（48%），也高於 Act 和 BUTLER 各自的最佳結果。六次對照試驗中，ReAct 相對 Act 的提升幅度為 33% 到 90%，平均 62%。

在這款文字遊戲裡，讓模型偶爾寫下推理，比只輸出動作更有效。不過，ReAct 和 BUTLER 各自取最佳結果的試驗次數不同，這 34 個百分點不能直接解讀為相同試驗次數下的方法差距。遊戲模擬的是 ALFRED 家務任務，實驗也沒有用到實體機器人。

### 表 4：WebShop 成功率提高了多少？

研究者用 500 條測試指令比較只看一個示範的 ReAct、用 1,012 段人工示範訓練的模仿學習模型（IL），以及再用 10,587 條指令做強化學習的模型（IL+RL）。Score 是商品符合需求的平均比例。只有選中的商品滿足所有要求，該次任務才算成功，計入成功率（SR）。

| Method | Score | SR |
| --- | ---: | ---: |
| Act | 62.3 | 30.1 |
| ReAct | 66.6 | 40.0 |
| IL | 59.9 | 29.1 |
| IL+RL | 62.4 | 28.7 |
| Human | 82.1 | 59.6 |

在 WebShop 購物任務上，ReAct 的成功率為 40.0%，比 Act 的 30.1% 高 9.9 個百分點，比 IL 的 29.1% 高 10.9 個百分點，比 IL+RL 的 28.7% 高 11.3 個百分點。摘要用「+10%」概括這項進步，沒有指明比較的是哪一列。作者觀察到，寫下推理有助於從雜亂的商品頁找出符合要求的選項。人類專家會查看更多商品、改寫搜尋詞，成功率仍較高。

這**不能**讀成「ReAct 已達到可上線購物 agent」。研究基準也不能真的完成購買。

### Figure 3：小模型經過微調後，能超過只靠提示詞的大模型嗎？

因為人工標註 thought+action 很貴，作者用類似 STaR 的 bootstrap：拿 3,000 條**答案正確**的 ReAct（及其他 baseline）軌跡，finetune PaLM-8B／62B，讓小模型依問題解碼整段 thought／action／observation。Appendix B.1：batch size 64；ReAct／Act 訓 4,000 steps，Standard／CoT 在 8B 訓 2,000、在 62B 訓 1,000。作者發現 ReAct／Act 較吃 steps 與資料，Standard／CoT 很快退化。

Figure 3 的定性結果：prompting 時 8B／62B 的 ReAct 在四個方法裡最差，因為 in-context 要同時學會推理與行動。finetune 之後 ReAct 變成最好；論文寫 PaLM-8B finetuned ReAct 勝過所有 PaLM-62B prompting，PaLM-62B finetuned ReAct 勝過所有 540B prompting。作者的解釋是：finetune Standard／CoT 比較像在背（可能幻覺的）知識，finetune ReAct／Act 比較像在學怎麼查 Wikipedia。

研讀時不應從圖上推算未經論文寫明的精確 EM。這張圖支持「軌跡格式在小模型上可能比單純放大 prompt 更有用」；它**不是**公開可重跑的訓練曲線，因為 PaLM 權重一般不可取得，且 3,000 條正確軌跡本身由 PaLM-540B 生成。

![ReAct 論文 Figure 3：HotpotQA 上 prompting 與 finetuning 隨模型規模的比較。](/paperReading/24-react-interleaved-reasoning-acting/paper/figure-3-finetune.webp)

*Figure 3，論文 Section 3.3：左為 prompting、右為 finetuning（無 540B finetune 點）。作者用來支持「小模型 finetune ReAct 可超過較大模型的 prompting」。原圖見 [Figure 3](https://arxiv.org/html/2210.03629v3#S3.F3)，SVG 為 [hotpot_finetune.svg](https://arxiv.org/html/2210.03629v3/hotpot_finetune.svg)。取自 arXiv HTML，頁面標示 CC BY 4.0。*

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

論文自己的限制已經相當明確。Conclusion 寫：複雜、大 action space 的任務需要更多 demonstration，很容易超過 in-context 長度；finetune 只是初期結果，更需要高品質人工標註。Ethics Statement 把互動限制在 Wikipedia 與 WebShop 研究環境，避免查隱私或執行危險動作。

另外幾條是讀表時必須留下的邊界：

1. **摘要的 +34% 和 +10% 要對照表 3、4。** ALFWorld 比較的是兩種方法各自的最佳成績，試驗次數不同。WebShop 的差距則取決於選哪個方法當基準。
2. **HotpotQA 純 ReAct 沒贏 CoT。** 若產品任務比較像多跳 QA、工具又很弱，先假設「加上 thought 分數一定比較高」會與 Table 1 衝突。
3. **維基百科介面功能有限。** 沒有權限、版本、citation graph，也沒有現代 retriever。live Wikipedia 還會讓 2023 年的軌跡與今日頁面不一致。
4. **PaLM-540B 不是一般可重現 runtime。** 論文 Reproducibility Statement 已寫 PaLM 當時未公開。公開 repo 是 GPT-3 prompting notebook，README 的 500-example 表（HotpotQA 29.4、FEVER 62.2）與 Table 1 的 ReAct 27.4／60.9 並未對齊，不能互相替代。
5. **Table 5 的 GPT-3 比較要用 subset 口徑。** Appendix A.1 在 500 題 HotpotQA 與 134 個 ALFWorld 上報告 GPT-3（text-davinci-002）30.8／78.4，對應欄的 PaLM-540B 是 29.4／70.9。表題寫 ReAct prompting，但 29.4 與 Table 1 的 CoT 相同、與純 ReAct 27.4 不同。此處宜將其視為「GPT-3 也可跑 ReAct 格式」的定性證據，而不應視為 Table 1 的第三套官方基準數字。

Appendix A.3 的人工改 thought 很有啟發：改 Act 17 與 Act 23 兩處 thought，就能讓失敗的 ALFWorld 軌跡成功。這是單一例，不是 human-in-the-loop 實驗；它支持「thought 是可編輯的控制面」，不支持「產品只要讓人改兩句就能對齊」。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

什麼時候值得借用 ReAct？當你需要一條**可讀、可記錄、可中途改 thought** 的軌跡，而且環境動作本身可審計：查文件、搜內部知識庫、在模擬器裡走動。這時應把 thought、tool name、arguments、observation、finish 分成欄位，而不是揉成一段散文。

哪些情況下不適合直接照著論文做？

- 工具有寫入副作用、付費、或權限邊界時，不要複製 Wikipedia 三動作。
- 需要 retrieval quality、citation、或 schema validation 時，ReAct 沒有提供這些層。可對照站內的 [RAG-MCP](/paper-reading/04-rag-mcp/)：那篇處理的是候選工具太多，不是 thought 介面。
- 需要把「搜到了卻沒讀證據就回答」單獨測出來時，看 [推理之前就可能失敗](/paper-reading/15-before-reasoning-fails/)。ReAct 的 Table 2 有 search error，但沒有 Read-Gate 那種程序性失敗分類。
- 需要 durable state、verifier 與 rollback 時，看 [Argus](/paper-reading/10-argus-agentic-runtime/)。few-shot ReAct 沒有控制平面。
- 若瓶頸是模型根本沒學過 tool affordance，而不是 prompt 裡缺 thought，看 [MidTool](/paper-reading/23-midtool-agentic-tool-use/)。

> **花花的判斷**
>
> 把 ReAct 當成契約：每一步要能指出這是 thought、環境動作，還是 observation。不要把它當成產品名，也不要假設 LangChain 式的「ReAct Agent」自動繼承了 Table 3 的 71%。

## Artifact 與可重現性 / Artifacts and reproducibility

以下是 **2026-08-27** 逐一檢查各個連結的結果：

- **論文**： [arXiv abs](https://arxiv.org/abs/2210.03629)、[v3 PDF](https://arxiv.org/pdf/2210.03629v3)、[HTML](https://arxiv.org/html/2210.03629v3) 可讀，license 為 CC BY 4.0。OpenReview 頁為 [WE_vluYUL-X](https://openreview.net/forum?id=WE_vluYUL-X)。
- **Project page**：[react-lm.github.io](https://react-lm.github.io/) 可開啟，內容是論文導覽而非可執行服務。
- **程式與 prompt**：[ysymyth/ReAct](https://github.com/ysymyth/ReAct) 可存取，MIT License。可見 `hotpotqa.ipynb`、`FEVER.ipynb`、`alfworld.ipynb`、`WebShop.ipynb`、`wikienv.py`，以及 `prompts/` 下的 `prompts_naive.json`、`fever.json`、ALFWorld JSON。這是 GPT-3 prompting 代碼，不是 PaLM 訓練代碼。
- **模型**：PaLM-540B／8B／62B **不是**一般可下載 checkpoint。論文已聲明主實驗因此難以重現。GPT-3 text-davinci-002 本身也已不是預設公開 API。
- **資料環境**：HotpotQA、FEVER、ALFWorld、WebShop 需各自安裝；程式會即時查詢維基百科，網頁內容可能已和當年不同。

若想先驗證流程，可以從公開的 notebook 取出提示詞，挑幾道 HotpotQA 題目，依序測試搜尋、頁內查找和提交答案。檢查模型寫下計畫時頁面狀態有沒有改變，以及搜尋沒有結果時，模型會不會一直重複同一個動作。這樣可以檢查流程，還不足以重現表 1 的 PaLM-540B 分數。

## 三個重點 / Three things to remember

1. **技術想法**：ReAct 把 $\mathcal{L}$ 裡的 thought 加進 action space；thought 只更新 context，環境動作才換來 observation。
2. **證據**：決策任務上 few-shot ReAct 明顯高於 Act 與當時的 IL／RL baseline；QA 上它比較能減少幻覺，但純 ReAct 的 HotpotQA EM 並沒有贏過 CoT，headline 最佳值來自切換。
3. **邊界**：論文用了 1 至 6 筆人工示範、功能有限的維基百科介面和未公開的 PaLM 權重。實務上可以借用它的紀錄格式，至於工具權限、檢索品質和錯誤復原，則要另外設計和驗證。

## 延伸閱讀

ReAct 處理的是「想」與「做」要不要交錯。接下來可依問題選讀：

- 工具 schema 太多：[RAG-MCP](/paper-reading/04-rag-mcp/)。
- 是否要在 mid-training 先教工具：[MidTool](/paper-reading/23-midtool-agentic-tool-use/)。
- 搜尋後是否真的讀取證據：[推理之前就可能失敗](/paper-reading/15-before-reasoning-fails/)。
- 長期任務的 runtime 與 rollback：[Argus](/paper-reading/10-argus-agentic-runtime/)。

## Primary sources

- [Yao et al., “ReAct: Synergizing Reasoning and Acting in Language Models,” ICLR 2023 / arXiv:2210.03629 v3](https://arxiv.org/abs/2210.03629)
- [arXiv HTML with figure anchors](https://arxiv.org/html/2210.03629v3)
- [OpenReview forum WE_vluYUL-X](https://openreview.net/forum?id=WE_vluYUL-X)
- [Project page](https://react-lm.github.io/)
- [GPT-3 prompting code and prompts (MIT)](https://github.com/ysymyth/ReAct)
