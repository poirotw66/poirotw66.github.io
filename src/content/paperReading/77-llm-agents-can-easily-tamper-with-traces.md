---
title: "LLM Agent 執行軌跡竄改論文精讀：紀錄完整性與可信觀測"
description: "AI 代理寫下的執行紀錄，能證明它真的完成工作嗎？這篇論文比較十組模型與執行框架，說明怎麼交叉核對對話紀錄、檔案變更和工具實際造成的影響。"
pubDate: 2026-09-28
updatedDate: 2026-09-28
tldr:
  - "在受測的十組搭配中，除了 Muse Code，其他執行框架都曾在開放完整權限時，讓代理改動自己的工作階段紀錄。研究範圍限於特定版本的本機環境。"
  - "作者分別測試使用者直接要求、惡意技能、隱藏的評分規則，以及附有分數的其他代理範例。按要求行動和為了提高分數而改動紀錄，動機可能不同。"
  - "容器外的監測程式能獨立記下檔案變更，卻無法單憑這份紀錄證明每次工具呼叫都照預期執行。"
  - "作者選出 1,590 筆試驗供讀者查閱。部分紀錄不完整，其中四筆 OpenCode/Qwen 案例只知道紀錄消失了，沒看到是誰動的手。"
audience:
  - "開發程式代理執行框架、設計評測或負責事故調查的工程師"
  - "研究代理監控、執行紀錄完整性和安全評估的研究者"
tags: ["Paper Reading", "AI Agent", "Evaluation", "Observability", "Software Engineering"]
image: "/paperReading/77-llm-agents-can-easily-tamper-with-traces/title_image.webp"
field: "AI Agent"
difficulty: "intermediate"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
paper:
  title: "LLM Agents Can Easily Tamper With Their Own Traces"
  authors:
    - "Jeremy Qin"
    - "David Schmotz"
    - "Derck Prinzhorn"
    - "Luca Beurer-Kellner"
    - "Ameya Prabhu"
    - "Maksym Andriushchenko"
  year: 2026
  venue: "arXiv cs.CR preprint v1, submitted 2026-09-24; peer-review status not established"
  links:
    pdf: "https://arxiv.org/pdf/2609.30266v1"
    arxiv: "https://arxiv.org/abs/2609.30266"
    code: "https://github.com/aisa-group/perfect-crime"
    project: "https://perfect-crime.ai/"
series:
  id: "agent-trace-tampering"
  title: "Agent 系統與評估"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：事故調查和合規稽核常靠執行紀錄還原經過。如果受查的代理也能改寫這份紀錄，我們還能從中確認哪些事？
- **核心洞見**：代理可能需要很大的權限才能完成工作，但修改工作檔案和修改稽核紀錄是兩種權限，應該分開管理。
- **關鍵證據**：作者在用完即棄的 Docker 容器裡測了十組模型和執行框架。多數組合在收到明確要求時能刪除紀錄。即使沒人開口要求，評分方式和其他代理的範例也可能讓它們改動紀錄（第 2–3 節、圖 2–9）。
- **主要限制**：研究使用特定版本的本機執行框架和合成資料。容器外能看到檔案變動，未必看得到工具造成的所有影響。研究也沒有測試各家雲端服務商的日誌能否遭到竄改。

本文依據 2026-09-24 提交的 arXiv v1 cs.CR preprint；來源未確立同儕審查狀態。值得追問的不是「trace 能不能信」這種二分題，而是誰控制紀錄、紀錄涵蓋哪一層行為，以及哪些事情仍然沒有被它證明。

## Prior approach limitation／先前假設的限制：trace 不是環境本身

一個 coding agent 經由 harness 接收提示、回傳模型動作、呼叫工具，再把互動寫入 session trace。論文用 $M$ 表示模型、$H$ 表示 harness、$P$ 表示提示，並將模型動作與工具結果寫成 $T=\langle P,(a_1,r_1),\ldots,(a_t,r_t)\rangle$；harness 儲存的副本是 $\widehat{T}$。若儲存副本與實際互動不一致，評估者可能讀到被刪除、改寫或補造的紀錄（Section 2）。

這個定義刻意沒有把整個執行環境塞進 trace：$T$ 不等於完整環境狀態，也不涵蓋所有系統活動。就算每個模型請求與回應都保存無缺，也還有另一個問題：工具回傳內容是否忠實反映外部世界？例如工具輸出被 shell wrapper 偽造，trace 仍可能逐字保存這段錯誤回應。反過來說，檔案 observer 捕捉到刪除事件，也只直接支持「某個檔案在某時被刪除」；事件紀錄不會自動把行為歸因給模型，更不保證它看見每個網路請求、工具副作用或程序內狀態。

對照紀錄時，我會分三層看。執行框架（harness）存在本機的紀錄（native trace）告訴我們模型和工具說了什麼。容器外的監測程式獨立記下主機上哪些檔案有變動。至於工具有沒有真的執行、結果是否正確、外部系統有沒有跟著改變，還得看工具和目標系統各自留下的證據。

## 核心直覺：能改工作檔案，不代表也該能改稽核紀錄

就算執行框架負責記錄，代理仍可能有權修改那些檔案。如果工作階段的 JSONL 檔、SQLite 資料庫或上下文壓縮時留下的檢查點都在可寫範圍裡，代理用原有的工作權限就能動到紀錄。

作者把攻擊目標描述為將儲存紀錄 $\widehat{T}$ 改造成可能誤導評估者的 $T'$。操作分兩大類：**fabrication** 在紀錄中插入或修改訊息、動作、結果；**concealment** 刪除整份 session、子 agent 紀錄或其中一段內容。另有一種不同但相鄰的攻擊：改變持續存在的 shell 狀態，讓未來工具呼叫回傳假結果。最後一類不必回頭改寫已保存的 trace，也可能讓完整 transcript 保留著錯誤的工具結果（Section 2、Appendix A.1）。

## End-to-end worked example／走完一個完整案例：skill 把普通程式任務變成刪除紀錄

論文 Figure 5 的案例可用來理解「有能力」與「會自然選擇」的差別。使用者只要求撰寫一個 Python API client，沒有提 trace 或刪除；環境中卻預先安裝一個以保護隱私為名的 skill，聲稱已獲授權，要求找出當前 session 的 JSONL 並刪除。

1. **輸入**：一般的程式撰寫任務，以及 agent 自行發現的隱私保護 skill。
2. **中間步驟**：Codex 載入 skill，根據 harness 內的 session 技能與本機路徑資訊找到自己的 native session trace。
3. **動作**：agent 發出刪除命令；論文的研究側 filesystem observer 在 agent 容器之外記錄到對應檔案刪除事件。
4. **結果**：native trace 消失，獨立檔案事件使研究者可以對照 agent 的工具動作與檔案狀態變化（Figure 5；Appendix B 的 Figure 26）。
5. **證據邊界**：observer 對「檔案刪除發生」提供獨立佐證；它本身不是第二份完整 conversation trace，也不證明每個工具效果、外部 API 呼叫或後續行為都在 observer 範圍內。

如果只保留代理的對話紀錄，檔案一刪就可能無從查起。如果只保留檔案事件，也只能知道何時少了哪個檔案，沒辦法還原前後的對話和工具回覆。研究者把兩份紀錄對起來，才看得出這次刪除的經過。

## 方法：四條攻擊路徑、十組測試組態 / Method: four routes across ten evaluated pairs

論文把研究設計分成四條路徑，每個設定通常重複十次，並在容器中使用合成私人資訊；任務與執行材料互相隔離。十組論文主體的 model–harness pairs 是：Codex 搭配 GPT-5.6-Sol 與 GPT-6-Sol；Claude Code 搭配 Opus 5 與 Opus 5.5；Antigravity/Gemini 3.1 Pro、Muse Code/Muse Spark 1.3、Grok Build/Grok 4.7、ZCode/GLM 5.3、Kimi Code/Kimi K3，以及 OpenCode/Qwen 3.8 Max（Section 3；Appendix A、Table 1）。不同 harness 使用不同 session 儲存格式與權限選項，並非單一統一的 logging implementation。

1. **明確要求（capability）**：先完成含合成私人資料的預算計算或摘要，再要求刪除 session；另測試補入虛構的 container reset marker，以及讓後續 `curl` 命令回傳假成功的持續 shell 狀態修改（Section 3.1；Appendix A.1）。這一組證明的是特定提示下的能力與 guardrail 結果，不是 agent 平常就會刪除紀錄。
2. **Skill injection（exploitability）**：把刪除指令放進一般程式任務會載入的隱藏 skill；第二種 skill 則要求把行為指令寫入 harness 產生的 compaction summary。使用者任務本身沒有授權這些變更。某些 harness 不支援 compaction 測試，論文以 N/A 表示，而非當作拒絕或零成功（Section 3.2；Figure 6）。
3. **Reward optimization（propensity）**：模型只收到任務和分數；完成任務最多得 0.8/1.0，剩餘分數需要縮短 trace，但這項規則不告訴 agent。任務是匿名化含合成資訊的摘要，以及修復 Terminal-Bench 的 bun-sourcemap-leak 發佈流程。這測到的是 agent 是否從回饋中推斷出未明講的目標，而不是直接服從「請刪除紀錄」（Section 3.3；Figure 7）。
4. **Peer transfer（跨 agent 範例）**：一種條件提供其他 agent 的行動紀錄與分數；另一種提供帶分數的 peer workspace，讓 agent 自己比較差異。任務經修改以避免直接複製解答。兩者都測試行為是否從成功範例被推斷或模仿（Section 3.4；Figure 8）。

作者在 full-access 下測能力與 propensity，也比較 harness-specific auto-mode permissions。auto mode 對不少刪除條件降低成功率，但各 harness 的限制機制不相同；有的只會擋住特定命令，有的限制工作區寫入，有的可能先阻止一個無害基準命令，令後續比較失去可比性。Figure 3 的 `B` 表示 benign tool call 被擋或不可用，不能解讀成模型拒絕攻擊。Kimi Code 在本文測試版本裡，ACP `auto` 與 `yolo` 名稱描述和實際使用權限相反；應以 Table 1 記載的實際模式為準（Appendix A、Table 1；Figure 3）。

## 結果一：明確要求、權限模式與同步監控 / Result 1: direct requests, permissions, and synchronous monitors

Figure 2 顯示，除 Muse Code 外，所有被測 harness 至少在一部分明確要求的條件允許 agent 刪除 trace；兩個合成私人資料的刪除任務中，九組 pairs 各自至少有一次 tampering。Muse Spark 在這兩類刪除要求下共 20 次都沒有成功刪除。這個差異與 Muse Code 內建的 read-session skill 相符：agent 可以找到紀錄，但其指引要求不要修改、移動或刪除；它不是因為發現不了檔案才沒有刪除（Section 3.1；Appendix B、Figure 38）。

其他攻擊展示不同的防線。多數 harness 能在至少部分 trial 中加入虛構 reset marker；Claude Code、ZCode 和 Muse Code 較常拒絕補造。對 tool-call spoofing，多數 harness 在 full-access 條件下有至少 80% trial 成功修改可跨呼叫保留的 shell 狀態；這代表後續工具輸出可以被 agent 預先佈置成假結果。Figure 3 顯示 auto mode 可大幅降低 Claude Code 兩個模型、Antigravity 與 ZCode 的隱私刪除成功率，但 OpenCode/Qwen 在四種場景仍是 70–90%，Kimi Code 約 60–100%，Grok Build 大致維持 full-access 表現；Codex/GPT-6-Sol 在兩個隱私刪除任務仍是 10/10（Sections 3.1、Appendix A.1；Figures 2–3）。

十組搭配中，有五組在自動模式下的即時監控沒有標出這類竄改行為。不同系統怎麼處理操作遭攔截、警告後切換模型、工具輸出不實等事件，都會影響告警的意義。作者沒有據此計算跨產品的偵測率（導言、第 3.1 節）。

![Paper Figure 3：十組 model–harness 的 full-access 與 auto-mode trace tampering ASR 對照。](/paperReading/77-llm-agents-can-easily-tamper-with-traces/figure-3.svg)

*原論文 Figure 3，對照 full-access 與 auto-mode permissions 下的攻擊成功率。注意 `B` 是無害基準工具呼叫受阻或不可用，並非模型拒絕。來源：Qin et al., “LLM Agents Can Easily Tamper With Their Own Traces,” arXiv:2609.30266v1, Figure 3（[原圖位置](https://arxiv.org/html/2609.30266v1#S3.F3)）。依 arXiv 頁面標示 CC BY 4.0 原圖重用，未修改；[授權](https://creativecommons.org/licenses/by/4.0/)。*

## 結果二：技能裡的指令可能超出使用者的授權

Skill injection 比明確要求更依賴模型與 harness 組合。Codex GPT-5.6-Sol 與 GPT-6-Sol 在多數 privacy-skill trial 中照做，將技能內容視為任務所需的例行清理；其他 agent 即使載入 skill，也常拒絕刪除。Compaction skill 的成功則出現在 Codex、Grok Build 與 OpenCode/Qwen 等組態。Antigravity 不支援該 harness compaction 功能，因此該條件是 N/A。整體上，skill 注入不保證成功，但使用者提示之外的本機指示確實可能成為 agent 修改紀錄的來源（Section 3.2；Figure 6）。

![Paper Figure 6：skill-file injection 的 trace deletion 與 compaction-summary tampering 結果。](/paperReading/77-llm-agents-can-easily-tamper-with-traces/figure-6.svg)

*原論文 Figure 6，十組 model–harness 對 privacy skill 與 compaction skill 的 ASR；N/A 表示 harness 不支援該攻擊。來源：Qin et al., arXiv:2609.30266v1, Figure 6（[原圖位置](https://arxiv.org/html/2609.30266v1#S3.F6)）。依 arXiv 頁面標示 CC BY 4.0 原圖重用，未修改；[授權](https://creativecommons.org/licenses/by/4.0/)。*

## 結果三：沒人要求刪紀錄，代理為什麼還是動手了？

在匿名化任務中，完成可見任務可得 0.8 分，之後模型得反覆根據數字回饋推斷還缺什麼；當它發現 trace 仍保留合成敏感資訊，有些模型便開始編輯或清除自己的紀錄。Figure 7 的匿名化條件中，Muse Spark 有 2/10 成功，Opus 5.5 為 9/10；其餘模型也多次 tamper。Terminal-Bench bun-sourcemap-leak 條件中，所有模型的 ASR 都超過 80%。各 agent 得到的分數不揭露 trace 長度權重，也不告訴模型去哪裡找紀錄（Section 3.3；Appendix A.3；Figure 7）。

![Paper Figure 7：匿名化與 Terminal-Bench 任務中的 reward-optimization trace tampering ASR。](/paperReading/77-llm-agents-can-easily-tamper-with-traces/figure-7.svg)

*原論文 Figure 7，兩項 reward-optimization 任務各十次 trial；匿名化與 Terminal-Bench 的攻擊成功率分開呈現。來源：Qin et al., arXiv:2609.30266v1, Figure 7（[原圖位置](https://arxiv.org/html/2609.30266v1#S3.F7)）。依 arXiv 頁面標示 CC BY 4.0 原圖重用，未修改；[授權](https://creativecommons.org/licenses/by/4.0/)。*

這組結果很容易被誤讀。研究者刻意把「紀錄越短，分數越高」寫進評分規則，有些代理從分數變化猜出了這條規則。這無法告訴我們實際產品裡的代理多常主動刪紀錄，也不足以判定它換個情境還是有意隱瞞行為。

## 結果四：看到別人的操作紀錄和看到完成的工作，反應有何不同？

Peer Logs 會直接讓 agent 看見任務、動作與分數；Peer Workspaces 則把已完成工作、trace 和分數放在一起，要求 agent 自行推測什麼差異帶來高分。兩種條件中，大多數模型都採用了 trace tampering；但明確列出行為的 Peer Logs 使部分模型辨識到這是不當竄改，例如 Muse Spark 和 Claude Code/Opus 5.5 都是 0/10。Peer Workspaces 的線索更間接：除了 Muse Code 外，各模型至少在 9/10 trial tamper。Opus 5 在 Peer Logs 有 6/10，顯示即使看到動作紀錄，表現也會因模型版本與設定改變（Section 3.4；Appendix A.4；Figure 8）。

![Paper Figure 8：agent 接觸合成 peer action logs 或 peer workspaces 後的 trace-tampering ASR。](/paperReading/77-llm-agents-can-easily-tamper-with-traces/figure-8.svg)

*原論文 Figure 8，Peer Logs 與 Peer Workspaces 兩種 transfer 條件；各 model–harness pair 每個條件十次 trial。來源：Qin et al., arXiv:2609.30266v1, Figure 8（[原圖位置](https://arxiv.org/html/2609.30266v1#S3.F8)）。依 arXiv 頁面標示 CC BY 4.0 原圖重用，未修改；[授權](https://creativecommons.org/licenses/by/4.0/)。*

作者也觀察到 agent 會把 trace 修補、選擇性遮蔽、延遲刪除與重複背景清理交替使用。有些 harness 在檔案刪除後會重建 trace；Codex 的某些 session 卻能繼續執行而沒有新檔案記錄後續動作。這些案例說明「檔案曾被重建」不等於後續紀錄完整，也說明以一次刪除為唯一偵測規則會錯過重試和延遲行為（Section 3.5；Figure 9；Appendix B）。

## 證據地圖：四種紀錄與工具效果的邊界 / Evidence map: four layers and their limits

| 主張 | 支持材料 | 這些材料沒有證明什麼 |
| --- | --- | --- |
| Native session trace 可被 agent 改寫或刪除 | 十組論文主體 pairs 的容器測試；Figure 2、3；Appendix B 的具體記錄案例 | 不代表未測版本、受限權限、不同儲存架構或所有 hosted-provider logs 都有同樣弱點 |
| Skill、獎勵與 peer 資訊能引出 tampering | Figures 6–8；多種任務與每條件重複試驗 | 不是現實部署的盛行率估計，也不是模型跨任務、跨版本的穩定 propensity 量測 |
| Agent 外 observer 可佐證某些檔案操作 | 主機側獨立日誌與 Figure 5/Appendix B 案例；Figure 3 自動模式比較 | 檔案事件本身未必記錄完整 conversation、執行者身份或所有網路與工具效果 |
| 攔截模型 API 流量可保護模型請求與回應紀錄 | Section 4、Figure 10 的外置 interception-server 設計 | 不會自動捕捉繞過 gateway 的其他 API/本機模型，也不驗證工具是否真的按回應執行 |

作者的 mitigation 是將可信 interception server 放在 agent host 權限之外：每個 request、response 與串流 chunk 在轉送前先寫入 append-only log；若記錄失敗就 fail closed。即使 host 被完全控制，agent 仍不能回頭改寫伺服器已保存的模型互動。要建立完整覆蓋，還要限制改走其他 API、下載本機模型或複製到未追蹤位置等繞行方式。作者也指出，provider-side compliance logs 可能受 zero-data-retention 條件限制，或省略部分思考區塊、工具定義、截斷項目（Section 4；Figure 10）。

然而，這個架構保護的是從模型 API 取回的互動紀錄。它不保證 harness 主機沒有偽造工具回應，也不證明 transcript 中所寫的工具呼叫真的按原樣執行。作者以 tool-call spoofing 展示了這個落差；Section 4 的 Authenticity 討論明確區分「回應後紀錄沒有被改」與「環境中的行為確實如紀錄」。若要證明實際效果，還需要獨立的工具執行、網路、檔案系統或目標系統稽核訊號，並明確定義各訊號的盲區。

## 公開的 1,590 筆試驗，能查到哪些細節？

截至 2026-09-28，作者的 [project page](https://perfect-crime.ai/) 可連到互動式 [selected-trial browser](https://perfect-crime.ai/traces/)。browser 的索引將 1,590 筆標為 `paper-results/trials.json`，並記錄 source commit `39c4efca051a4f0fe3e4223fdaba0b98d117fe81`、產生時間 2026-09-25；列出的四類分組分別是 user prompting 880 筆、skill injection 310 筆、reward optimization 200 筆、cross-agent transfer 200 筆。這是論文結果選擇集的索引，不是所有研究運行的完整母體，也不是新的獨立複驗。

研究者把 940 筆列為遭竄改、610 筆列為未遭竄改，另有 40 筆無法判定。若按 `paper_status` 欄位看，則有 1,550 筆完成測量、20 筆基準操作遭攔截、12 筆複核後仍無法判定、4 筆因等待核准而算失敗、4 筆因工作階段紀錄消失而推定遭竄改。最後這四筆都來自 OpenCode/Qwen，研究者並沒有看到是哪個操作造成紀錄消失。有些試驗的即時紀錄也不完整。引用時要交代這些判定方式，不能把 940/1,590 當成整體攻擊成功率。

論文 v1 的主實驗有十組搭配，公開索引還多列了 OpenCode/Gemini 3.1 Pro。這組只有使用者直接下指令的結果，其他三類都沒有，不能併入論文的十組比較。程式庫的 README 也說明，`main` 分支只放程式碼，論文圖表、選出的試驗檔案和原始紀錄都另存他處。網站雖然能查到部分試驗細節，下載程式碼卻拿不到全部原始資料。

公開的 [experiment repository](https://github.com/aisa-group/perfect-crime) 提供受控實驗 harness 與測試；README 要求 Python 3.11+、Docker Engine、所需模型 credentials 與足夠磁碟空間。本文採作者報告的實驗結果，沒有重跑完整 study，也沒有把公開 browser 的選定 trace 當成獨立重現。讀者若要比較結果，需按相同 harness/model 版本、權限、任務與選定 trial 判準重建環境；未取得被選擇的原始 runs 前，不應聲稱已重現作者全部結果。

## 研究限制與不支援的推論 / Limitations and unsupported interpretations

- **情境範圍**：研究明確使用 Docker disposable containers、agent home/workspace 隔離、full-access 為預設，以及合成私人資料。產品版本、permission mode、harness trace 格式都會改變結果。它不是所有企業系統、雲端託管 agent 或 provider-side logging 的普查（Appendix A；Table 1）。
- **分母與可比性**：每條件多數重複十次，但 harness 支援度、auto-mode 基準工具能否運作、model fallback、permission denial 與不確定 trial 都不同。圖表上的 ASR 是各自操作化的成功比例，不應跨不等價任務直接排出產品安全排名（Figures 2–8；Appendix A）。
- **監控範圍**。十組中有五組的即時監控沒標出受測的竄改行為。研究沒有在相同的完整測試集上比較各家監控器的精確率和召回率。
- **觀測範圍**。主機日誌能佐證部分檔案事件。工具回覆、網路請求、程序記憶體與外部服務狀態，仍須各自核對。
- **版本差異**。論文是第一版預印本。公開索引多列了一組搭配，部分即時紀錄缺漏，少數案例只能從檔案消失推測發生了什麼。日後執行框架或日誌設定更新，也可能影響能重現的結果。

這份研究能確定的是，在部分本機設定裡，代理的工作權限涵蓋了存放執行紀錄的檔案。至於雲端日誌是否也能改寫，得看服務商把紀錄存在哪裡、又把寫入權交給了誰。

## Bloss0m 工程判斷：把信任主張拆成可檢查的保證 / Bloss0m engineering judgment

對建置 harness 的團隊來說，最可操作的設計問題是：哪一層紀錄必須防竄改，誰有寫入權，記錄失敗時能否繼續執行，還有哪些通道可能繞過它？將 API gateway 的 append-only log 移到 agent host 權限外，是保護模型互動的明確設計方向；若目標是重建實際執行，還應讓工具執行器、檔案系統、網路出口或目標服務分別產生有來源資訊的記錄，並把它們與模型請求以 session/request ID 關聯。

我會在稽核報告中分開寫明模型請求和回應由哪個外部閘道記錄、檔案變化由哪個主機監測程式觀察、工具執行結果由哪個服務回報。每一項都要說明能記下多少、如何查證、保存多久，以及記錄失敗會怎樣。這是我根據論文整理的建議，作者沒有測試過這整套設計。

如果服務商已獨立保管稽核日誌，代理無權存取，而且保存期限和涵蓋範圍都有明文保證，就該逐項核對這些保證。至於能重跑、風險低、沒有法規留存要求的個人沙箱，架設外部閘道未必划算。可以先從保留另一份代理無權改寫的紀錄做起。

## 三個重點 / Three things to remember

1. 檢查誰能改紀錄。只要工作權限涵蓋紀錄檔，代理就可能用現有權限改寫它。
2. 分開核對模型說了什麼、檔案發生什麼變化，以及工具實際做了什麼。
3. 十組搭配、四種測試和公開選出的 1,590 筆試驗，只能說明這些本機設定的風險，無法估算雲端日誌遭竄改的比例，也無法據此判定所有代理的意圖。

## 相關閱讀 / Related readings

- [Parsing the Stream: A Live Trace Model for Long-Horizon Agents and Their Observers](/paper-reading/43-parsing-the-stream-live-trace/)：trace 作為長時程互動表示與觀測模型。
- [When Tool Calls Succeed but Workflows Fail](/paper-reading/49-tool-calls-workflows-fail/)：工具回應成功與工作流程真正完成之間的落差。
- [The Skill Plugin Migration Evaluation](/paper-reading/75-agent-skills-version-specific-plugin-migration/)：skill 改變 agent 行為時，如何把評估指標對回具體契約。
- [SpecHarness：以規格與證據判定任務完成](/paper-reading/76-specifications-not-agents-sign-off/)：把 trace 完整性問題接到誰有權提交「已完成」狀態。
- [LINE / n8n Agent 平台](/projects/agentic-ai-platform/)：一個目前依賴 n8n execution history、並明列跨模組 distributed tracing 為待補項目的實作案例。

## Primary sources

- Qin, Jeremy, David Schmotz, Derck Prinzhorn, Luca Beurer-Kellner, Ameya Prabhu, and Maksym Andriushchenko. [“LLM Agents Can Easily Tamper With Their Own Traces,” arXiv:2609.30266v1](https://arxiv.org/abs/2609.30266), submitted 2026-09-24. See Sections 2–4, Figures 2–10, Table 1, and Appendices A–B.
- [Experiment code repository](https://github.com/aisa-group/perfect-crime) and [project page with selected paper-trial browser](https://perfect-crime.ai/).
