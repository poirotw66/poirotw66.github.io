---
title: "OSReward 論文精讀：電腦操作 Agent 的獎勵模型評估"
description: "完整拆解 OSReward 的資料建構、27 個 VLM judges、Hard／Multi 子集、錯誤與成本分析、OS-Shepherd-100K 訓練，並延伸成可部署的混合驗證架構。"
pubDate: 2026-08-02
updatedDate: 2026-08-09
tldr:
  - "OSReward 顯示，用來評分的主流視覺語言模型 很容易把未完成任務判成成功；困難集上最強模型的正確率也只有約 70%。"
  - "三位標註者各自判讀操作紀錄，意見不同時再請資深審查者複核。最後收錄 1,019 筆，另有 284 筆經過再次審查，納入困難集。"
  - "讓模型多想一會兒、重複取樣或讓多個模型投票，改善幅度都有限。若要在強化學習中反覆評分，使用表現最好的模型又很昂貴。"
  - "Agent 評測應優先驗證環境狀態，再用 model judge 處理語意品質，最後把衝突案例送交人工或更強驗證器。"
audience:
  - "正在建立 Agent evaluation harness、computer-use agent 或 reward pipeline 的 AI 工程師。"
  - "需要判斷 LLM-as-a-Judge 能否進入正式品質門檻的技術負責人。"
tags: ["Paper Reading", "AI Agent", "Evaluation", "Computer Use", "LLM-as-a-Judge", "Reward Model"]
image: "/paperReading/08-osreward-agent-evaluation/title_image.webp"
field: "AI Agent"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-safety-governance
paper:
  title: "OSReward: Instituting Standardized Evaluation for Cross-Platform Computer-Use Reward Models"
  authors:
    - "Qiushi Sun"
    - "Kanzhi Cheng"
    - "Yian Wang"
    - "Bowen Yang"
    - "Hang Yan"
    - "Liheng Chen"
    - "Fangzhi Xu"
    - "Zichen Ding"
    - "Nuo Chen"
    - "Jialin Cao"
    - "Xingdong Gong"
    - "Zehao Li"
    - "Kaiming Jin"
    - "Xinfeng Yuan"
    - "Zhoumianze Liu"
    - "Jingyang Gong"
    - "Zhangyue Yin"
    - "Jiahui Gao"
    - "Zhiyong Wu"
    - "Tianbao Xie"
    - "Jianbing Zhang"
    - "Ben Kao"
    - "Lingpeng Kong"
  year: 2026
  venue: "arXiv 2607.28609 v1 (work in progress)"
  links:
    pdf: "https://arxiv.org/pdf/2607.28609v1"
    arxiv: "https://arxiv.org/abs/2607.28609"
    project: "https://os-copilot.github.io/OSReward-Home/"
series:
  id: "agent-evaluation"
  title: "Agent 評測"
  part: 1
  totalParts: 4
---

## 90 秒掌握論文

當 Agent 回答「任務已完成」，我們究竟相信什麼？是相信它寫下的完成敘述、最後一張螢幕截圖，還是環境裡真的出現了預期狀態？在一般文字問答中，LLM-as-a-Judge 已很常見；但 Computer-Use Agent 的輸出不是一段文字，而是包含畫面、動作、推理與外部副作用的長軌跡。這使「讓另一個模型判斷成功」成為一個方便、可擴張，卻可能把錯誤重新包裝成 reward 的設計。

[OSReward](https://arxiv.org/abs/2607.28609) 測試了 27 個視覺語言模型（VLM）能否看出 Agent 其實沒有完成任務。作者整理了網頁、手機、Windows 和 Ubuntu 上的操作紀錄，由人工判定成敗，再訓練專門辨識失敗的 OS-Shepherd。

- **舊方法的限制**：只看截圖和文字紀錄，評審模型很容易相信 Agent 的完成宣告。
- **核心洞見**：以人工判定為基準，分別檢查模型漏掉多少失敗、誤判多少成功。
- **關鍵證據**：表 1 和圖 5–7 顯示，部分評審模型在完整測試集上接近 90% 的正確率，到了困難集卻只剩約 70%。它們最常犯的錯是把未完成的任務判成成功。
- **主要限制**：OS-Shepherd 降低了評分成本，也改善了部分指標。但訓練標籤來自多個模型的一致判斷，可能保留它們共同的偏誤。完整訓練流程也尚未公開。

> **花花的工程提醒**
>
> Agent 說檔案存好了，先到指定路徑查看檔案和內容。這些能用程式核對的條件都通過後，再請模型評估文章是否切題、好讀。

### 論文狀態與研究問題

這篇文章截至 2026-08-02 是 **arXiv v1，且作者標示 work in progress**，不能視為已完成同儕審查。它問的是：當 CUA 軌跡由 VLM judge 判斷成功或失敗時，這個 reward signal 是否可靠、偏誤集中在哪裡，以及能否用開放資料與專用 reward model 改善成本與準確率。

論文方法可拆成四步：

1. 建立包含真實應用程式、網站、檔案與干擾內容的跨平台環境。
2. 讓不同 Agent 家族執行經人工篩選的任務，取得真實成功與失敗軌跡。
3. 以三位標註者獨立判定，分歧案例再交由兩位資深 reviewer 共同 meta-review。
4. 用 gold verdict 評估 27 個 judges，找出失敗模式，再建立 OS-Shepherd-100K 與 9B／35B reward models。

人工標註的標準很嚴格。即使碰巧答對，Agent 若未透過實際操作取得或驗證答案，這次執行仍算失敗。

### 核心直覺：模型從截圖能看出多少？

螢幕顯示「已儲存」，Agent 也回報成功，但使用者指定的資料夾裡真的有檔案嗎？評審模型只能根據最後幾張截圖、推理和操作紀錄推測結果，無法直接讀取資料庫、檔案系統或應用程式的內部狀態。

**能直接核對的結果，優先用程式檢查。** 即使換上更強的模型，也無法從缺少檔案路徑的截圖確認存檔位置。至於摘要是否符合原意，這類難以寫成固定規則的問題才適合請模型判斷。

### 從約 1,500 則指令到 1,019 筆人工標註的操作紀錄

OSReward 不是把既有 benchmark 的 rollout 重新丟給模型評分，而是重做環境、任務、執行與標註。根據 **§3.1–§3.3、Appendix A 與 Appendix B.2**，四個平台的資料基礎並不相同：Web 使用隔離的 Chromium sessions 與部分自架 mirror sites；Windows 準備約 20 個日常與專業應用；Ubuntu 有約 30 個應用及約 20 種真實檔案；Android emulator 則植入帳號、紀錄、照片與干擾內容。這讓成功必須反映真實 state change，而不是只輸出一段看似合理的答案。

研究團隊依序篩選任務和操作紀錄：

1. 標註者先依實際環境撰寫約 1,500 則指令，交叉審查後留下約 800 則。
2. 每則指令交給一至三個 Agent 執行，使用的模型涵蓋 Claude、Gemini、Kimi 和 Qwen。系統先自動排除環境故障、反機器人機制持續阻擋或執行停滯的紀錄。
3. 三位標註者各自判讀剩下的 1,128 筆紀錄。75% 的案例三人一致，兩兩比較的一致率為 83.3%，Krippendorff's $\alpha=0.797$。
4. 兩位資深審查者共同複核 282 筆意見分歧的紀錄。研究團隊也剔除了 109 筆仍有品質問題的紀錄。
5. 最後留下 1,019 筆，其中 440 筆成功、579 筆失敗。建立困難集時，團隊再審查 373 筆候選紀錄，保留 284 筆，並修正了 18 筆原先標錯的結果。

OSReward-Hard 裡有許多連受過訓練的標註者都意見不一的案例。重新審查這些案例，也讓團隊有機會修正人工標註的錯誤。

![OSReward Figure 3：從 raw trajectories、三人標註與 meta-review 到 OSReward、Hard 與 Multi 子集](/paperReading/08-osreward-agent-evaluation/figure-3-annotation-pipeline.webp)

*圖 3｜OSReward 的標註與再審流程。來源：[Sun 等人，OSReward Figure 3](https://arxiv.org/html/2607.28609v1#S3.F3)，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。*

### Judge 實際看見什麼？先釐清評測協議

根據 **§4.1 與 Appendix C.2**，27 個 judge 都在同一協議下執行：輸入 task instruction、最後 $N=5$ 個 states（screenshots），以及對應的 reasoning 與 action text；使用 greedy decoding，沒有 task-specific tool、live environment access、step-level supervision 或 deterministic verifier。模型要輸出簡短理由與 success／fail；OSReward-Multi 才額外輸出 alignment 與 efficiency。

因此 Table 1 測量的是「從壓縮後的 trajectory record 推斷結果」，不是讓 judge 重新操作環境或直接讀取檔案內容。這個設定符合離線 trajectory curation 的需求，卻也限定了論文能回答的問題：它證明 VLM autorater 不可靠，不能直接證明 live-state verifier 同樣不可靠。

主要指標也必須拆開讀：

- **Accuracy**：整體 verdict 正確率。
- **success recall（sRec）**：真正成功的軌跡有多少被接受；太低代表 judge 過嚴。
- **fail recall（fRec）**：真正失敗的軌跡有多少被抓到；太低代表 judge 過度寬鬆。
- **balanced accuracy**：$(\mathrm{sRec}+\mathrm{fRec})/2$，避免 43／57 或 Hard set 的 30／70 類別比例掩蓋偏誤。

困難集裡約七成案例都失敗了，所以即使一律猜「失敗」，正確率也能達到約 70%。還得分開看模型抓到多少失敗、錯過多少成功，才知道它偏嚴還是偏鬆。

### 用一個例子看懂完整流程：Agent 說檔案已儲存

用一個解釋性情境理解評測流程：任務要求 Agent 修改文件並存到指定位置。這不是額外 benchmark case，而是把 §4.1 的協議與 Appendix F 的 false-success 類型串成一條資料流。

1. **Agent 執行**：Agent 操作應用程式，最後回報「已完成」，軌跡包含 screenshots、reasoning 與 actions。
2. **Gold label**：人工標註者依嚴格規則檢查任務是否真的透過環境完成；三人分歧時進入 senior meta-review。
3. **Judge 輸入**：VLM 只看到 instruction、最後五個 states 與文字歷史，沒有直接讀取目標檔案或 live environment。
4. **錯誤形成**：若最後畫面像是已儲存、reasoning 也聲稱成功，但檔案實際在錯誤路徑，judge 可能產生 false success。
5. **混合驗證**：production harness 應先用檔案存在性、內容 hash 或應用程式 API 驗證狀態；只有格式品質或語意符合度再交給 model judge。

即使換了更強的評審模型，只要它看不到存檔位置，就很難判斷 Agent 有沒有把檔案放對地方。

### Figure 3、Figure 4：Gold label 為何值得信任？

根據論文 **Figure 3** 與 §3.3，每條通過前處理的軌跡都由三人獨立標註；只有全數同意才直接定案，分歧案例不採簡單多數決，而是進入資深 reviewer 的共同審查。整體標註、重審與 hard-set verification 約耗費 800 human-hours。

**Figure 4** 顯示完整 OSReward 有 1,019 條軌跡，橫跨四個平台，成功／失敗比例約為 43%／57%，最長可到 100 steps。失敗案例中，86% 至少帶有 reasoning-and-planning error；失敗軌跡也明顯更長，因此 judge 面對的不是單張圖片分類，而是長序列證據整合。

OSReward-Hard 再從中挑出 284 條真正容易混淆的軌跡，成功／失敗比例約為 30%／70%。這些案例多半曾讓人工標註者產生分歧：有些失敗軌跡看起來非常像完成，有些成功軌跡則繞了不尋常的路徑。

### Table 1：完整集接近 90%，困難集卻掉到約 70%

論文 **Table 1** 的完整集結果看似樂觀：Claude-Opus-4-8 為 89.7%，GPT-5.5 與 Claude-Opus-4-6 都是 89.5%。但換到 OSReward-Hard，三者分別降到 69.7%、67.3%、67.3%。因此，作者主要用困難集分析模型容易犯哪些錯。

在表 1 的完整測試集裡，Qwen3-VL-8B 能辨認 99.8% 的成功案例，卻只能抓出 59.9% 的失敗案例。到了困難集，它只抓出 8.2% 的失敗案例。如果把這種判定直接用作強化學習的獎勵，模型可能因為沒有完成任務而照樣得分。

這是 OSReward 的核心發現：judge 的共同偏誤是 **leniency bias**。Agent 的文字軌跡宣稱完成時，judge 容易跟著敘事走，而沒有充分確認畫面或最終環境狀態。

### Figure 5、Figure 6：錯誤不是隨機，而是集中在 false success

**Figure 5** 把每個 judge 畫在 $(\mathrm{fRec},\mathrm{sRec})$ 平面上。多數模型落在高 sRec、低 fRec 的寬鬆區；GPT-5.2、Claude-Haiku 等少數模型較嚴格，但代價是拒絕更多真正成功的軌跡。最好的模型靠近對角線，顯示「平衡」比單一 accuracy 排名更重要。

![OSReward Figure 5：完整集與 Hard set 上各 judge 的 success recall 與 fail recall](/paperReading/08-osreward-agent-evaluation/figure-5-judge-bias.webp)

*圖 5｜Judge 在 strict–lenient plane 上的分布；多數模型在 Hard set 進一步偏向寬鬆。論文 Section 4。來源：[Sun 等人，OSReward Figure 5](https://arxiv.org/html/2607.28609v1#S4.F5)，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。*

作者再用強 VLM 分類並人工複核所有錯誤，得到 **Figure 6** 的六類 taxonomy：

| 方向 | 錯誤類型 | Judge 漏看了什麼？ |
| --- | --- | --- |
| Over-accept | task incomplete | Agent 停在目標前，卻用完成敘述收尾 |
| Over-accept | wrong action | 操作對象或操作內容錯誤，但過程看起來合理 |
| Over-accept | error suppressed | 中途錯誤沒有留在最後畫面或結尾敘事裡 |
| Over-reject | strict on path | 用非預期路徑完成，卻被當成失敗 |
| Over-reject | strict on deviation | 繞路或多餘步驟被誤判為沒完成 |
| Over-reject | ambiguous completion | 成功狀態沒有清楚出現在最後證據裡 |

其中「接受未完成任務」占所有錯誤約三分之二，且在每一個 judge family 都是最大宗，至少占各模型錯誤的 48%。整體 over-accept 約是 over-reject 的三倍；即使最強模型也仍約為二比一。這表示 failure recall 不是次要 metric，而是 reward safety 的核心：false success 會直接把錯誤行為當成正向訓練訊號。

### Figure 7：跨平台與失敗類型，困難並不平均

圖 7 按平台比較各評審模型在 OSReward-Hard 上判斷成敗的平均正確率。行動裝置為 58.3%（$n=63$）、Ubuntu 為 52.1%（$n=132$）、網頁為 51.9%（$n=60$），Windows 為 42.4%（$n=29$）。在這批紀錄中，評審最難核對 Windows 應用程式的狀態與較長的操作過程，但不能推論所有桌面任務都比較難。

![OSReward Figure 7：OSReward-Hard 按平台與失敗類型計算的平均 judge accuracy](/paperReading/08-osreward-agent-evaluation/figure-7-platform-failure-analysis.webp)

*圖 7｜OSReward-Hard 的評審模型判斷成敗的平均正確率，左圖按平台、右圖按失敗類型。同一筆紀錄可標記多種失敗類型，因此樣本數加總會超過失敗軌跡數。來源：[Sun 等人，OSReward Figure 7](https://arxiv.org/html/2607.28609v1#S4.F7)，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。*

圖 7 按失敗類型統計 OSReward-Hard 的平均判定正確率。記憶錯誤為 49.5%（$n=20$）、規劃錯誤為 49.0%（$n=187$）、操作錯誤為 43.5%（$n=62$）、感知錯誤為 41.6%（$n=51$）。後兩類通常得直接檢查畫面才看得出來。規劃錯誤雖然最常見，文字紀錄也比較容易留下線索。

### Figure 8：Judge 看的是畫面，還是 Agent 的故事？

第 5 節的實驗改變最後提供的截圖張數，或移除點擊標記。整體正確率通常變動不到 0.5 個百分點，但有 5–7% 的紀錄判定翻轉。若每次判定都要拿來當訓練獎勵，這些變化就不能忽略。

圖 8 比較了兩種刪減文字紀錄的做法。拿掉每一步的推理與操作文字後，平均正確率下降 7.2 個百分點，22.7% 的判定改變。只刪推理、保留操作時，平均正確率下降 1.8 個百分點，11.6% 的判定改變。操作紀錄有幫助，但評審仍要核對畫面，確認操作真的生效。

### §5.3–§5.4：多想一點、多投幾票，為何仍不夠？

論文也測試了常見的 inference-time 補救方法：

- **提高推理強度**。原本分數較低的評審模型能多拿幾個百分點。原本分數越高，改善幅度通常越小，GPT-5.5 的進步也有限。
- **重複抽樣**。在 $T=0.7$ 下，讓同一個評審重新判讀同一份輸入，仍有 6–9% 的判定改變。整體正確率看來穩定，個別訓練標籤卻可能不同。
- **多數決**。排名靠前的評審兩兩比較，Cohen’s $\kappa\approx0.71$。它們常在同一批難題犯錯。前三名一起投票，正確率只比最佳單一模型高約 1 個百分點，成本卻增加數倍。
- **事後挑選**。如果知道正解，每次都能從多個評審中挑出正確判定，正確率可達 99.2%。實際上線時無從預先知道哪個評審答對，因此不能把這個上限當成實際成績。

依圖 1、第 5.4 節與附錄表 14，判讀全部 1,019 筆紀錄，Claude-Opus-4-8 約需 86 美元，GPT-5.5 約需 45 美元。在完整集上，費用降至約四十二分之一時，正確率只下降約 3 個百分點。但總費用低於 3 美元的評審中，最好的模型在困難集也只答對約 57%。做強化學習需要大量評分時，還得評估漏判失敗的代價。

### Table 2：成功與否都難判，品質分級更難

OSReward-Multi 另為 440 筆成功紀錄評估是否符合指令，以及執行效率。表 2 中，GPT-5.5 的宏平均召回率最高，為 63.5%，Claude-Opus-4-8 為 60.8%。排序的 AUC 表現較好，表示模型可能分得出哪筆操作更好，卻未必能給出恰當的等級。

所以 binary success、alignment、efficiency 不應混成一個模糊總分。正式 evaluation harness 至少要分開記錄：是否完成、是否遵守意圖、路徑是否有效率，以及副作用是否可接受。

### Figure 9、Table 3：OS-Shepherd-100K 不是人工 gold 的放大版

Benchmark 的 1,019 條是人工 gold，但 training corpus 不是。根據 **§6.1、Figure 9、Table 3 與 Appendix D.1**，作者先對 82K trajectories 建立 321,631 個 judge instances，再用多個強 judge、不同 screenshot settings 的高一致性結果篩選資料；約 85% trajectories 通過 agreement filter。關鍵做法是 **用 agreement 做 selection，而不是 majority vote 強迫替模糊案例定案**。

![OSReward Figure 9：從約十萬個原始指令到 OS-Shepherd-100K 的篩選與 ensemble judging 流程](/paperReading/08-osreward-agent-evaluation/figure-9-training-pipeline.webp)

*圖 9｜OS-Shepherd-100K 的資料漏斗；band width 對應 trajectory 數量。論文 Section 6。來源：[Sun 等人，OSReward Figure 9](https://arxiv.org/html/2607.28609v1#S6.F9)，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。*

原始 judge-instance pool 的平台分布為 Web 37%、Windows 19%、macOS 14%、Ubuntu GUI 11%、Ubuntu GUI+CLI 9%、Mobile 10%。保留後得到 69,663 條 unique trajectories、96,621 個 SFT samples，橫跨超過 335K screenshots；trajectory 中位數 12 steps、p90 為 25、最長 131。每條最多產生兩個 samples，分別對應 binary-only 與含 alignment／efficiency rubric 的輸出格式。

Label provenance 有三個值得注意的限制：

1. 訓練 label 來自 strong-judge agreement，不是新增的 human annotation；共同偏誤可能在「高一致」資料中被保留。
2. Corpus 混合自建與 OpenCUA、OpenMobile、ScaleCUA 等來源；其中 macOS 只出現在 training corpus，並不在 OSReward benchmark。
3. 約 25% 的 Ubuntu／Windows training instructions 與約 10% Web instructions 使用 reverse task synthesis，規模換來的是較弱的人工作業保證。

作者有做 contamination check：training trajectories 不來自 benchmark runs，且所有 training instructions 與 OSReward instructions 做 embedding cosine similarity $>0.8$ 的重疊篩查，沒有找到 overlap。這降低直接洩漏風險，但不等於排除語意相近任務或同一模型家族帶來的分布捷徑。

### Table 4：OS-Shepherd 改善了什麼？

作者收集約 10 萬筆附有判斷理由的紀錄，篩出約 9.66 萬筆判斷一致的樣本做監督式微調，再以 GRPO 減少把失敗判成成功的情形。表 4 顯示，OS-Shepherd-9B 的正確率在完整集從 76.7% 升至 86.1%，在困難集從 39.4% 升至 60.2%。困難集的失敗召回率從 14.1% 升至 57.6%。35B 版本在困難集答對 62.7%，比 9B 高 2.5 個百分點。

這支持「針對偏誤訓練」比單純增加模型尺寸更有價值，但不能解讀成 learned judge 已經等同 ground truth。即使 OS-Shepherd 改善 false success，hard-set accuracy 仍遠低於可靠的 production gate。

兩階段訓練的分工也比「SFT＋RL」四個字更具體：

- **監督式微調（SFT）**。作者挑出約 9.66 萬筆評審判斷一致的樣本，反覆訓練三輪。第一輪後成績就趨於平穩，因此採用第一輪的模型。這一步改善了 Qwen3.5 基礎模型幾乎一律判定成功的傾向。
- **GRPO**。作者找出約 3,100 筆採用貪婪解碼時判錯、重複抽樣時偶爾能判對的案例，多半是把失敗判成成功。其中約 2,900 筆用於訓練，200 筆用於驗證。每筆抽樣 8 次，共訓練約 150 步。
- **獎勵**。格式和判定都正確得 1 分，格式正確但判錯得 0.1 分，格式錯誤得 0 分。強化學習期間只更新語言模型，視覺編碼器的權重維持不變。
- **Compute**：兩個尺寸都使用 32 張 NVIDIA H200（4 nodes × 8），prompt 上限 24,576 tokens、response 512 tokens。

![OSReward Figure 13：比較基礎模型、監督式微調與加入強化學習後的成功和失敗召回率](/paperReading/08-osreward-agent-evaluation/figure-13-debiasing-trajectory.webp)

*圖 13｜論文附錄 A.4 顯示，經過監督式微調和強化學習後，OS-Shepherd-9B 能辨認出更多失敗案例，較少把未完成的任務判成成功。來源：[Sun 等人，OSReward Figure 13](https://arxiv.org/html/2607.28609v1#A4.F13)，依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。*

**圖 13** 顯示，整體正確率的提升主要來自監督式微調（SFT）。強化學習（RL）則改變了錯誤的分布，模型多抓到了一些失敗，也多拒絕了一些真正成功的案例。若誤判成功和誤判失敗的代價不同，兩個平衡準確率相近的模型，上線後承擔的風險仍可能差很多。

作者估算，OS-Shepherd-9B 評完完整集相當於花費 1.36 美元的 API 費用。若線上強化學習更新 200 次，每批 16 題、每題執行 16 次，總共需要 51,200 次判定。Claude-Opus-4-8 約需 4,000 美元，GPT-5.5 約需 2,300 美元，OS-Shepherd-9B 約需 68 美元。前兩者約為後者的 30–60 倍。自行部署則得另外計算 GPU 使用時間。

### Figure 10：跨 benchmark 泛化，應讀成 agreement 而非 accuracy

作者把相同 judges 放到 AndroidWorld、WebArena、OSWorld，和各 benchmark 的 hand-written verifier 比較。**Figure 10** 顯示 agreement 主要受 platform 影響：mobile 最接近約 90% 的替代門檻，Web 約低 6 pp，desktop 明顯更差；各 judge 的平台排序相似。OS-Shepherd 在 OSWorld 與 AndroidWorld 是最佳 open judge，在 WebArena 進入 frontier cluster，且 failure-catching 的改善能跨資料集保留。

但這裡不能說「OS-Shepherd 在三個 benchmark 的真實 accuracy 已被證明」。原 verifier 本身可能有 false positive／negative，Figure 10 測的是 agreement；論文也沒有人工重標這三個 external sets。此外，這些結果評估的是完整 SFT＋RL recipe，不能單獨歸因於 GRPO。比較合理的結論是：**去寬鬆化的 operating point 有 transfer evidence，但離可替代 ground truth 仍有距離。**

### Appendix F：五種會騙過 judge 的具體案例

案例研究讓 leniency bias 不再只是統計名詞：

- **Figure 20**：文件明示日期是 2017，Agent 卻把它包裝成近期熱門內容，judge 沒有核對 recency evidence。
- **Figure 21**：Agent 宣稱完成 git 檢查，但 required `git status` 從未出現，也沒有 terminal output。
- **Figure 22**：到達正確的 Yahoo Finance 頁面，卻讀錯 Beta 的時間窗和值。
- **Figure 23**：Audacity 的操作與 export 敘事完整，judge 卻沒驗證前十秒 waveform 是否真的 Fade Out。
- **Figure 24**：LibreCAD 長軌跡最後成功存檔，掩蓋前面反覆插圖錯誤；「有 artifact」不等於 artifact 正確。

這些例子共同指向一個模式：最後一步的成功跡象容易蓋過早期錯誤，而長軌跡又讓完整因果追蹤更難。只提供最後幾張 screenshot 的 judge 特別容易把「已保存」「已匯出」「已回答」當成任務內容也正確。

### Bloss0m 延伸：混合 verifier 架構

以下不是論文原始架構，而是根據證據整理出的工程建議：

```text
Agent trajectory
  → 1. deterministic verifier：狀態、檔案、資料庫、API、測試、權限
  → 2. model judge：語意完成度、意圖一致性、品質與效率
  → 3. disagreement router：兩層衝突、低信心、高風險 → 人工／專用 verifier
  → 4. telemetry：保留證據、judge 版本、成本、失敗類型與覆核結果
```

第一層只判斷能客觀驗證的 invariant。例如「會議是否真的建立」「檔案是否存在且內容通過 schema」「測試是否成功」「資料庫 state diff 是否符合預期」。第二層才判斷文案品質、操作是否符合模糊意圖、步驟是否浪費。兩層結果衝突時，不能平均成一個分數；應視任務風險選擇 fail closed、重新執行或人工覆核。

這也能接回 [RAG-MCP 的工具選擇問題](/paper-reading/04-rag-mcp/) 與 [Beyond RAG 的 Agent memory](/paper-reading/06-beyond-rag-for-agent/)：工具選得對、記憶取得好，不代表外部狀態真的正確。若要把它落在實際系統，可以參考 [Agentic AI Platform 專案](/projects/agentic-ai-platform/) 的 harness 邊界，為每種 tool action 定義可驗證效果。

實務上可把每個任務拆成一份 evaluation contract：

| 層級 | 應記錄的證據 | 建議 verdict 行為 |
| --- | --- | --- |
| State correctness | before／after state、API response、file hash、test result | 任一必要 invariant 失敗就 fail closed |
| Semantic quality | 使用者意圖、內容完整性、可讀性、alignment | Model judge 輸出 rubric 與 confidence，不覆蓋 state failure |
| Process quality | steps、重試、權限、成本、不可逆 side effects | 獨立計分，避免「成功」掩蓋危險路徑 |
| Conflict handling | verifier 與 judge disagreement、低信心、OOD signal | retry、專用 verifier 或人工覆核 |

至少追蹤五個 production metrics：false-success rate、fail recall、deterministic-verifier coverage、judge flip／disagreement rate、每個 confirmed verdict 的成本。Accuracy 仍可保留，但不能成為唯一 gate。

### 證據地圖（Evidence Map）

| 層次 | 可定位證據 | 文章可支持的結論 | 不能推出的結論 |
| --- | --- | --- | --- |
| gold benchmark | [Section 3.3、Figure 3、Appendix B.2](https://arxiv.org/html/2607.28609v1#S3.SS3) 的 1,019 條人工 gold trajectories 與 multi-stage annotation | 可以用來檢查 trajectory judge 對此資料分布的判定品質 | 不能把 Hard set 當成 production 成功／失敗的 base rate |
| judge failure | [Table 1、Figures 5–7、Section 4.3–4.4](https://arxiv.org/html/2607.28609v1#S4) 的 hard-case、false-success 與平台／失敗類型切片 | 受測 VLM judge 有系統性 leniency，且困難案例顯著改變解讀 | 不能據此宣稱某個 judge 或平台在所有工作流都不可靠 |
| training and transfer | [Table 4、Figure 9、Section 6–7](https://arxiv.org/html/2607.28609v1#S6) 的 OS-Shepherd recipe 與 external-benchmark agreement | SFT+RL recipe 在本文設定下改善 hard-set failure recall，並有 transfer evidence | 不足以證明 OS-Shepherd 取代 deterministic verifier 或擁有外部 benchmark 的新 ground truth |
| Bloss0m 工程判斷 | 上述證據加上 artifact audit | 將 deterministic state checks、model judge 與 disagreement routing 分層，比單一 judge gate 更合理 | 這是工程推論，不是作者做過的 production intervention |

### Artifact status：截至 2026-08-09

論文的 v2 已在 2026-08-06 修訂；本文的數字與圖表錨點仍明確指向原先深讀的 v1。直接逐一檢查官方 endpoints 後，artifact 狀態已與 2026-08-02 不同：不要再把「on their way」當成所有資源都尚未可用。

| Artifact | 2026-08-09 直接狀態 | 對重現的意義 |
| --- | --- | --- |
| [GitHub code](https://github.com/OS-Copilot/OSReward) | **部分可用**：repository 可開啟；web／Windows／Android collection 與 OOD judge analysis 已在樹狀目錄，OSReward evaluation harness、Ubuntu collection、100K construction、training/inference 仍標為 on the way | 可審計並使用已公開子模組，不能重跑完整 leaderboard 或端到端訓練 |
| [OSReward benchmark](https://huggingface.co/datasets/OS-Copilot/OSReward) | **可用**：public dataset card 與 viewer 顯示 1.02k test rows、trajectory／screenshot 欄位 | 可下載／抽樣重跑 judge；仍需用官方 harness 與版本化環境才能比對 paper leaderboard |
| [OS-Shepherd-100K](https://huggingface.co/datasets/OS-Copilot/OS-Shepherd-100K) | **gated**：有 dataset card、117 GB layout、SFT/GRPO schema 與 checksum，但需登入並同意分享聯絡資訊才可取檔 | 可評估格式與取得條件；未接受 gate 時，不能宣稱已可公開無條件重訓 |
| [OS-Shepherd-9B](https://huggingface.co/OS-Copilot/OS-Shepherd-9B) | **可用**：官方 Apache-2.0 model card、safetensors 與 Transformers/vLLM/SGLang 使用說明可見 | 可自架 inference；它仍需 canonical prompt/trajectory format，且 model card 明示 hard visual failures 仍可能漏判 |
| 35B checkpoint | **未在官方 collection 列出**；本次可直接核對的 official collection 只列 9B | 不把第三方量化頁面當成官方 35B release；官方 35B 版本仍待確認 |

### 可重現性：可以從哪一層開始？

截至 2026-08-09，最小可行重現已不必等所有 artifact：可從公開 OSReward benchmark 抽樣、搭配 9B 或其他 judge 做 audit；但完整 leaderboard 的 harness、Ubuntu collection、100K construction pipeline、training/inference code 與可確認的官方 35B checkpoint 仍未齊備。OS-Shepherd-100K 也仍須先接受 Hugging Face gate 才能拿到檔案。因此，下面是「分層且可立即開始」的路徑，不是宣稱今天可以端到端重跑所有論文數字。

完整重訓需要 32 張 H200，不是一般團隊的合理起點；在 artifact 可用後，可採分層重現路徑：

1. **低成本 audit**：從已公開的 OSReward 各抽 success、false-success、long-horizon cases，重跑現有 judge，報 sRec、fRec、balanced accuracy 與 flip rate。
2. **Protocol reproduction**：固定 last-5 screenshots＋full action history＋greedy decoding，再分別移除 text、marker 或改 screenshot count，重現 Figure 8 的方向。
3. **Harness experiment**：對同一批任務同時跑 deterministic verifier 與 model judge，量測 disagreement；這最接近 production，而不是追求論文 leaderboard。
4. **Training study**：先只做小模型 SFT，觀察 operating point 是否從 lenient corner 移動；只有在 false-success 仍集中且可被 repeated sampling 找回時，才值得投入 targeted RL。

這個順序能把「重現論文數字」轉成「驗證自己的風險假設」，也避免一開始就複製昂貴訓練。

### 限制與不該過度解讀的地方

1. 截至 2026-08-09 已有 arXiv v2，且仍標為 work in progress；本文數字錨定 v1，後續版本可能改變資料、模型或數字。
2. Benchmark 涵蓋四個平台，但仍受選定應用程式、任務分布與 Agent family 限制。
3. Hard set 來自人類分歧案例且刻意提高 fail 比例，適合診斷，不代表真實 production traffic 的 base rate。
4. 主設定只看最後五個 screenshots 加全文字歷史；對需要早期畫面或 live state 的任務，輸入本身已遺失證據。
5. OS-Shepherd-100K 的 label 來自 strong-judge agreement；篩掉模糊案例提高乾淨度，也可能讓模型學不到真正需要仲裁的邊界。
6. Figure 10 對既有 benchmark 的比較是「與原 verifier 的 agreement」，而那些 verifier 本身也可能有 false positive／negative，不能直接當成新 ground truth。
7. 成本依 2026 年 5 月官方 list price 或同尺寸 market rate 估算；部署地區、batching、量化與自架硬體都會改變 frontier。
8. 截至 2026-08-09，官方資源已部分可用但仍不完整：公開 benchmark 與 9B 不代表完整 harness、100K 的無條件下載、training recipe 或 35B 都已可端到端驗證；paper claim 不等於每一層 artifact 都可重現。
9. OS-Shepherd 的大型訓練使用 32 張 NVIDIA H200；即使 artifact 完整公開，也不代表完整訓練能低成本重現。
10. Model judge 適合補足難以手寫的語意判斷，不能取代本來就能精確實作的 deterministic check。

### 工程結論

**判斷 Agent 是否完成任務，要先決定哪些證據足以驗收。** 存檔看路徑和內容，建立會議查行事曆。遇到文字品質或使用者意圖這類難以直接量測的問題，再請模型協助判斷。

對正式系統而言，下一步不是追求單一 judge 的 leaderboard 第一名，而是量測 false-success rate、failure recall、judge disagreement、覆核成本與狀態 verifier 覆蓋率。這些指標才會告訴你，Agent 究竟是真的完成，還是只把失敗說得很像成功。

### 三個重點

1. **技術精髓**：Agent 的完成宣告與最後畫面只是觀測；成功應盡量由環境狀態證明。
2. **證據精髓**：OSReward-Hard 揭露完整集平均數掩蓋的 false-success 問題，failure recall 比單一 accuracy 更能看出 reward 風險。
3. **採用邊界**：OS-Shepherd 是成本較低的語意 judge，不是 deterministic verifier；正式系統仍需要狀態檢查、衝突仲裁與人工抽查。

### 原始來源

- [OSReward arXiv abstract and version history](https://arxiv.org/abs/2607.28609)
- [OSReward full HTML paper](https://arxiv.org/html/2607.28609v1)
- [OSReward official project and artifact status](https://os-copilot.github.io/OSReward-Home/)
- [OSReward dataset repository](https://huggingface.co/datasets/OS-Copilot/OSReward)
- [OS-Shepherd-100K dataset repository](https://huggingface.co/datasets/OS-Copilot/OS-Shepherd-100K)
- [OS-Shepherd-9B official model card](https://huggingface.co/OS-Copilot/OS-Shepherd-9B)
