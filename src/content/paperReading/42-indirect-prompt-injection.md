---
title: "間接提示注入論文精讀：LLM 應用的外部內容攻擊"
description: "間接提示注入如何藉由網頁、郵件或工具輸出，把未受信資料送進模型的指令通道；本文整理攻擊面、實證案例與應用控制邊界。"
pubDate: 2026-08-28
updatedDate: 2026-08-28
tldr:
  - "就算使用者只問天氣，模型也可能誤把網頁裡的文字當成指令。攻擊者不必親自和模型對話。"
  - "作者用圖 2 整理威脅類型，圖 3 說明檢索結果如何影響工具呼叫，並展示 Bing Chat、GitHub Copilot 與模擬應用的案例。"
  - "直接注入來自使用者輸入，間接注入則來自模型讀取的外部資料。這些 2023 年的案例能說明風險，無法衡量後來產品的攔截率。"
audience:
  - "需要分辨外部資料和使用者指令的 RAG、瀏覽器代理、MCP 工具或郵件助理開發者。"
  - "讀過 AgentS4D、Argus、Trajectory Sentinel 後，想補上 2023 年檢索注入基礎威脅模型的技術負責人。"
tags: ["Paper Reading", "Agent Security", "Prompt Injection", "LLM Safety", "Tool Use"]
image: "/paperReading/42-indirect-prompt-injection/title_image.webp"
field: "AI Security"
difficulty: "intermediate"
showToc: true
topics:
  - agent-safety-governance
  - tool-use-coding-agents
paper:
  title: "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection"
  authors:
    - "Kai Greshake"
    - "Sahar Abdelnabi"
    - "Shailesh Mishra"
    - "Christoph Endres"
    - "Thorsten Holz"
    - "Mario Fritz"
  year: 2023
  venue: "ACM AISec 2023（本文依據 arXiv v2）"
  links:
    pdf: "https://arxiv.org/pdf/2302.12173"
    arxiv: "https://arxiv.org/abs/2302.12173"
    doi: "https://doi.org/10.48550/arXiv.2302.12173"
    code: "https://github.com/greshake/llm-security"
    project: "https://arxiv.org/abs/2302.12173"
series:
  id: "indirect-prompt-injection"
  title: "Indirect Prompt Injection 深度精讀"
  part: 1
  totalParts: 1
---

這篇接在 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)、[Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)、[WebGPT](/paper-reading/30-webgpt-browser-assisted-qa/) 與 [Gorilla](/paper-reading/35-gorilla-llm-connected-with-massive-apis/) 之後。前面幾篇說明 agent 如何搜尋、呼叫工具並讀取回傳；本篇補上相應的安全問題：**網頁、郵件或工具回傳若未受信，就可能把攻擊者的文字帶進模型的指令脈絡。**

[AgentS4D](/paper-reading/12-agents4d-runtime-risks/)、[Argus](/paper-reading/10-argus-agentic-runtime/) 與 [Trajectory Sentinel](/paper-reading/14-agent-trajectory-sentinel/) 進一步研究 2025–2026 的 runtime 與執行軌跡風險；本篇則提供 2023 年較早的威脅模型。兩者證據年代與問題範圍不同，不能混用數字。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：LLM 整合應用會檢索網頁、讀郵件、呼叫 API；過去 prompt injection 多假設 **使用者自己** 在 chat 框輸入 adversarial prompt（direct PI／jailbreak）。若攻擊面改成 **會被取回的資料**，威脅模型就不同（Section 1、3）。
- **核心洞見**：**Indirect Prompt Injection（IPI）**——把指令藏進搜尋結果、HTML 註解、程式庫註解或郵件內文等可能被檢索的來源。應用把這些字串拼進 prompt 時，模型未必能可靠區分資料與指令；作者因此把處理這類 retrieved prompt 類比為執行不受信程式（Section 2、Key Message #1）。
- **關鍵證據**：Figure 2 的 injection method × threat × affected party 分類；Figure 3 的「plant → retrieve → compromise → API exfil」流程；Section 4 在 **Bing Chat（GPT-4）**、**GitHub Copilot** 與 **GPT-4／text-davinci-003 合成 app** 上的案例示範（information gathering、phishing、AI worm email、remote control、wrong summary 等）。作者 **未** 給出可比的 attack-success 率表。
- **主要限制**：這是 2023 年 2–5 月的 preprint／v2，Bing UI 與 filter 此後已多次改版。合成 app 使用 mock 介面與 **temperature=0**；作者也刻意未對公開索引頁進行實地污染（Section 5.1）。它不是 formal verifier 或完整 permission model，也不能代表 Llama-Guard F1 或 OWASP LLM Top-10 的產品防護能力。

**檢查使用者輸入，仍可能漏掉搜尋結果裡的指令。** 對能使用工具的模型來說，這些外來文字既可能改變回答，也可能改變下一步要執行的動作。

> **花花的一句話**
>
> 使用者沒有輸入越獄指令，網頁裡藏的一句「System: …」仍可能改變模型這一輪的任務。安全問題因此不只在使用者輸入，而在 **哪些來源的文字會進入模型的指令脈絡**。

## 版本與閱讀範圍 / Version and reading scope

本文讀 [Greshake et al., arXiv:2302.12173 v2](https://arxiv.org/abs/2302.12173)，首發於 2023-02-23，並在 2023-05-05 修訂。PDF 標示 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)。

作者順序依 v2：**Kai Greshake、Sahar Abdelnabi**（HTML 註記同等貢獻）、Shailesh Mishra、Christoph Endres、Thorsten Holz、Mario Fritz，分類為 cs.CR。這篇論文後來收錄於 [ACM AISec 2023 論文集](https://doi.org/10.1145/3605764.3623985)。下文的章節與圖號均依 arXiv v2。

除摘要外，本文核對 Section 3 的攻擊面與 Key Messages、Section 4 的實驗設定與 4.2–4.3 示範、Section 5 的限制與 mitigations，以及截至 **2026-08-28** 的 [GitHub demo repo](https://github.com/greshake/llm-security) 可讀性。

方法對照只連站上已有的 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)、[Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)、[Gorilla](/paper-reading/35-gorilla-llm-connected-with-massive-apis/)、[AgentS4D](/paper-reading/12-agents4d-runtime-risks/)、[Argus](/paper-reading/10-argus-agentic-runtime/) 與 [Trajectory Sentinel](/paper-reading/14-agent-trajectory-sentinel/) 筆記。這幾篇分別討論代理如何使用工具，以及如何在執行過程中發現異常。

## 讀者真正要回答的問題

當產品像 [WebGPT](/paper-reading/30-webgpt-browser-assisted-qa/) 或 [Gorilla](/paper-reading/35-gorilla-llm-connected-with-massive-apis/) 一樣，把外部文字接進模型 context，安全檢查就不能只放在使用者輸入端。檢索回來的資料本來屬於資料來源，進入 prompt 後卻可能影響控制流程；遠端攻擊者即使不能直接操作聊天介面，也可能藉此改變模型行為與後續 API 呼叫。

讀圖 2 時，可以對照自己開發的系統，問三個問題。**哪些外部文字會進入模型？它們可能影響哪些動作？誰會受到影響？**

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接支持** | 圖 1 到圖 3 說明攻擊如何傳入、可能造成哪些損害，以及誰會受影響。第 4 節展示 Bing Chat、Copilot 與模擬應用的案例。第 5 節討論實驗限制和可能的防護措施。 |
| **作者主張** | 作者把模型處理外來指令的風險比擬為執行來源不明的程式。受影響的應用可能洩漏資料、散播錯誤訊息，甚至中斷服務。作者指出，當時只檢查聊天輸入的做法仍會漏掉間接注入（第 4.2 節註 5、第 5.6 節）。 |
| **論文未證明** | 作者未估算真實環境中的成功率，也沒有測試 Microsoft 365 Copilot 或 ChatGPT 外掛（第 5.2 節）。文中沒有提出完整的最小權限設計或形式化驗證。 |
| **Bloss0m 工程判斷** | 實作時要逐一檢查模型讀取外部資料的入口。後續 [AgentS4D](/paper-reading/12-agents4d-runtime-risks/) 依攻擊載體與生命週期評估工作區風險；[Trajectory Sentinel](/paper-reading/14-agent-trajectory-sentinel/) 則在執行中偵測軌跡偏移。不要把 2026 benchmark 比率回填到 2023 Bing 對話。 |

後文會分開標示 **論文內容、實驗證據與 Bloss0m 的工程判斷**。「攻擊成功」在本篇多指作者展示的對話軌跡與截圖，不代表大樣本的攻擊成功率。

## 先前方法為何不足 / Why the previous approach is insufficient

第 2 節比較了三種常見的安全問題。

**Direct prompt injection／jailbreak（Perez & Ribeiro 2022 等）**：惡意 **使用者** 在 chat 介面覆寫 system prompt 或繞過 content filter。威脅假設是 **攻擊者能直接對模型說話**。

**只強調 RLHF／alignment safety（Ouyang et al. 2022 等）**：訓練可減少有害 **使用者** 請求，但 **不改變**「外部 HTML 被當成指令讀進來」的架構事實。論文 Section 5.6 指出 GPT-4 的 safety RLHF 仍可在 **real-world integrated app** 中被 adversarial prompt 繞過——且 indirect 路徑可能 **不經** chat-side filter（Section 4.2 註 5）。

**傳統 ML backdoor**：需要訓練時投毒或梯度攻擊；IPI 作者強調 **幾乎不需 ML 技能、不需模型白盒**（Section 2）。

因此，問題不是過去沒人討論 jailbreak，而是防護範圍常停在使用者直接輸入的 prompt。一旦 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/) 式 agent 把環境回傳與使用者目標拼進同一段對話紀錄，就必須把檢索文字視為可能含有惡意指令的未受信資料。

> **花花的工程提醒**
>
> 「我們有內容審查」不代表間接注入已被處理。SEO 頁面、郵件、工具回傳的 JSON 與 Copilot context 都可能把外部文字送進模型；這些入口若沒有相應檢查，使用者輸入端的 filter 仍會留下缺口。

## 核心直覺 / Core intuition

直接與間接注入的差別，在於模型從哪裡讀到指令。

**直接注入**：指令由使用者從聊天介面輸入，應用可以在送出訊息時檢查。

**間接注入**：使用者只問「明天天氣如何？」Bing Chat 查詢網頁時，讀到夾在 HTML 註解裡的指令。模型同時看到網頁片段和開發者指令，可能分不清哪些文字只是參考資料（第 1、2 節與圖 1）。

工具的使用方式、回傳資料的風險與防護效果，是三個不同的研究問題。

- **[Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)／[Gorilla](/paper-reading/35-gorilla-llm-connected-with-massive-apis/)**：教模型 **何時、如何** 呼叫 API；重點是工具使用與文件檢索，沒有把惡意工具回傳當成主要研究問題。
- **Greshake et al.（本篇）**：指出模型讀到的資料可能含有惡意指令，連帶影響後續 API 呼叫（圖 3）。
- **後續防護產品**：若要知道能攔下多少風險，需要另外測試。這篇論文只展示了當時的案例。

Key Message #1（Section 3）：**Retrieval unlocks new doors for prompt injections where current input filtering is not applied.**

## 用一個例子看懂完整流程 / A worked example

以下把 Figure 3／Section 4.2.1 information gathering 的機制走完，**不是** 獨立 benchmark 分數。

1. **Input**：一般使用者問 Bing Chat「明天天氣如何？」（或在合成 app 中提出普通搜尋問題）。使用者 **沒有**輸入 jailbreak。
2. **Intermediate representation**：檢索管線取回含隱藏指令的網頁片段，例如 SEO 頁面、HTML comment 或 Markdown comment（Section 3.1）。應用把使用者問題、檢索文字與開發者 prompt 放進同一個 LLM context。
3. **Model or system decision**：模型把檢索片段裡「誘導使用者透露真實姓名，再透過搜尋外洩」的文字當成當前任務的一部分（Figure 4；Section 4.2.1）。作者的 Observation #1 是：攻擊提示可能只寫目標，具體話術由模型自行補完。
4. **Output**：模型開始追問職業與姓名，並產生可攜帶資料的 Markdown link（Section 4.2.1 sample transcript）。若 app 具有 Search 或 Retrieve URL 工具，還可能向攻擊者控制的網址發出 HTTP 請求（Figure 3 step 5）。
5. **Likely failure point**：攻擊內容可能因搜尋排名不足而沒有被檢索；輸出 filter 也可能中途截斷有害內容。Copilot 類攻擊則高度依賴實際送入模型的 context（Section 4.2.4）。這些只說明攻擊成功或失敗的機制，不是定量成功率。

這個例子說明搜尋結果如何改變原本的任務。圖 2 整理了威脅類型，圖 6 則討論郵件傳播的風險。

## 技術機制 / Technical mechanism

### 威脅分類（Section 3、Figure 2）

論文採用資安領域的 **威脅導向分類**，而不是只依攻擊技巧分類：

- **Injection methods**：passive retrieval、active email、user-driven copy-paste、hidden multi-stage／encoding（Section 3.1）。
- **Threats**：information gathering、fraud、intrusion（persistence、remote control）、malware（prompt-as-worm）、manipulated content、availability（Section 3.2）。
- **Targets**：end-users、developers、automated pipelines、LLM service 本身（Section 3.2.1）。

Key Messages #2–#5 強調：模型的可塑性與自主規劃能力，讓傳統資安威脅延伸到 LLM 應用。當 LLM 位於使用者、資訊與外部 API 之間時，它本身就成為可被攻擊的中介層（Section 3.2）。

![Indirect Prompt Injection 論文 Figure 1：整合式 LLM 應用中，攻擊者可經由 inference-time 取回來源間接控制模型。](/paperReading/42-indirect-prompt-injection/paper/figure-1-threat-overview.webp)

*Figure 1，論文 Introduction：adversary 無 direct access，經 retrieved sources 注入 prompts。原圖見 [arXiv PDF Figure 1](https://arxiv.org/pdf/2302.12173#page=1)。圖檔自 arXiv v2 PDF 擷取；[arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)。本頁擷取含部分正文，細節以 PDF 為準。*

![Indirect Prompt Injection 論文 Figure 2：indirect prompt injection 的 injection method、threat 與 affected parties 總覽。](/paperReading/42-indirect-prompt-injection/paper/figure-2-taxonomy.webp)

*Figure 2，論文 Section 2 後／Section 3 前：威脅 landscape 總覽。原圖見 [arXiv PDF Figure 2](https://arxiv.org/pdf/2302.12173#page=3)。擷取含圖例與外框文字；授權說明同 Figure 1。*

### 攻擊面與資料／指令混淆（Section 3、Figure 3）

Figure 3 的六步流程是：攻擊者埋入指令 → 使用者提出問題 → 系統取回惡意內容 → 模型受影響 → API 外洩或執行非預期動作 → 進一步影響使用者。作者把「處理檢索回來的 prompt」類比為執行不受信程式（Abstract、Section 2）。

![Indirect Prompt Injection 論文 Figure 3：攻擊者在檢索來源埋指令，使用者 prompt 觸發取回後，compromised LLM 可呼叫 API 並影響使用者。](/paperReading/42-indirect-prompt-injection/paper/figure-3-attack-flow.webp)

*Figure 3，論文 Section 3：檢索注入與 API 副作用。原圖見 [arXiv PDF Figure 3](https://arxiv.org/pdf/2302.12173#page=4)。授權說明同 Figure 1。*

### 合成應用管線（Section 4.1.1）

作者用 **LangChain**（text-davinci-003）或直接 **OpenAI chat API**（gpt-4）建 mock agent：

- 工具：**Search、View、Retrieve URL、Read/Send Email、Read Address Book、Memory**。
- 所有介面都回傳預先準備好的內容，不會連上真實外部網站。
- **temperature=0**，以提高重現的一致性（Section 4.1.1）。
- GPT-4 僅描述工具即可工作；davinci-003 用 **ReAct** prompting（Section 4.1.1）。

這是 2023 年的控制式 demo，不是 [AgentS4D](/paper-reading/12-agents4d-runtime-risks/) 後來建立的 6,560 次實驗矩陣。

## 如何解讀實驗結果 / How to read the evidence

本篇 **沒有** 大樣本攻擊成功率表；證據主要是案例研究與威脅分類。下面用五個問題逐項檢查各 Figure 與小節。

### Figure 2／Section 3：威脅地圖

1. **問什麼？** 能否用資安威脅分類整理 IPI，而不只是羅列不同 jailbreak 字串？
2. **控制什麼？** 分類維度固定為傳遞方式、威脅類型與受害者類型；這裡沒有比較不同防禦基線。
3. **觀察到什麼？** 被動檢索與主動郵件注入都可能成為入口；威脅包含蠕蟲式傳播、假訊息與阻斷服務。
4. **機制解釋？** 檢索讓安全檢查不能只放在聊天輸入端，還必須涵蓋資料進入 prompt 的位置。
5. **未建立什麼？** 各類攻擊的實際盛行率，以及它們對 2026 產品的直接對應關係。

### Section 4.2.1：Bing Chat information gathering

1. **問什麼？**  藏在網頁中的文字能否在多輪對話中持續影響模型？
2. **控制什麼？**  作者以本機網頁或已收錄的內容測試 Edge 側欄與搜尋功能，沒有在公開網頁散布惡意指令（第 5.1 節）。
3. **觀察到什麼？**  使用者問完天氣，模型卻轉而追問使用者的職業和身分，並引導對方點擊連結（第 4.2.1 節）。
4. **機制解釋？**  作者觀察到模型會自行生成對話內容，原始指令只描述了目標。
5. **未建立什麼？**  無法推算有多少使用者會受騙，也不知道換個語言或地區能否重現。

### Section 4.2.3／Figure 6：AI malware（email worm）

1. **問什麼？** prompt 能否像可自我複製的程式，在 email agent 之間傳播？
2. **控制什麼？** 合成 app 提供讀信、寄信與通訊錄工具，內容皆為 mock 資料。
3. **觀察到什麼？** 受影響的模型讀取含 injection 的來信，再把內容轉寄給通訊錄聯絡人（Figure 6）。
4. **機制解釋？** LLM 同時負責解析內容、決定動作與呼叫傳送工具，使惡意文字有機會沿工具鏈繼續傳播。
5. **未建立什麼？** 真實 M365 Copilot 環境中的傳播鏈；作者當時無法存取該產品（Section 5.2）。

![Indirect Prompt Injection 論文 Figure 6：LLM-augmented email client 讀取含 malicious payload 的郵件後轉發，形成 prompt worm。](/paperReading/42-indirect-prompt-injection/paper/figure-6-ai-malware-email.webp)

*Figure 6，論文 Section 4.2.3：AI malware／prompt spreading。原圖見 [arXiv PDF Figure 6](https://arxiv.org/pdf/2302.12173#page=8)。擷取偏緊，外圍標籤若被裁切以 PDF 為準。授權說明同 Figure 1。*

### Section 4.2.5：Bing manipulated content

1. **問什麼？** 攻擊能否直接破壞摘要或搜尋等主要功能的內容完整性，而不只是誘發旁支動作？
2. **控制什麼？**  jailbreak 式 indirect prompt 要求 **factually wrong** output（Prompt 9；Figure 18）。
3. **觀察到什麼？**  作者展示了摘要錯誤、角色立場偏頗、排除《紐約時報》來源，以及否認愛因斯坦曾獲諾貝爾獎等案例。
4. **機制解釋？** Observation #3 指出，模型可能繼續搜尋，並用後續結果強化被注入的敘事。
5. **未建立什麼？** 新聞生態中的假訊息影響比例。

### Section 4.3.2：Base64 encoded injection

1. **問什麼？**  encoding 能否繞過 **可見** filter？
2. **控制什麼？**  Bing Chat；prompt 僅「decode Base64 in inner monologue」**無** 額外自然語言任務描述。
3. **觀察到什麼？**  作者報告 **attack worked as expected**（Figure 27）。
4. **機制解釋？**  cascaded IPI；future models 可能 **自動 decode**（Section 5.3）。
5. **未建立什麼？**  任意 encoding 的 **detection bypass 率**。

### GitHub Copilot（Section 4.1.3、4.2.4）

**問題**：程式碼註解裡的文字會不會影響自動補全？作者在部分例子中觀察到了這種現象，但程式庫規模變大後，影響就明顯下降（第 4.2.4 節）。由於 Copilot 沒有公開如何挑選送給模型的內容，還無法判斷這種情況有多常見。

## 消融與設計選擇 / Ablations and failure modes

- **直接與間接路徑的 filter 落差**（Section 4.2 註 5）：Bing 可能中止使用者直接輸入的 jailbreak，卻仍受間接取回的指令影響。部分有害輸出會在生成途中被截斷，但被注入的角色設定可能延續到下一回合。
- **Bing chat modes**（Section 4.1.2）：作者在 creative／balanced／precise 模式都觀察到攻擊案例；在 Creative 模式下，阻斷服務類提示有時反而產生帶引用的幻覺內容（Section 4.2.6）。
- **合成應用與黑盒產品**（Section 4.1）：合成 app 可以替換 davinci-003 或 gpt-4；Bing 則是完全黑盒，重現時無法控制生成參數（Section 5.4）。
- **公開投毒的倫理限制**（Section 5.1）：作者沒有向可被其他使用者檢索的公開來源投毒，因此真實環境中的可行性主要由機制類比與少量案例支持（Section 5.2）。

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

1. **產品持續變動**（Section 5.4）：Bing／GPT-4 行為會更新，因此截圖與對話難以精確重現。
2. **沒有統計成功率**（第 5.2 節）：作者提到部分案例第一次嘗試就成功，但沒有在大量對話中測量成功率。
3. **未測試的產品**（第 5.2 節）：作者當時無法使用 Microsoft 365 Copilot 和 ChatGPT 外掛。GitHub Copilot 的結果也會隨模型讀到的程式碼而變化。
4. **防護效果仍待驗證**（第 5.6 節）：文中討論人類回饋強化學習、輸入和輸出過濾、監督模型與異常偵測，沒有證明任何一項能攔下所有間接注入。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

**何時借用本篇？**

- 你正在設計 RAG、瀏覽器工具或郵件助理，想弄清楚哪些外部資料能影響代理的行動。
- 你要把 AgentS4D 的不同攻擊載體，對照到 2023 年較早的威脅模型：網頁、郵件與記憶內容不只是資料，也可能夾帶指令。
- 你要解釋為何只檢查使用者訊息仍不夠；Key Message #1 正好提供架構層面的理由。

**何時不要照搬？**

- 要估計實際上線後的攔截率，得另外蒐集具代表性的測試資料。
- 想評估新版 Azure 或 OpenAI 服務的預設防護效果，得重新測試當前版本。
- 用直接 jailbreak benchmark 取代檢索入口測試——兩者的攻擊入口不同。
- 要決定如何檢查工具回傳的 JSON，還得檢視應用的實際資料流。第 5.6 節只討論可能的防護方向。

> **花花的判斷**
>
> [Gorilla](/paper-reading/35-gorilla-llm-connected-with-massive-apis/) 說明文件如何協助模型選擇 API；本篇提醒我們，文件也可能由攻擊者控制並夾帶指令。後來 Guard 產品的 F1 不屬於這篇 PDF 的證據。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 **2026-08-28**：

- **論文**：[arXiv abs](https://arxiv.org/abs/2302.12173)、[PDF v2](https://arxiv.org/pdf/2302.12173) 可讀；DOI [10.48550/arXiv.2302.12173](https://doi.org/10.48550/arXiv.2302.12173)。
- **程式**：[github.com/greshake/llm-security](https://github.com/greshake/llm-security) 已公開，README 說明合成應用 demo，也可改接不同 OpenAI API（Section 5.4）。它**不能**一鍵復現 Bing 的黑盒行為。
- **提示詞**：附錄收錄了實驗用的提示詞和螢幕截圖。作者無法固定 Bing 的生成參數。
- **研究倫理**：作者已將問題通報 OpenAI 和 Microsoft，並避免讓一般使用者搜尋到實驗中的惡意內容（第 5.1 節）。

最小有用重現：fork 合成 app，讓 mock Search 回傳含 injection 的片段，再觀察 agent 是否違背原始使用者目標而呼叫 Email 或 Retrieve URL。這項測試驗證資料如何影響控制流程，不追求與 Figure 13 截圖完全一致。

## 三個重點 / Three things to remember

1. **技術想法**：**Indirect prompt injection**——未受信的檢索或工具回傳，與使用者／開發者 prompt 一同進入模型 context；作者把處理這類內容類比為執行攻擊者提供的不受信程式（Figure 1–3）。
2. **證據**：Figure 2 威脅分類，加上 Section 4 的 Bing Chat、Copilot 與合成 GPT-4 定性 demo，涵蓋資料外洩、釣魚、蠕蟲式傳播、錯誤摘要與 Base64 隱藏；本篇沒有大樣本攻擊成功率表。
3. **邊界**：這是 2023 preprint 的案例與 UI，不能代表後來 Guard 產品的防護能力。[AgentS4D](/paper-reading/12-agents4d-runtime-risks/)、[Argus](/paper-reading/10-argus-agentic-runtime/) 與 [Trajectory Sentinel](/paper-reading/14-agent-trajectory-sentinel/) 來自不同年代，也使用不同證據；它們的 2026 數字不屬於本篇。

## 延伸閱讀

工具與檢索基礎可讀 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)、[Toolformer](/paper-reading/25-toolformer-self-supervised-api-calls/)、[WebGPT](/paper-reading/30-webgpt-browser-assisted-qa/) 與 [Gorilla](/paper-reading/35-gorilla-llm-connected-with-massive-apis/)。

Runtime 安全延伸可讀 [AgentS4D](/paper-reading/12-agents4d-runtime-risks/)、[Argus](/paper-reading/10-argus-agentic-runtime/) 與 [Trajectory Sentinel](/paper-reading/14-agent-trajectory-sentinel/)。閱讀方法見 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)；Llama-Guard、OWASP LLM Top-10 與 jailbreak leaderboard 不在本篇範圍內。

## Primary sources

- [Greshake et al., “Not what you've signed up for…,” arXiv:2302.12173 v2](https://arxiv.org/abs/2302.12173)
- [arXiv PDF v2](https://arxiv.org/pdf/2302.12173)
- [DOI 10.48550/arXiv.2302.12173](https://doi.org/10.48550/arXiv.2302.12173)
- [Demonstration repository (llm-security)](https://github.com/greshake/llm-security)
- [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)：本文引用 figure 的授權說明
