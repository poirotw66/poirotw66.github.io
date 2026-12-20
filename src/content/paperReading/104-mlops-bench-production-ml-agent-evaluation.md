---
title: "MLOps-Bench 精讀：Agent 能否完成生產級 ML 維運"
description: "MLOps-Bench 把 coding agent 放進 31 個真實開源 ML 專案，測試它能否跨資料、訓練、服務、監控與治理完成可執行變更。本文拆解任務如何由 repo 證據生成、六種 Agent 的 187 項評測結果，以及 31.2% 任務完成率與 68.7% 測試通過率之間的關鍵落差。"
pubDate: 2026-10-20
updatedDate: 2026-10-20
tldr:
  - "MLOps-Bench 要求 Agent 在指定版本的 ML 專案裡實作新功能，同時確保原有功能仍能正常運作。"
  - "在 187 項 held-out 任務上，Codex（GPT-5.5）任務完成率為 31.2% [25.0, 43.1]，測試通過率為 68.7% [54.0, 75.6]；每一題都得通過該題的所有測試才算完成。"
  - "這是以公開 repo 合成任務的 benchmark，不是商業生產事故研究；測試套件只能近似完整契約，且信賴區間算法未在論文中交代。"
audience:
  - "設計 repository-level coding-agent 評測與工程可靠性門檻的研究者"
  - "評估 AI coding agent 是否適合 ML 平台、MLOps 與維運任務的技術主管"
tags: ["Paper Reading", "AI Agent", "Agent Systems", "Evaluation", "AI Research"]
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
image: "/paperReading/104-mlops-bench-production-ml-agent-evaluation/title_image.webp"
field: "AI Systems"
difficulty: "intermediate"
showToc: true
paper:
  title: "MLOps-Bench: Benchmarking AI Agents on Production ML Engineering in Real Repositories"
  authors:
    - "Quoc Co Tran"
    - "Hitesh Laxmichand Patel"
    - "Diwakar Mahajan"
    - "Kshitij Bakliwal"
    - "Avi Sil"
    - "Katrin Kirchhoff"
  year: 2026
  venue: "arXiv:2610.23506 v1 (2026-10-16); Findings of EMNLP 2026 (forthcoming)"
  links:
    pdf: "https://arxiv.org/pdf/2610.23506v1"
    arxiv: "https://arxiv.org/abs/2610.23506"
    code: "https://github.com/oracle-samples/mlops-bench"
series:
  id: "agent-systems-agent-evaluation"
  title: "Agent Systems and Evaluation"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**： 一般程式修復 benchmark 看 Agent 能否修 bug，競賽式 ML benchmark 看模型或分析結果；兩者都不一定測到 ML 系統日常維運的跨階段契約，例如訓練和推論特徵一致、部署有模型版本、監控能觸發告警、CI 會擋下不合格發布。
- **核心洞見**： 把 Agent 放進凍結的真實開源 ML repository，將需求綁定到 repository 原有的程式、設定和工作流程，再用 fail-to-pass（F2P）測新增行為、pass-to-pass（P2P）保護原有行為。任務不是要複製作者給的 oracle patch，而是滿足外部可觀察的工程契約。
- **關鍵證據**： 31 個 repo 產生 212 個已驗證任務；建構時用 25 題開發集調整流程，結果在其餘 29 個 repo 的 187 題評估集上比較六個 Agent。最高的 Codex（GPT-5.5）任務完成率 31.2% [95% CI 25.0–43.1]，逐項測試通過率 68.7% [54.0–75.6]（Table 3、Table 6）。
- **主要限制**： 測試通過率是全部個別評分測試的比例，任務完成率則要求單一任務的有效評分測試全部通過。兩者差距表示許多變更做到部分功能，仍漏掉一項以上要求；它不能直接換算成真實事故率或生產工作中的成功機率。

這篇論文於 2026 年 10 月 16 日在 arXiv 發表第一版，頁面註明即將收錄於 Findings of EMNLP 2026。作者想知道，當 Agent 修改一套機器學習系統時，能否看出不同環節之間的依賴關係？例如，訓練時多用了一項特徵，上線後的服務也得算得出同一項特徵。為此，研究團隊從公開專案的現有流程設計任務，實際執行六種 Agent 交出的程式，檢查它們是否顧到了上下游。

## 既有方法的限制：為何一般 coding benchmark 不足以代表 MLOps

機器學習系統的正確性不只存在於模型函式裡。資料載入器需要守住 schema；特徵定義要在訓練與推論間保持一致；訓練輸出要帶有可追溯的 artifact metadata；服務介面需拒絕格式錯誤的請求；監控必須發出有意義的訊號；發布流程則要把品質門檻接到實際 workflow。單一模組的修補可能改變下游服務，單一測試通過也不能保證其他受保護行為沒有回歸。

作者在導論和 Table 1 比較了兩類評測。SWE-bench 取材自真實專案的 issue，資料科學和機器學習評測則多半看實驗、分析、建模或競賽成績。作者認為，這些評測很少同時要求 Agent 在實際專案中修改程式、顧及模型生命週期各階段的要求，並用測試找出表面合理卻漏做了幾步的修改。這份比較也沒有涵蓋商業系統裡所有的維運工作。

MLOps-Bench 每題都會給 Agent 一份固定版本的專案副本和自然語言任務，讀檔、修改程式或設定、執行命令，最後交出 patch。評分器再加入 benchmark 測試，在同一環境判定哪些新行為成立、哪些原行為保住。Agent 不會看到 oracle patch、buggy baseline、產生任務時使用的 repository analysis metadata，或生成器的重試紀錄（Section 4A）。這讓比較落在可執行結果上，而非回答是否聽起來有道理。

## 核心直覺：完整任務要同時新增與保留行為

傳統「測試有過幾項」容易把局部進度誤讀為任務成功。MLOps-Bench 把測試分成兩種不同契約：

- **F2P，fail-to-pass：** 新需求在起始的 buggy baseline 上應該失敗，在符合任務要求的修改後才通過。例如 serving API 必須拒絕缺少欄位的輸入，或 workflow 要在模型品質退步時阻止發布。
- **P2P，pass-to-pass：** 新 patch 不應破壞原本已存在的行為，例如公開函式介面、空輸入處理或相鄰模組功能。此類測試可重用或微調既有測試。

所以一次任務不是「讓一個新測試變綠」。它要求新契約成立，且相關舊契約仍然成立。某個 Agent 若新增了 threshold check，卻沒有把它接入 CI 入口，可能通過局部函式測試卻無法阻擋真正的 release；若改動格式正確但破壞既有 API，則可能新增行為通過、P2P 回歸測試失敗。Table 5 正是把 task completion 定義為該任務所有有效評分測試皆通過；test pass rate 則是跨評測任務計算個別測試的通過比例。

![Figure 1: MLOps-Bench 從公開 repository 證據產生任務並執行評估的流程](/paperReading/104-mlops-bench-production-ml-agent-evaluation/figures/figure-1-construction.webp)

**Figure 1｜** 論文 Figure 1：凍結 repo、萃取生命週期證據、生成任務與 oracle／buggy patch、建立行為測試，最後對 Agent patch 評分。圖中呈現 benchmark 的建構管線，而非 Agent 成功率。來源：Tran 等人，arXiv v1，Figure 1，CC BY 4.0。 [原文圖與說明](https://arxiv.org/html/2610.23506#S0.F1)。

## 用一個例子看懂完整流程：讓模型發布有證據可查

Appendix A 的 Table 8–10 用一個 預測病患候診時間的例子呈現跨階段任務。原 repo 有 Airflow DAG、Python task modules、MLflow metadata、KServe-style deployment YAML、Kubernetes manifests 和 ELK observability manifests。這個例子不是另外做的真實商業部署案例，而是論文附錄中的 benchmark task 展示。

1. **輸入：** Agent 取得任務說明和可編輯的起始 repository snapshot。需求是建立從資料到發布決策的 end-to-end flow。
2. **資料與特徵**　DAG 要記錄通過驗證的資料集版本、品質報告、欄位規格與資料來源。特徵處理流程要記錄特徵版本和統計值，並建立基準，供日後比較訓練與上線時的特徵差異。
3. **訓練與服務**　訓練後要留下 MLflow 執行紀錄或模型 URI、評估指標，以及模型是否符合候選資格。服務端要記錄部署設定的版本、檢查服務能否接收請求，並蒐集預測時的運作數據。
4. **監控與治理**　先訂出資料漂移、延遲和錯誤率的門檻，規定每次預測要記錄什麼。CI/CD 再核對各階段交付的檔案，彙整發布依據，指定出問題時要回復到哪個版本，最後決定擋下發布（blocked）、只開放小部分流量（canary_only），或核准發布（approved）。
5. **可能失敗點：** 每個檔案單獨有效，並不代表各階段引用同一資料、特徵、模型版本。若部署 manifest 指向舊模型，或監控門檻沒有接入發布 workflow，新增的局部功能可能看似完成，整體契約卻不完整。

Table 9 列出的示例限制包括至少 10,000 rows、類別特徵完整度高於 99.5%、target 完整度高於 99.9%、重複率低於 0.5%、feature freshness 在 24 小時內、模型品質退化不超過基準 2%、p95 serving latency 不超過 500 ms，以及 prediction error log rate 低於 1%。這些數值屬於該示例任務規格，不是 benchmark 所有任務的通用門檻，也不是論文實驗中量到的服務表現。Table 10 進一步描繪 artifact 從 data pipeline 到 feature、training、serving、monitoring，再交由 CI/CD governance 使用的交接關係。

作者以 oracle patch 表示一種可行實作，不是唯一正解。只要替代 patch 通過契約測試、保留行為，同樣可視為正確。相對地，buggy baseline 也不是故意放入語法錯誤的稻草人；它模擬常見的不完整工程做法，例如加了 API 卻漏 schema validation、訓練與服務計算特徵不一致、artifact 缺 metadata、只處理正常輸入、或監控有 metrics 卻沒有 thresholds（Section 3.5）。

## 方法流程：任務如何從 repo 證據變成測試

作者先用 MLOps 相關關鍵詞尋找可 clone 的公開 ML 專案，再人工挑選 31 個 repo，考量生命週期訊號、領域多樣性、建置與稽核可行性（Section 3.1）。每個 repo 固定一個 source snapshot，記錄 commit、授權、語言、相依套件、測試命令、workflow 與可能的修改位置。這個 frozen snapshot 是生成任務和評測時的共同起點；日後重跑時也能查到當初用了哪個版本。

生成器先整理專案的用途、使用者和營運風險，再找出程式入口、資料路徑、設定、模型檔、服務介面與測試。接著，它逐一檢視資料處理、特徵、訓練、評估、服務、監控、CI、部署與治理流程，把發現的缺口寫成候選需求。每項需求都得指出涉及哪些檔案、預期結果、限制和必須保留的行為（Sections 3.2–3.4）。找不到依據、無處修改或無法用程式驗證的題目都會被剔除。

每個通過驗證的 task 有五個說明欄位：business motivation、technical context、behavioral requirement、constraints，以及指出隱藏測試檢查意圖的 evaluation intent。之後生成 oracle implementation 和一個合理但有缺陷的 baseline，再生成 F2P 與 P2P 測試。任務只有在 oracle 同時通過兩組測試、buggy baseline 至少因預期理由失敗一項 F2P、測試不依賴外部服務或隱藏狀態時才納入（Section 3.5）。

![Figure 2: MLOps-Bench 按生命週期階段比較任務完成率](/paperReading/104-mlops-bench-production-ml-agent-evaluation/figures/figure-2a-stage-task-completion.png)

![Figure 2: MLOps-Bench 按生命週期階段比較個別測試通過率](/paperReading/104-mlops-bench-production-ml-agent-evaluation/figures/figure-2b-stage-test-pass.png)

**Figure 2｜** 論文 Figure 2 的兩個 heat map 分別顯示各 Agent 在七個 MLOps 階段的 task completion 與 test pass rate。階段分數不平均：作者指出 monitoring／observability 和 end-to-end 對 coding agents 相對較強，feature engineering 和 serving 對數個 Agent 仍困難。不要把第二張面板的逐項測試比例讀成該階段整體任務完成率。來源：Tran 等人，arXiv v1，Figure 2(a–b)，CC BY 4.0。 [原文圖與說明](https://arxiv.org/html/2610.23506#S4.F2)。

## 實驗設定：哪些 Agent 解了哪些任務

完整 benchmark 有 212 個任務，分布在六個核心 MLOps 階段和一個 end-to-end 類別（Table 3）：data pipelines 31 題、feature engineering 30 題、model training 29 題、model serving 31 題、monitoring／observability 31 題、CI/CD and governance 31 題、end-to-end MLOps flow 29 題。建構流程先保留 25 題作 development split，用來調整 prompts、oracle construction、test construction 和 validation checks；論文將其餘 **29 個 repo、187 個任務**用作 evaluation split。總語料有 636 F2P 與 856 P2P 測試，合計 1,492；evaluation split 則為 563 F2P、736 P2P，合計 1,299（Table 3）。任務階段數略不平均，是五個候選任務在品質檢查時被排除所致。

Table 4 把六套系統分成兩類。互動式程式開發工具能讀寫檔案、執行命令，再根據錯誤訊息修正程式。作為比較基準的 Agent 則用 LangGraph 實作，依照 ReAct 流程產生並執行程式。下表列出各系統使用的模型和 Table 6 的成績。

| Agent 系統 | 類型與模型 | 任務完成率（95% CI） | 個別測試通過率（95% CI） |
| --- | --- | ---: | ---: |
| Codex | Coding agent，GPT-5.5 | 31.2% [25.0, 43.1] | 68.7% [54.0, 75.6] |
| Claude Code (Sonnet) | Coding agent，Sonnet 4.6 | 16.5% [8.6, 24.4] | 52.3% [44.9, 64.2] |
| Claude Code (Opus) | Coding agent，Opus 4.6 | 19.4% [15.7, 25.8] | 52.9% [42.1, 63.9] |
| Base Agent Sonnet | ReAct base agent，Claude Sonnet 4.6 | 14.5% [7.8, 24.9] | 39.2% [25.9, 47.7] |
| Base Agent GPT 5.5 | ReAct base agent，GPT-5.5 | 16.9% [8.6, 25.9] | 47.9% [36.5, 52.7] |
| Base Agent GPT 5.2 | ReAct base agent，GPT-5.2 | 13.4% [8.8, 21.9] | 31.4% [24.7, 46.3] |

結果是該次評測跑在同一類 repository-level harness 下的比較。論文報告模型與 Agent 產品可取得的識別資訊，但沒有完整交代這些產品版本的設定、工具／token／時間上限，也沒有在結果表旁說明 95% 信賴區間的計算方法。因此表內數字應視為作者報告的 benchmark 結果；無法單憑目前的論文細節判斷 CI 是否反映跨次執行變異，或如何處理任務差異。

## 結果怎麼讀：通過一部分測試，仍可能交不出完整變更

讀 Table 6 時，先看兩個百分比各自在數什麼。把所有題目的測試放在一起算，Codex 通過了 68.7%。改成一題一票，每題都得通過該題所有計分測試才算完成，Codex 就只完成了 31.2% 的題目。兩個百分比的分母不同，不能相減就說「36.5% 的題目差一點成功」。要知道多少題只差一項測試，還得看逐題紀錄。

這個差距支持一個範圍有限但重要的結論：在此 benchmark 中，可執行的部分進展常伴隨至少一個未滿足契約或回歸。它說明不能把 patch 可執行、局部測試成功或自然語言解釋完整，單獨當成任務完成條件。它沒有量出真實企業工作流的事故率，也不代表相同模型在其他工具、repo、限制或人工監督下會有相同成績。

同樣使用 GPT-5.5 時，Codex 的任務完成率為 31.2%，基準 Agent 為 16.9%。同樣使用 Sonnet 4.6 時，Claude Code 為 16.5%，基準 Agent 為 14.5%。Claude Code 搭配 Opus 的完成率也高於搭配 Sonnet。互動工具和反覆修正的機會可能有幫助，但各套系統的架構、工具和操作流程也有差異，無法單獨算出每個因素的貢獻。

Figure 2 顯示生命週期各階段表現不同；作者報告 monitoring／observability 和 end-to-end 任務對 coding agents 相對強，feature engineering 與 serving 對多個 Agent 較難。換一批專案後，各階段的難度排序也可能改變。Table 7 則只計算失敗任務中的診斷類別比例：Codex 失敗最常被歸為錯誤功能（56.8%），其次是 import 問題（20.5%）與缺少相依套件（13.6%）；各欄是失敗任務的 error-category share，不是所有 187 題的失敗率。作者亦指出 Sonnet 的 repo 整合錯誤較多，Opus 有較多不同型態、包含 timeout 的失敗，base wrapper 則欠缺動態瀏覽、執行與修復流程。

![Figure 3: Codex 在 benchmark 任務中的通過 patch 範例](/paperReading/104-mlops-bench-production-ml-agent-evaluation/figures/figure-3a-codex-pass.webp)

![Figure 3: Codex 在 benchmark 任務中的失敗 patch 範例](/paperReading/104-mlops-bench-production-ml-agent-evaluation/figures/figure-3b-codex-fail.webp)

**Figure 3｜** 論文 Figure 3(a–b) 並列一個 Codex 通過與一個失敗的 benchmark 範例，展示逐項行為測試如何分辨 patch 的結果。這是兩個案例，不是整體錯誤分布的統計圖；失敗類別比例應查 Table 7。來源：Tran 等人，arXiv v1，Figure 3(a–b)，CC BY 4.0。 [原文圖與說明](https://arxiv.org/html/2610.23506#A2.F3)。

## 人工審查了哪些題目和測試？

作者做了三種人工檢視。第一種比較既有 issue 是否適合作為 MLOps 任務：五位有 ML engineering 背景的 annotators 對兩組各 25 項進行雙人標註。SWE-bench 被分類器標為 MLOps 候選的 PR 中，只有 12/25（48%）獲雙方一致判定為 MLOps，pooled κ=0.50；新生成的 25 個任務全數獲一致肯定。作者據此支持用明確的 lifecycle evidence 造題，而非直接把一般 repo issue 改標成 MLOps 任務（Section 3.8.1）。樣本各 25 項，結果不能代表所有 SWE-bench issue 或所有生成任務。

第二種檢查 F2P 測試是否涵蓋任務規格中的可觀察行為：從任務隨機抽 10 題，由兩名 annotator 各自判讀每題。9/10 組被一致認為涵蓋其明述契約，另一組未完全涵蓋，但兩位審查者分別估算平均涵蓋 85%；總 raw agreement 100%，κ=1.0（Section 3.8.2）。這讓測試品質不只由生成器自我宣稱，但樣本仍只有十題，而且 F2P 較直接覆蓋新增行為，不等於完整涵蓋每種環境互動或長期維運風險。

第三種檢查替代實作是否也算正確。10 個 patch 中，8 個一開始即由兩位 annotator 判定為可接受替代方案；另兩個經第三人仲裁後也被判為有效替代實作（Section 3.8.3）。這個結果很關鍵：oracle 是可行性參考，行為契約才是接受標準。它降低測試只偏好同一份 patch 文字的疑慮，但只涵蓋十個 patch，不能推出全部任務已排除 overfitting 或測試過窄的風險。

## 證據地圖與主要限制

| 想回答的問題 | 論文證據 | 可以支持什麼 | 尚不能支持什麼 |
| --- | --- | --- | --- |
| Agent 是否能做 repo-native MLOps 改動？ | 29 個 held-out repo、187 題；Table 6 的 task completion | 此六種系統在這份凍結 benchmark 的整題通過率；coding agent 整體表現較高 | 所有 AI Agent、所有商業 ML 平台或自然工作流的成功率 |
| 局部進展和完整契約差多少？ | Table 5 定義兩個 metric；Table 6 報告完成與逐測試通過 | 即使多數測試通過，整題仍可能失敗 | 逐題部分通過分布或「接近成功」的任務比例；論文未提供足以計算它的聯合分布 |
| 測試是否不偏好 oracle patch？ | 10 題 F2P contract audit 與 10 個替代 patch audit，Section 3.8.2–3.8.3 | 小樣本人工審查支持測試大多覆蓋明述行為，也接受被審替代方案 | 對 212 題全部測試的完整人工驗證 |
| 哪些地方比較脆弱？ | Figure 2、Table 7 | 階段差異與失敗型態值得另外追蹤；錯誤功能、imports、dependency 是重要失敗類別 | 各階段成績不同的確切原因 或真實生產事故機率 |

作者在 Limitations 明確指出 repo 是具真實 ML lifecycle 結構的公開程式庫，並非已部署的商業系統；題目從 repo 證據合成，不是全數來自自然發生的 production incident。合成任務可以更局部、更明確、更靠近測試格式，有限測試也只能近似生產正確性，無法涵蓋所有下游互動、負載、資料分布與營運失敗（Section 6）。因此標題中的 production ML engineering 說的是任務所模擬的工程領域和生命周期契約，不等於直接觀察企業生產成效。

生成流程由一個模型家族參與，而評估有多種模型，作者承認存在生成測試風格和某些 Agent 對齊的潛在效度威脅；最高分系統不屬生成時使用的家族，降低了最直接的偏袒疑慮，仍不能排除較細微的風格偏差（Section 6）。此外，Table 6 有 95% CI，卻未在可見方法描述中給出其計算程序；同時沒有足以重建所有 Agent 工具、版本、token 或時間預算的設定細節。這些報告缺口限制了跨 benchmark 的精密比較。

## Artifact 與可重現性

截至 2026-10-20，作者的 [GitHub repository](https://github.com/oracle-samples/mlops-bench) 公開程式、資料集與 source-repository inventory；其 README 列出 31 個來源 repo、212 項任務、636 個 F2P 和 856 個 P2P tests，並指出 released task workspaces 是可獨立檢查的 benchmark artifacts。程式庫標示 Apache-2.0；arXiv HTML 將本文標示為 CC BY 4.0。Repository 不指定唯一的 suite-wide Agent runner；README 提供單一任務與 oracle contract 的 pytest quick start，完整 Agent 比較需要相容的外部 evaluation harness。

本文沒有重跑六種 Agent，也沒有重建完整 leaderboard；分數是論文作者報告值。公開的凍結任務、測試和 repo provenance 為外部重跑提供材料，但要重現論文整體結果，仍須取得並設定相應 Agent 系統、底層模型與一套相容 runner，且需釐清原評估的工具和時間限制。因論文沒有列足這些設定與信賴區間算法，僅有資料集並不能保證另一組環境會得到相同數字。

## Bloss0m 工程判斷：什麼時候適合用？

我的工程建議是把驗收分成兩步。先用 F2P 和 P2P 測試確認新功能符合需求、舊功能依然正常，再檢查各元件如何交接。例如，訓練流程存好新模型後，服務端載入的真是這個版本嗎？品質檢查失敗時，CI 真的會擋下發布嗎？

採用分數時，把它當作候選系統的基準線或一種風險訊號，並清楚保留 repo、任務、Agent、模型和測試範圍。若要據此決定授權 Agent 直接上線、估計企業生產力或比較不同供應商的真實事故率，證據不足。更合適的下一步是用自家凍結 repo、代表性的維運需求、保護性回歸測試與人工審閱，建立私有驗收集；逐任務查看 patch 和失敗行為，再決定哪些低風險工作可逐步自動化。這段是根據 benchmark 設計與限制推導的工程建議，非本文作者已驗證的部署流程。

## 三個重點

1. **技術概念：** MLOps-Bench 把 repo 原生生命週期證據轉成新行為與保留行為的雙重測試契約，oracle patch 不是唯一正解。
2. **實驗發現：** 在 29 個 held-out repository 的 187 題中，Codex（GPT-5.5）有 31.2% 任務完整通過率、68.7% 個別測試通過率；高測試通過比例仍與完整任務完成有落差。
3. **適用邊界：** 這是 31 個公開 repo 上的合成 production-style 任務評估，不能直接當成商業系統部署成效或自動上線安全證明。

從 [SWE-bench](/paper-reading/26-swe-bench-github-issue-evaluation/) 的單一 issue 讀到 [Agent 系統評測](/paper-reading/83-agents-are-systems-not-models-agentic-evaluation/)，比較測試通過和整項工作完成各需要哪些證據。

## Primary sources

- Tran, Quoc Co, Hitesh Laxmichand Patel, Diwakar Mahajan, Kshitij Bakliwal, Avi Sil, and Katrin Kirchhoff. [“MLOps-Bench: Benchmarking AI Agents on Production ML Engineering in Real Repositories.”](https://arxiv.org/abs/2610.23506) arXiv:2610.23506v1, October 16, 2026. [PDF](https://arxiv.org/pdf/2610.23506v1) · [HTML](https://arxiv.org/html/2610.23506).
- [Official MLOps-Bench artifacts and task corpus](https://github.com/oracle-samples/mlops-bench).
