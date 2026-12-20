---
title: "Square Couplets Master：AI 春聯斗方生成器"
description: "輸入「財富」、「健康」或「萬馬奔騰」，用 Gemini 生成菱形春聯斗方。可上傳風格參考圖、切換模型，並選擇 1K、2K 或 4K 輸出。"
pubDate: 2025-02-25
updatedDate: 2026-10-23
tldr:
  - "輸入祝福語，選一張喜歡的圖片作為風格參考，就能預覽並下載斗方。"
  - "Gemini · 春聯斗方 · 書法藝術 · React · Vite"
  - "關鍵字 → 春聯斗方藝術圖（1K/2K/4K）"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: lab
subtitle: "Gemini · 春聯斗方 · 書法藝術 · React · Vite"
repoUrl: "https://github.com/poirotw66/Square_Couplets_Master"
metrics:
  - "Gemini 2.5 Flash"
  - "Gemini 3.1 Flash"
  - "Gemini 3 Pro"
  - "React · TypeScript"
impact: "關鍵字 → 春聯斗方藝術圖（1K/2K/4K）"
image: "/projects/square_couplets_master/gemini3-1-flash-萬馬奔騰.webp"
---


**春聯斗方大師（Square Couplets Master）** 用 Google Gemini 把祝福語做成菱形的書法斗方。試著輸入「財富」、「健康」或「萬馬奔騰」。如果心裡已有想要的風格，也可以上傳一張參考圖。

在網頁上選好模型和解析度（1K、2K 或 4K），就能預覽並下載圖片。你可以把成品印出來當作新年布置，也可以用在賀卡或禮物上。

---

## 1. 核心功能與特色

- **AI 生成春聯斗方**：輸入關鍵字即可自動生成傳統風格春聯斗方藝術圖。
- **參考圖片支援**：可上傳參考圖片，AI 會參考其風格生成作品。
- **多種解析度**：支援 1K、2K、4K 輸出；2K/4K 需使用較新的影像模型。
- **多模型選擇**：可切換 Gemini 2.5 Flash（快速）、Gemini 3.1 Flash（畫質平衡）、Gemini 3 Pro（最高畫質），依預算與品質需求選擇。
- **互動式設定與預覽**：透過設定面板調整模型與解析度，並在結果頁即時預覽與下載作品。

---

## 2. 模型與解析度選擇

想先試構圖，還是準備列印？可以依照需要的解析度和預算選擇模型。

| 模型 | 解析度支援 | 特點 | 建議用途 |
|------|------------|------|----------|
| **Gemini 2.5 Flash** | 1K | 成本低、生成最快 | 草稿、快速測試、多輪迭代 |
| **Gemini 3.1 Flash** | 1K / 2K / 4K | 畫質明顯優於 2.5、支援高解析度 | 需要較好畫質但仍在意成本與速度時 |
| **Gemini 3 Pro** | 1K / 2K / 4K | 細節最豐富、風格理解最佳 | 最終成品、列印輸出、正式對外發佈 |

> **提示**：若 API Key 尚未啟用付費計費，建議先從 Gemini 2.5 Flash 或 Gemini 3.1 Flash 開始測試；追求最高品質時再切換至 Gemini 3 Pro。

---

## 3. 範例作品與介面操作

以下為使用關鍵字「萬馬奔騰」的多組生成結果與 UI 介面示意。

### 3.1 萬馬奔騰生成對比

- **Gemini 2.5 Flash (1K)**：快速生成，品質良好，適合快速測試與迭代。
  ![Gemini 2.5 Flash 萬馬奔騰](/projects/square_couplets_master/gemini2-5-萬馬奔騰.webp)

- **Gemini 3.1 Flash (2K/4K)**：在成本與速度之間取得平衡，畫質明顯提升，適合大部分實務情境。
  ![Gemini 3.1 Flash 萬馬奔騰](/projects/square_couplets_master/gemini3-1-flash-萬馬奔騰.webp)

- **Gemini 3 Pro (2K/4K)**：生成時間較長，但細節更豐富、風格理解更準確，適合最終列印作品。
  ![Gemini 3 Pro 萬馬奔騰](/projects/square_couplets_master/gemin3-萬馬奔騰.webp)

### 3.2 系統設定與操作

- **設定面板**：在設定面板中可選擇使用的模型與輸出解析度，並管理 Gemini API Key 等配置。
  ![設定面板](/projects/square_couplets_master/setting.webp)

- **結果預覽**：生成完成後，可在結果頁預覽斗方作品，確認後下載高解析度圖片。
  ![生成結果預覽](/projects/square_couplets_master/result.webp)

---

## 4. NPM 套件與 CLI 工具

專案同時提供 NPM 版的 **Square Couplets Master Skills** 以及對應的 CLI：

- 全域安裝：`npm install -g @justin_666/square-couplets-master-skills`
- 初始化到專案中：`doufang init --ai cursor`（或 windsurf / antigravity / claude）
- 常用指令：
  - `doufang-prompt`：依關鍵字生成春聯斗方 prompt
  - `doufang-image`：呼叫 Gemini 影像模型生成斗方圖片（支援 1K/2K/4K）
  - `doufang-optimize`：優化 prompt，減少過多留白、提升構圖

這些 Skills 可在 Cursor 等 IDE 以 slash command 或 CLI 方式使用，並支援進度提示、版本查詢與 DEBUG 模式，方便在 AI 開發流程中快速疊代與產生視覺素材。

---

## 5. 技術棧與部署

- **前端框架**：React 19、TypeScript、Tailwind CSS、Vite。
- **AI 整合**：Google Gemini 2.5 Flash、Gemini 3.1 Flash、Gemini 3 Pro 影像模型。
- **部署方式**：專案已配置 GitHub Actions，推送到 `main` 後會自動建置並部署到 GitHub Pages。

## 延伸閱讀

- [Bloom Picker · 雅色](/projects/bloom-picker/)：先用傳統色票探索色彩方向，再決定作品的視覺風格。
- [BloomRender：AI 修圖與照片生成工作室](/projects/bloom-render/)：若需求超出斗方春聯，可比較通用照片生成與後續編輯流程。
