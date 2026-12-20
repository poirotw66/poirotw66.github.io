---
title: "GPT-Live 語音架構解析：全雙工互動、模型委派與 API 邊界"
description: "釐清 OpenAI GPT-Live 在 ChatGPT Voice 的全雙工與背景委派架構、它和 Realtime API 的產品邊界，以及語音系統上線前應驗證的失敗模式。"
pubDate: 2026-07-09
updatedDate: 2026-08-09
tldr:
  - "GPT-Live 可以一邊聽使用者說話，一邊把搜尋和推理交給另一個模型。網路和工具仍然需要時間回傳結果。"
  - "GPT-Live 是 ChatGPT Voice 的產品名稱；開發者應依官方 API 型號目錄選用 Realtime 模型，不要猜測或硬編碼未記載的 GPT-Live model ID。"
audience:
  - "設計語音 Agent、客服或即時多模態體驗的工程師與產品經理"
  - "需要判斷 ChatGPT Voice 更新是否能直接轉化為 API 能力的技術決策者"
category: "Industry Pulse"
tags: ["OpenAI", "AI Agent", "多模態", "AI"]
kind: "article"
showToc: true
image: "/blog/46-openai-introducing-gpt-live/title_image.webp"
---

假設你請語音助手查週五的車次，話才說完又改口：「等等，我要查週六。」助手得在說話時聽見你插話，還要避免把稍後才查到的週五班次念給你聽。

OpenAI 在 2026 年 7 月 8 日發表 GPT-Live，用它驅動新版 ChatGPT Voice。這套設計讓語音模型一邊聽、一邊說，並能把搜尋或較費時的推理交給另一個模型。這樣就算查詢還在進行，使用者也能繼續說話。

**GPT-Live 是 ChatGPT 的產品名稱。** 串接 API 前，還得查清楚 Realtime 模型的識別碼。

截至 2026 年 8 月 9 日，官方 [GPT-Live 發布頁](https://openai.com/index/introducing-gpt-live/) 描述了 ChatGPT Voice 與 API 音訊的更新。官方 [API model catalog](https://developers.openai.com/api/docs/models) 列出的是 GPT-Realtime 系列，查不到 `gpt-live-1`。

> **花花的判斷**
>
> 使用者改口時，除了停下來聽，還得確認背景查詢有沒有跟著改，喵！🐾

## GPT-Live 實際改變了什麼

早期串接式語音系統先把語音轉成文字，等文字模型回答後，再把答案轉回語音。每次轉換都可能增加延遲或遺失語氣資訊。後來的原生語音模型能在單一模型內處理與產生音訊，但多半仍以「使用者說完，模型才回答」的離散回合運作。

依 OpenAI 的發布說明，GPT-Live 採取兩項改變：

1. **持續互動。** 模型能同時聽與說，並持續判斷要聆聽、停頓、回應、接受打斷或呼叫工具。這是 full-duplex 的核心，不代表網路、工具或模型推理不再有延遲。
2. **委派深度工作。** 當請求需要搜尋、推理或較長時間的 Agent 工作時，GPT-Live 可把任務交給另一個模型，同時維持對話。發布當下，Instant 與 mini 版本使用 GPT-5.5 Instant 作為背景模型，Medium 與 High 使用不同推理強度的 GPT-5.5 Thinking；官方也明說後端模型會持續更新，因此不應把這個組合視為永久合約。

實作時仍得決定何時回報進度、怎麼取消工作，以及結果回來後如何核對使用者最新的要求。

## ChatGPT Voice 與 Realtime API 不可混為一談

GPT-Live 是 OpenAI 管理的 ChatGPT 體驗，對話路由、介面、模型更新與部署節奏由 OpenAI 控制。開發者端的 Realtime API 則要求團隊自行管理工作階段、工具權限、業務狀態與錯誤處理。

官方目前記載的 [GPT-Realtime-2.1](https://developers.openai.com/api/docs/models/gpt-realtime-2.1) 是支援語音對話、工具呼叫和調整推理強度的 API 模型，並改善靜音、噪音、打斷與英數字辨識。它有 128,000-token context window、32,000-token 最大輸出；較高推理強度可能增加延遲與輸出 token。這些是 API 型號頁上的契約，不能由 GPT-Live 的消費者產品展示反推。

2026 年 7 月 31 日，GPT-Live 發布頁補充支援的 ChatGPT Voice 與 API 音訊已加入 SynthID watermarking。不過 API 型號頁仍應是 model ID、價格與端點能力的直接依據。若文件尚未列出預期的 GPT-Live 型號，就應等待正式文件或使用已列出的 Realtime model，而不是猜一個 slug。

## 語音 Agent 的主要失敗模式

除了在安靜環境試講，還要測試以下情況。

- **錯誤切斷與錯誤插話：** 遇到停頓、背景聲或多人交談時，系統可能誤以為對方已經說完。即使使用者打斷了助理，上一輪的語音或背景任務也可能繼續執行。
- **委派結果過期：** 使用者在背景工作執行期間改變需求，舊結果若直接播出，就會和當前對話衝突。
- **工具副作用重複：** 語音重播、斷線重連或重試可能重複下單、改約或寄信。會修改資料的工具需要冪等鍵和明確確認。
- **聽覺流暢掩蓋事實錯誤：** 語氣流暢也可能說錯內容；金額、日期、姓名與英數代碼仍需回讀或在畫面上確認。
- **隱私與告知不足：** 麥克風資料、逐字稿、工具輸入與保留政策要分開盤點；使用者也應清楚知道正在和 AI 互動。

> **花花的工程提醒**
>
> 把「打斷」視為分散式取消問題：停止音訊只是第一步，還要取消或標記背景工作、封鎖過期結果，並避免已觸發的工具副作用重複執行。

## 上線前應如何評測

不要只測回答正確率。語音 Agent 至少需要一組端到端情境，量測首段音訊延遲、完整回應延遲、錯誤端點率、打斷恢復率、背景任務取消率、工具成功率與人工升級率。對客服或交易流程，還要加入噪音、口音、代碼回讀、網路抖動及多次改口。

架構上可把系統拆成互動層、任務層與安全層：互動層管理音訊、工作階段和發言時機；任務層執行搜尋、推理和工具；安全層控管身分、權限、確認和稽核紀錄。若要補齊 Agent 的工具與狀態設計，可接著讀 [AI Agent 完整指南](/blog/64-ai-agent-guide/)、[MCP 2026 發展整理](/blog/34-model-context-protocol-mcp/) 與 [企業 AI Agent 安全架構](/blog/43-enterprise-ai-agent-security/)。

## 來源

- [OpenAI：Introducing GPT-Live](https://openai.com/index/introducing-gpt-live/)（2026-07-08；2026-07-31 更新）
- [OpenAI API：Models](https://developers.openai.com/api/docs/models)（型號與產品邊界）
- [OpenAI API：GPT-Realtime-2.1 model](https://developers.openai.com/api/docs/models/gpt-realtime-2.1)（能力、限制與價格）
