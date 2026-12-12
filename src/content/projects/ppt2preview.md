---
title: "PPT2Preview：AI 語音簡報轉影片"
description: "將投影片與 Markdown 大綱自動轉為帶 AI 語音解說的專業影片，支援 PDF/PPTX 上傳、Gemini 腳本生成、多音色 TTS 與一鍵合成下載。"
pubDate: 2025-02-15
updatedDate: 2026-12-12
tldr:
  - "將投影片與 Markdown 大綱自動轉為帶 AI 語音解說的專業影片，支援 PDF/PPTX 上傳、Gemini 腳本生成、多音色 TTS 與一鍵合成下載"
  - "Gemini · TTS · 投影片轉影片 · FastAPI · React"
  - "投影片 + 大綱 → 帶 AI 語音的專業影片"
audience:
  - "想了解真實專案架構、技術取捨與落地成效的工程師、技術主管與產品團隊。"
  - "需要具體成果數據與技術選型參考，而不只是概念 Demo 的讀者。"
tier: aigc
featuredOrder: 4
subtitle: "Gemini · TTS · 投影片轉影片 · FastAPI · React"
repoUrl: "https://github.com/poirotw66/ppt2preview"
metrics:
  - "Gemini 2.0 Flash"
  - "Google Cloud TTS"
  - "FastAPI · React"
impact: "投影片 + 大綱 → 帶 AI 語音的專業影片"
image: "/projects/ppt2preview/1_home.webp"

---


## 概述

**PPT2Preview** 為一現代化 SaaS 服務，將投影片與大綱自動轉換為帶有 AI 語音解說的專業影片。上傳 PDF/PPTX 與 Markdown 大綱後，由 Google Gemini 2.0 Flash 生成逐頁解說腳本，經優化與 TTS 合成後產出 MP4 影片，適合簡報錄製、教學與產品介紹。

## 功能重點

- **上傳與專案** — 支援 PDF/PPTX 投影片與 Markdown 大綱同時上傳，可自訂專案名稱並於歷史專案中再次開啟。
- **AI 腳本生成** — 一鍵以 Gemini 2.0 Flash 依投影片內容與大綱產生解說腳本，支援短／中／長模式優化與手動編輯。
- **多音色 TTS** — 30 種 Google Cloud TTS 音色（14 女性、16 男性），支援繁體中文，可於設定頁試聽並選擇。
- **影片合成與下載** — 逐頁同步語音與投影片，透過 WebSocket 即時顯示進度，完成後可預覽並下載 MP4。

## 系統介面與流程

以下依操作流程對應各畫面擷圖。

### 首頁

從首頁可快速了解產品價值與四大步驟，並一鍵開始新專案。

![PPT2Preview 首頁](/projects/ppt2preview/1_home.webp)

### 步驟 1：上傳檔案

上傳 Markdown 大綱與 PDF/PPTX 投影片，系統會建立專案並進入後續流程；上傳完成後可於頁面上編輯專案名稱。

![上傳完成](/projects/ppt2preview/2_update.webp)

### 步驟 2：生成腳本

以 Gemini 2.0 Flash 根據投影片與大綱一鍵生成解說腳本，每段腳本對應單一投影片頁。

![生成腳本](/projects/ppt2preview/3_script.webp)

![腳本生成後](/projects/ppt2preview/4_scipt_after.webp)

### 步驟 3：優化腳本

可選擇短／中／長模式重新優化，或於編輯器中手動修改任一頁文案，儲存後供 TTS 與影片合成使用。

![優化腳本](/projects/ppt2preview/5_optimize.webp)

### 步驟 4：生成影片與下載

選擇 TTS 音色與影片參數後一鍵合成，透過 WebSocket 即時查看進度；完成後可預覽並下載 MP4。

![生成影片](/projects/ppt2preview/6_video.webp)

![下載影片](/projects/ppt2preview/7_download.webp)

### 設定與歷史專案

在設定頁可試聽並選擇 30 種 TTS 音色；歷史專案頁可查看過往專案並重新開啟，依當前狀態進入對應步驟。

![音色選擇](/projects/ppt2preview/8_voice.webp)

![歷史專案](/projects/ppt2preview/9_history.webp)

## 技術棧

- **後端** — FastAPI、Google Gemini 2.0 Flash（腳本生成與優化）、Google Cloud TTS（Gemini 2.5 Flash TTS）、MoviePy（影片合成）、pdf2image / python-pptx（投影片處理）、WebSocket 即時進度。
- **前端** — React 18、TypeScript、Vite、Zustand、Glassmorphism UI、響應式設計。

## 應用情境

適用於需將簡報或教學投影片快速轉為帶解說影片的情境：線上課程、產品介紹、內部培訓或遠端分享，無需手動錄音即可產出一致品質的影片。

## 旁白正確，換頁仍然可能錯

沿用 [Text2Podcast](/projects/text2podcast/) 的模擬問卷。第 1 頁交代邀請 120 人，第 2 頁顯示 30 人填答、24 人願意再用，第 3 頁才談追蹤計畫。驗收時我會停在「二十四人」這個詞，確認畫面仍顯示第二頁的分母。

| 頁次 | 原旁白區間 | 第 2 頁多講 3 秒後 |
| --- | --- | --- |
| 1 | 0–8 秒 | 0–8 秒 |
| 2 | 8–20 秒 | 8–23 秒 |
| 3 | 20–30 秒 | 23–33 秒 |

這組手算假設沒有額外轉場。若第 3 頁仍在第 20 秒出現，觀眾會把上一頁的調查數字誤認為下一階段的目標。修正時先聽第二頁音檔，再抽看第 20、22、23 秒的畫面，分辨是旁白被截斷，還是換頁時間沿用舊值。

若加入局部重製，我會只重合成改稿頁，重算後續頁面的起訖時間，再輸出整支影片。驗收預算可先抓一次語音重試、一次合成。若仍錯位，保留分頁音檔和時間表查原因，避免反覆生成相同內容。

## 延伸閱讀

- [pdf2ppt：NotebookLM PDF 轉成可編輯 PPT](/projects/pdf2ppt/)：需要先重編 PDF 投影片內容時，可先看可編輯簡報重建流程。
- [Text2Podcast：文字轉雙講者 Podcast](/projects/text2podcast/)：不需要畫面時，可比較以雙講者對話呈現內容的音訊流程。
