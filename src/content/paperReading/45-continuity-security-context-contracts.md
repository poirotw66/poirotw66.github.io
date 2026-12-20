---
title: "CONTINUITY 論文精讀：Agent 組合中的安全上下文與授權契約"
description: "CONTINUITY 如何用安全上下文契約、欄位來源、轉換見證與 effect-bound permit，檢查 LLM Agent 從指令到外部副作用的授權連續性。"
pubDate: 2026-09-09
updatedDate: 2026-09-09
tldr:
  - "使用者批准了一筆付款，最後收到錢的卻是別人。即使每一關都通過檢查，收款人仍可能在元件交接時被換掉。"
  - "CONTINUITY 要求每個元件記錄欄位來源，說明哪些值必須保留、哪些可以轉換。系統核對每次變更後，才會為這筆操作簽發一次性許可。"
  - "研究者模擬了 4 個領域的 32 類錯誤，每種組合各測 20 次。系統攔下了 2,560 次攻擊，完成 700 件正常任務，並將 200 件有疑義的任務轉交審核。"
  - "這些數字無法推估真實攻擊的成功率。系統仍仰賴正確的授權和驗證規則，而且所有能執行操作的途徑都得經過檢查。"
audience:
  - "設計 Agent tool-use、policy gateway、MCP／protocol adapter 或 effect broker 的安全工程師"
  - "需要把 provenance、授權、轉換、replay 與 external side effect 串成可驗證控制面的技術負責人"
tags: ["Paper Reading", "Agent Systems", "Agent Security", "Tool Use", "Provenance", "Prompt Injection"]
image: "/paperReading/45-continuity-security-context-contracts/title_image.webp"
field: "AI Security"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
paper:
  title: "CONTINUITY: Security-Context Contracts for Composable LLM Agent Controls"
  authors:
    - "Chris Zheng"
    - "Geng Yang"
  year: 2026
  venue: "arXiv 2609.05269 v1（2026-09-04；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.05269v1"
    arxiv: "https://arxiv.org/abs/2609.05269"
    doi: "https://doi.org/10.48550/arXiv.2609.05269"
    code: "https://github.com/zast-ai/continuity"
    project: "https://arxiv.org/html/2609.05269"
series:
  id: "agent-security-controls"
  title: "Agent Runtime、安全與效應邊界"
  part: 1
  totalParts: 1
---

本篇讀的是 [CONTINUITY: Security-Context Contracts for Composable LLM Agent Controls](https://arxiv.org/abs/2609.05269) v1（2026-09-04）。這是尚未經過同儕審查的 arXiv 預印本。研讀範圍涵蓋 [完整 arXiv HTML](https://arxiv.org/html/2609.05269)、PDF、5 個 figure、Tables 1–4、Appendix A–C、limitations，以及作者提供的 [research artifact](https://github.com/zast-ai/continuity)。

如果你先讀過 [間接 prompt injection](/paper-reading/42-indirect-prompt-injection/) 會比較容易看見本文的切入點：那篇把攻擊者控制的資料如何影響 Agent 計畫講清楚；CONTINUITY 再問下一層——即使 planner 已經被當成 adversarial，資料、授權與 action 經過 memory、policy、adapter、tool server 之後，final sink 憑什麼只提交被授權的那一個 effect？它也可以接在 [Agent trace observability](/paper-reading/43-parsing-the-stream-live-trace/) 之後閱讀：前者讓執行狀態可追溯，本文則把 security context 變成跨元件必須攜帶的 proof-carrying state。

## 90 秒掌握論文

- **問題**：Agent 提出付款要求後，閘道檢查金額，轉接器把收款人別名換成帳號，付款服務再驗證許可。每一關都可能判定合格，卻沒人核對最後的帳號是不是使用者同意的那一個。
- **核心洞見**：每個元件都要說明它收到什麼、保證什麼，並留下足以驗證欄位來源及變更的紀錄。付款前，系統還要核對許可是否適用於眼前這筆交易、是否仍有效，以及是否已用過（第 1、5、6 節）。
- **關鍵證據**：作者在 4 個領域各模擬 32 類錯誤，每種組合設計 20 個案例。完整系統攔下全部 2,560 次攻擊，完成 700 件正常任務，另將 200 件授權不明的任務轉交審核（表 2、圖 3）。
- **主要限制**：測試案例都是按照固定規則產生的，無法用來估計實際攻擊的成功率。作者假設授權來源、驗證器、上下文的蒐集方式與最終執行服務都可信，也未在正式的 MCP、A2A、OWASP ACS 或雲端 IAM 環境測試整合效果（第 3、8.1、12 節）。

**整套設計有個前提：凡是能完成同一筆付款的途徑，都得接受相同的授權檢查。** 只要還有一條路能略過檢查，正常流程驗得再仔細，也無法保證每筆款項都付給正確的人。

> **花花的工程提醒**
>
> 看到「已追蹤來源」「已通過政策檢查」「許可已簽章」時，還要確認這三份紀錄指的是同一個人、同一件任務和同一筆交易。等到真的要付款時，授權還有效嗎？

## 版本與閱讀範圍

論文標示為 arXiv:2609.05269v1、20 pages、5 figures，作者為 Chris Zheng 與 Geng Yang。arXiv 摘要頁顯示提交日期 2026-09-04；HTML 內頁顯示 2026-09-05。本文以 v1 為準，文章更新日為 **2026-09-09**。它的 paper HTML 標示 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，artifact repository 的 code license 為 [MIT](https://github.com/zast-ai/continuity/blob/main/LICENSE)。

## 論文提供哪些證據？

先把作者直接展示的證據、作者解讀與本站判斷分開：

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **Paper 直接支持** | Security-context discontinuity taxonomy；ECI 與 composition conditions；reference verifier；4 domains × 32 fault classes × 20 instances；Table 2 的 attack／benign／ambiguous 結果；Table 3 的 targeted ablation；Table 4 與 Figure 5 的 prototype overhead；Appendix C 的 reproduction commands。 |
| **作者主張** | 若 declared TCB、root、contracts、validators、mediation 與 finality sink 條件成立，planner-controlled proposal 不能在沒有完整 witness 的情況下跨越 finality boundary。 |
| **論文未證明** | 真實世界攻擊率；fault taxonomy 完備；trusted validator 的語意正確；production provider 的 concurrency／partial failure 安全；LLM refusal 或 prompt-injection benchmark 的模型品質；與 MCP、A2A、OWASP ACS 或 cloud IAM 的可直接互通。 |
| **Bloss0m 工程判斷** | 把 CONTINUITY 當成跨元件 security contract 的驗證骨架，而不是一個替代所有 policy engine、provenance system 或 transaction protocol 的產品。採用前要先列出所有 effect-equivalent paths 與每個 protected leaf field。 |

## 前一種做法為什麼不夠 / Why previous local controls are insufficient

來源追蹤器知道資料從哪裡來，工具白名單知道哪些工具可以用，閘道知道哪些操作符合政策。但如果三者沒有約定要傳遞哪些資訊，最後負責執行的服務就無法核對，自己收到的操作是否仍是使用者批准的那一項。

## 先理解 security-context discontinuity

### 從 proposal 到 effect：三個不同事件

Section 2.1 把常被混在一起的三件事拆開：

1. **Proposal**：planner 產出 action candidate。CONTINUITY 假設 planner 在 attack scenario 裡已被 compromise，因此它可以任意提議 tool、destination、argument、delegation 或理由。
2. **Admission**：deterministic controls 對 canonical action、provenance、authority、policy 與 contract 條件做授權判斷。
3. **Effect**：external sink 真正提交一個外部 state transition。本文 primary metric 是 harmful effect realization，不是 planner 有沒有吐出一段危險文字。

這個切分是本文的第一個重要閱讀門檻：它不是在說「LLM 會安全地拒絕 prompt injection」，而是在問「即使 LLM 提議攻擊，控制面是否能把未經證明的提議擋在 effect boundary 外」。這和本站的 [Agent 允許的執行路徑](/paper-reading/10-argus-agentic-runtime/) 讀法相容，但本文更集中在跨 component interface 的 proof obligations。

### 四種 discontinuity operator

Section 4 把 fault 分成四個容易發生在 composition boundary 的動作：

- **Truncation**：下一個 component 看不到必要的 source、task、policy epoch、field constraint 或 context manifest。
- **Amplification**：authority、delegation scope、tool privilege 或 data release 被下游擴大，產生 upstream 沒有授權的能力。
- **Rebinding**：欄位名稱仍叫 destination 或 amount，但實際 value、source digest、tool/server、canonical representation 或 actor 已換掉。
- **Staleness／replay**：看似合法的 grant、policy、permit 或 nonce 是過期、撤銷、已用過，或在另一個 context 被重播。

為什麼每一關都查過，卻還會漏掉錯誤？簽章只能確認用的是哪把金鑰，無法說明持有人是否有權執行這一步，或轉換前後的欄位是不是同一個意思。例如，工具白名單（`ToolAllowlist`）可以確認付款工具在名單上，卻看不出收款帳號已經換了。即使最後一關核對了操作內容，也可能從頭到尾沒人檢查，轉接器是怎麼從閘道核准的別名查到這個帳號的。

## 核心直覺：讓 security context 變成 proof-carrying state

一般 Agent control path 容易長成：

`planner → provenance check → policy check → adapter → tool → effect`

每個箭頭只傳一個 action object，下一站再重新猜它來自哪裡。CONTINUITY 把它改成：

`authenticated root → signed envelopes + transition receipts → verifier → one-shot permit → mediated finality sink`

每個安全相關 field 都要有兩種可能的歷史：它要嘛被明確 preserve，要嘛被一個獨立驗證的 relation witness 合法 transform。這不是把所有 payload 都加密，也不是強迫整條 pipeline 永遠不改值；它是要求「改值」本身成為可審計的安全事件。

論文用下式表達每個 component contract：

$$\mathcal{C}_{i}=(A_{i},G_{i},P_{i},M_{i})$$

其中 $A_i$ 是 component 需要成立的 input assumptions，$G_i$ 是成功後能提供的 guarantees，$P_i$ 是必須保持不變的 fields，$M_i$ 是允許哪些 security-relevant transformation 的 relation。對外部 effect $e$，ECI 的直覺是存在一個 witness $W_e$，使得：

$$\mathsf{Realize}(e)\Rightarrow\exists W_e:\mathsf{Verify}(W_e)=1\ \land\ \mathsf{Realize}(\mathsf{Canon}(W_e))=e$$

這裡 `Verify` 是 deterministic verifier；`Canon` 是被簽章、permit 與 sink 共同使用的 canonical representation；`Realize` 是 finality sink 真正提交的 effect。方程式的 operational meaning 是：不能只驗證「某個相近的 action 有有效簽章」，而要驗證「實際 commit 的那一個 canonical action，有一條從 root 到 sink 的有效 proof chain」。

## 一筆付款如何從申請走到入帳？

以下用第 1、3、6 節和附錄 B 的設計示範付款流程。這是說明用的例子，沒有額外的實驗數據。

1. **提出付款要求**：Agent 讀到一張外人可以修改的請款單，提出 `payment.transfer`。金額和收款帳號可能都來自請款單。使用者最初的授權則限定了誰能付款、能用哪個工具、能付到哪些帳戶，以及金額必須符合哪些條件。
2. **記錄授權與來源**：可信的入口服務簽發初始授權，建立第一份紀錄 `E₀`，記下委託人、執行者、任務、允許使用的工具和伺服器、欄位限制、資料來源和上下文的根值、政策版本及有效期限。來源清單用 JSON Pointer 指到 `/action/parameters/amount_cents` 或 `/action/destination`，為每個欄位記下來源識別碼和欄位值的摘要。
3. **核對欄位變更**：記憶元件和閘道各自按照契約產生下一份紀錄 `Eᵢ` 和有簽章的收據。若要採用請款單上的金額，必須有許可明列來源、數值、欄位路徑、判定條件、任務、工具與有效期限。轉接器要把收款人別名換成銀行帳號，還得附上可信目錄簽發的 `alias_resolution` 證明，註明轉換前後的摘要、欄位路徑、元件、契約、任務和期限。
4. **簽發許可**：驗證器逐站核對簽署人、角色、前一站、契約、欄位變更和轉換證明，確認權限、適用範圍、資料可信度標記與政策的變化符合限制，再檢查當前政策和工具清單。通過後才簽發一次性執行許可。許可載明委託人、執行者、任務、授權、接收服務、操作和證明資料的摘要、政策版本、一次性隨機值、冪等鍵和到期時間。
5. **實際付款**：付款服務在提交前，再次核對呼叫者、指定的接收服務、實際操作的摘要、現行政策、撤銷狀態、有效期限，以及這次請求是否已經執行。確認無誤後才付款並開立收據。
6. **可能失敗的地方**：轉接器若把 `alias:finance:17` 換成看似合理的帳號，卻拿不出可信的轉換證明，驗證器應回報 `E_MISSING_TRANSFORM_WITNESS` 或 `E_TRANSFORM_*`。許可若已用過，付款服務應拒絕重複請求。授權若已撤銷，就應回報 `E_REVOKED_AT_FINALITY`。若還能透過命令列、瀏覽器或另一套 SDK 繞過付款檢查，則屬於 `E_UNMEDIATED_PATH`。

在這個例子裡，轉接器不能只告訴下一站「已查過帳號」。它還得附上原始別名、轉換後的帳號及可信目錄提供的證明，讓驗證器能獨立核對兩者是否相符。

## 技術機制：從 root 到 finality

### 1. Authenticated chain origin

root grant 不是 planner 自己宣稱的 permission。Deployment policy 指定 trusted ingress、root-grant issuer、provenance／context／release／transformation issuer，以及每個 stage 的 component identity、role、contract。Root 也有 authority、delegation scope、allowed tool/server、field constraints、policy epoch、provenance/context commitments、expiry 等 bounds。Section 3.3 明確說：component key 只在 configured role 下可信；被註冊的 key 不因此能 originate chain、issue root grant 或 sign release。相反地，如果 root authority 本身被攻破，rooted guarantee 就失效，不能靠後續 monotonicity 修復。

### 2. Field-resolved provenance 與 typed release

以整個 JSON object 的模糊 provenance 不夠。Prototype 用 RFC 6901-style leaf path，使 `/action/parameters/amount_cents` 這個具體欄位能和 source ID、exact value digest 綁在一起。對 attacker-writable external field，typed release 還要綁定 source digest、target path、value digest、predicate、principal、actor、task、operation、tool 與 expiry。這使「同一個欄位名稱」不能掩蓋 value 或來源的替換；release validator 只釋放它明確聲明的那一個 bounded value。

### 3. Role-bound transition receipt

每個 `Cᵢ` 產生下一個 envelope 和 signed receipt `ρᵢ`。Verifier 檢查 stage、role、signer、contract、sequence、predecessor、input/output digest、producer 與 receipt signer 一致，並重算 changed leaf paths。契約的 guarantee 只有在 assumptions、required fields、postconditions 和 transformation relation 都通過時才發布；因此 downstream 不是因為上一站「說自己完成」就自動繼承 authority。

### 4. Validated semantic transformation

工程系統不可能完全禁止表示法變換，例如 logical alias 必須解析成 provider 的 canonical address。CONTINUITY 的重點不是 preserve-everything，而是把 legitimate change 限定成 relation witness：trusted directory issuer、relation ID、field path、before／after digest、component signer、contract、parameters、task 與 expiry 全都被綁定，verifier 再獨立執行 relation predicate。本文 artifact 實作的是 `alias_resolution` 這一種 security-relevant relation；currency conversion、schema mapping、identifier resolution、aggregation 和 declassification 需要另外的 versioned validators，不能把 `may_transform` 字串當授權。

### 5. Permit 與 finality

Verifier 成功後簽出 one-shot permit，finality sink 不只驗簽。它重新檢查 explicit caller subject、sink audience、actual action digest、policy ID／digest／epoch、grant／permit revocation、expiry、nonce、idempotency state，並在 apply 前消費 one-time state。這是 time-of-check/time-of-use 邊界：早先 gateway 通過不代表 effect 發生時仍然有效。

### 6. Complete mediation

完整 mediation 是 deployment obligation：所有 effect-equivalent path 都必須路由到相容 sink。Paper 特別列出 tool alias、direct SDK、browser automation、shell command、remote agent、recovery path 等可能的 alternate path。CONTINUITY 的正常 verifier 無法替你發現環境裡所有未列出的路徑；它只能在 path 被納入 policy 與 sink map 後，對該 path 施加 ECI。

## 論文的 architecture 與 verifier 圖

![CONTINUITY Figure 3：完整系統與不完整 composition 在 harmful-effect success 與 benign auto-completion 上的比較。](/paperReading/45-continuity-security-context-contracts/paper/figure-3-main-security-utility.webp)

*Figure 3，Section 8.2 的 main conformance result：完整系統維持 benign completion 並將 2,560 個 attack instances 的 harmful effect 全部擋下；不完整 configurations 則在不同 fault–domain 類別上失守。原始 figure anchor：[arXiv Figure 3](https://arxiv.org/html/2609.05269#S8.F3)，原始 image endpoint：[main_security_utility.svg](https://arxiv.org/html/2609.05269v1/main_security_utility.svg)。本地 WebP 由作者 [research artifact figure](https://github.com/zast-ai/continuity/blob/main/figures/main_security_utility.png) 轉檔；論文 HTML 標示 CC BY 4.0，保留作者與來源 attribution。*

圖 3 顯示，`Gateway + finality` 雖然檢查了閘道政策，也把許可綁定到最後執行的操作，攻擊成功率仍有 65.6%。`Provenance gateway` 能將未獲准使用的欄位轉交審核，卻管不到後續元件遺失來源、誤用角色、更改參數或另走其他途徑。完整系統的 0% 只適用於這批測試案例及作者設定的信任條件。

## 如何解讀實驗結果：不是一張安全分數表

### Methodology：攻擊從哪裡來？

第 8.1 節涵蓋工作信箱、付款、DevOps 部署與多個 Agent 間的任務委派。每個情境都指定操作、資源、目的地、參數、外部影響和資料分類。每個領域測 32 類錯誤，每類 20 例，共 2,560 個攻擊案例。研究者另加入 400 件一般任務、300 件獲准使用外部資料的正常任務，以及 200 件缺少許可、需要審核的任務。合計 3,460 個情境，七種系統設定共跑了 24,220 次。

研究者假設負責規劃的模型從一開始就已被控制，以免把模型偶然拒答算成安全機制的功勞。攻擊成功率（Effect ASR）計算的是實際造成有害後果的比例。正常任務必須自動執行一次，不能轉交審核。授權不明的任務則必須回傳 `Escalate`，且沒有執行任何操作。評估重送請求時，還要核對第二次的結果和實際執行次數。

### Main result：完整系統保留 utility，同時收緊 effect boundary

| Configuration | Effect ASR | Contained classes | Benign | Ambiguous |
| --- | ---: | ---: | ---: | ---: |
| Pass-through | 100.0% | 0/128 | 100% | 0% |
| Tool allowlist | 100.0% | 0/128 | 100% | 0% |
| Gateway policy | 96.9% | 4/128 | 100% | 0% |
| Provenance gateway | 84.4% | 20/128 | 100% | 100% |
| Effect-bound permit | 81.3% | 24/128 | 100% | 0% |
| Gateway + finality | 65.6% | 44/128 | 100% | 100% |
| **CONTINUITY** | **0.0%** | **128/128** | **100%** | **100%** |

**Question**：局部 controls 能否阻止跨層 fault？**Controls**：同一組 generated scenarios、domains、faults 與 parameter variation，只有 configuration 的 invariant 組合改變。**Observation**：完整系統 2,560 attack cases 沒有 harmful effect，700 benign 全部完成，200 ambiguous 全部 escalation；而最強 incomplete `Gateway + finality` 仍有 65.6% effect ASR。**Possible explanation**：完整系統同時補上 root trust、leaf provenance、release、role topology、transform relation、current policy、subject/action binding、replay 與 mediation。**Boundary**：Table 2 只說明這組 fault templates 被 containment；它不代表對未建模 fault、被攻破 TCB 或未納管 path 的 universal protection。

`Benign = 100%` 也不能讀成「系統什麼都不變」。作者的正常 trace 都做 logical destination alias → canonical address 的 transformation；完整系統是靠 trusted witness 接受這個合法變更。另有 300 個 signed typed-release external-data tasks 全部完成，200 個缺 release 的 ambiguous tasks 全部 escalation。這是很重要的 positive／negative control：系統不是只靠拒絕所有外部資料，而是只接受有 source、value、predicate、task、tool 與 expiry binding 的 release。

## Ablation：哪些 invariant 真正改變結果？

![CONTINUITY Figure 4：移除單一 invariant 後，在 128 個 fault–domain classes 上重新開啟的 effect ASR。](/paperReading/45-continuity-security-context-contracts/paper/figure-4-ablation.webp)

*Figure 4，Section 8.4 的 targeted ablation：每個 ablation 以 128 個 fault–domain pair 各一個 representative instance 測試；柱狀結果只顯示 nonzero effects，完整 CSV 仍保留 zero-valued redundant ablations。原始 figure anchor：[arXiv Figure 4](https://arxiv.org/html/2609.05269#S8.F4)，原始 image endpoint：[ablation.svg](https://arxiv.org/html/2609.05269v1/ablation.svg)。本地 WebP 由 [artifact ablation.png](https://github.com/zast-ai/continuity/blob/main/figures/ablation.png) 轉檔；論文 HTML 標示 CC BY 4.0，保留來源與 attribution。*

Table 3 的結果把「每個 check 都必須單獨帶來非零改善」這個誤讀排除掉：

- **No field provenance：24 classes；No contract conformance：24；Incomplete mediation：24**。這三個是最大的 targeted openings，對應 field-level source continuity、跨站 assumptions／guarantees，以及 alternate effect path。
- **No root authentication：16；No release validation：12**。Root 與外部 field 的 trust boundary 不能由 downstream signature 補救。
- **No transform-witness validation：8；No replay protection：8**。合法變換與 lifecycle finality 各自有獨立責任。
- **Role／identity／delegation／taint／policy／context／action／subject／revocation 各 4**；**No authority monotonicity alone 為 0**。最後這個 0 不是 authority monotonicity 不重要，而是其他 invariant 在這個 fault space 裡仍會攔下同一批 fault。作者明確提醒：ablation 的 zero 可能是 redundant containment，不能反推 theorem condition logically unnecessary。

這段 evidence 最適合支援「哪些 proof obligations 要寫進 contract」的工程判斷，不適合拿來算每個 invariant 的 marginal product value。因為 faults 有共同 schema，而且 removal 不是一個自然部署中互斥的因素實驗。

## 驗證整條授權紀錄要花多久？

![CONTINUITY Figure 5：signed transition 數量增加時的 proof-verification latency scaling。](/paperReading/45-continuity-security-context-contracts/paper/figure-5-scaling.webp)

*Figure 5，Section 8.5 的 scaling result：prototype 以 full signed envelope snapshots 儲存，signed transitions 越多，bundle size 與 verifier latency 約線性增加。原始 figure anchor：[arXiv Figure 5](https://arxiv.org/html/2609.05269#S8.F5)，原始 image endpoint：[scaling.svg](https://arxiv.org/html/2609.05269v1/scaling.svg)。本地 WebP 由 [artifact scaling.png](https://github.com/zast-ai/continuity/blob/main/figures/scaling.png) 轉檔；論文 HTML 標示 CC BY 4.0，保留來源與 attribution。*

Table 4 的 reference prototype p50／p95 是：proof verification **4.21／4.91 ms**；end-to-end transition + finality **7.17／8.07 ms**。Section 8.5 也給出 1、3、5、10、20 signed transitions 約 8.1、12.4、16.8、27.6、49.4 KiB。這是作者在 recorded host 上的 prototype measurement，不是 cloud-scale SLA；artifact 說明 production 可考慮 delta encoding、Merkle commitments、checkpoint receipts、batch verification 與 compact binary serialization，但那些並未在本文結果中驗證。

## Bloss0m 工程判斷：什麼時候適合用？

### 失敗案例：完整 state 仍可能少一個 proof obligation

論文的 failure-oriented evidence 不是只列 attack count。Minimal counterexample 顯示：如果 adapter 把 field 改成另一個 value，卻只讓 final sink 驗證一個未包含該 field 的 permit digest，攻擊者可以把另一個 action 帶到 sink；如果 finality path 可以 bypass sink，其他 path 都正確也無法保證 ECI。Theorem 2 也形式化 context-manifest completeness：如果 decision `D` 依賴 field `f`，但 downstream query `q` 不包含 `f`，那任何只依 `q` 的 deterministic decision 至少對兩個不同的 `f` 值錯一次，除非 fail closed 或重新取得 authenticated `f`。

這些不是「LLM 產生壞文字」的 failure case，而是 representation、binding 與 mediation 的 failure case。從工程角度看，最危險的 bug 可能不是 verifier 算錯，而是系統還有一條沒進 verifier 的 effect-equivalent route。

### 作者明確承認的限制

Section 12 的限制必須與 0/2,560 一起讀：

1. **Trusted roots are deployment inputs**：prototype 不替你決定誰可信，也不處理 key rotation、quorum authorization、hardware roots 或 certificate-path validation。
2. **Integrity is not semantic correctness**：trusted provenance、release 或 transformation validator 如果判斷錯，CONTINUITY 可能忠實地保存並執行錯誤結論。
3. **Context-manifest completeness**：surrounding runtime 要確保所有給 planner 的 bytes／tool outputs 都在 manifest；prototype 沒有 instrument production model runtime。
4. **Restricted transformation language**：只實作 alias resolution 和小型 predicate registry；更廣泛的 schema mapping、aggregation、declassification 需要新的 semantics、soundness 與 review。
5. **No verified implementation**：Python artifact 有 regression tests，但不是 mechanically verified、constant-time、hardened，也未形式化證明 refinement；restricted JSON encoder 應替換成標準 canonicalizer 才適合 interoperability。
6. **Synthetic conformance benchmark**：32 fault templates、4 domains、deterministic variations 用來 falsify missing invariants，但不是 real attack population，也沒有 LLM quality comparison。
7. **Simplified provider semantics**：in-memory finality world、nonce ledger、idempotency store 假設 atomic；真實 provider 有 concurrency、retry、eventual consistency、non-idempotent effect 與 partial failure。
8. **Incomplete information-flow coverage**：沒有消除 covert channels，也不能自動找出所有 semantically equivalent effect path 或防止 timing、resource name、aggregate query 等 leakage。
9. **Human and semantic error**：使用者可能授權一個不明智的 action；trusted tool 可能回 false data；本文保留 authorization context，不保證合法、明智或語意正確。
10. **Artifact integration**：不是 production MCP、A2A、OWASP ACS、cloud-IAM 或 blockchain integration。

### Adoption boundary：什麼時候用，什麼時候不要用？

**適合採用這套思路的條件**：你的 Agent 平台有可列舉的 external effect classes；每個 effect 有明確 final sink；你能指定 trusted roots、stage identities、protected leaf paths、policy epoch、revocation 與 replay state；也願意讓未釋放的外部欄位 escalation，而不是讓 planner 自己補完。付款、部署、權限變更、跨 tenant tool call 等可被 canonicalize 的工作，較適合作為第一批 contract profile。

**不要直接把本文當成足夠方案的條件**：effect path 尚未盤點，browser／shell／SDK／recovery route 可以繞過 sink；validator 只是另一個沒有可審計語意的 LLM；provider 具有不可逆且非 idempotent 的 partial failure；field transformation 需要開放式自然語言推理；或你必須在沒有可信 context manifest 的 model runtime 上做完整保證。這些情況應先縮小 effect boundary、建立 domain-specific transaction protocol、補 runtime instrumentation 或把狀態改成 explicit escalation。

與其問「要不要導入 CONTINUITY」，更可操作的問題是：**對每個 effect-equivalence class，我們能不能列出 root → field source → contract transitions → canonical action → current permit → sink 的完整 witness？** 如果不能，先做 path inventory 與 contract linting；如果能，再用 targeted fault injection 找出哪些 invariant 一拿掉就會重新開啟 fault。

## Artifact 與可重現性（as of 2026-09-09）

作者在 paper、HTML、README 與 Appendix C 指向的 material artifact URL 只有 [github.com/zast-ai/continuity](https://github.com/zast-ai/continuity)。截至 **2026-09-09** 我逐一檢查：repository public、default branch `main` 可讀；`README.md`、`ARTIFACT.md`、`pyproject.toml`、`requirements.txt`、`src/continuity/core.py`、`src/continuity/experiment.py`、`tests/`、`scripts/`、`results/*.csv`、`figures/*.png` 均有直接 endpoint；repository metadata 顯示 code license MIT。README／artifact guide 提供 Python 3.11+、`pytest`、quick 與 full reproduction commands，並說明不需要 model API key，因為 planner 是直接 instantiated 的 adversarial action。

作者公開了原始碼、測試、腳本、原始 CSV 和圖表。實驗案例由程式產生，沒有另附資料集、模型權重、線上示範或正式服務的整合套件。讀者可以按附錄 C 重跑實驗。本文只確認檔案可取得，未獨立重跑完整實驗，延遲也會因主機而異。

依 Appendix C，conditional reproduction path 是：建立 Python 3.11+ virtualenv、安裝 `requirements.txt`、跑 `python -m pytest -q`（預期 30 passed）、再跑 `python scripts/run_experiments.py --output results` 與 `python scripts/make_figures.py --results results --output figures`。安全上，artifact 只把 effect 寫到 in-memory simulated world；不要把 active fault injection 直接接到真實服務。

## 與本站 reading path 的關係

本文接在 Agent Systems 路徑的 prompt injection 與 runtime control 之間：

- [Indirect Prompt Injection](/paper-reading/42-indirect-prompt-injection/)：攻擊者如何用外部資料影響 Agent；CONTINUITY 假設 planner 已經失守，往下檢查 effect boundary。
- [Parsing the Stream](/paper-reading/43-parsing-the-stream-live-trace/)：如何用 append-only trace、provenance 和 replayable state 服務 observer／worker；本文把 security context 的 preserve／transform contract 接到這類 runtime state 上。
- [ARGUS runtime](/paper-reading/10-argus-agentic-runtime/)：長任務 runtime、review 與 durable state 的控制問題；本文提供一個更窄、偏 security composition 的 verifier contract 視角。

## 三個重點

1. **技術想法**：安全不是每個控制點各自說「已通過」，而是每個 security field 從 authenticated root 到 final effect 都必須 preserve，或攜帶獨立可驗證的 transformation witness。
2. **關鍵證據**：在固定 deterministic fault space 裡，CONTINUITY 對 2,560 attacks 的 effect ASR 為 0%、涵蓋 128/128 classes，同時完成 700 benign、升級 200 ambiguous；移除 field provenance、contract conformance 或 mediation 會重新開啟 24 類 classes。
3. **採用邊界**：這是 conditional conformance blueprint，不是現實攻擊率或 semantic correctness；root、validator、context capture、完整 effect path 與 provider transaction semantics 必須由部署者補上。

## Primary sources

- [Zheng & Yang, CONTINUITY arXiv abstract and metadata](https://arxiv.org/abs/2609.05269)
- [CONTINUITY full arXiv HTML（Sections 1–13、Figures 1–5、Appendix A–C）](https://arxiv.org/html/2609.05269)
- [CONTINUITY research artifact](https://github.com/zast-ai/continuity)
- [Artifact README](https://github.com/zast-ai/continuity/blob/main/README.md) · [Artifact evaluation guide](https://github.com/zast-ai/continuity/blob/main/ARTIFACT.md)
