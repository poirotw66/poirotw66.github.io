---
title: "在 Slack 裡用 Claude Tag 交辦工作：團隊權限和費用怎麼管？"
description: "以客服工單為例，看看團隊如何透過 Claude Tag 共用討論紀錄、追蹤進度，並按頻道設定工具權限和預算。"
pubDate: 2026-06-29
updatedDate: 2026-08-29
tldr:
  - "在 Slack 頻道標註 @Claude，其他同事就能在同一串討論接手。導入前先確認哪些工具可以用、費用算在哪裡，以及任務卡住時由誰處理。"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Industry Pulse"
tags: ["Anthropic","Claude","AI Agent","Multi-Agent"]
cluster: "ai-agent"
clusterRole: "signal"
clusterOrder: 7
kind: "article"
showToc: true
image: "/blog/30-introducing-claude-tag/title_image.webp"
---
客服在 Slack 回報一張工單，工程師想知道這是不是上週出現過的錯誤。用 Claude Tag，客服可以直接在討論串裡標註 `@Claude`，請它比對有權讀取的紀錄。工程師進來後，可以接著問「哪次更新後開始出現這個錯誤？」省去重新交代背景的時間。

Anthropic 在 2026 年 6 月推出 **Claude Tag**，取代舊版的 Claude in Slack。本文整理當時公布的功能、適用方案和計費方式。

> **花花的一句話**
>
> 同事來接班，打開討論串就能看到 Claude 查過什麼、哪裡還沒解決，喵！🐾
>
> **花花的工程提醒**
>
> 先在私人頻道試跑一張工單，確認 Claude 只能讀取工作需要的資料，再看這次調查實際用了多少 token。

## 團隊怎麼一起用 Claude Tag？

1. **接續同一段討論。** 頻道成員可以查看 Claude 正在處理的任務，接著同事的問題繼續追問。
2. **沿用專案背景。** Claude 可以參考先前討論過的決定。管理員若另外授權，還能查閱相關頻道和其他資料來源。
3. **主動追蹤。** 開啟 Ambient behavior 後，Claude 可以彙整不同頻道的進度，提醒團隊哪些討論已經停了一段時間、問題卻還沒解決。
4. **在背景工作。** 有些任務需要幾小時甚至幾天。Claude 可以安排後續步驟，完成或遇到阻礙時回到 Slack 討論串報告。

Anthropic 表示，當時產品團隊約 65% 的程式碼由內部版 Claude Tag 產生。這是該團隊的使用情況，無法直接推算其他團隊能節省多少工時。除了寫程式，Anthropic 也提到處理客服工單、追蹤產品數據和調查錯誤原因等用途。

## 哪些方案能用？管理員怎麼設定？

依發布時的說明，Claude Tag 開放給 **Claude Team 和 Claude Enterprise** 客戶，Free、Pro 和 Max 個人方案尚未支援。

管理員可以在 Claude Console（`claude.ai/admin-settings/claude-tag`）完成設定。

1. 將 Claude Tag 連到公司的 Slack 工作區。
2. 依頻道分別授權內部 API、資料庫和其他服務。例如工程頻道需要讀取程式碼庫，業務頻道可以不開這項權限。
3. 設定組織每月支出上限，必要時再為個別頻道設定用量限制。
4. 先在私人頻道測試。除了確認能讀到所需資料，也要檢查沒有授權的資料是否確實無法取得。

設定完成後，在允許使用的頻道標註 `@Claude` 並寫下任務即可。若改用私訊，預設會套用個人的工具設定。

## 費用算在哪裡？

依當時的方案，Team 和 Enterprise 客戶啟用 Claude Tag 不另收訂閱費或席次費。執行任務仍按 API token 用量計費。讀取長篇討論、反覆呼叫工具或主動追蹤進度，都可能比單次問答消耗更多 token。

| 使用方式 | 計費方式 |
|---|---|
| 公開或共用頻道 | 費用計入組織帳單 |
| 私訊或個人 Assistant Panel | 通常適用個人帳號配額或另訂的 API 計費規則 |

推出初期，Anthropic 曾為符合資格的 Team 和 Enterprise 組織提供試用額度（Launch Credit）。評估長期成本時，記得另外算一次扣除優惠後需要支付的金額。

## 值得導入嗎？

如果團隊本來就在 Slack 交接工單，可以挑幾件過去處理過的案例試跑。看看同事能不能從討論串查到 Claude 的進度、遇到錯誤能不能接手，以及每件工單花了多少錢。這些結果比單看產生了多少程式碼更能幫助團隊決定是否擴大使用。

多人共用一個 Claude 和多個 Agent 彼此分工是兩種不同的設計。若想了解兩者的差異，可以從以下文章讀起。

- 先用 [AI Agent 完整指南](/blog/64-ai-agent-guide/)理解工具、狀態與評估責任。
- 企業導入前可對照 [Enterprise Agentic AI 治理](/blog/39-enterprise-agentic-ai-governance/)與 [企業 AI Agent 安全](/blog/43-enterprise-ai-agent-security/)。
- 官方資料：[Claude Tag 文件](https://www.claude.com/docs/claude-tag/overview)與 [產品專頁](https://www.claude.com/product/tag)。功能、價格與支援方案可能變動，實作前應再次確認。
