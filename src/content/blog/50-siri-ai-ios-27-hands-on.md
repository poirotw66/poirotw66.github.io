---
title: "iOS 27 的 Siri AI 能看懂畫面嗎？從實測看 App Intents 的用途與限制"
description: "對照 The Verge 的實測與 Apple 官方文件，看看 Siri AI 怎麼查演出順序、建立行程，以及第三方 App 要如何整合。"
pubDate: 2026-07-14
updatedDate: 2026-08-29
tldr:
  - "實測中，Siri 能從郵件找出六場簡報，卻也會因為換了一個動詞就聽不懂指令。第三方 App 能支援哪些操作，還要看各家如何整合。"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Industry Pulse"
tags: ["AI","AI Agent","多模態"]
kind: "article"
showToc: true
image: "/blog/50-siri-ai-ios-27-hands-on/title_image.webp"
---
在 The Verge 記者 David Imel 為期一個月的測試裡，Siri AI 能從郵件找出六場簡報，卻不一定看得懂眼前的售票頁面。兩者差在哪裡？

Apple 在 2026 年 6 月宣布，**iOS 27 的 Siri AI 先開放 Apple Developer Program 成員測試**，之後才會向使用支援裝置、語言設為英文的使用者推出測試版，再逐步增加語言。以下案例反映 Imel 在特定裝置和版本上的體驗。

> **花花的一句話**
>
> 你說「這張票」的時候，Siri 得先知道你正在看哪個頁面、指的是哪一場演出。

## Imel 測到哪些變化？

Imel 把 iOS 27 比作當年的 Snow Leopard（OS X 10.6）。他覺得最明顯的變化在系統效能和穩定性。App 開啟得更快、照片搜尋更準、AirDrop 傳輸也更穩。訊息 App 支援行內回覆與 RCS 訊息的端對端加密，Liquid Glass 介面的邊框和文字也更容易看清楚。

真正改變他使用習慣的是 Siri。以前遇到問題，他會先開瀏覽器搜尋。現在他常直接下拉螢幕，打字問 Siri。

### 我喜歡的樂團第幾個上場？

一場免費音樂會長達四小時，網頁列出了樂團，卻沒寫演出順序。Imel 看著網頁問 Siri，這些樂團會按什麼順序上場？據他描述，Siri 參考畫面內容並上網搜尋，幾秒後就找到了正確答案，省下了切換分頁和翻找樂團 Instagram 貼文的時間。

### 幫我把 WWDC 簡報加入行事曆

在全球開發者大會（WWDC）期間，Imel 請 Siri 把簡報行程加入行事曆。Siri 從他的電子郵件找出相關資訊，在 Apple 行事曆建立了六個活動，時間全部正確。

## 哪些要求會讓 Siri 卡住？

1. **沒聽懂你指的是哪一頁**。Imel 看著售票頁面說「提醒我票開賣時去買」，Siri 只是把整句話存成提醒標題。直到他明確提到「這個網頁」，Siri 才去讀取畫面內容。
2. **換個動詞就沒反應**。要求導航到某個地址時，用英文的「route」有時沒反應，改成「direct」卻成功了。
3. **無法讀取其他 App 的資料**。Imel 的成功案例多半涉及 Apple 自家的郵件、Keynote、行事曆和備忘錄。如果朋友在 Telegram 傳來聚會時間，而 Siri 沒有讀取權限，就無法照搬前面的行事曆範例。

## 開發者能用 App Intents 做什麼？

Apple 建議第三方 App 透過 App Intents 框架告訴系統有哪些資料可以查、哪些動作可以執行。需要實作哪些介面，取決於 App 的功能。

```mermaid
graph TD
    subgraph Data [App 資料層]
        A[App 資料: 播放清單/食譜/聯絡人] -->|封裝為| B(Entities 實體)
    end

    subgraph Actions [App 操作層]
        C[App 功能: 播放/儲存/刪除] -->|封裝為| D(Intents 意圖)
    end

    subgraph Apple [Apple Intelligence]
        E[Siri 語意分析] <-->|理解上下文| B
        E <-->|執行操作| D
    end

    style Apple fill:#1e1e24,stroke:#a855f7,stroke-width:2px
```

*   **App Entities**：描述 App 內可被系統理解與查找的資料類型，例如照片、食譜或播放清單。
*   **App Intents**：描述 App 可執行的動作，例如播放、儲存或刪除。
* **Spotlight 索引與動作紀錄（donations）**。讓系統能搜尋資料，並提供使用者操作過的內容與動作，幫助 Siri 判斷指令的意思。
* **資料結構與可傳輸型別**。用系統認得的格式描述資料與動作，並在不同 App 之間傳遞內容。
* **畫面內容**。把畫面上的檢視元件或使用者活動連到對應的 App Entity，讓 Siri 知道「這張照片」是哪一張。

> **花花的工程提醒**
>
> 測試版的 API 還可能變動。發布前請確認 SDK 支援情況，並在實機重測索引更新、拒絕授權、指令含糊、跨 App 傳遞和高風險操作的確認流程。

## 哪些問題還沒有答案？

Apple 提供了整合介面，Gmail、Telegram 等 App 會採用多少，仍得看各家實作。各地區支援的裝置、語言及推出時程，也要查當地的 Apple 公告。

至於 Siri 能不能穩定完成任務，可以拿同一個要求換幾種說法，分別記錄成功率、需要追問幾次，以及執行錯誤動作的次數。拿行事曆來說，除了核對六個活動的時間，還可以測試拒絕郵件存取後，Siri 能否說明它缺了哪些資訊。

## 延伸閱讀與來源

- 用 [AI Agent 完整指南](/blog/64-ai-agent-guide/) 對照 Siri 的規劃、工具、記憶與評測邊界。
- 再讀 [DoorDash Ask Assistant 架構](/blog/51-doordash-ask-assistant-architecture/)，比較作業系統助理與交易型 Agent 如何處理確定性動作。
- Apple 官方：[Siri AI 產品與可用性公告](https://www.apple.com/newsroom/2026/06/apple-introduces-siri-ai-a-profoundly-more-capable-and-personal-assistant/)、[Apple Intelligence and Siri AI 開發文件](https://developer.apple.com/documentation/appintents/apple-intelligence-and-siri-ai)
- 媒體實測：[The Verge — Siri AI is already changing how I use my iPhone](https://www.theverge.com/tech/964714/siri-ai-public-beta-preview-ios-27-hands-on)
