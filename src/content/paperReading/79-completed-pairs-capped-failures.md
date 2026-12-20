---
title: "Completed Pairs Hide Capped Failures 精讀：配對評估的停止規則與未知結果"
description: "ReVerPi 比較完整與精簡兩種上下文。只看兩邊都跑完的 15 題，兩種做法平手。再看中途停止的 12 題，才知道這個統計漏掉了哪些失敗。"
pubDate: 2026-09-29
updatedDate: 2026-09-29
tldr:
  - "27 組實驗中有 15 組跑完兩個分支，兩種方法各答對 12 題。其餘 12 組都碰到請求上限，其中 10 組連第二個分支都沒跑。"
  - "用完 12 次請求仍答不出來，算這次失敗。從沒跑過的分支則要標成未知。"
  - "算進全部 27 題，精簡版最差可能少答對 9 題，最好可能多答對 1 題。這個範圍只適用於這批紀錄。"
  - "兩邊都答對的 11 題中，精簡版合計少用 25% 的 token，但逐題用量比的中位數高出 29%，後續請求也從 35 次增至 55 次。"
audience:
  - "設計 AI 代理評測、研究上下文壓縮或記憶機制的工程師與研究者"
  - "需要同時追蹤答對率、未執行的任務和模型用量的平台團隊"
tags: ["Paper Reading", "Agent Systems", "Evaluation", "Context Compression", "Reliability", "Tool Use"]
image: "/paperReading/79-completed-pairs-capped-failures/title_image.webp"
field: "AI Systems"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-memory-adaptation
  - tool-use-coding-agents
paper:
  title: "Completed Pairs Hide Capped Failures: A ReVerPi Case Study of Selective Context Projection"
  authors:
    - "Guangzhe Zhang"
  year: 2026
  venue: "arXiv 2609.31381 v1 (2026-09-25; preprint, peer-review status not established)"
  links:
    pdf: "https://arxiv.org/pdf/2609.31381v1"
    arxiv: "https://arxiv.org/abs/2609.31381"
    doi: "https://doi.org/10.48550/arXiv.2609.31381"
    code: "https://github.com/timwhitez/ReVer_Pi"
    project: "https://arxiv.org/html/2609.31381v1"
series:
  id: "agent-evaluation-stopping-rules"
  title: "Agent 評估的停止規則與缺失結果"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：假如先跑的方法用完請求額度，系統就跳過另一種方法，最後只統計兩邊都跑完的題目，會漏掉什麼？
- **核心洞見**：第一個分支跑得如何，決定了第二個分支有沒有機會執行。只看完整配對，就會同時漏掉一次已知的失敗和一個未知的結果。
- **關鍵證據**：研究共執行 86 次，發出 641 次請求。27 組可比較的實驗中，只有 15 組跑完兩邊，兩種方法各答對 12 題。把中途停止的也算進來，精簡版可能少答對 9 題，也可能多答對 1 題（第 5.2 節、表 3）。
- **主要限制**：研究只分析一套 ReVerPi/Pi 設定下的原始碼閱讀任務。其他評測多常遇到這種偏差、精簡上下文通常有沒有幫助，都還不知道。

ReVerPi 會保留工具輸出的全文，但每次送出請求時，可以把較早的輸出換成摘要片段和一個能找回原文的識別碼。模型每次要讀的字變少了，卻可能得多花幾輪搜尋資料。要比較兩種做法，得先弄清楚哪些題目有機會跑完，再分開看答對率和用量。

本文讀 arXiv v1（2026-09-25），目前是 preprint；來源頁未建立同儕審查狀態。全名是 [Completed Pairs Hide Capped Failures: A ReVerPi Case Study of Selective Context Projection](https://arxiv.org/abs/2609.31381)。

> **花花的工程提醒**
>
> 假如第一種方法跑不完，第二種就沒機會試，光看「兩邊都有結果」的表格，再怎麼分析也看不出哪些題目被跳過。每個分支有沒有啟動、為什麼停止、結果是否已知，都該記下來。

## 上下文變短，完成一題會更省嗎？

精簡上下文（context projection）時，系統只留下舊工具輸出的開頭、結尾和識別碼。模型若需要中間的內容，可以搜尋全文，或指定要讀回哪一段。每次請求雖然少傳了重複的文字，來回查找卻可能讓模型在回答前就用完額度。

所以要分開問三件事。模型在額度內答對了嗎？從分支開始到結束，總共發了幾次請求？假設只部署其中一種做法，把分支前共用的內容也算進去，整題用了多少 token？只統計兩邊都完成的題目，會漏掉所有半途耗盡額度的開銷。

## 實驗怎麼跑？從同一段歷史分出兩條路

ReVerPi 只改動送給模型的內容，原始紀錄仍完整保留。工具輸出至少要有 10 KiB，且已經隨兩次完成的請求全文送出，才有資格縮短。最新一筆結果、錯誤訊息、從封存資料讀回的內容和重新驗證的結果都保留原樣。系統預設擷取頭尾合計 1,024 位元組，並依內容為原文建立識別碼。模型可用 `search_evidence` 搜尋字串，或用 `recover_evidence` 指定識別碼和讀取範圍。兩種操作合計最多可成功三次。實驗只測試閱讀與封存資料存取功能（第 3.1 節、表 1、圖 1）。

起初，系統都把工具輸出全文送給模型。第一次可以縮短內容時，控制器會在送出請求前暫停，存下共同的歷史紀錄，再從這裡分成完整版（F）和精簡版（P）。兩邊的第一個請求只有工具結果的呈現方式不同，工具清單、模型設定和其他欄位都一樣。之後各自呼叫什麼工具、答什麼、花幾次請求，都可以不同。每個分支最多再發 12 次請求。只要交出最終答案，即使答錯，系統也會記為 `completed`。用完額度還沒交卷才算未完成（第 3.2–3.3、4.1 節）。

76 次配對或擷取作業中，44 次在符合條件前就結束，5 次在擷取時停止，只有 27 次成功記下分支起點。另有 10 次只跑一個分支的整合測試，其中 6 次到達分支起點。整場實驗的 86 次執行並沒有產生 86 組配對。模型完成的 641 次請求也不能當成 641 個獨立樣本（圖 2、表 12）。

![Figure 2：86 次 submissions 的 run flow](/paperReading/79-completed-pairs-capped-failures/figures/figure-2-run-flow.png)

*Figure 2（論文 run-flow 圖）：86 次 submitted runs 分成 76 次 paired/capture 與 10 次 single-arm integration；paired/capture 中只有 27 次到達 boundary，並再分為 15 組完成配對與 12 組停止。重點是完整配對 filter 丟掉了哪些 boundary，而不是各類比例可推廣到其他 campaign（Section 5.1）。原始 Figure 2 取自 [Zhang, “Completed Pairs Hide Capped Failures,” arXiv v1](https://arxiv.org/html/2609.31381v1)，圖檔位於 [arXiv source archive](https://export.arxiv.org/e-print/2609.31381v1) 的 `figures/run_flow.pdf`；依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用。*

### 哪些題目會留在表裡？

即使預先替每題排好兩個分支，只要執行程式在第一個分支沒跑完時直接跳出迴圈（`break`），第二個分支就完全沒有機會執行。這些題目沒有任何第二次作答紀錄，事後也無從靠加權還原（第 3.3 節、公式 2、附錄 A.3）。

27 組中有 15 組完成配對。其餘 12 組中，有 10 組在第一個分支用完額度後就停了，另 2 組是 F 先完成，P 才用完額度。每組來源先按雜湊值決定哪一版先跑，接著輪流換手。F 先跑時有 3/15 用完額度，P 先跑時有 7/12。兩批題目和來源都不同，順序也沒有獨立隨機分派，無法把差距歸因於先後順序（第 3.3 節、表 2、附錄 B 表 8）。

兩邊都完成的 15 題裡，11 題都答對，2 題都答錯，各有 1 題只有一邊答對。兩邊看起來都是 12/15。可是被排除的 12 題，每題至少有一邊已經確定失敗，其中 10 題另一邊的結果仍然未知。

## 為什麼只看完整配對，事後再加權也沒用？

第一個分支用完額度時，第二個分支執行的機率是零。若要用觀察機率的倒數加權，分母就會是零。用第一個分支的結果做迴歸，也沒有這種情況下第二個分支的資料可供估計。統計上，這違反了正值性假設（positivity，見附錄 A.3）。

### 用完額度和根本沒跑，該怎麼計分？

每個分支有 `K_i = 12` 次請求。只要在額度內沒有答對，這次就記為 0。用完 12 次還沒答案，也許多給幾次就能解出來，但在這次限制下已經失敗。若分支從未執行，結果就只能記為未知（第 4.1 節、公式 4）。

27 題裡，F 答對 14 題、失敗 6 題、沒跑 7 題。P 答對 12 題、失敗 12 題、沒跑 3 題（第 5.2 節、表 3）。逐題以 `Y_P - Y_F` 計算差距。光看已知答對的題數，P 減 F 是 `12 - 14 = -2` 題。假設 P 沒跑的 3 題全錯，F 沒跑的 7 題全對，差距就再拉大 7 題，答對率差為 `-9/27`。反過來，P 的 3 題全對，F 的 7 題全錯，P 就多答對 1 題，差距為 `+1/27`。換算成百分點，範圍是 -33.3 到 +3.7。

這就是「部分識別」。把未知結果的所有可能組合都考慮進去，最差和最好的情況分別是 P 少答對 9 題和多答對 1 題。這個範圍包含平手，也包含相當大的落差。它只描述眼前 27 題的可能結果，沒有估計抽樣誤差，不能當成母體的信賴區間或用來判定哪種方法普遍較好（附錄 A.1、表 3、表 6）。

![Figure 3：joint-success stratum 的 per-pair logical token ratio](/paperReading/79-completed-pairs-capped-failures/figures/figure-3-pair-ratios.png)

*Figure 3（論文 pair-ratios 圖）：每一點是 11 組 F 與 P 都答對的配對之 `projected/full` logical-token ratio，虛線、點線和長短虛線分別標出 ratio of sums 0.750、geometric mean 0.883 與 median 1.292（Section 5.4）。圖上的 1 代表兩邊相同；高於 1 表示 P 使用較多 tokens。空心標記與星號指出 fitting cases。這張圖不能替整個 27-run frame 說明成功率。原始 Figure 3 取自 [Zhang, “Completed Pairs Hide Capped Failures,” arXiv v1](https://arxiv.org/html/2609.31381v1)，圖檔位於 [arXiv source archive](https://export.arxiv.org/e-print/2609.31381v1) 的 `figures/pair_ratios.pdf`；依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用。*

## 挑門檻用過的題目，會怎麼影響成績？

作者用四組完整配對比較 36 條規則，最後選定一個門檻。歷史紀錄達 93,641 位元組就用 P，否則用 F。接著作者固定這條規則，在兩邊結果都已知的 17 題上評估。這 17 題包含剛才用來選門檻的 4 題（第 3.4、5.3 節）。

17 題全部用 F，失敗 3 次，共用 1,823,900 個邏輯 token。按門檻選擇也失敗 3 次，用掉 1,840,140 個，多了 16,240 個，約 0.9%。兩者能打平，關鍵就在選門檻的 4 題。這 4 題按門檻選全都答對，還少用 26.3% 的 token。只用 F 則答錯了 `packaging-compatibility`，這一題 P 答對了。

拿掉這 4 題，只看剩下 13 題，F 失敗 2 次，用了 1,419,197 個 token。按門檻選則失敗 3 次，用了 1,541,879 個，多了 122,682 個，約 8.6%。多失敗的那題是 `pathspec-util`，規則選了 P，結果用完額度。這 13 題雖然沒用來選門檻，仍來自同一場邊做邊調整的實驗，不能視為事先保留的獨立測試集（表 4、附錄 C 表 11）。

作者還看完 17 題的失敗紀錄與用量，回頭算出一個最有利的門檻，剛好等於另一道選門檻用的題目的歷史長度。這只能說明同一類規則在已知資料上能做到什麼程度。現在把門檻調高來避開 `pathspec-util`，等於又拿已知結果調了一次參數。

## 總用量少了 25%，怎麼多數題目反而更貴？

作者把 F 和 P 在 12 次請求內都答對的配對記為 `J`，共 11 組。即使不知道沒跑的分支會答什麼，這個數字也不會變。因為中途停止的 12 組都已經有一邊失敗，不可能兩邊都答對。這讓我們能完整比較這 11 組的用量，但無法預測重跑時哪些題目還會同時答對（第 4.2 節、附錄 A.1）。

這 11 題合計，F 用了 1,267,036 個邏輯 token，P 用了 949,774 個。兩者相除是 0.750，也就是 P 少用 25%。但逐題算 P 和 F 的用量比，幾何平均是 0.883，中位數是 1.292，11 題裡有 7 題是 P 用得更多。為什麼？加總再相除，原本耗用量大的題目影響就大。逐題算比例再取幾何平均，看的是相對變化。把比例排序取中位數，看的則是排在正中間那題（公式 11、第 5.4 節、圖 3）。

影響最大的是 `more-itertools-recipes`。F 需要再發 9 次請求，P 只要 1 次，這題省下的 token 最多。單單拿掉這一題，總用量比就從 0.750 變成 1.077，從省下 25% 變成多用 7.7%。作者也對 11 題中有 7 題用量增加做了雙尾符號檢定（`p=0.55`）。由於部分題目共用來源，實驗又隨過程調整，這個數字僅供參考（附錄 C）。

P 有 8 題多發了請求，2 題少發，1 題相同。合計從 35 次增至 55 次，多了 57%。每次送出的文字少了，完成任務仍可能花更多時間和錢。在這 11 題中，P 未命中快取的輸入多了 89,684 個 token，命中快取的輸入少了 407,680 個，輸出多了 734 個。命中快取的部分已含在輸入總數裡，計算時別重複加。改寫請求開頭可能影響快取，但兩邊後續的操作也有差異，無法單獨量出快取的影響。

作者沒有公開費率和帳單。我們可以替三類 token 代入不同單價試算，卻沒辦法說實際省了多少錢。整場實驗的 641 次請求、8,202,832 個 token 也包含這 11 題以外的用量，不能混在一起比較（第 4.3、5.1、5.4 節）。

## 用一個具體例子看，為什麼查得到原文，卻沒答完？

以 `pathspec-util` 為例，歷史紀錄有 94,493 位元組，超過 93,641 的門檻，規則因此選了 P。F 從分支起點再發 3 次請求就答對，用了 84,202 個 token。P 第一次指定範圍讀取時拿到了原文，第二次請求也搜到文字。接下來兩次指定範圍讀取卻都因共用額度耗盡而遭拒。模型繼續查看原始碼片段，直到用完 12 次請求都沒交出答案。

分支後 P 用了 237,629 個 token。加上共同歷史的 39,539 個，F 整題用了 123,741 個，P 則用了 277,168 個。P 每次請求平均約用 1.98 萬個，比 F 的 2.81 萬個少了約 29%。但 P 發了 4 倍的請求，分支後的總用量反而是 F 的 2.82 倍。

![Figure 4：pathspec-util 在 quota refusal 後繼續到 request cap](/paperReading/79-completed-pairs-capped-failures/figures/figure-4-pathspec-cost.png)

*Figure 4（論文 pathspec-util cost trace）：兩條線共用同一 capture prefix。Full 在第三個 suffix request 完成正確答案；projected 在前幾次請求成功 exact-read/search，接著遇到兩次 quota refusal，仍持續消耗至 `K = 12`，且沒有 final answer。此圖支持「本次 projected trace 能讀到 archive 文字，但仍在 cap 內失敗」；它不證明更多 quota 下必然答錯，也不證明取回的片段本身不足（Section 5.5）。原始 Figure 4 取自 [Zhang, “Completed Pairs Hide Capped Failures,” arXiv v1](https://arxiv.org/html/2609.31381v1)，圖檔位於 [arXiv source archive](https://export.arxiv.org/e-print/2609.31381v1) 的 `figures/pathspec_cost.pdf`；依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 重用。*

工具明明拒絕了請求，模型怎麼還在試？讀取工具回傳的物件裡有 `isError: true`，但當時的 Pi 只有在 `execute` 拋出例外時才把呼叫標成失敗。這段簡短的工具回覆完整保留了拒絕訊息，模型看到的狀態卻是 `isError=false`。執行環境也就沒有相應的錯誤訊號能強制停止或改換策略。作者說實驗結束後已在 PR 15 修正。這份紀錄仍無法說明多給幾次讀取機會會怎樣，也不能證明搜尋回傳的內容不足（第 5.5 節、附錄 D、圖 4）。

全文還在、工具讀得到、模型能答對，是三件不同的事。一次讀取成功，下一次可能就沒額度了。反過來，如果搜尋片段已經包含答案，硬要再讀一次原文反而浪費額度。所以即使讀取失敗，也該留下這次請求和停止位置。

## 證據地圖：這組記錄支持什麼、作者主張什麼、還有哪些未知

| 層次 | 閱讀時應保留的區分 |
| --- | --- |
| 實驗紀錄 | 停止規則、27 組配對的執行情形與答對題數差距、挑選門檻時用過的題目，以及兩邊都答對的 11 題各用了多少 token。 |
| 作者建議 | 保留每個分支起點的紀錄，分別執行兩個分支並報告結果，以免只看完整配對而漏掉失敗。 |
| 證據不足 | 其他評測多常出現偏差、兩種方法一般而言誰較好，以及實際省下多少錢。 |
| Bloss0m 工程判斷 | 記下分支分配、停止原因和結果狀態，讓人查得出每項統計用了哪些紀錄。 |

| 觀測範圍 | 可以說 | 不能偷換成 |
| --- | --- | --- |
| 15 組完整配對 | 兩邊各答對 12 題。 | 全部任務的成功率相同。 |
| 27 組到達分支起點的任務 | 區分失敗和未知後，P 相對 F 的答對題數差距介於 -9 和 +1 題之間。 | 推論哪種方法普遍較好，或估算缺失機率。 |
| 17 組兩邊結果已知 | 按門檻選擇和固定用 F 都失敗 3 次，前者多用 0.9% 的邏輯 token。 | 在新題目上打平，因為這 17 題包含選門檻用的題目。 |
| 13 組沒用來選門檻的題目 | 按門檻選擇比固定用 F 多失敗 1 次，多用 8.6% 的邏輯 token。 | 獨立測試的結果，因為這些題目仍來自同一場實驗。 |
| 11 組兩邊都答對 | P 合計少用 25% 的邏輯 token，逐題用量比的中位數高 29%，請求多 57%。 | 全體成功率、完成一題的平均費用或部署後的預期開銷。 |

這篇論文最有用的地方，是讓人看見一行跳出迴圈的程式碼，怎麼改變最後能回答的問題。第一個分支一旦用完額度，我們就永遠看不到第二個分支在這些題目上的表現。保留成功、額度內失敗和未知三種狀態，才能算出與現有紀錄相符的最好和最壞情況（第 3.3–4.2 節、附錄 A）。

這 27 題沒有隨機抽樣，10 次首個分支用完額度的紀錄也只能代表這次實驗。研究者按套件來源逐步出題，在各組內依雜湊值決定起始順序，再輪流換手。每個分支只跑一次，結果可能受隨機性影響。模型名稱和用量由供應商回報，無法核實後端權重。讀取原始碼的工具雖有允許清單，也不代表整套 Pi 都在安全沙箱內。主要評分方式沿用第一個可解析的 JSON。改用更嚴格的完整物件評分後，兩邊各多失敗一次，兩種選擇策略的相對表現不變（第 6 節、附錄 C）。

附錄另列單一分支的整合測試、重複任務的歷史長度變化、門檻敏感度、零事件校準、來源清單與檔案完整性檢查。校準公式假設樣本數固定，且每次試驗都是獨立的伯努利試驗。這次實驗邊做邊調整，又篩選完整配對，不能直接套公式估計母體風險。檔案摘要可用來核對內容是否一致，無法證實事件先後、供應商後端或實際帳單（附錄 A、B、C、E、F）。

## Bloss0m 工程判斷：把停止規則也寫進實驗設計

我會替每個分支各留一筆紀錄，寫明分配編號、是否啟動、各項額度、停止原因和完成狀態。即使配對沒跑完，也要能在結果表裡找到它。以下是我從這個案例整理出的做法。

- **排程和結果分開記。** 在權限、資料完整性和環境安全允許時，替兩個分支各自預留額度、分別執行。遇到額度用盡、環境失效或權限撤銷，記下哪個分支沒跑和原因，計算時仍保留在分母裡。
- **先數有多少題能跑。** 分開統計符合介入條件、有機會發出請求、完成、答對、嘗試失敗及結果未知的次數。另列出在符合條件前就結束的任務。
- **先決定想知道什麼。** 關心能不能在額度內跑完、最後有沒有答對，或只想知道成功一次要花多少 token？問題決定了要算哪些題目，以及該看總額還是中位數。
- **記下選門檻的過程。** 列出用過哪些題目、怎麼挑門檻、其他題目是否真的事先保留，讓讀者知道哪些成績來自開發時已看過的資料。
- **說清楚是哪一種額度用完。** 控制器上限、封存資料讀取次數、供應商請求上限和任務期限都要分開記。工具回報錯誤時，同時提供模型看得懂的訊息和程式能判讀的狀態。

作者也建議，第一個分支單純用完額度時，仍應讓另一個分支獨立執行。若權限撤銷、資料損壞或環境不安全，可以停止，但要留下結果未知的紀錄。至於上面提到的分配編號、分表統計和門檻選擇紀錄，則是我的實作建議（第 6 節）。

### 什麼情況下不應直接採用這篇的判斷

這 11 題的總用量很受單一題目影響，又缺少費率和帳單，無法預測產品上線後能省多少錢。答對題數差距 -9 到 +1 也只適用於這 27 題。若系統因安全、權限或資料損壞而停止，請保留未知狀態並交代原因。要重現原實驗，還得有相同的歷史紀錄、請求上限、任務流程，以及供應商當時的非公開紀錄。

## Artifact 與可重現性

截至 2026-09-29，作者的 [ReVer_Pi GitHub repository](https://github.com/timwhitez/ReVer_Pi) 公開 MIT 授權程式碼、測試、指定相依套件版本的檔案、模擬設定 與 `scripts/offline-smoke.sh`。README 說明這條 smoke path 用 protocol-only mock，從 loopback gateway 經 session、Pi extension 到 ledger，無需 API credentials 或外部 provider calls；它適合確認 repository wiring，不能重現論文的模型表現或 86-run campaign。真實 provider path 是另一個需明確配置且涉及付費 API 的步驟。

另外，[arXiv v1 source archive](https://export.arxiv.org/e-print/2609.31381v1) 附有 `anc/` 目錄裡的分析資料、程式、任務與觀察範例和資料摘要，可支援重算已發表表格與圖；`figures/` 也包含五張原始圖。它沒有提供完整的服務請求與回覆、私人設定、工作階段與用量資料庫或帳單。因此可以重算表格，卻無法逐次重播當時的模型服務。本文引用作者報告的數字，沒有另行呼叫模型重跑實驗（Section 1、Appendix E；repository README、Getting Started）。

## 延伸閱讀

- [SWE-Bench ProMax：Agent benchmark 的 trajectory 與成本讀法](/paper-reading/22-swe-bench-promax/)：接著看 evaluation frame 與 agent outcome 的設定如何影響數字。
- [Agent 工具呼叫成功卻工作流程失敗](/paper-reading/49-tool-calls-workflows-fail/)：把 unknown outcome 從 benchmark runner 延伸到外部副作用與 runtime contract。
- [SilentProbe：Agent 工具 API 的靜默失敗](/paper-reading/54-silentprobe-silent-api-failures/)：檢查 tool response 本身是否可靠；本篇則聚焦 response 以外的排程與未觀察分支。

## 三個重點

1. 第一個分支跑不完就跳過第二個，只統計完整配對會漏掉失敗，也會漏掉那些根本沒機會試的題目。
2. 看跑完的 15 題，兩種方法各答對 12 題。看全部 27 題，精簡版可能少答對 9 題，也可能多答對 1 題。
3. 兩邊都答對的 11 題裡，精簡版雖然合計少用 25% 的 token，卻有 7 題用量增加，請求總數也更多。

## Primary sources

- Guangzhe Zhang, [“Completed Pairs Hide Capped Failures: A ReVerPi Case Study of Selective Context Projection,” arXiv:2609.31381v1](https://arxiv.org/html/2609.31381v1), 2026-09-25. 本文的主要 anchors：Sections 3.1–3.4、4.1–4.3、5.1–5.6、6；Figures 2–4；Tables 1–6、8–12；Equations 2、4–5、8–11；Appendices A–F。
- [arXiv v1 PDF](https://arxiv.org/pdf/2609.31381v1) and [source archive](https://export.arxiv.org/e-print/2609.31381v1), licensed on the source page under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [ReVer_Pi repository](https://github.com/timwhitez/ReVer_Pi) and its [MIT license](https://github.com/timwhitez/ReVer_Pi/blob/main/LICENSE).
