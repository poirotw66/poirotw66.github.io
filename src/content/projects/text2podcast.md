---
title: "Text2Podcast：文字轉雙講者 Podcast"
description: "把文章或筆記改寫成雙人對話，選好節目長度和兩位講者的聲音，再用 Google Cloud TTS 合成音訊。製作時可隨時查看進度。"
pubDate: 2025-02-20
updatedDate: 2026-12-12
tldr:
  - "把文章或筆記改寫成雙人對話，選好節目長度和兩位講者的聲音，再用 Google Cloud TTS 合成音訊。製作時可隨時查看進度"
  - "OpenAI · Google TTS · 雙講者 · FastAPI · React"
  - "文字 → 雙講者 Podcast 音訊一鍵產出"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: main
subtitle: "OpenAI · Google TTS · 雙講者 · FastAPI · React"
repoUrl: "https://github.com/poirotw66/Text2Podcast"
metrics:
  - "OpenAI API"
  - "Google Cloud TTS"
  - "FastAPI · React"
impact: "文字 → 雙講者 Podcast 音訊一鍵產出"
image: "/projects/text2podcast/01-update.webp"

---


## 概述

把文章、講稿或筆記貼進 **Text2Podcast**，AI 會先寫出一份雙人對話稿。你可以修改台詞、試聽兩位講者的聲音，確認後再用 Google Cloud TTS（Gemini 2.5 Flash）合成整集節目。完成後可下載 MP3 和 PDF 逐字稿。

## 功能重點

- **撰寫對話稿** — 以 AI 將輸入文字轉為雙講者對話稿，支援 SHORT（約 7 分鐘）、MEDIUM（約 15 分鐘）、LONG（約 30 分鐘）三種長度模式。
- **檢視與編輯** — 可檢視、編輯 AI 生成的轉錄稿，或重新生成一版，確認後進入優化與語音設定。
- **雙講者 TTS** — 使用 Google Cloud TTS 合成自然語音，可為 Speaker 1、Speaker 2 分別選擇音色並試聽，預設為 Kore、Charon。
- **即時進度與下載** — 透過 SSE 即時顯示合成進度；完成後可試聽、下載合併 MP3 及轉錄稿 PDF。

## 系統介面與流程

以下用截圖示範從貼上文字到下載音檔的四個步驟。

### 步驟 1：上傳內容

輸入或貼上欲轉成 Podcast 的文字，選擇長度模式（SHORT / MEDIUM / LONG），點擊「開始生成」後由後端產生初始轉錄稿並跳轉至步驟 2。

![上傳內容](/projects/text2podcast/01-update.webp)

### 步驟 2：檢視與編輯轉錄稿

檢視 AI 生成的雙講者對話稿，可直接編輯文字或點擊「重新生成」再產生一版；確認後進入步驟 3 進行優化。

![編輯轉錄稿](/projects/text2podcast/02-edit.webp)

### 步驟 3：確認腳本與語音

檢視優化後的逐句腳本（Speaker 1 / Speaker 2），可單句編輯、刪除或插入新句；確認語音設定後點擊「開始生成音訊」進入步驟 4。

![確認腳本與語音](/projects/text2podcast/03-confirm.webp)

### 步驟 4：生成與下載

透過 SSE 即時顯示合成進度；完成後可試聽、下載合併後的 MP3 及轉錄稿（PDF），或「建立新 Podcast」回到步驟 1。

![生成與下載](/projects/text2podcast/04-result.webp)

### 設定頁：語音選擇

為 Speaker 1、Speaker 2 選擇 TTS 語音，可試聽（Preview）、重置為預設、返回首頁。

![語音設定](/projects/text2podcast/05-setting.webp)

## 技術棧

- **後端** — FastAPI、OpenAI API（轉錄生成）、Google Cloud TTS（Gemini 2.5 Flash）、Pydub（音訊處理）、SSE-Starlette（即時進度）。
- **前端** — React 18、TypeScript、Vite、React Router、Axios。

## 應用情境

適用於將長文、講稿、筆記或腳本快速轉為可收聽 Podcast 的情境：知識型節目、有聲書預覽、內部培訓或內容再利用，無需自行錄音即可產出雙人對話式音訊。

## 改了一個數字，要重錄幾句？

用一段虛構的試辦報告測雙講者對話。報告寫著「邀請 120 人，30 人填答，24 人願意再用」。主持人問「所以有八成的人會回來？」來賓接「八成是填答者的意願，實際回訪還沒追蹤」。只播放聲音，請另一個人說出分母。如果聽成所有受邀者，我會把主持人的問題改成「填答的三十人裡，有多少人願意再用？」再錄。

回到最初那版對話，假設報告把 24 人更正成 21 人。這時如果只改來賓的回答，主持人還在問「八成」，實際上 21 人占 30 人的七成。兩句都得重錄，錄完還要比對聲音和停頓，聽聽下一段接得順不順。假設兩段各 12 秒和 18 秒，重做一次就多合成 30 秒音訊。這是工作量估算，實際費用仍要依使用的語音計價單位計算。

若規劃分段重試，我會為每段保存腳本版本、聲線和輸出長度。先限定一次局部重試，仍讀錯就回到文字檢查數字寫法。這是我打算在下一輪測試的做法。相同素材放到 [PPT2Preview](/projects/ppt2preview/) 還會多出畫面同步問題。

## 延伸閱讀

- [PPT2Preview：AI 語音簡報轉影片](/projects/ppt2preview/)：內容需要投影片畫面時，可比較腳本、語音與畫面同步的流程。
- [即時語音 AI](/projects/realtime-voice-ai-project/)：需要雙向對話而非預錄節目時，接著看即時串流與工具整合。
