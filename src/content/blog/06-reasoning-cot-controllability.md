---
title: "推理模型能控制自己的思維鏈嗎？OpenAI 的測試對 AI 安全有何意義"
description: "OpenAI 用 13,000 多個任務測試推理模型能否遵守思維鏈的格式要求。最高分只有 15.4%，為什麼還不能因此斷定監控可靠？"

pubDate: 2026-03-17
updatedDate: 2026-11-16
tldr:
  - "13 個受測模型的思維鏈可控性分數介於 0.1% 和 15.4% 之間。"
  - "模型很難按指令改寫推理文字。至於監控系統能否發現異常行為，還要另外測試。"

audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "AI Engineering"
tags: ["OpenAI","AI 安全","Evaluation"]

image: "/blog/06-reasoning-cot-controllability/title_image.webp"
showToc: true
---
假設你請模型解一道題，還要求它在推理時避開某個詞。它能答對，卻可能在提醒自己「不能用這個詞」時，先把那個詞寫了出來。

OpenAI 在 2026 年 3 月發表的研究，測的就是模型能不能遵守這類要求。假如模型很難按指令改寫推理文字，研究者就有理由繼續探索如何從這些文字找到異常行為的線索。

> 參考原文：[Reasoning models struggle to control their chains of thought, and that's good](https://openai.com/zh-Hant/index/reasoning-models-chain-of-thought-controllability/)（Korbak, Carroll, Baker & Kivlichan, 2026）\[英文\]

> **花花的一句話**
>
> 喵～要我一直提醒自己「別說罐罐」，我剛剛是不是就說了？
>
> **花花的工程提醒**
>
> 評估時要分開看兩件事：模型能不能改寫推理文字？監控系統能不能從文字裡找出問題？

## 什麼是「思路鏈可控性」？

推理模型（例如 OpenAI 的 o 系列、GPT-5.x Thinking）在作答前會產生一連串中間推理步驟，稱為**思維鏈（Chain of Thought，CoT）**。能檢視這段紀錄的研究者，可以從中尋找模型偏離使用者目標的線索。

**思維鏈可控性（CoT controllability）** 指的是，模型有多大把握按照指定方式改變這段文字。例如，推理時避開 XOR 這個詞、只用小寫字母，或在每句話結尾加上指定的詞。

這些格式要求很容易檢查。至於模型有意隱瞞某個目標時，能不能避開監控，就難以直接測量。研究團隊因此用前者間接評估後者。

## 研究設計：CoT-Control 評測集

為了系統性地衡量這個能力，研究團隊建立了一套名為 **CoT-Control** 的開源評測套件，特色如下：

- **規模**：超過 **13,000 個任務**，涵蓋 GPQA、MMLU-Pro、HLE、BFCL 與 SWE-Bench Verified 等主流基準。
- **設計邏輯**：每個任務 = 一道標準題目 + 一條針對 CoT 的格式指令（例如：禁止使用特定關鍵字、所有字母轉小寫、每句末尾附加特定詞）。
- **衡量方式**：計算「模型成功遵守 CoT 指令」的比例，作為可控性分數。

這個設計的聰明之處在於：CoT 指令刻意設計成**與題目本身答案無關**，純粹測試模型在推理過程中對格式指令的遵從能力。

研究共測試了 **13 個推理模型**，涵蓋 OpenAI 自家模型與多個開源模型。

## 主要發現：可控性普遍極低

結果非常清楚：

> **所有前沿推理模型的 CoT 可控性分數，都介於 0.1% 到最高 15.4% 之間。**

![推理模型控制思路鏈的能力，遠低於控制輸出的能力](/blog/06-reasoning-cot-controllability/Reasoning%20models%20struggle%20to%20control%20their%20CoT%20compared%20to%20controlling%20their%20output.svg)

這是整套測試的分數，無法直接推算模型在某一種指令上會失敗幾次。

原文舉了 GPT-5.2 Thinking 的例子。模型在推理文字裡指出自己用了禁詞，接著又把禁詞寫了 4 次。這段紀錄顯示，模型即使能指出自己違規，接下來也未必能遵守同一條規則。

## 模型大小、訓練和測試條件有什麼影響？

### 規模越大，可控性略高——但效果遞減

在開放權重模型系列中，較大的模型確實表現出略高的 CoT 可控性，但這個提升在模型規模繼續增大時會趨於平緩，**不呈現線性增長**。

![在開放權重模型中，思路鏈可控性會隨參數量增加而提升](/blog/06-reasoning-cot-controllability/在開放權重模型中，思路鏈可控性會隨參數量增加而提升.svg)

### 思考越久、訓練越多，可控性反而越低

這是最反直覺的發現之一：

- 讓模型「思考更長時間（更多 test-time compute）」，可控性反而顯著**下降**。

![隨著推理長度增加，思路鏈可控性會下降](/blog/06-reasoning-cot-controllability/隨著推理長度增加，思路鏈可控性會下降.svg)

- 對 OLMo-3-7B-RL-Zero-Math 的觀察顯示，隨著強化學習訓練的推進，可控性分數下降了超過 **十倍**。

![隨著 RLVR 訓練量增加，思路鏈可控性會下降](/blog/06-reasoning-cot-controllability/隨著%20RLVR（可驗證獎勵強化學習）訓練量增加，思路鏈可控性會下降.svg)

在這些實驗裡，增加推理時的運算量或延長訓練，都沒有讓模型更擅長遵守格式要求。原因仍不清楚。

### 告知模型正在接受監控，分數略有上升

研究還測試了兩種「對抗性」設定：

- **監控意識**：告知模型「你的思路鏈正在被監控」。
- **評估意識**：告知模型「你正在接受 CoT 可控性的評估」。

兩者確實讓可控性略有提升，但幅度不大，且透過自動化提示最佳化找到的高可控性提示，**在未見過的指令類型上泛化效果很差**。

![情境意識對思路鏈可控性的影響雖然不大，但不容忽視](/blog/06-reasoning-cot-controllability/情境意識對思路鏈可控性的影響雖然不大，但不容忽視.svg)

## 這對監控有什麼意義？

如果模型很難刻意改變推理文字，研究人員就有機會從中發現模型原本想避開的字眼。但看得見這些字眼，跟能不能準確判斷模型下一步會做什麼，仍有一段距離。

OpenAI 的安全策略採取的是「**縱深防禦（defense-in-depth）**」架構：
- 安全訓練（safety training）
- 行為測試（behavioral testing）
- Agent 程式碼審查（agentic code review）
- **思路鏈監控（CoT monitoring）** ← 這份研究聚焦的層面

## 可控性分數能當成預警嗎？

解讀分數時，有三個限制值得留意。

- **CoT-Control 是代理指標**：理想的評測應該直接測試「有錯誤目標的模型能否隱藏意圖」，但目前只能用「能否遵守格式指令」作為近似。
- **我們尚未理解為什麼可控性低**：也不知道這個性質會不會隨著模型能力的提升而消失。
- **低可控性不等於高可監控性**：即使模型無法刻意改變 CoT，其他機制（例如訓練時的直接優化壓力）仍可能降低 CoT 的可監控性。

基於這些考量，OpenAI 宣布：

> **從 GPT-5.4 Thinking 開始，將在系統卡（System Card）中同時回報 CoT 可控性與 CoT 可監控性的評估結果，**
> 並持續承諾不對前沿推理模型的思路鏈施加直接優化壓力。

如果未來的模型突然更擅長遵守思維鏈格式，這項測試就能發揮預警作用。下一步要查的是，模型究竟只學會了控制格式，還是也變得更能隱藏與任務相關的資訊。單看分數，回答不了這個問題。

原文連結：
**Korbak, T., Carroll, M., Baker, B. & Kivlichan, I. (2026). Reasoning models struggle to control their chains of thought, and that's good.**
網址：<https://openai.com/zh-Hant/index/reasoning-models-chain-of-thought-controllability/>

## 接著讀什麼

- [OpenAI 部署模擬](/blog/25-deployment-simulation/)補上另一種發布前安全評估：它關心部署分布，而不是只看思路鏈訊號。
- 要把模型評估放進企業控制面，可接著讀 [Enterprise Agentic AI 治理](/blog/39-enterprise-agentic-ai-governance/)與 [企業 AI Agent 安全](/blog/43-enterprise-ai-agent-security/)。
