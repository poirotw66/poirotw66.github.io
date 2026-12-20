---
title: "Generative Agents 論文精讀：以記憶、反思與計畫模擬人類行為"
description: "Generative Agents 如何用記憶串流、反思與規劃模擬 Smallville 中的社會互動；並解讀消融實驗與兩天沙盒觀察所支持的行為證據。"
pubDate: 2026-08-28
updatedDate: 2026-08-28
tldr:
  - "Smallville 的每個角色都有一本日記。角色會記下觀察、定期反思，並根據記憶的相關性、新近性與重要性，挑出能幫助自己做決定的片段。"
  - "訪談消融（Figure 8）：完整架構 TrueSkill μ=29.89；拿掉反思 26.88；再拿規劃 25.64；眾包基線 22.95；完全無記憶／反思／規劃 21.21。100 位評分者、五類訪談題，Kruskal-Wallis H(4)=150.29，p<0.001。"
  - "兩天 Smallville 開放模擬：市長候選資訊 4%→32%、派對資訊 4%→52%；網路密度 0.167→0.74；12 人受邀、5 人到場。這次模擬成本很高，角色也會忘事，或因為過於客氣而輕易答應邀約。"
audience:
  - "正在把「長期記憶」做成向量庫或 OS 分頁，卻需要理解多人沙盒觀察–反思–計畫架構的 AI 工程師。"
  - "想了解 Generative Agents、MemGPT、Reflexion、xMemory 各自如何使用記憶的技術負責人。"
tags: ["Paper Reading", "Agent Systems", "Agent Memory", "Multi-Agent", "Simulation"]
image: "/paperReading/36-generative-agents-interactive-simulacra/title_image.webp"
field: "AI Engineering"
difficulty: "intermediate"
showToc: true
topics:
  - agent-memory-adaptation
  - agent-evaluation-observability
paper:
  title: "Generative Agents: Interactive Simulacra of Human Behavior"
  authors:
    - "Joon Sung Park"
    - "Joseph C. O'Brien"
    - "Carrie J. Cai"
    - "Meredith Ringel Morris"
    - "Percy Liang"
    - "Michael S. Bernstein"
  year: 2023
  venue: "UIST 2023（arXiv 2304.03442 v2）"
  links:
    pdf: "https://arxiv.org/pdf/2304.03442v2"
    arxiv: "https://arxiv.org/abs/2304.03442"
    doi: "https://doi.org/10.1145/3586183.3606763"
    code: "https://github.com/joonspk-research/generative_agents"
    project: "https://reverie.herokuapp.com/UIST_Demo/"
series:
  id: "generative-agents-interactive-simulacra"
  title: "Generative Agents 深度精讀"
  part: 1
  totalParts: 1
---

想了解這篇論文和 ReAct 有什麼關係，可以先看 [Agent 方法閱讀指南](/blog/91-agent-method-foundation-reading-map/)。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：LLM 能在單一時間點產生像人的行為，但長期連貫的 believable agent 需要隨互動增長的記憶、跨 agent 的社會動態，以及把過去經驗用來規劃下一步——只靠更長 prompt 或單次生成不夠。
- **核心洞見**：把每個 agent 的完整經驗以自然語言寫進 **memory stream**，用 **reflection** 週期合成高階推論，再用 **relevance／recency／importance** 檢索相關記憶來 **plan** 與 react；25 個 agent 在 Smallville 沙盒中互動，每個角色都要靠過去的互動來決定下一步。這和 [MemGPT](/paper-reading/28-memgpt-context-as-memory-paging/) 對**單一** agent 的 上下文分頁是兩個不同的問題。
- **關鍵證據**：訪談消融（Figure 8）上完整架構 TrueSkill μ **29.89**（σ=0.72），優於無反思（**26.88**）、無反思＋規劃（**25.64**）、眾包基線（**22.95**）、完全消融（**21.21**）。兩天開放模擬（Section 7.1）：市長資訊持有者 **4%→32%**、派對資訊 **4%→52%**；關係網路密度 **0.167→0.74**；派對 **12 人受邀、5 人到場**。
- **主要限制**：沙盒＋ChatGPT，模擬兩天遊戲時間成本「數千美元 token、多天運行」（Section 8.2）；常見失效是檢索不到相關記憶、捏造細節、instruction tuning 帶來過度正式語氣。不是生產 ACL 記憶、不是 [Reflexion](/paper-reading/27-reflexion-verbal-reinforcement/) 的跨 trial 語言 credit assignment，也不是後來 Letta／xMemory 產品或 benchmark 數字。

核心工程結論：**Generative Agents 最值得保留的貢獻，是在多人沙盒中用記憶流、反思與檢索式規劃支撐可信行為。沙盒訪談分數與派對案例不能直接代表可上線的企業記憶層，也不能和 MemGPT 的 DMR 92.5% 放在同一張表比較。**

> **花花的一句話**
>
> MemGPT 問的是「一個 agent 的有限視窗誰來分頁」；Generative Agents 問的是「很多 agent 在鎮上互動時，觀察怎麼變成反思、再變成明天的計畫」。都叫記憶，層級不同。

## 版本與閱讀範圍 / Version and reading scope

本文讀的是 [Park et al., UIST 2023](https://doi.org/10.1145/3586183.3606763) 對應的 [arXiv:2304.03442 v2](https://arxiv.org/abs/2304.03442)，首發於 2023-04-07，並在 2023-08-06 修訂。作者順序依 PDF：Joon Sung Park、Joseph C. O'Brien、Carrie J. Cai、Meredith Ringel Morris、Percy Liang、Michael S. Bernstein。

研讀範圍涵蓋 Section 3–4 的 Smallville 環境與架構、Section 6 的訪談消融、Section 7 的兩天開放模擬、Figure 2、4、5–8 的實驗證據，以及截至 **2026-08-28** 的工件狀態。

這篇論文由 ACM 收錄於 **UIST 2023** 會議論文集。模擬中的角色由 **ChatGPT** 驅動（論文引用 OpenAI 2022）。

## 讀者真正要回答的問題

小鎮上的居民昨天聊過天，今天再碰面，還記得對方說過的話嗎？Park 等人讓每個角色持續記下自己的經歷，定期整理出對自己和別人的看法，需要做決定時再找出相關記憶。

實驗要回答的是，**觀察、反思與規劃各自如何讓角色的行為更可信？** 如果角色忘記邀約、編造細節，或誤解小鎮的規則，又會發生什麼事？

## 證據地圖 / Evidence map
 
| 維度 | 內容與邊界 |
| --- | --- |
| **論文直接證據 / Direct paper evidence** | Figure 5 定義 memory stream、檢索、反思與規劃迴圈；Figure 6–7 說明檢索三因子與反思樹；Figure 8 給訪談消融 TrueSkill；Section 7.1 給兩天模擬的資訊擴散、關係密度、派對出席數字；Figure 4 定性展示情人節派對鏈。 |
| **作者因果解讀 / Author causal claim** | 觀察、規劃、反思對 believability 皆關鍵；LLM 加上適當記憶架構可產生個體與湧現社會行為；架構可支援角色扮演、社會原型等應用。 |
| **論文未證明 / Unsupported claims** | 生產環境 SLA、企業權限與稽核；長週期（遠超兩天）穩定性；開放權重複現；對抗 prompt 與 memory hacking 的魯棒性；眾包基線等於專家上限。 |
| **Bloss0m 工程化整理 / Bloss0m engineering synthesis** | 本篇處理多人沙盒中的語言記憶。單 agent context 分頁見 [MemGPT](/paper-reading/28-memgpt-context-as-memory-paging/)；跨 trial 語言反思見 [Reflexion](/paper-reading/27-reflexion-verbal-reinforcement/)；階層記憶建構見 [xMemory](/paper-reading/06-Beyond-RAG-for-Agent/)。三者的問題設定與證據不能直接互換。 |

後文把數字、作者 claim 與工程判讀分開。

## 先前方法為何不足 / Why the previous approach is insufficient

論文前兩節指出，要讓一群角色長期相處，得先解決兩個問題。

**單時間點 LLM 行為**：大型語言模型能在單次提示下模擬像人的回應，但缺乏隨互動增長的記憶與跨時間規劃時，agent 會「當下可信、長期不可信」——例如反覆在 12:00、12:30、13:00 各吃一次午餐（Section 4.3 的例子）。

**缺乏社會動態的架構**：Believable agent 文獻長期追求 NPC 與社會模擬，但要在**多 agent** 環境裡維持關係、資訊擴散與協調，需要能檢索長期觀察、合成反思、並把結論寫回記憶流——不是只把 transcript 塞進視窗。

相對地，[Reflexion](/paper-reading/27-reflexion-verbal-reinforcement/) 解的是**跨 trial** 如何把失敗寫成語言經驗；[MemGPT](/paper-reading/28-memgpt-context-as-memory-paging/) 解的是**單一** agent 如何把有限 context 當 RAM、用函式在外部 recall／archival 間分頁。Generative Agents 改的是**同一沙盒時間線內、多 agent 並存**時，如何用自然語言記憶流支撐 believable 的觀察、反思與計畫。

## 核心直覺 / Core intuition

先不要看 TrueSkill。想像小鎮上有 25 個人，每人一本只屬於自己的日記（memory stream）：今天遇見誰、爐子起火、聽說誰要選市長——全都用句子記下來。

當要決定「現在幹嘛」時，不是翻整本日記，而是依**相關性**（跟當前情境像不像）、**新近性**（剛發生的事）、**重要性**（LLM 打的 1–10 分）挑出幾頁。累積的重要事件夠多（重要性總和超過 **150**）時，agent **反思**：把近期觀察合成「我對自己的看法」或「我對某人的看法」，再寫回日記。最後用**規劃**先排一天大綱，再遞迴細化成可執行動作——計畫本身也進日記，供之後檢索。

這與 MemGPT 的對照要講清楚：

| 維度 | Generative Agents | MemGPT |
| --- | --- | --- |
| Agent 數 | 25 人在 Smallville 互動 | 架構針對單一 LLM processor |
| 記憶單元 | 自然語言觀察／反思／計畫 | main context vs external recall／archival |
| 控制機制 | 檢索打分＋週期反思＋階層規劃 | 函式呼叫分頁、`request_heartbeat` 鏈 |
| 證據類型 | 訪談 believability、兩天社會模擬 | DMR 正確率、Nested KV 多跳查詢 |

> **花花的工程提醒**
>
> 看到「agent 有記憶」先問：是**一個**視窗的分頁器，還是**很多**人各自日記＋社交互動？本篇是後者；MemGPT 是前者。兩者可以疊在產品裡，但論文證據不能互換。

![Generative Agents 論文 Figure 5：感知寫入 memory stream，檢索後決定行動，並產生反思與長期計畫。](/paperReading/36-generative-agents-interactive-simulacra/paper/figure_architecture2.webp)

*Figure 5，論文 Section 4：agent 感知環境，所有感知存入 memory stream；檢索相關記憶以決定行動，並形成反思與計畫寫回 stream。原圖見 [Figure 5](https://arxiv.org/html/2304.03442v2#S4.F5)，圖檔 [figure_architecture2.png](https://arxiv.org/html/2304.03442v2/figures/figure_architecture2.png)。取自 arXiv HTML／對應圖檔；頁面標示 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)。*

## 用一個例子看懂完整流程 / A worked example

以情人節派對為例，看看消息如何從一個人傳到半個小鎮（Figure 4、Section 3.4）。出席與消息傳播的數字來自 Section 7.1 的兩天模擬。

1. **Input**：使用者只告訴 Isabella「想辦情人節派對」；另有一位 agent Maria 對 Klaus 有好感（初始化種子記憶）。Smallville 有 25 個 agent、咖啡館 Hobbs Cafe 等地點（Figure 2）。
2. **Intermediate representation**：Isabella 的計畫與邀請、裝飾、找人幫忙等觀察寫入她的 memory stream；她與他人對話時，對方把「有派對」寫入各自 stream。資訊透過對話擴散——兩天後知道派對的 agent 從 **1（4%）增到 13（52%）**，且作者逐條對照 memory stream 排除憑空捏造。
3. **Model or system decision**：被邀請的 agent 需「聽說→決定出席→在對的時間到對的地點」。12 人受邀、**5 人到場**；未到場者訪談顯示日程衝突或「有興趣但未排進計畫」。
4. **Output**：2 月 14 日 17:00 五人出現在 Hobbs Cafe（含 Klaus 與 Maria）；部分邀請與調情由架構自發產生，非手寫劇本。
5. **Likely failure point**：角色可能想不起自己收到過邀請，或記錯地點。指令微調也可能讓角色太容易答應別人的提議（Section 7.2）。口頭答應是一回事，記得安排時間赴約又是另一回事。

![Generative Agents 論文 Figure 4：單一種子意圖「辦情人節派對」後，agent 自發邀請、裝飾與聚會。](/paperReading/36-generative-agents-interactive-simulacra/paper/figure_valentine3.webp)

*Figure 4，論文 Section 3.4：模擬開局一位 agent 想辦情人節派對；儘管遺忘、未告知、未出席等失敗點很多，派對仍發生並有多人互動。原圖 [Figure 4](https://arxiv.org/html/2304.03442v2#S3.F4)。取自 arXiv HTML；[arXiv reuse terms](https://info.arxiv.org/help/license/index.html)。*

## 技術機制 / Technical mechanism

### Memory stream 與檢索

所有觀察以自然語言物件存入 stream。檢索對候選記憶算加權分：

$$\text{score} = \alpha_{\text{recency}} \cdot \text{recency} + \alpha_{\text{importance}} \cdot \text{importance} + \alpha_{\text{relevance}} \cdot \text{relevance}$$

實作要點（Section 4.2）：

- **Recency**：自上次檢索起的 sandbox 遊戲小時數指數衰減，衰減因子 **0.995**。
- **Importance**：建立記憶時用 LLM 輸出 1–10 整數（例：整理房間 **2**、約心儀的對象出去 **8**）。
- **Relevance**：查詢記憶與候選記憶 embedding 的 cosine similarity。
- 三項 **min-max 正規化到 [0,1]**，論文實作 **α 皆為 1**；系統按分數由高到低選出記憶，放入上下文視窗。

![Generative Agents 論文 Figure 6：memory stream 中檢索子集以條件化當下行為。](/paperReading/36-generative-agents-interactive-simulacra/paper/figure_retrieval2.webp)

*Figure 6，論文 Section 4.2：左側大量觀察，右側依問題檢索出派對相關記憶並生成回應。原圖 [Figure 6](https://arxiv.org/html/2304.03442v2#S4.F6)。取自 arXiv HTML；[arXiv reuse terms](https://info.arxiv.org/help/license/index.html)。*

### Reflection

當近期感知的重要性分數總和超過閾值 **150** 時觸發（約 **每天 2–3 次**）：先由 LLM 提出可反思的問題，再根據相關記憶合成更高階陳述寫回 stream（Figure 7）。反思與一般觀察一樣可被檢索。

![Generative Agents 論文 Figure 7：Klaus 的反思樹，葉節點觀察遞迴合成自我與他人推論。](/paperReading/36-generative-agents-interactive-simulacra/paper/figure_reflection6.webp)

*Figure 7，論文 Section 4.2：觀察葉節點向上合成「Klaus 對研究很投入」等反思。原圖 [Figure 7](https://arxiv.org/html/2304.03442v2#S4.F7)。取自 arXiv HTML；[arXiv reuse terms](https://info.arxiv.org/help/license/index.html)。*

### Planning

先產生一天 **5–8 段**粗計畫，再遞迴細化為帶地點、起迄時間的條目（Section 4.3）。計畫存入 stream 並參與檢索，使行為跨小時一致；環境變化時可中斷重規劃。

### Smallville 實作

25 個角色各有一段背景介紹，作為初始記憶（Section 3.1）。系統用樹狀結構表示地點與物件（Figure 2）。使用者可以用自然語言改變物件狀態，例如讓爐子起火。角色在下一個時間步就能察覺並做出反應。

## 如何解讀實驗結果 / How to read the evidence

### 訪談消融：元件是否必要

**問題**：觀察、反思、規劃是否提升「像這個人」的 believability？

**控制**：兩天模擬結束後，對 agent 做自然語言「訪談」——五類題（自我知識、記憶、計畫、反應、反思），每類五題。100 位參與者看該 agent 生活重播與 memory stream，對五種條件排序：完整架構、無反思、無反思＋規劃、眾包人工撰寫、完全無記憶／反思／規劃（對應 Park et al. 2022 等僅 LLM 基線）。

**觀察（Figure 8）**：TrueSkill μ 完整 **29.89** > 無反思 **26.88** > 無反思規劃 **25.64** > 眾包 **22.95** > 完全消融 **21.21**。相對完全消融，完整架構 Cohen’s **d=8.16**。Kruskal-Wallis **H(4)=150.29，p<0.001**；Dunn 事後檢定多數成對差異顯著，**眾包與完全消融**之間不顯著。

**解釋**：研究團隊每移除一項功能，評分者就覺得角色的回答更不像本人。這表示記憶、反思與規劃各有幫助。

**邊界**：研究團隊找來的眾包工作者未必擅長角色扮演。這些訪談也只測了個別角色的回答，無法評估系統同時服務大量使用者時的表現。

![Generative Agents 論文 Figure 8：完整架構的 believability TrueSkill 高於各消融與眾包基線。](/paperReading/36-generative-agents-interactive-simulacra/paper/figure_rank_score_comparison4.webp)

*Figure 8，論文 Section 6.5：橫軸為條件，縱軸為 TrueSkill μ。原圖 [Figure 8](https://arxiv.org/html/2304.03442v2#S6.F8)。取自 arXiv HTML；[arXiv reuse terms](https://info.arxiv.org/help/license/index.html)。*

### 兩天開放模擬：湧現社會行為

**問題**：多 agent 連續互動兩天，會否出現資訊擴散、關係與協調？

**控制**：市長候選（Sam）與派對（Isabella）資訊各僅 **1 人**初始知曉；結束後對 25 人訪談並對照 memory stream。

**觀察（Section 7.1.2）**：

| 測量 | 結果 |
| --- | --- |
| 知曉市長候選 | **4% → 32%**（1→8 人） |
| 知曉情人節派對 | **4% → 52%**（1→13 人） |
| 雙向認識網路密度 η | **0.167 → 0.74** |
| 關係回答幻覺率 | **1.3%**（6／453） |
| 派對出席 | 受邀 12，實到 **5** |

**解釋**：訪談和記憶紀錄顯示，居民會互傳消息、結識彼此，有時還能一起完成計畫。Figure 4 中的派對就是一例。

**邊界**：兩天、25 人、單一沙盒地圖；出席率遠低於 100%；論文自述模擬成本高昂。

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

1. **檢索是單點故障**：技術與開放模擬最常見錯誤是檢索不到相關記憶或捏造細節（Section 6、7.2）。
2. **沙盒規範難用自然語言寫清**：單人浴室被誤當多人、商店 17:00 關門仍進入等（Section 7.2）。
3. **Instruction tuning 副作用**：對話過於正式、過度配合他人建議（Section 7.2）。
4. **成本與規模**：模擬 25 個角色的兩天生活，實際要跑好幾天，光是 token 費用就達數千美元（Section 8.2）。
5. **記憶管理**：這項研究沒有測試 MemGPT 在主視窗與外部記憶之間調度資料的方式，兩者的分數無法直接比較。
6. **反思時機**：小鎮居民在同一次模擬中持續反思。Reflexion 則讓角色在一次嘗試結束後整理經驗，供下次使用。
7. **魯棒性未充分測試**：prompt hacking、memory hacking 在 Section 8.2 僅討論，非實證通過。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

什麼時候值得借鑑本篇？當你要做**社會原型、遊戲 NPC 群、或多人模擬**，需要 agent 記住互動、合成反思、並在檢索後規劃——且你能接受 LLM 成本與 believability 評估，而非單一準確率指標。

哪些情況下不適合直接照著論文做？

- 單 agent 長對話／長文件、視窗裝不下 → 讀 [MemGPT](/paper-reading/28-memgpt-context-as-memory-paging/)，不是本篇。
- 失敗後跨 episode 語言學習 → 讀 [Reflexion](/paper-reading/27-reflexion-verbal-reinforcement/)。
- 同一 trial thought–action–observation → 讀 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)。
- 階層記憶建構與 top-down 檢索 → 讀後續的 [xMemory](/paper-reading/06-Beyond-RAG-for-Agent/)。
- 權限、rollback 的 durable runtime → 讀 [Argus](/paper-reading/10-argus-agentic-runtime/)。

> **花花的判斷**
>
> 在小鎮裡，記憶會影響下一步行動。要查一個角色為什麼沒赴約，先看他是否記下邀請，再看規劃行程時有沒有找到這段記憶。

## Artifact 與可重現性 / Artifacts and reproducibility

論文、示範與程式的取得方式（2026-08-28）：

- **論文**：[arXiv abs](https://arxiv.org/abs/2304.03442)、[v2 PDF](https://arxiv.org/pdf/2304.03442v2)、[HTML](https://arxiv.org/html/2304.03442v2) 可讀；UIST DOI [10.1145/3586183.3606763](https://doi.org/10.1145/3586183.3606763)。
- **Demo**：[reverie.herokuapp.com/UIST_Demo/](https://reverie.herokuapp.com/UIST_Demo/) 論文連結；**需在瀏覽器實測是否仍可用**（Heroku 免費層可能休眠）。
- **程式**：[github.com/joonspk-research/generative_agents](https://github.com/joonspk-research/generative_agents) 論文公開倉庫；重現 25×2 天模擬需 ChatGPT API 與大量 token——論文自述非輕量一鍵重跑。
- **最小有用 reproduction**：對單 agent 餵入幾條觀察，手動算 recency／importance／relevance 排序，檢查 top-k 是否含預期派對或人名記憶；或跑訪談題單題比較有／無反思。這只能驗證機制方向，不能宣稱重現 μ=29.89。

## 三個重點 / Three things to remember

1. **技術想法**：多人沙盒 believability 靠 memory stream＋週期反思＋檢索式規劃，不是單 agent 的 OS context 分頁。
2. **證據**：Figure 8 消融 μ 29.89→21.21 階梯；兩天模擬 4%→52% 派對資訊擴散、密度 0.167→0.74、5／12 出席。
3. **邊界**：沙盒＋高成本 LLM；檢索與捏造是主失效；不得與 MemGPT DMR 或 Letta／xMemory 數字混表。

## 延伸閱讀

本篇處理「多 agent 沙盒裡，記憶如何支撐計畫與社會行為」。若問題是單 agent 視窗分頁，讀 [MemGPT](/paper-reading/28-memgpt-context-as-memory-paging/)；若問題是跨 trial 語言反思，讀 [Reflexion](/paper-reading/27-reflexion-verbal-reinforcement/)；若問題是 thought–action 交錯，讀 [ReAct](/paper-reading/24-react-interleaved-reasoning-acting/)。完整方法關係見 [閱讀地圖](/blog/91-agent-method-foundation-reading-map/)。

## Primary sources

- [Park et al., “Generative Agents: Interactive Simulacra of Human Behavior,” UIST 2023](https://doi.org/10.1145/3586183.3606763)
- [arXiv:2304.03442 v2](https://arxiv.org/abs/2304.03442)
- [arXiv HTML with figure anchors](https://arxiv.org/html/2304.03442v2)
- [Public simulation repository](https://github.com/joonspk-research/generative_agents)
- [UIST demo link (as stated in paper)](https://reverie.herokuapp.com/UIST_Demo/)
