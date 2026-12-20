---
title: "Bloom Picker · 雅色"
description: "從 250 款東亞傳統色中挑選配色，檢查黑字或白字是否容易閱讀，再把調色盤匯出成 CSS 變數或 JSON。"
pubDate: 2025-03-01
updatedDate: 2026-10-23
tldr:
  - "用繁體中文色名查找 250 款東亞傳統色，點一下就能複製 HEX 色碼。"
  - "依照 WCAG 2.1 檢查文字對比，選好配色後可匯出 CSS 變數或 JSON。"
  - "想試試不同搭配，可以從「今日之色」或「隨機一色」開始。"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: lab
subtitle: "美觀介面 · Pantone · React · TypeScript · WCAG 2.1 無障礙合規"
repoUrl: "https://github.com/poirotw66/bloom-picker"

metrics:
  - "React · TypeScript · Vite"
  - "WCAG 2.1 對比度"
  - "250 款傳統色"
impact: "Pantone · WCAG 2.1 對比度一鍵檢查"
image: "https://github.com/poirotw66/bloom-picker/raw/main/image/gunjyo.png"
---


**Bloom Picker · 雅色** 收錄了 250 款東亞傳統色。做品牌識別或設計網站時，可以先用色名找靈感，再把喜歡的顏色存成一組，匯出給設計師和工程師共用。

色名保留傳統用法，字形則改用台灣讀者熟悉的繁體字，例如把「桜」寫成「櫻」、「黒」寫成「黑」。

👉 **線上 Demo：** [www.bloss0m.com/bloom-picker/](http://www.bloss0m.com/bloom-picker/)

---

## 1. 核心特色與應用場景

- **設計與品牌應用**：提供 CMYK / RGB / HSL / HEX 完整色碼，點擊 HEX 即可複製。支援收藏喜愛色、拖拉排序，並匯出為 CSS 變數或 JSON。
- **無障礙設計合規**：內建 WCAG 2.1 對比度計算，自動評估與黑／白文字的對比比率，顯示 AA / AAA 狀態，幫助在美觀與可讀性間取得平衡。
- **靈感探索與推薦**：內建「今日之色」與「隨機一色」功能。系統會依據色距與色相演算法推薦搭配色票，降低配色門檻。

---

## 2. 介面與預覽

點選側欄的色名，整頁背景就會漸漸換成該色。網址也會帶上色名（例如 `#color-name`），複製連結給同事，對方打開就能看到同一個顏色。

### 2.1 主畫面視覺

| 初櫻 | 群青 | 若竹 |
|------|------|------|
| ![初櫻 主](https://github.com/poirotw66/bloom-picker/raw/main/image/ikkonome.png) | ![群青 主](https://github.com/poirotw66/bloom-picker/raw/main/image/gunjyo.png) | ![若竹 主](https://github.com/poirotw66/bloom-picker/raw/main/image/wakatake.png) |

### 2.2 推薦色票與概念

| 創意配色 | 蒼穹萬里 | 新綠萌芽 |
|----------|----------|----------|
| ![創意配色](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E5%89%B5%E6%84%8F%E9%85%8D%E8%89%B2.png) | ![蒼穹萬里](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E8%92%BC%E7%A9%B9%E8%90%AC%E9%87%8C.png) | ![新綠萌芽](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E6%96%B0%E7%B6%A0%E8%90%8C%E8%8A%BD.png) |
| ![創意配色 概念](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E5%89%B5%E6%84%8F%E9%85%8D%E8%89%B2-img.png) | ![蒼穹萬里 概念](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E8%92%BC%E7%A9%B9%E8%90%AC%E9%87%8C-img.png) | ![新綠萌芽 概念](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E6%96%B0%E7%B6%A0%E8%90%8C%E8%8A%BD-img.png) |

---

## 3. 架構與技術棧

專案以 React 與 TypeScript 打造，確保型別安全與元件可重用性。

- **框架與建置**：React + TypeScript + Vite
- **動畫與互動**：Framer Motion 處理平滑換色過場
- **圖示**：Lucide React
- **色彩邏輯**：自訂色距與推薦演算法、WCAG 2.1 對比度計算模組

專案結構劃分清晰：
```text
src/
  ├── components/    # 側邊欄、細節頁、推薦色板、收藏清單
  ├── data/          # 250 色與推薦色票靜態資料
  └── utils/         # 色彩轉換、WCAG 計算、匯出工具
```

---

## 4. 開發與授權說明

- **本地開發**：執行 `npm install` 與 `npm run dev` 即可啟動開發伺服器。
- **部署方式**：建置後的 `dist` 可輕鬆部署至 GitHub Pages（透過 Settings → Pages 設定分支路徑）。
- **授權規範**：本專案採用 Apache License 2.0。網頁結構與程式為專案原創；色碼資料改寫自公開之日本傳統色資料，僅作轉寫與在地化，非商業用途。

## 延伸閱讀

- [BloomRender：AI 修圖與照片生成工作室](/projects/bloom-render/)：需要把配色方向轉成生成影像時，可比較照片工作室的提示詞與編輯流程。
- [Square Couplets Master：AI 春聯斗方生成器](/projects/square-couplets-master/)：看傳統色感如何與斗方春聯的構圖、風格選擇銜接。
