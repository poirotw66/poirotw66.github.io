---
title: "ADIAS 論文精讀：以問題修復驅動 Agent 自我改進"
description: "同一個錯誤，Agent 為什麼修了又犯？ADIAS 替每個問題保留一份紀錄，追蹤各版程式改過什麼、哪些改法無效，以及錯誤是否再度出現。"
pubDate: 2026-08-12
updatedDate: 2026-08-12
tldr:
  - "每個問題都有固定編號，換了程式版本，仍查得到問題的狀態、出錯紀錄和每次修復的結果。"
  - "同樣經過十輪改進，ADIAS 在五項互動測試的平均分數為 78.4，比表現最好的對照方法 DGM-H（62.6）高 25.2%。這是受控實驗的結果，還不能推算實際上線後的成效。"
  - "作者未獨立驗證診斷是否正確，也沒測量系統能否認出同一個問題。截至 2026-08-12，官方程式庫仍標示 Coming Soon，讀者還無法用原始碼重跑實驗。"
audience:
  - "負責開發 Agent 執行環境、自動修復功能或回歸測試的 AI 工程師"
  - "需要追查 Agent 如何執行任務、修正是否有效，以及為什麼要回復舊版的技術主管"
tags: ["Paper Reading", "Agent Systems", "Evaluation", "AI Engineering", "Self-Improvement"]
image: "/paperReading/20-adias-issue-centric-agent-optimization/title_image.webp"
field: "AI Engineering"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-memory-adaptation
  - agent-safety-governance
paper:
  title: "ADIAS: Automated Design of Interactive Agentic Systems"
  authors:
    - "Lekang Jiang"
    - "Bohan Tang"
    - "Stephan Goetz"
    - "Yiwen Guo"
  year: 2026
  venue: "arXiv 2608.06410 v1 (2026-08-03; not peer reviewed)"
  links:
    pdf: "https://arxiv.org/pdf/2608.06410v1"
    arxiv: "https://arxiv.org/abs/2608.06410"
    code: "https://github.com/scylj1/adias"
---

## 90 秒讀懂 / The paper in 90 seconds

- **問題**：自動改進 Agent 時，系統通常按版本保存程式碼、分數和執行紀錄。下次出現相同錯誤，卻得重新翻查各版紀錄，才知道以前怎麼修、哪些改法有效，又是哪次修改讓舊問題復發。
- **核心直覺**：給每個待修問題（issue）一個固定編號。每輪結束後，都把優先順序、目前狀態、診斷依據和修復結果記在同一筆資料裡。
- **關鍵證據**：作者在 Tau-Bench、ALFWorld、TextCraft、WebShop、ScienceWorld 五個環境中比較 ADIAS 和五種方法。各組的任務切分、測試環境、操作介面與計分程式都相同，每組有十輪改進機會，每輪執行 15 次訓練任務。ADIAS 平均得分 78.4，表現最佳的對照組 DGM-H 為 62.6（Section 4、Table 1）。
- **主要限制**：論文只測試文字互動任務，沒有分別驗證系統能否找出錯因、能否把多次失敗歸到正確的問題。作者提到的程式碼在查閱時尚未公開。

**我會先採用這套修復紀錄。** 它能幫忙決定下一輪要改哪裡。但診斷出錯的代價、執行成本和自動修改線上系統的安全性，都還需要驗證。

## 先建立地圖 / What to know first

這裡的 Agent 執行框架（agent harness）指的是模型周圍那一圈程式。它決定如何讀取環境回傳的資訊、擬定計畫、呼叫工具、保留記憶、處理錯誤和結束任務。自動設計 Agent，就是反覆修改這些程式，跑一次測試，找出問題，再修改。

傳統方法把各版程式、執行紀錄、分數和診斷報告保存在 $H_t$，按版本查詢。ADIAS 保留這份歷史，另建一份按問題編號查詢的紀錄 $E_t$。如果你讀過 [OSReward 的評測方法](/paper-reading/08-osreward-agent-evaluation)和 [Agent Trajectory Sentinel 的即時修復方法](/paper-reading/14-agent-trajectory-sentinel)，可以接著問：量到失敗、偵測到異常之後，下一輪怎麼接著修？

## 為什麼只按版本保存紀錄還不夠 / Why the previous approach is insufficient

假設第 2 版學會選對工具，卻開始讀錯工具回傳的資料。第 6 版終於會讀資料了，卻又選錯工具。如果只看每版的總分和長串執行紀錄，下一輪要怎麼決定保留哪些改動？有三個困難。

1. **很難找到下手處**。哪些問題還沒修、要改哪段程式、已經試過哪些方法，分散在不同版本的紀錄裡。
2. **部分進展難以合併**：一版程式可能同時改了好幾處。光看總分，很難知道是哪一處修改起了作用。
3. **可能重蹈覆轍**。從最新版或最高分的版本繼續改，可能又試了一次先前失敗的做法。

即使每一版都完整存檔，要追查同一個錯誤，還是得跨版本拼湊線索。ADIAS 把這些線索放在一起，讓系統能決定先修哪個問題、從哪一版開始改、哪些做法先別再試。

## 核心直覺 / Core intuition

只看候選版本時，系統問的是「**從哪一版繼續改，總分最可能提高？**」ADIAS 則先看還沒解決的問題，再問「**從哪一版開始改，最有機會修好這個錯誤？**」

![ADIAS Figure 1：比較按版本與按問題追蹤改進的做法。](/paperReading/20-adias-issue-centric-agent-optimization/figure-1-candidate-vs-issue.webp)

*Figure 1，論文 Section 1 的最佳化範式對比：上圖按整體分數挑選版本，容易重複無效的修改，也可能漏掉已經修好的部分。下圖逐輪記錄每個問題的進度，再決定下一步修什麼。[原始 figure](https://arxiv.org/html/2608.06410v1#S1.F1)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.06410v1/comparison.png)。arXiv 版本標示 perpetual non-exclusive license，未授予明確再利用條款；本文保留來源與 attribution，供學術評論引用。*

每個問題的紀錄 可寫成：

$$e_i^t=(id_i,q_i^t,s_i^t,\mathcal{B}_i^t,\mathcal{U}_i^t)$$

其中 $id_i$ 是跨版本沿用的問題編號，$q_i^t$ 是優先順序，$s_i^t$ 是目前狀態。$\mathcal{B}_i^t$ 保存執行紀錄和診斷依據，$\mathcal{U}_i^t$ 記下歷次修改和結果。下一輪就能直接查詢進度。

![ADIAS Figure 2：先建立問題清單，再逐輪改進。](/paperReading/20-adias-issue-centric-agent-optimization/figure-2-adias-overview.png)

*Figure 2，論文 Section 3.3 的 ADIAS 流程圖。系統比對外部資料和初次執行紀錄，建立問題清單。往後每輪都要擬定計畫、修改程式、測試、診斷，再更新紀錄。[原始 figure](https://arxiv.org/html/2608.06410v1#S3.F2)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.06410v1/x2.png)。ADIAS 版本標示 arXiv.org perpetual non-exclusive license，未另外授予明確的再利用條款；本文保留 attribution，轉載前仍需確認 reuse permission。*

## 從一次失敗看完整流程 / A worked example

以下根據論文 Figure 4 簡化說明 TextCraft 的例子，並未另做實驗。

1. **任務**：Agent 要收集指定數量的材料，例如一單位的石英。
2. **找出原因**：Agent 反覆輸入 `get quartz`，但環境要求寫明數量，正確指令是 `get 1 quartz`。Issue Manager 將這次失敗記到既有的「選錯指令」問題下。
3. **決定改法**：系統優先處理這個還沒解決的問題。規劃器會查看過去哪幾版調整過提示詞、改過指令比對方式，以及效果如何。
4. **修改與重測**：系統針對這個錯誤修改程式碼，回到環境重跑任務，再把診斷和修復結果寫回同一筆紀錄。
5. **可能在哪裡出錯？** 假如系統把漏寫數量誤判為規劃錯誤，後續每一輪都可能沿用這個錯誤診斷。論文沒有獨立測量這種風險。

## 方法骨架 / Technical mechanism

### 1. 初始化：prior 不是事實

ADIAS 先搜尋一次公開的任務資訊，列出可能的任務要求和常見錯誤 $P_0$。接著執行初版 Agent $A_0$，取得執行紀錄 $\mathcal{T}_0$ 和分數 $M_0$。診斷用的 Agent 根據這次執行產生報告 $D_0$，再由 Issue Manager 比對 $P_0$ 和 $D_0$。

網路上查到的案例只能提供排查方向。必須在執行紀錄中找到對應的行為，才能確認這個 Agent 也有同樣的問題。

### 2. 生命週期：暫時消失不等於修好

新發現的問題標為 `active`。本輪沒再出現，可以先標為 `tentatively-fixed`。至少連續 $\alpha_{min}=2$ 次評測都沒再出現，才標為 `confirmed-fixed`。如果已修好的問題再度出現，就改標為 `regressed`。

### 3. 每輪如何選擇要修改的版本

1. 從 $E_{t-1}$ 挑出嚴重、反覆發生、仍未修好或最近復發的問題。
2. 同時選擇要修改的版本 $A_{p_t}$ 和修改計畫 $R_t$。
3. 針對問題修改這一版的程式碼。可以改提示詞、記憶、規劃、工具使用規則、執行流程、驗證或錯誤處理。
4. 執行 $A_t$，記錄執行過程和分數。
5. 產生診斷報告 $D_t$，核對問題編號，再更新問題狀態和這次修改的結果。

其抽象決策可寫成：

$$A_{t+1}=\arg\max_{A\in\operatorname{Propose}(H_t,E_t)}J_{issue}(A;E_t)$$

兩種方法都保留歷史紀錄。差別在於 ADIAS 評估候選版本時，還要看這一版讓哪些未解問題有了進展。

## 如何讀結果 / How to read the evidence

### 主要比較：跨環境的平均提升

Table 1 固定使用 DeepSeek-V4-Flash，各組共用測試環境、任務切分、操作介面、計分程式與十輪改進預算。ADIAS 在五項測試都拿到最高分，分別是 Tau-Bench 81.3、ALFWorld 94.0、TextCraft 91.0、WebShop 69.4、ScienceWorld 56.3。不加權平均是 78.4，DGM-H 為 62.6。換到其他環境，能否取得同樣的進步仍待驗證。

### 換了模型，結果如何？

Table 2 固定 Tau-Bench 的評測流程，依序換用 DeepSeek-V4-Flash、GLM-5.2、Hy3-Preview 和 GPT-5.4。ADIAS 分別得到 81.3、90.6、84.4 和 87.5 分，在四組比較中都排名第一。其他四個環境沒有做同樣的跨模型測試。

### 消融實驗：少了哪一步會影響分數？

Table 3 比較三件事對分數的影響：系統從哪裡取得線索、如何記錄問題，以及如何決定下一輪改哪一版。

| 設定 | Tau-Bench | ALFWorld | TextCraft | 三者平均 |
| --- | ---: | ---: | ---: | ---: |
| ADIAS full | 81.3 | 94.0 | 91.0 | 88.8 |
| w/o external prior | 75.0 | 82.8 | 61.0 | 72.9 |
| w/o round-level diagnosis | 78.1 | 63.4 | 76.0 | 72.5 |
| archive-wide synthesis | 65.6 | 60.4 | 32.0 | 52.7 |
| best-candidate revision | 71.9 | 75.4 | 74.0 | 73.8 |
| latest-candidate continuation | 62.5 | 41.0 | 60.0 | 54.5 |

作者認為，外部資料提供了起初的排查方向，每輪診斷補上實際執行的證據。把兩者記在同一個問題底下，下一輪才用得上。但每一列都是一整套不同的設定，不能靠這張表推算各個模組上線後能省多少錢。

![ADIAS Figure 4：在 TextCraft 中，從不同版本開始修改會如何影響結果？](/paperReading/20-adias-issue-centric-agent-optimization/figure-4-textcraft-optimization.png)

*Figure 4，論文 Section 5.3 的 TextCraft 案例比較。分別參考全部版本、最高分版本、最新版本和 ADIAS 選出的版本，看看後續各輪修復了哪些錯誤。[原始 figure](https://arxiv.org/html/2608.06410v1#S5.F4)；圖片取自 [arXiv HTML figure endpoint](https://arxiv.org/html/2608.06410v1/x4.png)。ADIAS figure 使用 arXiv.org perpetual non-exclusive license；reuse permission 未在 source 中另外說明，本文保留來源與限制註記。*

## 證據地圖 / Evidence map

- **論文直接證據**：Table 1 列出五項互動測試的成績。Table 2 在 Tau-Bench 上比較四個模型，Table 3 比較不同設定的消融實驗。Figure 4 則展示從哪個版本開始修改，會如何影響個別問題的修復過程。
- **作者的解釋**：按問題追蹤進度，可以保留每一輪有效的修正，減少重試無效改法的次數，讓程式修改更有效率、結果更穩定。
- **尚未驗證**：作者沒有獨立測量診斷和問題歸類的準確率，也沒有報告信賴區間或更換隨機種子後的差異。多模態任務、長期線上表現、對抗性測試與上線成本仍待評估。沒測過的任務也可能退步。
- **Bloss0m 工程判斷**：先讓團隊查得到問題何時出現、誰改了什麼、什麼情況下要回復舊版。自動產生的程式碼應留在沙箱裡，通過驗證後再決定要不要採用。

## Artifact 狀態與可重現性 / Artifacts and reproducibility

截至 2026-08-12，論文連到 [scylj1/adias repository](https://github.com/scylj1/adias)，但 README 只寫著 `Coming Soon`，`Code`、`Documentation`、`Usage examples` 都還沒勾選。頁面上也找不到授權條款、指定提交版本的發行檔、測試環境或設定檔。因此，**作者雖然預告會公開程式碼，讀者當時還無法重跑實驗**。

如果日後程式碼完整公開，可以先選一項測試，固定模型、測試環境和十輪預算，比較完整的 ADIAS、綜合全部歷史版本，以及從最新版繼續修改這三種做法。每輪保留問題編號、狀態變化、程式碼差異和保留測試集上的成績。查閱時還無法確認測試資料的授權，也無法估算 API 費用、隨機種子造成的差異或重跑所需時間。

## Bloss0m 工程判斷：什麼時候適合用？

**適合使用**：如果團隊已保存執行紀錄、分出獨立的驗證資料，也能在沙箱裡追查每次修改的結果，就可以按問題建立修復紀錄。這樣既能查到哪些問題只修了一半，也看得出哪些舊問題又出現了。

**不適合直接使用**：如果評測不可靠、無法回復舊版，或還沒抽查過診斷結果，就不要讓系統自動合併修改。涉及正式環境的憑證、安全規則或實際操作時也一樣。先記錄問題，安排人工審查，在不影響使用者的環境中平行測試，再通過獨立的安全檢查，才逐步擴大自動修復範圍。

## 三個重點 / Three things to remember

1. **技術想法**：每個問題沿用同一個編號，下一輪就知道該修什麼、從哪一版繼續，以及哪些做法已經試過。
2. **證據**：五項測試與 Table 3 的結果顯示，結合外部線索、逐輪診斷和問題紀錄來決定下一步，比只看版本歷史更有效。
3. **邊界**：如果判錯原因或歸錯問題，後續版本可能一再沿用錯誤診斷。查閱時官方程式碼尚未公開，實驗也無法保證線上自動修復的安全性。

## Primary sources

- [ADIAS arXiv full HTML（v1，2026-08-03）](https://arxiv.org/html/2608.06410v1)
- [ADIAS arXiv abstract and version record](https://arxiv.org/abs/2608.06410)
- [ADIAS official repository](https://github.com/scylj1/adias)
- [ADIAS repository README，artifact status](https://raw.githubusercontent.com/scylj1/adias/main/README.md)
