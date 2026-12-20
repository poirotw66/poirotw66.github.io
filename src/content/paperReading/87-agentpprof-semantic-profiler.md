---
title: "AgentPProf 精讀：從多次執行紀錄找出 Agent 把時間和 token 花在哪裡"
description: "三次 Git 部署都失敗了。排查身分驗證問題只占 21% 的操作，卻用掉 46% 的 token。AgentPProf 怎麼把不同執行紀錄中的同類工作放在一起比較？"
pubDate: 2026-10-05
updatedDate: 2026-10-05
tldr:
  - "傳統 trace 擅長回答單次執行發生什麼事；AgentPProf 想回答跨許多執行後，哪類任務最耗資源、失敗集中在哪個工作階段。"
  - "AgentPProf 把提示、模型呼叫、工具操作、檔案存取、程序與網路事件記成相同格式，再按工作內容分組，產生 pprof 能讀取的效能分析檔。"
  - "作者在 405 條 CodeTraceBench 軌跡上測得 B³ F1 為 0.764。用分組結果輔助原有診斷後，三項故障定位測試的 MAP 分別提高 0.031、0.107、0.117。"
  - "火焰圖能告訴你從哪裡查起。要判斷失敗原因，還得回頭看原始紀錄，檢查模型有沒有分錯組。交給模型標註前，也要注意紀錄可能含有機密資料。"
audience:
  - "建置 coding agent、工具型 Agent 或長期工作流程的工程師"
  - "需要分析 Agent token、延遲、失敗型態與跨 session 工作分布的研究者與平台團隊"
tags: ["Paper Reading", "AI Agent", "Agent Systems", "Observability", "Evaluation", "Research"]
image: "/paperReading/87-agentpprof-semantic-profiler/title_image.webp"
field: "AI Systems"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
paper:
  title: "AgentPProf: Semantic Profiler for Long Horizon AI Agents"
  authors:
    - "Yusheng Zheng"
    - "Chaokun Chang"
    - "Yu Mao"
    - "Tianyuan Wu"
    - "Yuxi Huang"
    - "Tao Ma"
    - "Wenan Mao"
    - "Shuyi Cheng"
    - "Andi Quinn"
    - "Wei Wang"
  year: 2026
  venue: "arXiv:2609.20301 v1（2026-09-14；預印本；同儕審查狀態未建立）"
  links:
    pdf: "https://arxiv.org/pdf/2609.20301v1"
    arxiv: "https://arxiv.org/abs/2609.20301"
    code: "https://github.com/eunomia-bpf/agentsight"
series:
  id: "agent-observability-profiling"
  title: "Agent 可觀測性與剖析"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：Agent 團隊能從單次 trace 找某個請求何時失敗，卻不容易把幾週、幾百次執行依共同任務或工作階段聚合，回答「哪一種工作耗最多 token」「失敗是否都卡在相同步驟」。傳統 profiler 有可折疊的函式呼叫堆疊；Agent 的任務意圖則藏在不同措辭裡，且沒有執行時堆疊可直接歸因。
- **核心洞見**：先把每個動作記成一筆操作紀錄（operation），再根據工作內容標出任務和子任務。這樣就能把不同執行紀錄裡做同一件事的步驟放在一起；同一套標註可以改用 token、時間或操作次數呈現。
- **關鍵證據**：在 405 條 CodeTraceBench 軌跡、2,948 個人工階段標註上，作者報告 B³ F1 為 0.764（統計 recurrence 基線 0.663、raw action 0.541）。三項故障定位測試將 profiler 與 benchmark 自帶診斷結合，MAP 比只用診斷分別增加 0.031、0.107、0.117。
- **主要限制**：這是作者在特定公開資料與實際軌跡上的評估，不是本站獨立重跑，也不是對生產因果根因的保證。任務區間必須被假設為連續、可遞迴切分；火焰圖寬度表示被選定的可加資源，不代表某個活動造成失敗。

本文依據 2026 年 9 月 14 日提交的 arXiv v1 預印本。論文的故事從三次相同 Git 部署任務失敗開始：489 次操作、約 460 萬 token 分散在不同 prompt 和 shell 指令，逐份重讀耗時，既看不出共同問題，也無法區分工作量與模型成本。作者把「診斷單次 trace」改成「跨多次執行剖析任務意圖」，用語意區間替代函式名稱，再將它輸出成既有 pprof 格式。三次失敗中，診斷身分驗證的工作只佔 21% 的操作，卻佔 46% token；這是值得檢驗的觀察，不是通用的 Agent 故障定律。

> **花花的工程提醒**
>
> 看到火焰圖裡有一塊特別寬，先看寬度代表時間、操作次數，還是 token 用量。再點進去看看，模型有沒有把原本無關的動作歸到同一組。

## 既有方法的限制：為什麼逐次 trace 不夠

單次 trace、span tree 或時間線能告訴工程師某個 session 的模型呼叫、工具結果與時間順序。當問題是「這次部署為什麼失敗」，這些細節很重要；但若要知道跨一百次 code review 中，多少輸入 token 花在重試或讀檔，就必須先把相同工作合併。傳統 CPU profiler 之所以能折疊，是因為每筆樣本都附著在穩定的函式呼叫堆疊；Agent 的使用者意圖是自然語言，同一任務可能分別寫成「修登入 bug」「token auth keeps failing」或 shell 驗證，難以用原始文字當共同鍵。

作者區分兩個層級。高層是 Agent 的意圖活動：prompt、LLM 呼叫與工具調用；低層是工具觸發的 process、檔案讀寫與網路請求。一個工具呼叫可能產生多個低層副作用，若僅按 API request 分類，責任標籤便無法自然傳到後續作業；若逐條讀完整紀錄，又會回到不可擴展的人工檢查。AgentPProf 的主要設計問題是如何將這兩層接在一起，並保留可追溯到來源 operation 的證據（論文 Sections 1–2）。

## 核心直覺：把同一類工作歸在一起

一般函式 profiler 將呼叫路徑視為責任階層，例如 `main → parse → tokenize`。AgentPProf 沒有真正的 runtime stack 可以讀，因此用一組在查詢時選定的欄位構成 operation stack。作者將 operation 定義為帶字串欄位、可加度量的記錄；prompt、模型呼叫、工具、GUI 動作、檔案讀取與 process event 都可用同一種結構表示。欄位可包含 project、agent、session、task tag、kind、model、path、domain 或 status；度量則是 token 數、duration、event count 等可加數值（Section 3.1）。

假設有 operation $o$，選定的欄位序列是 $[f_1,\dots,f_k]$，投影後的路徑是 $\langle o.f_1,\dots,o.f_k\rangle$。兩筆操作紀錄若路徑相同，就依所選度量加總。工程師可用同一批操作紀錄，改按 task、phase、session 或 action 分組，不必重跑原始事件擷取。這和按同一個 label 聚合很像，但語意標籤必須先能跨不同 session 保持穩定；這就是遞迴 operation segmentation 要補上的部分。

![原論文 Figure 2：本機歷史與公開資料集先解析成統一 operation，語意切分後可在查詢時投影至不同堆疊並折疊為 profile。](/paperReading/87-agentpprof-semantic-profiler/figure-2-data-flow.svg)

*原論文 Figure 2，依 arXiv v1 所列 CC BY 4.0 授權重用。切分每條軌跡一次，投影和折疊可在查詢時重做；圖示的是資料流，不是已證明的 profiling 正確率。來源：[arXiv v1, Figure 2, Section 3](https://arxiv.org/html/2609.20301v1#S3.F2)。*

## 用 Git 部署失敗走一遍方法

論文的動機案例是三個 coding-agent session 各自嘗試部署 Git 服務，目標是提供密碼驗證的 endpoint，結果都沒交付成功。三段紀錄合計 489 次操作、約 4.6M token。逐條檢視能看到指令做了什麼，但不同次執行對相同意圖的描述各異，難以直接疊在一起。

1. **輸入**：Codex／Claude Code 本機 JSONL 對話，以及 AgentSight 捕捉的 process、file 等低層事件。所有來源解析成 operation；有明確工具或 event ID 時沿用，缺少時依程序生命週期重疊等規則建立關聯，模糊關係不強行指定父項（Section 3.1）。
2. **找出工作切換的地方**。切分器讀提示、指令和輸出摘要，只在工作內容改變時做記號。例如「建置部署系統」底下可能有一段在「診斷身分驗證」。從這個記號到下一個記號之間的操作，都算在同一項工作裡。
3. **建立路徑**。這段操作會得到 `build deployment system > diagnose authentication` 這樣的路徑。三次執行中相同的路徑可以合併，展開後仍能看到原本的模型呼叫和工具操作。
4. **切換統計方式**。排查身分驗證占了 21% 的操作次數、46% 的 token 和 37% 的時間。三張圖的分組都一樣，只有寬度的算法不同（Sections 2、5.1、Figure 1）。
5. **形成可測試的假說**：展開該路徑後，三個 Agent 都在嘗試 SSH 替代傳輸方式，卻沒有確立目標服務的認證端點。profile 暗示可提早驗證憑證或限制重試深度；這是作者從紀錄得出的修復方向，不是火焰圖本身證明了因果關係。

## Figure 1：同一堆疊可回答不同問題

![原論文 Figure 1：四種標準 pprof 視圖。第一張是 Go CPU profile；其餘以同一個 Agent 語意階層呈現 operation 數、token 數及認證子任務。](/paperReading/87-agentpprof-semantic-profiler/figure-1-pprof-views.webp)

*原論文 Figure 1，依 CC BY 4.0 重用。b、c 對相同 Agent 階層更換 operation count 與 token 權重；可以看到「呼叫很多」和「token 花很多」不是同一種熱點。d 將認證任務展開到帳號、傳輸、憑證與重測步驟。來源：[arXiv v1, Figure 1, Section 2](https://arxiv.org/html/2609.20301v1#S1.F1)。*

這個例子顯示標籤設計和度量選擇會影響決策。按操作次數看，廉價但大量的 command 可能壓過少數昂貴的 LLM 回合；按 tokens 看則反過來。兩者都不是唯一正確答案：網路或檔案副作用的風險可能需要另一種 view。pprof 的標準格式提供互動式展開與不同度量切換，但底層 profile 仍只是聚合後的記錄，不能代替原始 trace 或安全審查。

## 遞迴切分如何產生穩定名稱

作者的結構假設是：一個任務在軌跡中佔一段連續範圍，且可遞迴拆成連續子任務。用序列 $T=(t_1,\ldots,t_n)$ 表示依序執行的步驟，切分結果 $S$ 是一組巢狀區間：任意兩個區間要麼互不重疊，要麼其中一個完整包含另一個；根區間涵蓋整個 session，所有步驟都被覆蓋。每次 $\operatorname{Segment}(I)$ 在任務切換處切出連續子區間，為區間命名，再遞迴處理；若沒有新轉折便停止（Section 3.2）。

Codex 替整段工作命名。它讀得到提示、指令和輸出摘要，看不到標準答案或分數。工作切換時才需要標記位置，標記可以反覆修訂。論文主要用 Codex GPT-5.6-sol-high 做這一步，因此要算進模型費用，也要確認哪些摘要可以送出。工具最後會檢查區間是否正確巢狀排列、是否涵蓋每一步，再輸出標準 pprof protobuf。後續只要選用相同欄位和指標，就能重建相同的圖（Sections 3.2、4）。

這種表示並不宣稱「語言模型知道真實意圖」。它用軌跡內容產生可讀的 operation 名稱，再以人類標註相似度和下游定位任務檢查是否實用。未被切出的語意轉折會把不同責任併在一起；過度切分則會把相同工作拆散。作者的主要 B³ 結果偏向較純但較細的群組：precision 0.793，高於 recall 0.736，且區間邊界 F1 只有 0.480；這比單看 0.764 B³ F1 更能提醒我們邊界並不精確（Table 1；Section 5.3）。

## 評測如何讀：標註準確度不是唯一問題

論文以三種資料檢查不同主張：真實 coding／web agent 軌跡用來觀察資源歸因；有人工或公開標籤的資料集用來評估語意切分；三個故障定位基準用來看 profile 是否補上原診斷的排序訊號。作者稱八個公開 benchmark 與三組真實軌跡；評測標籤和故障答案在模型輸出固定前不公開給方法。資料來源包括 CodeTraceBench、OSWorld-Human、AgentBoard、AgentProcessBench、HINTBench、TraceElephant 等（Section 5）。這些資料範圍廣，但各子實驗的問法與長度不同，不能把一個總分當成單一能力。

### 觀察失敗時，必須對照成功組

440 條 web-agent 軌跡涵蓋 125 個任務：202 次成功、238 次失敗。作者將同一任務的成功和失敗紀錄配對，共 338 組配對，分別建立 profile 後做「失敗減成功」的差分視圖。失敗組有 44.6% 的步驟落在 `recover interaction`（重試、重搜、重新導覽），成功組則為 12.0%。這些失敗行為再被拆成驗證問題、重複搜尋、錯誤導覽和資料重試（Section 5.2；Figure 3）。

![原論文 Figure 3：web-agent 成功與失敗的差分火焰圖；壞側恢復動作增加，成功側則有較多完成報告與傳送結果的步驟。](/paperReading/87-agentpprof-semantic-profiler/figure-3-differential-flamegraphs.png)

*原論文 Figure 3，依 CC BY 4.0 重用。圖以失敗減成功對照，粉色表示失敗側增加、綠色表示成功側增加；寬度合計兩邊貢獻，內框另示淨差。作者並在 435 條軌跡上將差分 profile 與專家 looping 標籤比對，AP 為 .634，隨機基線 .398、差值區間 [.181, .293]；固定鏈式重複／錯誤控制則達 .656，顯示偵測 looping 本身未必需要遞迴分群，但後者提供可展開的責任路徑。來源：[arXiv v1, Figure 3, Section 5.2](https://arxiv.org/html/2609.20301v1#S5.F3)。*

作者將這看作「失敗 Agent 卡在重試迴圈」的證據。它仍不是對所有 web agent 的失敗原因比例估計：資料來自特定 benchmark、配對程序與專家標籤，而且 fixed-chain baseline 的 AP 略高。遞迴語意階層的增益在可解釋性與來源導覽，而非單一分類分數必然勝出。

### Profile 是診斷的補充，不是替代品

在 AgentProcessBench、TraceElephant 和 HINTBench 公開的測試資料中，論文提到的 629 條軌跡有 536 條用於分析。計算 MAP 時，三個基準分別納入 614、400、220 筆有故障標註的查詢。另有 522 條軌跡沒有標出出錯的操作，只列入資料統計。作者比較三種排序方式。Direct-only 只看基準原有的診斷分數，第二種只看 AgentPProf，第三種則在原始分數相同時才用 AgentPProf 的分組分數決定先後。第三種方法（Direct+AgentPProf）的 MAP 比 Direct-only 分別高出 0.031、0.107、0.117，作者報告三項差異都達統計顯著（Figure 4、Section 5.2）。

![原論文 Figure 4：三個 fault-localization workload 比較 Direct-only、Direct+AgentPProf 與只用 AgentPProf 的 MAP。](/paperReading/87-agentpprof-semantic-profiler/figure-4-localization-map.png)

*原論文 Figure 4，依 CC BY 4.0 重用。Direct+AgentPProf 在三組資料都高於 Direct-only；這不是只靠 profile 對完整 fault diagnosis 取代 benchmark judge。單位為 MAP，納入 614、400、220 個 queries；越高越好。來源：[arXiv v1, Figure 4, Section 5.2](https://arxiv.org/html/2609.20301v1#S5.F4)。*

在 TraceElephant 上，讀完整份紀錄平均每次查詢要用 12.6K token，MAP 為 .502。若先看分析圖，最多挑五組細讀，只需打開 53% 的原始內容，MAP 降到 .455。若按原始動作名稱挑選，則要打開 65%，MAP 為 .465。兩種篩選方式都減少了閱讀量，排序表現也都比讀完全文差。因此可以用分析圖決定從哪裡查起，重大事件仍應核對完整紀錄（Section 5.2）。

### 從 profile 找到可測的修復位置

在 ToolSandbox 的八個情境中，profile-only 分析者找到一種重複的 call-ID 語法錯誤（21 次工具操作中 5 次），把相容層列為修復目標。研究者用一行修正後，在 23 個保留確認情境上（69 組修復前／後 pair）觀察到 token 減少 19.0%，且固定的官方相似度品質門檻仍通過（Section 5.2）。這是由 profile 啟發並受 held-out 情境確認的案例，不是 profile 自動修好 Agent 的實驗，也不能當成所有工作流程可減少 19% 成本。

## 切分品質、資源守恆與 profiling 成本

CodeTraceBench 評估包含 405 條軌跡、20,866 次操作、2,948 個人工標註階段。Codex 切分在 B³ precision / recall / F1 為 0.793 / 0.736 / 0.764；統計 recurrence baseline 為 0.782 / 0.575 / 0.663，raw-action grouping 為 0.891 / 0.388 / 0.541。邊界 F1 上 Codex 為 0.480、最強自動基線 0.266。較高 precision 和相對低 recall 意味切分多半保留較純子區間，但也會把一段工作細分或漏掉部分真實轉折；B³ 和 boundary F1 測的是不同問題，不該以一個分數代替兩者（Table 1；Section 5.3）。

作者也在 OSWorld-Human 上測試不同分割方法：監督式 Naive Bayes 為 0.816 B³ F1、無 LLM recurrence 為 0.786，而不調整的 Codex 指令對較粗任務層次只達 0.448。這說明同一個框架可以搭配不同的切分器，並非 LLM 一定勝過規則；同時提醒模型與資料粒度不匹配會明顯影響切分（Section 5.3）。

在固定標記的前提下，profile 建構可確定性重放。作者報告合併 27,765 筆操作紀錄花了 1.16 秒、峰值 RSS 465 MiB；440 條軌跡的操作次數與 token 用量圖分別耗時 0.26 與 0.25 秒。較大的成本是一次性自動語意標註：Codex 在最多四個 worker 下，以 37 分鐘完成 405 條 CodeTraceBench 軌跡；每條平均輸入 29,754 token、輸出 573 token。選取精簡骨架加關鍵輸出，和提供每回合完整內容相比，在 32 個保留的任務群組上減少送往模型的 token 用量 20.4%，且符合預設 B³、boundary F1 的品質界線（Section 5.4）。

圖表查起來快，費用主要花在第一次標註。每天都有新紀錄進來時，團隊得決定哪些可以沿用舊標籤、哪些要重新標註或人工抽查，也可以比較統計方法能否勝任。估算費用時，要用自己選的模型、token 單價和快取策略，並確認哪些指令與輸出摘要可以交給供應商。

## 證據地圖與結論邊界

| 問題 | 論文證據 | 證據支持什麼 | 不支持什麼 |
| --- | --- | --- | --- |
| 語意切分能否接近人工階段標籤？ | CodeTraceBench 405 條，Table 1；B³ F1 .764、boundary F1 .480 | 此資料與切分協定下，Codex 路徑分組比所列自動基線有較高 stage 相似度 | 所有 Agent 家族和任務上都能產生同樣品質的 intent label |
| Profile 是否指出失敗常見行為？ | 440 web runs，Figure 3；重試等步驟占失敗組總步數的 .446、成功組的 .120；435 條 looping expert labels | 這個 benchmark 裡，profile 差分反映重試類型行為，並能導航回 source | 重試造成失敗，或 44.6% 是生產系統的普遍故障率 |
| 能否改善 fault ranking？ | 三個 benchmark 的 Figure 4；Direct+profile 相對 Direct-only MAP +.031／+.107／+.117 | 在此排序設計中，profile 分群訊號能補充既有 diagnostic | profile 單獨比人工／judge 診斷好，或可取代逐次除錯 |
| profile 可以降低成本嗎？ | ToolSandbox 修復前後 23 個確認情境；token -19%，品質門檻不變 | 一個 profile 引導的修復在保留組上減少 token，品質符合固定門檻 | 所有修復或任務都能省 19%，或改善幅度可外推 |
| 建構是否夠輕量？ | 405 條切分 37 分鐘；固定標記後 profile 建構約秒級 | 語意切分是主要成本，後續多視圖可快速重播 | 任何資料規模、model API 與部署都具相同吞吐或成本 |

## 主要限制：圖上最寬的區塊，未必是出錯的地方

1. **任務連續性是假設。** 遞迴區間假設責任會在軌跡中形成相鄰範圍。如果 Agent 在多個子任務間交錯、平行執行或延遲補做，區間模型可能不自然，甚至把不相關動作放進同一個語意父節點。
2. **要先約定命名方式。** 不同提示如何命名「同一工作」、什麼層級算一個任務，都可能改變折疊後的 profile。作者用 CodeTraceBench 人工 stage 衡量一致性，但 B³ F1 不等於語意正確率，boundary F1 也只到 0.480。
3. **歸因不等於因果。** 即使分組前後的 token 總數完全一致，某任務佔 46% token 只能表示依該路徑聚合的消耗，不代表它導致總成本超支或造成部署失敗。診斷應回到 operation 和原始內容交叉檢查。
4. **樣本和長期範圍不均。** 論文混合 benchmark 中短篇執行紀錄（平均 8–52 次操作）及作者工作站長期 session；長期資料的一部分來自單一開發者。不同團隊、模型、工具及企業政策下的跨平台穩定性尚未驗證。
5. **人工／模型成本不可略去。** 主切分使用 GPT-5.6-sol-high；資料讀取和 prompt 摘要可能涉及機密。profile 省下的診斷時間須和標註費、隱私審查、錯誤標籤返工一起估算。
6. **預印本附錄可見性有限。** arXiv v1 的工作論文提供主文與表圖，但技術附錄內容在所列工作稿中被註解停用；若要完全重現標註 prompt、統計檢查或所有成本細節，需確認作者釋出的補充材料與程式版本。

## Artifact 與可重現性

截至 2026 年 10 月 5 日，arXiv v1 可公開取得，論文指向的 [AgentSight repository](https://github.com/eunomia-bpf/agentsight) 也公開且採 MIT License。該 repository 後續已有發布版，現行 `ext/pprof` 提供 agentpprof CLI，可讀取本機 Codex／Claude Code 歷史、產生 pprof 等輸出，並以規則標籤或 local LLM 進行分類。這證明同一專案仍有可使用的 profiling artifact，不代表現行版本逐行等同論文 v1。公開 repository 未固定論文實驗所用的精確 commit、資料快照與模型環境，重現者需要另外釐清版本映射；本文引用的 benchmark 結果仍是作者報告，沒有獨立重跑。

論文描述的切分流程將 prompt、command 與 output summary 交給 Codex 標註；現行 repository 則提供較新的 tagger 與操作路徑。部署前請比對所用 release／commit 與論文設定，特別是標籤演算法是否相同。即使 profile 建構在本機，標註若呼叫 hosted model 仍會將必要摘要送往該 provider；使用 local model、明確 session-file 清單或在本機使用正規表示式可縮小資料外送面，但不自動保證原始 session 檔安全。

隱私界線需特別留意：AgentSight README 和 profiling guide 提醒歷史紀錄可能含 prompt、response、command、路徑、header 和 network target；預設 pprof／SVG 輸出雖通常保留標籤和權重而不帶 raw prompt，語意標籤仍可能洩漏專案或使用者資訊。若採 live eBPF 路徑，現行文件要求 Linux 權限；具體支援狀態依 agent 與平台而異。企業使用時應先確定資料最小化、access control、保留期限、provider 條款、遮罩與匯出政策，並將原始 trace 和 profile 都視為敏感資料。本篇結果是作者報告，不是獨立重跑。

## Bloss0m 工程判斷：把 Profile 當作索引，不當作裁決

如果要把 AgentPProf 用在自己的專案，我會先做以下四件事。這些是我的建議，作者沒有測試這套導入流程。

1. 先挑一種具體決策（例如成本歸因或重試故障），明確選 token、時間或副作用數量；對照幾種不同的指標可以避免把「便宜但頻繁」和「昂貴但稀少」混成同一個熱點。
2. 定義標籤層級、連續區間規則與人工抽樣檢查方式。保存抽樣 trace、segmenter／tagger 版本、修改紀錄與信心標記，特別留意任務切換、並行子 Agent 和長時間等待。
3. 以 profile 找候選路徑，再沿每條路徑回到具體 operation 和 trace；對成本或安全修復做保留組測試。只有介入後在品質、成本、失敗率等預先選定指標上變好，才能說變更有用。
4. 在導入前先決定原始資料和標籤的存取權限、期限與可匯出欄位。分析圖上的標籤可能比原文更匿名，卻仍可暴露 repo、客戶、任務類型或事故線索。

不適合把它當成線上風險自動阻擋器、因果分析器、跨模型通用的任務分類表，或只看彙總圖就替 Agent／工程師究責的依據。若任務交錯而不連續、資料無法在本機或授權模型下分析，或沒有可追溯回 source operation 的條件，應先使用一般 trace 和人工抽樣。

若想延伸閱讀，可參考[Agent 追蹤紀錄可能被代理修改的威脅與評估](/paper-reading/77-llm-agents-can-easily-tamper-with-traces/)；兩篇各自研究不同問題，但都提醒「拿來觀察的資料本身」需要明確信任邊界。評測面可接著讀 [GameLogicBench：用逐 tick 行為斷言測試遊戲邏輯程式](/paper-reading/84-gamelogicbench-deterministic-gameplay-evaluation/)，比較輸出彙總和可執行行為評分所能支持的主張差異。

## 三個重點

1. **先分組，再比較**。AgentPProf 依照工作內容標出任務和子任務，把多次執行中的同類操作合併，輸出成 pprof 能讀取的格式。
2. **證據**：405 條 CodeTraceBench 軌跡達到作者報告的 0.764 B³ F1；三個故障定位基準中，profile 結合原有診斷提升 MAP，但不是取代原診斷。
3. **邊界**：區間標籤、來源軌跡與可加度量的解讀都需要人工治理；圖上的面積不是根因，程式可取得也不等於 paper 結果已獨立重現。

## Primary sources

- Zheng, Yusheng; Chang, Chaokun; Mao, Yu; Wu, Tianyuan; Huang, Yuxi; Ma, Tao; Mao, Wenan; Cheng, Shuyi; Quinn, Andi; Wang, Wei. [“AgentPProf: Semantic Profiler for Long Horizon AI Agents”](https://arxiv.org/abs/2609.20301), arXiv:2609.20301v1, submitted 14 September 2026. [Full text and Figures 1–4](https://arxiv.org/html/2609.20301v1), licensed CC BY 4.0.
- [AgentSight source repository](https://github.com/eunomia-bpf/agentsight), MIT License; see the current [agentpprof guide](https://github.com/eunomia-bpf/agentsight/blob/master/docs/agentpprof.md) and [privacy/redaction notes](https://github.com/eunomia-bpf/agentsight/blob/master/docs/agentpprof.md#privacy-and-redaction) for the later implementation and data boundary.
