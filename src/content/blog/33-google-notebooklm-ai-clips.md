---
title: "NotebookLM 短影音摘要：一分鐘講完報告，哪些細節不能省？"
description: "NotebookLM 的短影音摘要把來源資料轉成約一分鐘的直式影片；本文整理已知功能、可用情境，以及不能從產品介面反推的內部架構。"
pubDate: 2026-07-01
updatedDate: 2026-12-12
revisionSummary: "補上實作案例「把同一段材料剪兩次」。"
tldr:
  - "NotebookLM 的短影音摘要適合快速預覽來源，但不能取代回到原文核對證據。"
  - "Google 未公開完整生成管線；向量分塊、特定 TTS 或動畫流程不應寫成已證實架構。"
audience:
  - "評估 NotebookLM 影片摘要的研究者、學生與內容團隊"
  - "需要區分產品能力、媒體報導與架構推測的讀者"
category: "Industry Pulse"
tags: ["Google", "AI", "Productivity"]
kind: "article"
showToc: true
image: "/blog/33-google-notebooklm-ai-clips/title_image.webp"
---
NotebookLM 除了把投影片配上旁白，還能怎麼呈現資料？2026 年 7 月，The Verge 報導 Google 測試約 60 秒、直式呈現的 Short Video Overviews，可依筆記本中的來源製作旁白與動畫摘要。你可以先看短片，選出值得細讀的章節，再回到原文核對證據。

本文只整理公開可觀察的功能。Google 並未在相關公告中公開完整的檢索、腳本、語音與渲染管線，因此不把合理猜測寫成產品事實。

> **花花的一句話**
>
> 聽到「八成的人願意再用」，先翻回原文看看，是哪一群人的八成？🐾

## 哪些功能有公開資料可查？

[The Verge 的功能報導](https://www.theverge.com/tech/959778/google-notebooklm-ai-clips)描述了約一分鐘的直式短片、旁白、動畫與提示詞引導。另一方面，[Google 對 Cinematic Video Overviews 的官方公告](https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/)證實 NotebookLM 會結合 Gemini 3、Nano Banana Pro 與 Veo 3 產生影片，並由 Gemini 決定敘事與視覺形式；但該公告談的是 Cinematic 格式，不能直接拿來證明 Shorts 的每個實作細節。

使用時有三件事值得留意。

- 影片內容以筆記本內的來源為基礎，使用者可引導聚焦主題與呈現方式。
- 短片看得快，但重要細節和適用條件也容易被省略。
- 支援的影片格式、訂閱方案、語言和功能位置可能調整，使用前應以 NotebookLM 當下介面與說明為準。

不能從公開資訊直接確認的項目包括固定的向量分塊策略、特定 TTS 模型、動畫渲染器，以及每一步的模型分工。這些都不應畫成「官方架構圖」。

## 怎麼把提示詞寫成可檢查的輸出

與其要求「做一支很有感染力的影片」，更可靠的方式是明確限制內容：

1. 指定只使用哪些來源或章節。
2. 說明目標觀眾與影片用途，例如會議預讀或考前複習。
3. 要求保留數字、日期與不確定性，不補寫來源沒有的結論。
4. 要求在結尾列出需要回原文確認的限制。

例如：

> 請用 60 秒內的直式影片摘要第三章。保留所有數字的單位與比較基準；若來源沒有因果證據，請使用「相關」而不是「導致」。最後列出兩個需要回原文查證的限制。

這種寫法不保證輸出正確，但能讓錯誤更容易被發現。

## 適合與不適合的任務

| 任務 | 適合度 | 原因 |
| --- | --- | --- |
| 長報告預覽 | 高 | 先找出值得細讀的章節 |
| 會前了解背景 | 中 | 讓與會者先了解重點，做決定時仍要引用原始文件 |
| 對外社群素材 | 中 | 需要人工檢查版權、事實與品牌語氣 |
| 法遵、醫療或財務結論 | 低 | 壓縮與生成都可能遺失限定條件，不宜單獨採用 |

> **花花的工程提醒**
>
> 評估生成摘要時，至少抽查三類資訊：數字是否保留單位、因果是否被誇大、限制是否在壓縮時消失。

## 團隊要保留哪些紀錄？

一分鐘能看完報告重點，不代表看完就記得比較牢。若團隊打算把影片交給其他人使用，最好連同原始文件、提示詞和人工審閱紀錄一起保存。

想理解更一般化的閱讀方法，可接著看[三遍讀論文法](/blog/08-efficient-paper-reading-three-pass/)；若關心 Google 生成媒體模型本身，則可延伸閱讀[Nano Banana 2 Lite 與 Gemini Omni Flash](/blog/32-gemini-omni-flash-nano-banana-2-lite/)。

## 把同一段材料剪兩次

假設原文只有這一句：「五月在台北試辦，受邀 120 人，完成問卷的 30 人中有 24 人表示願意再用，未追蹤實際回訪。」我會先請工具替主管做一句開場，再要求它保留時間、地點、分母與未量測項目。下面是我手寫的兩種可能旁白，方便在生成前就訂出驗收規則。

| 旁白 | 審稿決定 |
| --- | --- |
| 八成使用者回來了 | 退回。把意願說成實際行為，還把填答者當成所有使用者 |
| 五月台北試辦，30 位填答者有 24 位願再用 | 可作開場，畫面仍要補「邀請 120 人，未追蹤回訪」 |

24 除以 30 和 24 除以 120 都算得出來。後者只告訴我們受邀者中有多少人明確表態，沒回覆的 90 人怎麼想，資料沒有說。如果短片要回答「有多少人真的回來」，我的決定會是刪掉百分比，直接交代尚未追蹤。

最後把聲音關掉重看一次。若字幕寫「願意」，圖卡卻標「回訪率」，觀眾截圖轉傳時仍會帶走錯誤結論。審稿紀錄要指到那張圖卡的時間點，讓下一輪只修改出錯的畫面。

## 來源

- [The Verge：NotebookLM AI clips](https://www.theverge.com/tech/959778/google-notebooklm-ai-clips)
- [Google：Cinematic Video Overviews](https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/)
