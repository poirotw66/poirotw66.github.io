---
title: "Uber Eats Not!!：看起來能點，實際上不能"
description: "高仿 Uber Eats 靜態惡搞站，361 家真實餐廳資料、完整地圖追蹤、假結帳假收餐，GitHub Pages 免費部署。"
pubDate: 2024-05-01
updatedDate: 2026-10-23
tldr:
  - "高仿 Uber Eats 靜態惡搞站，361 家真實餐廳資料、完整地圖追蹤、假結帳假收餐，GitHub Pages 免費部署"
  - "純前端 · GitHub Pages · Playwright 爬蟲 · OSRM"
  - "All the appetite, none of the delivery"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: lab
subtitle: "純前端 · GitHub Pages · Playwright 爬蟲 · OSRM"
repoUrl: "https://github.com/poirotw66/fake-uber-eats"
metrics:
  - "361 家餐廳索引"
  - "16 種惡搞載具"
  - "0 框架純前端"
impact: "All the appetite, none of the delivery."
image: "/projects/fake-uber-eats/og-cover.webp"
---


半夜肚子餓，想滑菜單又不想花錢？在 **Uber Eats Not!!**，你可以把宵夜加進購物車、結帳，再看著外送員開潛水艇送餐。放心，錢不會少，宵夜也不會到。

👉 **線上體驗：** [www.bloss0m.com/fake-uber-eats/](http://www.bloss0m.com/fake-uber-eats/)

---

## 1. 專案背景與痛點

這個惡搞網站的起點很簡單：如果只想過過點餐的癮，從挑餐廳到盯著地圖等外送，能不能把整個過程搬進瀏覽器？

我想保留台灣版 Uber Eats 的操作習慣，用真實餐廳和菜單，還要讓外送員在地圖上移動。難題是網站只放靜態檔案，沒有自己的後端，也不串接金流。

---

## 2. 核心概念與解法

**Uber Eats Not!!** 是一個純前端部署在 GitHub Pages 的靜態網站。透過 Playwright 事先爬取真實 Uber Eats 列表資料，並將菜單轉為靜態 JSON 檔與 WebP 圖片。使用者能完整走過「選店 → 菜單 → 購物車 → 結帳 → 外送追蹤 → 慶祝收餐」的流程。

- **視覺與互動還原**：首頁 Feed 支援搜尋、分類、排序，並實作無限捲動增量渲染；購物車支援小費、假結帳金額計算。
- **資料爬蟲管線**：使用 Python (Playwright) 預先匯出真實資料，圖片轉檔優化，讓網頁只載入靜態檔案即可運作。
- **多樣化惡搞載具**：支援 16 種外送交通工具（包含直升機、潛水艇、UFO 等），依據載具切換不同的移動模式與路線算法。

---

## 3. 介面與操作體驗

### 3.1 首頁 Feed

![首頁 Feed](/projects/fake-uber-eats/01-home-feed.webp)

預設地址為台北 101 一帶，提供 361 家餐廳索引。支援依距離、評分、送達時間等進行排序。

### 3.2 餐廳與菜單

![餐廳菜單](/projects/fake-uber-eats/02-restaurant-menu.webp)

點進任一餐廳後，按需載入該店家的靜態 JSON 菜單，支援品項搜尋，圖片經過 WebP 壓縮與縮圖優化。

### 3.3 購物車與結帳

![結帳流程](/projects/fake-uber-eats/03-checkout.webp)

你可以改份數、加小費，甚至選付款方式。這些操作都只是模擬，送出後不會扣款。

### 3.4 惡搞外送追蹤

![外送追蹤](/projects/fake-uber-eats/04-tracking-map.webp)

地圖顯示店家、外送員與目的地。你可以選擇「潛水艇」走地底直穿，或是「UFO」空中飛行，外送員會沿著算出的路線與動畫模式移動。

### 3.5 收餐慶祝

![收餐慶祝](/projects/fake-uber-eats/05-meet-driver-reveal.webp)

送達後提供全螢幕慶祝動畫（紙花、emoji 雨）、手機震動回饋，並可給予「假外送員」五星評分。

---

## 4. 技術架構解析

系統分為資料管線與純前端網頁兩部分：

1. **Python 爬蟲資料管線**：Playwright 爬蟲 → 圖片轉 WebP 與產生縮圖 → 建立 JSON Feed 索引。
2. **前端執行**：Vite 打包，純 HTML/CSS/JavaScript，零 React/Vue 框架，使用 ESM 模組化拆分。
3. **地圖與路由**：使用 Leaflet + OpenStreetMap 圖磚，搭配 OSRM (Open Source Routing Machine) 進行真實道路的外送路線規劃。

透過純靜態站架構，將原本超過 300 MB 的圖片大幅壓縮至約 86 MB，核心 JS bundle 僅約 64 KB (gzip ~20 KB)，能順暢運行於 GitHub Pages。

---

## 5. 結語與免責聲明

「All the appetite, none of the delivery」就是這個專案的玩笑。為了讓一趟不存在的外送看起來像真的，我得先整理菜單、壓縮圖片，再讓地圖上的載具沿著路線移動。

- 本專案與 Uber Eats 及 Uber 無任何關聯，純屬 parody / 教育與娛樂用途。
- 餐廳名稱、菜單、圖片可能來自公開列表之爬蟲匯出，請勿用於商業訂餐、冒充官方或任何違反服務條款之行為。
- 不涉及真實付款、真實外送、使用者帳號系統。

## 延伸閱讀

- [Clubhouse Games：AI 遊戲開發實驗室](/projects/clubhouse-games/)：同樣以可操作成果為主，看看多個獨立互動作品如何整合成靜態入口。
- [綜合物業管理系統](/projects/property-management-system/)：比較純前端體驗示範與需要保存業務紀錄的管理介面。
