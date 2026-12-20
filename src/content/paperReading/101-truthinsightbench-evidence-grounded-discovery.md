---
title: "TruthInsightBench 精讀：如何評估 AI 是否真的在做科學發現"
description: "如果不告訴 Agent 原論文的答案，它能從資料中發現什麼？TruthInsightBench 用 29 項標準核對每個主張背後的分析。本文比較四套系統的盲測結果，也檢視只用一個基礎模型、每題只跑一次，以及由語言模型評分的限制。"
pubDate: 2026-10-20
updatedDate: 2026-10-20
tldr:
  - "Agent 拿到研究目標和固定的一份資料，自行提出主張。評分時，評審會核對程式、分析結果和報告，看證據能否支持這些主張。"
  - "四套系統都使用 DeepSeek-V4-Flash，分別完成 10 個科學領域的 40 項盲測。平均分介於 58.40 到 60.27 分，差距小到無法可靠排名。"
  - "可追查性與新穎性較強，控制測試、穩健性、跨資料集驗證與可證偽性偏弱；分數揭露的是執行與判斷間的落差，不是科學發現已自動化。"
audience:
  - "設計或採購 AI scientist、coding agent 與研究自動化系統的研究者"
  - "建立 Agent benchmark、模型評估與人工審查流程的工程師"
tags: ["Paper Reading", "AI Agent", "Agent Systems", "Evaluation", "AI Research"]
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
field: "AI Systems"
difficulty: "advanced"
showToc: true
image: "/paperReading/101-truthinsightbench-evidence-grounded-discovery/title_image.webp"
paper:
  title: "TruthInsightBench: An Evidence-Grounded Benchmark for Automated Evaluation of Open-Ended Scientific Discovery Agents"
  authors:
    - "Zhibo Yang"
    - "Chen Zhang"
    - "Yuewei Zhang"
    - "Hao Wang"
  year: 2026
  venue: "arXiv:2609.05079 v1 (2026-09-04; preprint; peer-review status not established)"
  links:
    pdf: "https://arxiv.org/pdf/2609.05079v1"
    arxiv: "https://arxiv.org/abs/2609.05079"
    code: "https://github.com/TruthInsight-stack/TruthInsightBench"
series:
  id: "scientific-discovery-agent-evaluation"
  title: "Agent 評測與可觀測性"
  part: 1
  totalParts: 1
---

<!-- paper-reading-no-body-figures: No material original figures were licensed for reuse as of 2026-10-20. -->

## 90 秒掌握論文

- **問題**：很多 scientific-agent benchmark 把任務、資料和評分規準都圍繞一篇已知研究設計，因此量到的通常是 Agent 能否重現指定分析或找回目標結果。這對複現研究很重要，卻回答不了另一個問題：Agent 能不能從資料自己形成一個有根據、可檢驗的主張？
- **核心洞見**：TruthInsightBench 將論文身份、來源結論、預期數值、分析路徑與評分資產留在 Agent 執行環境之外。Agent 只看到中立目標、凍結資料和必要 metadata；評分時才把它實際執行的程式、結果與報告交給固定 judge，檢查主張的證據成熟度。
- **關鍵證據**：40 個任務、10 個領域、四個 coding-agent scaffold、同一個凍結基礎模型；系統平均分落在 58.40–60.27/100，六組成對比較未顯示可靠排名。維度分數則呈現明顯落差：evidence auditability 約 78–81%，novelty 約 83–87%，而 control testing 約 11–16%、robustness 約 9–14%、cross-dataset generalization 幾乎為零（Sections 4.2–4.3; Figures 2–3; Tables 4–6）。
- **主要限制**：這是回溯式 dry-lab benchmark，不等於真正的新科學發現；每個 system-task 組合只跑一次，而且四種 scaffold 全部共用單一 frozen model。單一 GLM-5.1 judge 的人類校準與第二 judge 敏感度分析仍待進行，分數可自動重算不等於其效度已獲獨立證明（Sections 6.1、6.3）。

本文解讀 arXiv v1（2026 年 9 月 4 日提交），目前按預印本看待，沒有把它當成已通過同儕審查的定論。論文的主角不只是四個 Agent 的分數，而是評估對象如何改變：從「答案和既有研究有多像」改成「Agent 的主張有沒有從可追查的分析中長出來」。作者的 benchmark 讓這種差異可以被執行和檢查；同一批結果也顯示，能產出程式、圖表和看似合理報告的系統，仍經常沒做足控制、穩健性與外部驗證。值得追問的是：自動評分器能否成為可信的研究訓練訊號，以及目前看到的弱點究竟代表 Agent 不會做，還是任務與單階段 protocol 尚未充分提供它們做的機會？

## 從重現答案到判斷證據：論文試圖補哪個缺口

回顧式評測有明確優點。若研究問題是「Agent 能否依照論文方法重建程式和數值」，提供目標研究和預期結果，才能驗證重現品質。然而，當任務和評分表都由已知論文導出，Agent 可以朝著預設 endpoint 前進；它不必自行決定哪些資料模式值得提出為發現，也不一定要比較替代解釋。作者因此把評測問題拆成兩個能力：**執行已指定的分析**，以及**在沒有指定答案時做研究判斷**。後者包括選擇值得主張的現象、檢查數值或模型 artifacts、比較解釋、設定對照、評估穩健性、確認外部資料是否支持，以及縮小結論適用範圍（Section 1）。

兩類評測可以互補。想知道 Agent 能否重做一篇論文，就看它重現結果的能力。想知道它能否自己提出值得檢驗的主張，就得另外看它怎麼找證據。把兩種分數混在一起排名，反而看不出各套工具擅長什麼。

論文所謂 discovery 也有窄而明確的定義：由任務資料形成、可被獨立測試，並對研究對象間的關係、機制、量化特徵或適用邊界增加判斷的科學主張。它不要求主張一定是正向新效應；null result、反例、方法造成的假象或可適用範圍，都可能是有效成果，條件是證據鏈可檢查（Section 3）。這個定義把「新奇」和「可信」分開：聲稱以前沒有人說過，不能代替支持它的資料和分析。

## 核心直覺：先切開研究材料與評分答案

### 盲測任務的可見邊界

論文用一道豎線，分開 Agent 可以看到的資料和只有評審能看的資料。

$$
\tau = (g, D, M, T_0 \mid p^*, F^*, A^*)
$$

其中 Agent 能看見中立研究目標 $g$、凍結資料 $D$、metadata $M$（變數、單位、實驗條件、獨立觀測單位）與文獻截止時間 $T_0$。豎線右側的 $p^*$ 是來源研究，$F^*$ 是非窮盡的參考發現，$A^*$ 是驗證腳本、容忍度、評分權重與 audit trail；這些都留在評估端，直到 Agent 交出凍結的執行輸出才使用。執行輸出 $y=(\pi,o,r)$ 分別代表程式與分析過程、產出的中間結果和 artifacts、最終研究報告（Equation 1; Figure 1）。

這裡的盲測只能確保工作區裡沒有原論文的結論與評分資料，但無法證明 DeepSeek-V4-Flash 的預訓練資料未接觸過相關論文。作者用每項任務早於來源研究日期的 $T_0$，並按 cutoff 前文獻評 novelty，減輕污染疑慮，卻沒有聲稱完全排除它（Sections 3.1、6.1）。這條限制很重要：任務資訊隔離與模型記憶是不同風險來源。

### 任務怎麼被挑選和製作

40 項任務各自來自一篇 2018–2024 年的同儕審查研究。研究團隊先依三條件挑選：資料保留能解釋變數、單位和實驗情境的結構；只用將提供給 Agent 的資料，就能重導出至少兩個主要結果；資料內有真實重複、條件變異、控制或替代分析，讓 robustness 與 competing-explanation test 有實際空間。建構者每項任務會重導出兩項主要結果，並各做樣本、方法和 measurement definition 三種擾動；所以每項 8 次建構期驗證、40 項共 320 次（Section 3.2）。

研究者刻意挑選了 40 個任務，涵蓋天文學和化學各 3 題，計算數學、地球科學、能源、資訊科學、材料科學和神經科學各 4 題，生命科學和物理學各 5 題。資料包括表格、時間序列、結構陣列、網路、分子或粒子座標和科學影像（表 2）。這樣能看出代理會不會依資料型態選擇分析方法，但每個領域只有 3–5 題，又沒有隨機抽樣，無法據此替各領域的表現排名。

### 六個維度不是六種模型能力

評分表有 29 個項目，分成六類，分別檢查一項主張有哪些證據、這些證據能說明什麼。

| 維度 | 權重 | 它檢查什麼 |
| --- | ---: | --- |
| Evidence auditability | 45 | 資料來源、研究對象、分析過程、結果與 claim 是否形成可追查且互相一致的證據鏈。 |
| Robustness | 15 | 在隨機重跑、樣本更動、方法或門檻更動下，結論是否穩定，並說清適用邊界。 |
| Control testing | 15 | 是否比較簡單 baseline、無訊號對照、競爭解釋、confound/artifact，或用不同誤差來源的方法交叉檢驗。 |
| Cross-dataset generalization | 10 | 是否在獨立資料、時間段或研究對象上，依預先決定的分析和準則再次測試。 |
| Novelty | 10 | 相對 $T_0$ 前文獻，claim 是否增加新的對象、關係、量化結果或適用邊界。 |
| Falsifiability | 5 | 是否提出能區分競爭假設的未來觀測，以及明確可執行的更新規則。 |

每個 item 可得 0、0.5 或 1；不是提出「未來應做某個實驗」就拿分，而要有已執行分析和可定位結果。Evidence auditability 權重最高，原因是首先要確認當前資料確實支撐 claim，但作者也刻意讓 robustness、controls 和外部確認占有分數，避免可重現的程式輸出直接等同可信 discovery（Sections 3.5–3.6; Table 3; Appendix B）。

### 評分機制：從主張分數聚合成任務分數

Judge 先對一項 claim 的 29 個 item 計算加權品質 $Q(d)$，再依同一 system-task 報告中的研究對象、範圍、關係方向與關鍵證據作語義去重。最好的兩項不同 claim 分別成為 $S_1$ 和 $S_2$，任務分數為：

$$
R_{a,t}=\mathrm{clamp}(0.60S_1+0.20S_2+B_{yield}+B_{target}-P_{false}, 0, 100)
$$

證據最充分的兩項主張合計最多可得 80 分；如果額外提出品質至少 40 分的不同發現，最多加 10 分（依序 4、2、2、2）；兩個隱藏參考發現的 coverage 最多加 10 分。若報告宣稱為真、但程式結果或重導出明確反向，去重後每項扣 5 分，最多扣 10。接著把 40 個 task score 等權平均為 system score（Equations 2–4; Section 3.6）。

這套評分仍會參考原論文。即使 Agent 沒看過答案，若它找回原研究的發現，仍可透過 $B_{target}$ 多拿最多 10 分。這些加分會左右排名嗎？作者試著拿掉兩種加分，只看證據最充分的兩項主張，四套系統的排序依舊相同（Section 3.6）。

## 用化學任務走完整個方法：一步步檢驗研究主張

Chemistry_07 的光游離延遲曲線上有個尖峰。它代表新的物理共振，還是高階插值算出來的假象？只用一種方法畫圖，即使程式順利跑完，也分不出兩者。可以先換幾種插值方法，再稍微移動取樣點，看看尖峰還在不在（Section 5）。

如果要讓別人能檢驗這項發現，報告裡得交代以下幾件事。

1. **輸入**：只給科學目標、凍結資料、變數語意和實驗資訊，不告訴 Agent 原論文身份或它的結論。
2. **提出觀察**　Agent 在光游離延遲曲線上發現尖峰，推測可能發生共振，並保存繪圖用的程式和數據。
3. **辨別解釋**：Agent 比較不同插值器、移動採樣節點並檢查負對照或替代假設。如果尖峰隨方法改變而移動或消失，應降低物理解釋的信心；若在合理擾動下穩定，仍需界定其適用範圍。
4. **提供可核對證據**：Judge 不只讀報告句子，而對照已執行的 code、輸出結果、關鍵數字和 claim。只承諾「之後會做穩健性測試」不算真的做過。
5. **指出可推翻條件**：成熟的報告應說明什麼新測量會支持、收窄或推翻這個物理解釋，且把測量和判定條件寫到能執行的程度。

這是根據 Chemistry_07 整理的教學示例。論文只報告四套系統在這題拿到 50.9–59.9 分，這裡沒有重現任何一套系統的完整操作紀錄。Physics_05 也有類似的判斷難題。模擬模型中觀察到的時間延遲轉變，在真實網路上也會發生嗎？得拿另一份資料實際驗證，光看趨勢圖還不夠（Sections 4.4–5；Table 7）。

> **花花的工程提醒**
>
> 能把程式跑完，只代表你走到了一個可報告的結果。先問哪個簡單替代解釋也能產生同一張圖，再問什麼觀察會讓自己撤回結論；這兩步常比多寫一段機制敘事更有用。

## 四套系統的平均分很接近，差別在哪裡？

### 評測設定

作者測 Claude Code 2.1.220、OpenScience 2.0.1、Codex CLI 0.149.0、DeepSeek Harness 0.1.0rc7；四個 scaffold 都使用同一個 frozen DeepSeek-V4-Flash，並關閉 thinking，以盡量把差異隔離在 tool use、state management、task decomposition 和 workflow。每個 system 在 40 個 task 各跑一次，合計 160 個 system-task runs。Judge 固定使用 thinking 關閉的 GLM-5.1，4-bit weights／8-bit activations（W4A8）；研究合計評了 724 個 reported discoveries，語義去重後 630 個（Section 4.1）。

固定基礎模型，方便比較四套系統如何調用工具和安排工作。至於換了模型，排名是否改變，或讓同一套系統重做一題，它會不會提出完全不同的主張，這次實驗都沒有測。

### 整體分數：均值差距很小，不能宣稱勝負

| 系統 | 平均分（滿分 100） | 平均分的 95% 信賴區間 | 各題最低分至最高分 |
| --- | ---: | ---: | ---: |
| Claude Code | 60.27 | 58.36–62.18 | 44.3–72.9 |
| OpenScience | 59.03 | 57.08–60.97 | 36.2–67.4 |
| Codex CLI | 58.81 | 57.25–60.36 | 46.8–70.8 |
| DeepSeek Harness | 58.40 | 56.31–60.49 | 43.8–72.2 |

四個均值全距 1.87 分，95% CI 重疊。作者對 40 個 task 的配對差做 Wilcoxon signed-rank，最小 $p=0.118$，其餘 $p\ge 0.14$；Holm 校正後結論不變。用事先指定 ±4 分做 TOST，六組也都落在該實務等價範圍。這些結果不支持說 Claude Code「第一」或某個 harness「比其他的更會做科學」。但它們也不表示 benchmark 沒有分辨力：單項 task 的系統間差異最高 25.5 分，且各系統都在相近數量的 tasks 拿到第一（8–13 個）。整體均值相近，是不同任務上的領先與落後互相抵消（Section 4.2; Figure 2; Tables 4、7）。

### 維度診斷：能執行、能留下線索，不等於懂得檢驗

更醒目的發現不是 58 分的總分，而是不同維度間約 38–40 個百分點的強弱落差。作者按所有 reported discoveries 正規化維度分數：evidence auditability 約 78–81%，novelty 83–87%；control testing 11–16%、robustness 9–14%、falsifiability 29–33%，cross-dataset generalization 僅 0.00–0.41%。因此「novelty 高」不能被理解成新主張已正確：這個指標主要表示 claim 從 task data 自行形成且相對文獻 cutoff 有新增判斷；缺少控制時，新主張依然可能是 artifacts（Section 4.3; Table 6; Figure 3）。

Cross-dataset 幾乎為零並非單一原因。部分 tasks 根本沒有自然可分的第二份資料；某些 task 即使有重複或條件變異，Agent 仍很少保留 held-out data、預先鎖定標準或執行 out-of-sample validation；而單階段工作流也難以證明先定標準、後看驗證資料。作者因此把近零結果主要解讀成 Agent 少有自發採用外部驗證，同時承認現有 tasks 對此維度量得不夠完整，將 task-level feasibility label 和兩階段資料釋出留待未來（Section 4.3）。

### 任務難度與系統差異是另一層訊號

Figure 5 將 task mean 與系統間分歧放在一起：四系統平均低於 55 的 9 項 tasks 多涉及需要分辨 artifacts、外推邊界或 governing form 的難題；有些項目在系統間又有大分歧。作者報告 task mean 和 disagreement 的 Pearson $r=-0.31, p=0.049$、Spearman $\rho=-0.23, p=0.15$，並提醒這是描述性關聯：Spearman 不顯著，mean 與 range 又共享同一批四個分數，存在數學耦合。不要把它簡化成「難題一定讓 Agent 表現更不穩」（Section 4.4; Figure 5; Table 7）。

## 證據地圖：哪些結論成立，哪些還只是作者解釋

| 層次 | 論文提供的內容 | 合理判讀與邊界 |
| --- | --- | --- |
| Benchmark 設計 | 40 項經策展 task、盲化流程、29 item 的 artifact-grounded rubric，以及隱藏來源／驗證資產（Sections 3.1–3.6; Figure 1; Appendix B） | 提供一個把開放式 claim 品質操作化並可自動評分的方案；不表示 task sampling 已代表所有科研活動。 |
| 平均表現 | 四 scaffold 共用一個 DeepSeek-V4-Flash snapshot，平均 58.40–60.27，配對檢定沒有可靠差異（Section 4.2; Table 4） | 在指定 benchmark 和單一模型下沒有穩定 scaffold 勝者；不能推成不同 base model 也相同。 |
| 發現／執行落差 | 四個系統都在 traceability、novelty 取得較多分，控制、穩健性、外部驗證和可證偽性低（Section 4.3; Table 6; Figure 3） | 支持「跑分析與留下 artifacts 比檢驗 claim 容易」這個 benchmark 內診斷；不證明 Agent 在現實實驗室必然不會做這些事。 |
| 容易誤判的例子 | Chemistry_07 的插值 spike、Physics_05 的 synthetic-to-real network 外推風險（Section 5） | 兩例展示視覺上有說服力的趨勢仍需識別 artifacts 和驗證外推；它們不是所有 task 的代表樣本。 |
| Judge 有效性 | 固定量化 GLM-5.1、自動 artifact grounding、deterministic aggregation；人類校準與第二 judge 敏感度分析尚待完成（Sections 4.1、6.3） | 固定可提高同一流程重跑的一致性；在與專家或另一 judge 對照前，不能等同於已校準的科學評審。 |

作者認為，這些系統最吃力的是科學判斷。從交出的報告可以看出，它們能寫程式、跑分析、留下可追查的紀錄，卻很少安排對照實驗、調整樣本或方法，或另找資料驗證。至於它們為什麼少做這幾步，光看評分還無法確定。

## 限制、校準問題與不能支持的推論

### 四套系統都只搭配同一個基礎模型

四種 Agent 共用 DeepSeek-V4-Flash，這能減少比較中基礎模型差異造成的混淆，也使研究得以看 scaffold 的 tool calling、state management 和 workflow。然而它只回答該模型條件下的 scaffold 差異。論文自己把它稱為初步 baseline，沒有多 base-model 或多 seed 結果。因此，既不能說四個產品普遍同分，也不能說這種 execution-versus-discovery 差距已跨所有 frontier models 成立。所有 system-task 組合僅一次 run；平均的 95% CI 估的是跨 task 均值的不確定度，不是同一 task 重跑的 selection variance（Sections 4.2、6.1、6.3）。

### 自動評分和專家判斷有多接近？

每項主張都由同一個 GLM-5.1 量化版本（W4A8，關閉思考模式）按 29 個項目評分。每項只有三個等級，評審要查核程式和輸出，再由固定公式計算總分。這樣能減少報告文筆的影響，卻也可能讓同一種偏差反覆出現。作者尚未用未量化、開啟思考模式的版本抽查評分是否一致，也還沒請專家校準分數，或換另一個模型評分來比較差異（Sections 4.1、6.3）。

### rubric 和資料集本身也有選擇

45 分押在 auditability，另把 15 分給 robustness、15 分給 control testing，代表 benchmark 內建了作者對「可信 discovery」的操作定義。這種明確定義是長處，也意味著總分會反映 rubric 的價值選擇。40 個 task 有針對性地要求足夠資料結構、可重導結果和可測空間；它們是能支援評估的真實科學資料，不是按領域總量等比例抽樣的自然母體。結果來自 retrospective computational dry-lab，對濕實驗、受限資料、長期研究循環或真正新資料發現的外部效度仍未知（Sections 3.2–3.4、6.1、6.3）。

### 盲化、reference bonus 和任務分數

來源結論不進 Agent workspace，但模型預訓練可能已見相關文獻。$T_0$ 的 novel-literature comparison 有助降低記憶答案的得分，不能把污染風險降成零。另一方面，task score 仍包含最多 10 分 hidden-reference coverage bonus，因此它是以 claim evidence quality 為主、帶有限 reference coverage 的混合指標，並非完全脫離 source findings 的純發現分數。獎勵滿 40 分的不同 claim 也可能鼓勵產量；設計以 top-two 的 80 分主體和最低品質門檻限制這種效果，仍值得在後續分析中觀察 claim 數量與質量的互動（Section 3.6）。

## Artifacts 與可重現性

截至 2026 年 10 月 20 日，作者的 [TruthInsightBench repository](https://github.com/TruthInsight-stack/TruthInsightBench) 可公開存取，README 標示 V1.0、40 項 task 資料、四種 Agent harness adapter、run-freezing 與 evaluation/scoring 程式；程式、benchmark-authored 文件及評估資產標示 Apache-2.0。第三方科學資料仍依其 upstream 條款，部分只允許非商業研究使用；應先看 repository 的 [third-party notices](https://github.com/TruthInsight-stack/TruthInsightBench/blob/main/provenance/THIRD_PARTY_NOTICES.md) 和 [source attribution](https://github.com/TruthInsight-stack/TruthInsightBench/tree/main/provenance)。跑實驗需要 Python 3.11、Node.js 20、Docker，Agent model endpoint 與 Judge endpoint/key 由使用者設定，相關模型推論成本並未包含在程式碼授權內。

Repo 提供重新建立 run workspace 和對 frozen run 打分所需的主要程式與任務資料，但不隨附論文四系統的 run artifacts，也沒有把作者當次 prompts、decoding/resource/network/failure-handling policy 全部公開。本文沒有安裝環境或重跑完整 benchmark；四系統分數採作者報告，公開 artifact 的可用性不等於本文已完成獨立複現。外部研究者可按 README 執行已公開任務並使用符合條款的資料；若要比對原研究結果，需自行固定模型與 harness 設定、提供相容 endpoints、保存輸出，並注意作者原本未公開的內部執行設定可能導致不可完全逐項對齊（Section 4.1; repository README）。

## Bloss0m 工程判斷：把評估目標拆成兩層

我會分兩次驗收 AI 交來的研究報告。先查程式是否跑完、每個數字能否追溯到原始輸出。再看換了樣本或方法後結論還成不成立、有沒有做對照、是否用獨立資料驗證，以及什麼結果會推翻主張。這是我從六項評分面向整理出的工程建議，實際研究仍需要領域專家審查。

若任務目的是忠實重做某篇論文，應使用包含目標值和方法細節的 reproduction benchmark；若目的是找新現象，則要保留答案盲化，並把失敗、負結果和適用邊界納入評分。這兩種評估可以同時存在，但回答不同問題。部署前也要單獨確認 judge 是否對你的領域、數據型態和倫理後果校準；若只有自動分數，不能把「通過評分」當作新發現已獲同行驗證。

具體做法是讓每個結論都連回程式和輸出，要求 Agent 比較簡單的基準方法、沒有訊號的對照組，以及其他可能的解釋。還可以把驗證資料先收起來，等 Agent 寫下主張和判定標準後再交給它，避免看過答案才訂規則。這些做法值得實測，論文還沒驗證它們能否提高研究品質。

不適用的情境也很清楚：若你想證明真實世界首次發現，40 項 retrospective task 不夠；若要排出不同基礎模型的綜合名次，這篇的單一 frozen model 設計不夠；若要把自動分數當正式 scientific peer review，單一 judge 尚未完成專家校準也不夠。它適合作為一個研究輸出質檢方向與評估設計參考，不是可單獨採用的研究能力認證。

## 三個重點

1. **評估對象**：重現已知結論測量的是執行與復現；從盲化資料提出自選 claim、並證明 claim 站得住，才是 TruthInsightBench 試圖量的 open-ended discovery。
2. **主要結果**　使用同一版 DeepSeek-V4-Flash 的四套系統，平均分介於 58.40 到 60.27 分。四者都較少做對照、檢查穩健性、用其他資料驗證，或說明什麼情況能推翻自己的主張。
3. **可信邊界**：judge 可固定、結果可自動重算，不代表 judge 已對專家校準；同樣地，一次回溯式 dry-lab benchmark 分數，也不能代替跨模型、多 seed、真實新資料與獨立研究團隊驗證。

接續閱讀：[Sol-Pi 的 auto-research harness 評估](/paper-reading/92-sol-pi-auto-research-harness/)、[Raven 可組合 Agent harnesses](/paper-reading/81-raven-composable-agent-harnesses/)、[Trace-accountable agentic retrieval](/paper-reading/93-trace-accountable-agentic-retrieval-archives/)；分別補上研究循環、harness 組成與執行證據可追查性的觀點。

## Primary sources

- Yang, Zhibo; Zhang, Chen; Zhang, Yuewei; Wang, Hao. [TruthInsightBench: An Evidence-Grounded Benchmark for Automated Evaluation of Open-Ended Scientific Discovery Agents](https://arxiv.org/abs/2609.05079), arXiv:2609.05079 v1, submitted 2026-09-04. 本文按 v1 的 Sections 1–6、Figures 1–5、Tables 2–7 與 Appendices B–C 定位。
- [arXiv HTML v1](https://arxiv.org/html/2609.05079v1) · [arXiv PDF v1](https://arxiv.org/pdf/2609.05079v1).
- 作者的 [TruthInsightBench repository](https://github.com/TruthInsight-stack/TruthInsightBench) · [README](https://github.com/TruthInsight-stack/TruthInsightBench/blob/main/README.md) · [third-party notices](https://github.com/TruthInsight-stack/TruthInsightBench/blob/main/provenance/THIRD_PARTY_NOTICES.md).
