---
title: "EfficientAgent 精讀：並行 Agent 的 KV Cache Offloading"
description: "從主記憶體把 KV 快取搬回 GPU 明明比重算快，為什麼 Agent 反而變慢了？用 SWE-bench 的重播實驗，看懂同時執行的任務數如何影響快取容量和寫入策略。"
pubDate: 2026-09-30
updatedDate: 2026-09-30
tldr:
  - "Agent 常把整段對話重新送進模型。把 KV 快取搬到主記憶體，得同時滿足兩個條件才划算。資料要留得到下次使用，搬回 GPU 也要比重算快。"
  - "EfficientAgent 先估算同時執行的任務需要多少快取空間。空間不夠、舊資料又不斷被擠掉時，才暫停寫入大批新資料。"
  - "在 H20 上重播相同的 SWE-bench Verified 紀錄，把每個 rank 的主記憶體快取從 5 GiB 增到 20 GiB，需要重新計算的輸入 token 減少 93.1%，整批任務的總耗時縮短 38.7%。"
  - "固定拒絕大筆寫入，在 5 GiB 時能減少快取反覆被替換的情況，到了 40 GiB 卻讓重算量增至原來的 4.3 倍。"
audience:
  - "建置並行 Coding Agent、LLM inference 或 KV cache serving stack 的工程師"
  - "評估 host-memory offloading、prefix caching 與 agent serving 成本的研究者"
tags: ["Paper Reading", "Agent Systems", "Inference", "KV Cache", "Systems Research", "Performance"]
image: "/paperReading/80-efficientagent-concurrent-kv-cache-offloading/title_image.webp"
field: "AI Systems"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
paper:
  title: "EfficientAgent: What Makes KV Cache Offloading Work for Concurrent Agents?"
  authors:
    - "Kunming Shao"
    - "Jierun Chen"
    - "Jiangnan Yu"
    - "Xiao-Hui Li"
    - "Chaofan Tao"
    - "Yanli Wang"
    - "Huanxin Lin"
    - "Kwang-Ting Cheng"
    - "Chi Ying Tsui"
    - "Haoli Bai"
  year: 2026
  venue: "arXiv 2609.33762 v1（2026-09-27；預印本；同儕審查狀態未建立）"
  links:
    pdf: "https://arxiv.org/pdf/2609.33762v1"
    arxiv: "https://arxiv.org/abs/2609.33762"
    doi: "https://doi.org/10.48550/arXiv.2609.33762"
    code: "https://github.com/KunmingSHAO/efficientagent_release"
    project: "https://arxiv.org/html/2609.33762v1"
series:
  id: "agent-serving-memory-systems"
  title: "Agent Serving 與記憶體系統"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：Agent 等待工具回應時，伺服器還在處理其他請求。即使把 GPU 放不下的 KV 快取存進主記憶體，等 Agent 再次送出同一段對話時，這些資料可能早已被擠掉。
- **核心洞見**：同一段前綴用兩次，中間有多少不同的 KV 區塊也要用快取？作者用堆疊距離（stack distance）估計這段時間需要的空間，稱為重用工作集（reuse working set）。當工作集超過容量，且快取已滿、正在淘汰舊資料時，系統才會限制大筆寫入。
- **關鍵證據**：作者重播 OpenHands／Qwen3-Coder 在 SWE-bench Verified 上的 4,427 次模型呼叫和輸出。在 H20 上，每個 rank 的主記憶體快取從 5 GiB 增到 20 GiB，重算量從 76.7M 降至 5.3M 個 token（減少 93.1%），總耗時從 209 分鐘降至 128 分鐘（縮短 38.7%）。並行任務數、寫入策略和 GPU 型號都會影響結果（Figure 2、Table 3、Sections 5.2–5.7）。
- **主要限制**：重播時答案固定，實驗只能比較伺服器的處理效率。5 GiB 時限制寫入有幫助，但 40 GiB 已足以容納工作集，繼續套用固定限制反而讓重算量增至 4.3 倍。

如果從主記憶體載回一段 KV 比重新計算快，為什麼 offloading 有時讓 Agent 更慢？原因可能出在寫入和讀取之間。資料若在下次使用前就被擠掉，伺服器不但省不了重算時間，還多花了一次寫入的時間。本文依據 2026-09-27 提交的 arXiv v1，該版本是預印本，來源未建立同儕審查狀態。

> **花花的工程提醒**
>
> 假設 Agent 正在等測試跑完。這段時間，其他 15 個 Agent 也在用快取。等測試終於跑完，剛才存進去的那段對話還在嗎？

## 為什麼「載回比重算便宜」還不夠

Decoder-only LLM 在推論時會為每個已處理 token 保留 key/value（KV）狀態。下一次請求若以前綴完全一致的 token 序列開頭，服務端可沿用相符的 KV，而不是重新執行整段 prefill。這種 prefix reuse 有個嚴格條件：快取 key 依賴前面的完整上下文；若早期歷史被改寫，即使後面的句子一字未變，後綴也未必能沿用同一狀態。論文 Section 2.2 把能保持一致的前綴稱為 cache-stable prompt length，並在 Appendix G 說明 context folding／摘要可能減少送出的 token，卻同時破壞 prefix hit。

GPU HBM 快，但容量有限。KV offloading 把部分狀態保存在 CPU host memory，之後再經 CPU–GPU link 載回。只看每 token 的成本，若載回時間低於重算時間，似乎應該盡量保存。然而一次 host write 不等於未來會有主記憶體快取命中：如果狀態先被其他 Agent 的工作逐出，伺服器最後仍重算，還額外付過寫入成本。對 coding agent 特別常見，因為同一任務每次模型呼叫都帶回長對話；論文在所分析的 SWE-bench traces 中指出，98.1% prompt tokens 已在同一任務之前的呼叫處理過，下一次呼叫也會重現多數新 KV。但「曾經重複」不能直接推出「主記憶體快取留得住」。

同一批任務在 RTX 3090、H20 和 H800 上測試，有時變快，有時差不多，有時反而變慢。Figure 1 左圖畫出其他 Agent 如何利用其中一個 Agent 等工具的時間，右圖則比較 GPU 和主記憶體之間搬移資料的成本。硬體決定每次命中能省多少時間，同時執行的任務則影響下次能不能命中。

## 核心直覺：一個 Agent 在等，其他 Agent 還在用快取

假設同時有 16 個任務。Agent A 收到模型回覆後開始跑測試，暫時不再呼叫模型。其他 15 個任務仍陸續送出請求，新資料可能擠掉 A 存在主記憶體裡的舊資料。等測試結束，A 再送出同一段對話時，快取還剩多少，就看這段期間其他任務用過多少不同的 KV 區塊。

作者稱這段中間競爭形成的資料需求為 **重用工作集**。在簡化的 backlogged pool 情況下，若 active pool 大小為 $A$，平均 prompt 長度為 $\bar{N}$，每 token 每 GPU rank 的 KV footprint 為 $\beta_{rank}$，則估計容量尺度為：

$$
\widehat{C}_{reuse} \approx (A-1)\bar{N}\beta_{rank}.
$$

此式是容量尺度估算，不是每個部署都精確相等的定律：它假設每個 Agent 都有待處理請求、上下文長度相近；論文的 trace-based stack-distance model 會保留實際參照順序、長度與共享情況。直覺上，A 增加或 context 變長，A 的狀態就得跨過更多其他人的工作，主記憶體快取所需容量也跟著上升。論文的 H20 設定以 16 個並行任務預估 11.4 GiB/rank；active pool 減為 8 時，尺度降至 5.3 GiB/rank，觀測到的容量轉折亦往下移（Section 5.3、Table 3）。

另一個比率是 $\gamma_H=\widehat{C}_{reuse}/C_H$，其中 $C_H$ 是主記憶體快取容量。$\gamma_H>1$ 表示工作集大於主記憶體快取，cache thrashing 的風險上升；$\gamma_H<1$ 代表預估容量能容納工作集，但不保證任何 workload 都必然命中。GPU 端是否形成 offloading 機會，則由 active pool 的 KV 需求相對 GPU KV 容量 $K_G$ 決定，論文用 $\gamma_G=A\bar N/K_G$ 表示。要有 host recovery 的空間，GPU 容量通常得不足以涵蓋整個 active pool；接著主記憶體快取是否能覆蓋重用工作集，決定這種機會能否變成實際 hit（Section 3.2，Equations 4–5）。

![Bloss0m 原創圖解：Agent 間的工具等待如何形成共享 host tier 的 reuse working set。](/paperReading/80-efficientagent-concurrent-kv-cache-offloading/figures/concurrent-working-set.svg)

*Bloss0m 原創圖解（無論文測量值）。它解釋 [原論文 Figure 1 與 Sections 2–3](https://arxiv.org/html/2609.33762v1#S2)：一個 Agent 等待工具時，其他 Agent 的請求會增加其 prefix 再使用前的參照距離。授權／重用狀態：原創說明圖，未重製論文圖。*

## 用一個例子看懂完整流程：如何決定是否把重複的前綴存入快取

以下是依論文機制整理的教學 trace，容量與 token 數為示意，不是作者報告的一筆新實驗。假設 Agent A 第一次提交 20,000-token prompt。GPU cache 保留最近使用的 KV；GPU 空間不足時，服務端把 A 的部分 KV 區塊寫進 CPU 主記憶體快取。A 的模型回覆後呼叫測試工具。此時 B、C、D 等其他 Agent 接續送入不同的長 prompt，造成主記憶體快取 LRU 次序變化。等測試結束、A 再提交長上下文時，最前方仍相同的 chunks 才能從任何 cache tier 重用。

1. **輸入與狀態**：server 讀取 request 的 prefix match 長度、active pool 近期大小與 prompt 長度，以及主記憶體快取是否已滿並正在 eviction。KV 以固定 chunk 為單位處理；論文主要 replay 使用 1,024-token chunks。
2. **離線容量定位**：對每個 chunk，stack distance $D(k)$ 計算兩次參照之間出現多少不同區塊。在 fully associative LRU 模型中，容量可容納的 chunks 約為 $K_H=\lfloor C_H/(b\beta_{rank})\rfloor$；若 $D(k)<K_H$，該 chunk 在模型中可以存活。根據 trace 統計預測容量曲線在哪裡轉折，再安排實際容量實驗（Section 3.2、Equation 4；Section 5.4、Tables 4–5）。
3. **當前 request 的新資料量**：設 prompt 有 $n$ tokens、host 已命中前 $h$ tokens、區塊大小為 $b$，需新寫入的完整 chunks 為 $u=\lfloor n/b\rfloor-\lfloor h/b\rfloor$。若前綴多半已在 host，u 小，這次通常只是延長可留存的 prefix；若大量前段已被逐出，u 大，寫入便像一次大規模 refill。
4. **判斷快取空間是否吃緊**。用 $p_t$ 表示是否有容量壓力。監測資料夠新時，必須同時滿足兩個條件，$p_t$ 才成立。預估工作集超過快取容量，而且快取已滿、正在移除舊資料。監測資料缺失或過期時，系統只看容量估算。程式預設只採用最近 5 秒內的回報（Appendix D、[程式庫執行參數](https://github.com/KunmingSHAO/efficientagent_release#requirements)）。
5. **決定是否寫入**。若 $p_t$ 成立且 $u>\kappa$，系統保留已命中的前綴，但不把這次請求的新 KV 寫入主記憶體。這個決定對整筆請求有效。其他情況照常寫入。主要實驗的門檻為 $\kappa=8$ 個區塊，Appendix D 另分析改變門檻的影響。
6. **看下次能否重用**。如果這筆資料很快就會被擠掉，少寫一次能把空間留給其他還用得上的前綴。但如果空間足夠，這次省下的寫入反而可能讓下次請求得從頭重算。

![Bloss0m 原創圖解：容量跨越 working set 時，offload 與拒寫政策的方向會改變。](/paperReading/80-efficientagent-concurrent-kv-cache-offloading/figures/capacity-admission.svg)

*Bloss0m 原創圖解。它概括 [原論文 Figures 2–4、Sections 5.2–5.5](https://arxiv.org/html/2609.33762v1#S5)：working set 以下固定拒寫可有幫助，但容量足以保留 working set 時，一律拒寫可能適得其反。授權／重用狀態：原創說明圖，未重製論文圖。*

## 技術機制：價值、存活機率與寫入控制不是同一件事

### 先算主記憶體快取命中值多少

論文定義 Offload Benefit Ratio（OBR），估計還原長度 $n$ 的 prefix 相對重算節省多少時間。若重新計算的有效時間為 $T_{rec}(n)=n t_{pf}$，host restore 需 $T_{load}(n)=n\beta_{rank}/B_{H2D}^{eff}+\tau_{load}$，則：

$$
OBR(n)=1-\frac{T_{load}(n)}{T_{rec}(n)}.
$$

$t_{pf}$ 會隨模型、上下文長度、batching 與實際運作點改變；$B_{H2D}^{eff}$ 是 host-to-GPU restore 的有效頻寬；$\tau_{load}$ 是固定載入成本；$\beta_{rank}$ 是每 token、每 rank 儲存的 KV bytes。長 prefix 可攤薄固定成本，但 OBR 只回答「命中一次能省多少時間」，不回答「host 裡有沒有保留住它」。若 OBR 大於零，卻每次都在重用前被擠掉，傳輸再快也沒有幫助（Section 3.1、Equation 2；Appendix C）。

要估算整批請求能省下多少時間，還得把載回資料、排程和其他開銷一起算進來。

$$
\Delta T_{serve}\approx -(U_0-U_1)t_{pf}+R\beta_{rank}/B_{H2D}^{eff}+\Delta T_{other}.
$$

這裡 $U_0$ 與 $U_1$ 是主記憶體快取關閉／開啟時需重新計算的 token 數，$R$ 是真正從 host restore 的 tokens；負的第一項表示少算的時間，正的 transfer 項表示搬回成本。$\Delta T_{other}$ 包含寫入、restore setup、排程暴露與無法重疊的等待。這個分解解釋為何「每 token restore 比 prefill 快」仍不是充分條件：如果成功 restore 數很少，或 host writes、eviction、queue delay 很高，總總耗時仍可能不降（Section 3.1、Equation 3）。

### 快取能把資料留到下次使用嗎？

Stack distance 是完全相聯 LRU reference model 中一種離線分析量：對某 KV chunk $k$，看它上次與下次被引用之間，有多少個不同區塊被使用。若 host 有 $K_H$ 個 chunk slots，reuse distance 小於 $K_H$ 時，在該模型中 chunk 可存活；若達到或超過容量，則被更新的不同區塊擠出。這不是 GPU runtime 對未來的完美預言，而是根據 trace 估計 capacity transition 的方法。論文用它在實驗前定位容量邊界，並報告 20 與 80 GiB 上預測與實際需重算的輸入量接近（Section 5.4、Tables 4–5）。

前綴快取還有一項限制。即使後半段的區塊仍在，前面只要缺了一塊，就未必能從後半段接著算。因此作者先估算主記憶體從頭開始連續保留了多長的前綴，再扣掉 GPU 裡還有的部分，才得到值得搬回的長度。只看區塊命中率，可能會高估能重用的 token 數量（Section 3.2、Appendix C）。

### 最後決定該不該寫

作者把這個策略稱為 capacity-conditioned write admission，也就是依容量決定是否寫入。系統用近期的任務數和提示長度預估工作集，再看主記憶體快取是否已滿、是否正在淘汰舊資料。若拿不到最新狀態，就只用估計值判斷。即使容量吃緊，也只略過新增區塊多於 $\kappa$ 的請求。這樣在空間充裕時，就不會因為固定限制寫入而丟掉有用的前綴（Section 4、Appendix D、[程式庫的寫入策略說明](https://github.com/KunmingSHAO/efficientagent_release#efficientagent)）。

Proposition 1 提供一個條件化的 LRU 性質：在固定 reference stream 與 LRU tier 下，只拒絕下次使用距離已超過 tier 容量（或不會再使用）的 miss insertion，既有 full-admission 的 hits 不會因此失去。這不是證明實際估計器永遠能準確找出這些 chunks；論文 runtime rule 是以估計與 telemetry 近似選擇拒寫範圍。政策每 request 做常數時間檢查，而不是對每 token 計算複雜模型；不過其實際收益仍依賴估計品質、chunking、runtime telemetry 與 LRU 行為是否符合假設（Section 4、Proposition 1；Appendix D）。

## 實驗設計：重播同一批請求，比較不同快取策略

主要實際工作負載在 OpenHands CodeActAgent 搭配 Qwen3-Coder-30B-A3B-Instruct BF16，vLLM 0.13.0 與 LMCache 0.3.12 上執行。核心 H20 設定是 8 張 H20、tensor parallel 8、最多 16 個同時處理 request、每 rank 的 GPU KV 容量固定、主記憶體快取以 1,024-token chunks 儲存。活躍池與主記憶體快取容量另外在 8–16 個 tasks、每 rank 3–80 GiB 間變化。跨硬體實驗使用 8×RTX 3090、2×H800、8×H800，並在部分設定測試 dense Qwen2.5-Coder-32B-Instruct（Sections 5.1、Appendix A）。

研究者先關閉主記憶體快取，讓 Agent 實際跑一次 SWE-bench Verified，記錄 4,427 次模型呼叫和 147.1M 個輸入 token。每種策略都重播同樣的提示和輸出，保留任務相依關係以及 Agent 和工具原本花的時間。排隊時間和不同任務交錯的順序仍會改變，但模型不會因為等待時間不同就換個做法。因此，這項實驗能比較處理同一批工作要多久，卻無法回答 Agent 會不會更快找到正確的修補方式（Section 5.1、Appendix B）。

作者比較 no-host recomputation、沒有 admission 的 offload、固定拒寫與 capacity-conditioned admission；量測需重算的輸入量、host writes/restores、preemptions、prefix reuse 與總耗時。H20 上 16 個並行任務，從 5 GiB 到 20 GiB/rank，prefill 由 76.74M 降至 5.28M tokens，總耗時由 208.91 降至 128.05 分鐘。20 增至 40/80 GiB 後，prefill 約 5.27–5.29M，表示在此 workload 下容量收益已趨於平緩。5 GiB tier 的 81.69M tokens 寫入只換回 12.57M restore tokens，且總耗時仍約 209 分鐘；這是有 host cache 卻沒有有效 recovery 的負面例子（Figure 2、Table 3、Section 5.2）。

Figure 2 與 Table 3 支持容量與時間結果；Section 5.3 的 active-pool 比較顯示 16 降至 8 時，預估 working-set 尺度由 11.4 降為 5.3 GiB/rank，no-offload 總耗時由約 212 降至 159 分鐘，容量轉折也隨之下降。Section 5.4 / Tables 4–5 檢查 stack-distance 預測，而 Section 5.7 / Table 1 對照 GPU ratio。這些是同一項系統研究的多個視角，不是互相獨立的外部重現。

![Bloss0m 原創圖解：硬體成本比與 working-set 容量是兩個不同的 offloading gate。](/paperReading/80-efficientagent-concurrent-kv-cache-offloading/figures/hardware-boundary.svg)

*Bloss0m 原創圖解。硬體結果請以 [原論文 Section 5.7／Table 1](https://arxiv.org/html/2609.33762v1#S5.SS7) 為準：低 compute-per-link-byte 的 RTX 3090/H20 與較高比值的 H800 呈現不同 offload 結果。授權／重用狀態：原創說明圖，未重製論文圖。*

## 關鍵負例：固定拒寫會在容量夠時反轉效果

這篇最值得記住的結果，不只摘要裡的 93.1%／38.7%，而是同一種 admission 在不同容量下方向反轉。5 GiB/rank 時 working set 約 11.4 GiB，$\gamma_H>1$，固定的寫入限制把 H20 的需重算的輸入量從 76.7M 降到 48.9M，總耗時由 209 降至 186 分鐘；capacity-conditioned policy 對應到 49.7M 與 187 分鐘。它大幅降低 host writes，並讓可存活 prefix 得到更多重用機會。

每個 rank 有 40 GiB 時，快取已能容納整個工作集。繼續用固定門檻拒絕寫入，重算量反而從 5.3M 增到 22.8M 個 token，約為原先的 4.3 倍，總耗時也從 124 分鐘增到 162 分鐘。依容量調整的策略在這裡會恢復正常寫入。對照兩組紀錄就能看出原因。5 GiB 時，多數被拒寫的資料即使存下來也等不到下次使用。40 GiB 時，原本能留住的資料卻被固定門檻擋掉了（Section 5.5、Figures 3–4、Appendix D）。

硬體還會再加一層限制。Table 1 / Section 5.7 報告 RTX 3090 和 H20 的 peak FLOP per host-link byte 約為 2.2K 與 2.3K，offload 在 tier 足夠時總耗時比值約 0.91 與 0.60（比值低於 1 表示更快）；H800 約 15.5K，實測各組總耗時比值 1.08–1.87，也就是變慢。意義不是「H800 不適合 KV cache」，而是該 restore path 的 host link 相對 GPU compute 不夠划算。實際有效 prefill 速度、GPU memory pressure、PCIe/NVLink 路徑、batching 和重疊能力都會改變這個判斷。不能以 peak specs 單獨預測部署結果。

論文還報告 RTX 3090 在更高 GPU memory share 時，GPU-side prefix hit rate 從 44.6% 升至 98.1%、wall clock 從 407 分鐘降到 73 分鐘（Section 5.2）。這再次提醒：提升 GPU cache residency 也能影響結果；主記憶體快取並非唯一因素。外部效度受單一主要 coding-agent trace、模型／runtime 版本、硬體與 replay control 限制；報告的重跑是論文實驗內的 independent repeats，不能稱為獨立團隊 replication。

## 證據地圖：作者證明了容量條件，不是 Agent 品質

| 層次 | 可以怎麼說 | 不應推成 |
| --- | --- | --- |
| **論文直接量到** | 在指定 OpenHands/SWE-bench Verified trace、模型、serving stack 和硬體下，cache policy 改變需重算的輸入量、traffic、preemption 與 replay 總耗時；working-set 預測定位部分容量轉折。 | 任意 Agent、prompt、模型或雲端部署都會得到同一加速幅度。 |
| **作者的系統主張** | Concurrent agent interleavings 會擴大重用工作集；容量估算加上 pressure-conditioned admission 能避免小 tier 的 thrashing，同時不在足夠容量時固定丟棄可重用狀態。 | admission 對所有 cache backend 或非 LRU 結構都具同一保證。 |
| **證據暗示** | concurrency、prefix 重寫、GPU/host-link 比與 tier capacity 應一起納入部署前 sizing；單 request KV size 不足以預測收益。 | stack-distance estimate 已解決所有動態 workload 或不需線上驗證。 |
| **本文的工程解讀** | 以容量掃描先找 transition，再比對實際 traffic/hit 與 latency，可能比直接購買更多 RAM 更能辨識瓶頸。 | 這是論文正式提出的普遍部署標準，或已有跨平台驗證。 |

重播保留了各次呼叫的先後關係。每個任務還是得等模型回應和工具執行完，才能送出下一個請求。因此，雖然 4,427 個提示和輸出都固定，快取策略還是會改變各任務排隊和交錯執行的時間。這也解釋了為什麼只知道 token 總量和平均吞吐量，還不足以預測整批任務何時完成。

兩個百分比衡量的東西也不同。在 H20 上同時重播 16 個任務，需要重算的輸入從 76.74M 降至 5.28M 個 token，減少 93.1%。同一批任務的總耗時從 208.91 降至 128.05 分鐘，縮短 38.7%。由於答案早已固定，這兩個數字都沒有衡量 Agent 的解題成功率。

## Artifact 與可重現性：有工具程式，不代表完整原始 trace 已公開

截至 2026-09-30，作者的 [efficientagent_release repository](https://github.com/KunmingSHAO/efficientagent_release) 可公開瀏覽，標示 Apache-2.0，包含 vLLM/LMCache admission connector、dependency-preserving replay framework、stack-distance/capacity analyses、examples 與 tests。README 描述如何輸入 agent traces，也有 synthetic trace 路徑；但目前不能確認論文原始 SWE-bench trajectories 已隨 repo 提供。因此讀者可檢視實作、跑 CPU-only tests 或在合成／自行收集 traces 上分析；這不等於可原樣重算論文數字。README 另外說明：telemetry report 新鮮時會把「估計超容量」與「tier 滿載且驅逐」合併；未設定 telemetry file 或無 fresh report 時則採 estimate-only fallback，預設最大報告年齡為 5 秒。

論文 full serving 設定要求 Linux NVIDIA GPU，文中環境使用 vLLM 0.13.0、LMCache 0.3.12，主要 H20 配置為 8 GPUs/TP8 與 Qwen3-Coder-30B-A3B-Instruct；模型權重、GPU 配額、OpenHands/SWE-bench 資料與長軌跡會影響重現成本。repo 指出 Python 3.10+ 與依賴環境。CPU 分析與合成 trace 能驗證容量模型的程式路徑，不能替代 GPU 執行／端到端 replay。本文沒有獨立重跑作者的 headline experiment；結果均為作者報告，並以論文與 repo 可見資訊限定 reproduction scope。arXiv v1 頁面列的是 non-exclusive distribution license，沒有明確的原論文圖再利用許可；正文因此不重製原論文圖，而使用三張有來源連結、清楚標示為 Bloss0m 原創的說明圖，不能將它們當成論文圖或結果圖。

## Bloss0m 工程判斷：該加記憶體，還是改寫入策略？

我會先拿一段實際紀錄，從小到大逐步調高快取容量，比較不搬移、照常搬移、依容量決定是否寫入這三種做法。逐筆記下同時執行的任務數、提示和相同前綴的長度、GPU 與主記憶體的命中次數、淘汰次數、讀寫量、排隊與搶占情況、總耗時。接著看重算量和總耗時在哪個容量開始明顯下降，並回頭查那些沒有寫入的區塊，看看存下來是否真的來得及再用。這是我的測試建議，作者沒有在多種部署環境驗證過這套採購方法。

不應直接套用的情況包括：工作負載幾乎沒有穩定 prefix；早期對話常被摘要或改寫，導致 exact-prefix reuse 很低；Agent 次數／prompt 長度變化速度快到近期窗口失真；host access 是遠端網路儲存而非論文測試的 CPU tier；runtime cache eviction 並非 LRU；或 GPU prefill 非常快、host link 很慢，讓 OBR 接近或低於零。這些情況下，先優化 context identity、GPU residency 或 serving schedule，可能比擴充 CPU RAM 更合理。需要以自己的 trace 與硬體量測，不能從 H20 的 39% 直接推估成本回收。

部署試驗也應保留安全閥：以 shadow/replay 模式估計 admission decisions；記錄策略造成的拒寫比例、後續 miss 與延遲；在 active pool、context length、模型及 GPU SKU 改變時重新估算；若工作集快速漂移或讀寫比例惡化，回退到普通 admission。論文在單一工作負載上展示的 parameter sensitivity 並未等於生產環境的穩定性保證。預估工作集能幫助規劃容量，卻無法保證每個區塊都會命中。

## 三個重點

1. **技術想法**：Agent KV offloading 的核心不是「存不存得下單個請求」，而是共享伺服器中並行 Agent 的重用工作集能不能跨過兩輪之間的其他工作。
2. **空間大小會改變答案**。在 SWE-bench Verified 重播中，5 GiB 時少寫大筆資料有幫助，40 GiB 時同樣的限制卻讓重算量增至 4.3 倍。
3. **邊界**：93.1% prefill 與 38.7% 總耗時是指定 H20 serving replay 數字；它不代表 Agent 成功率提高，也不保證其他硬體、runtime 或任務重現。

## 延伸閱讀

- [Trajectory-Aware Benchmark Subset Selection for Cost-Efficient Software Engineering Agent Regression Testing](/paper-reading/67-trajectory-aware-benchmark-subset-selection/)：如何讓 agent regression evaluation 更省成本；和本文的 inference serving 成本是不同層次。
- [Completed Pairs Hide Capped Failures](/paper-reading/79-completed-pairs-capped-failures/)：評估 runner 的停止規則如何影響可觀察結果，補充閱讀本文 fixed replay 的證據邊界。

## Primary sources

- Shao et al., [EfficientAgent: What Makes KV Cache Offloading Work for Concurrent Agents? (arXiv v1)](https://arxiv.org/html/2609.33762v1), submitted 2026-09-27. 文中以可定位的圖、表、章節與附錄標註證據；正文未重製原論文圖。
- [EfficientAgent release repository](https://github.com/KunmingSHAO/efficientagent_release)（Apache-2.0; code and selected analysis tools, original paper traces not confirmed bundled）。
