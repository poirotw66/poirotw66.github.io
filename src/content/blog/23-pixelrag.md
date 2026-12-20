---
title: "PixelRAG 是什麼：用網頁截圖做 RAG"
mobileLead: "如果文字抽取會拆散圖表與標籤，試著保留整頁截圖，讓檢索和閱讀都能利用版面線索。"
description: "PixelRAG 用網頁截圖保留圖表和欄位的相對位置。從 Chromium 截圖到模型讀圖，逐步看這套流程的效益與限制。"
pubDate: 2026-06-16
updatedDate: 2026-10-19
tldr:
  - "PixelRAG 把網頁截圖切片後建立索引，讓模型直接閱讀與問題相關的圖片。"
  - "表格和圖表的版面得以保留，但小字能否辨識、擷取內容是否完整，仍需逐一驗證。"
  - "論文報告的 18.1% 是特定任務的最高準確度增益。導入前應用自己的題目比較文字、截圖和混合檢索。"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Cloud & Platform"
tags: ["AI Agent","RAG","多模態","Knowledge Graph"]
image: "/blog/23-pixelrag/title_image.webp"
subtitle: "從 Chromium 截圖、GPU 影像處理到 Claude Code 的 pixelbrowse"
cluster: "enterprise-rag"
clusterRole: "support"
clusterOrder: 2
kind: guide
showToc: true
---
把一張財報表格轉成純文字，數字可能一個都沒少，卻看不出哪個數字屬於哪一季。這是文字版檢索增強生成（RAG）常遇到的問題。系統先從網頁或 PDF 抽出文字，切成段落，再用嵌入模型建立索引。要是欄名和數字在這一步分開了，後面即使找對段落，模型也可能答錯。

PDFPlumber、Unstructured 或 OCR 工具能協助抽取內容，但多欄排版、流程圖和統計圖常需要另外處理。加州大學柏克萊分校等機構提出的 **PixelRAG** 選擇保留畫面。它把頁面截圖切成小圖，透過微調過的視覺語言模型（VLM）找出相關圖片，再交給能讀圖的模型回答。

在論文評測的文字、視覺和 Agent 任務中，PixelRAG 相較於文字基準方法，準確度最高改善了 **18.1%**。這是特定任務的最佳結果，無法預測換成公司內部的 PDF 之後能改善多少。

> **花花的一句話**
>
> 要知道表格裡那個數字屬於哪一季，得把上面的欄名也一起看進去，喵！🐾
>
> **花花的工程提醒**
>
> 如果模型經常把欄位配錯，先檢查文字抽取結果，再用同一題測試截圖檢索，看看保留版面能不能解決問題。

## 1. 從頁面截圖到模型回答

![PixelRAG 截圖檢索與文字檢索的流程比較](/blog/23-pixelrag/pipeline.webp)

1. **渲染**。[render.py](https://github.com/StarTrail-org/PixelRAG/blob/main/render/src/pixelrag_render/render.py) 的 [render_url](https://github.com/StarTrail-org/PixelRAG/blob/main/render/src/pixelrag_render/render.py#L19) 透過無頭瀏覽器開啟頁面並截圖。
2. **切片**。[chunk.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py) 的 [chunk_article](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py#L63) 把長圖切成模型能處理的小圖。
3. **嵌入**。[embed.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/embed.py) 用雙塔嵌入模型把圖片轉成稠密向量。
4. **建立索引**。[api.py](https://github.com/StarTrail-org/PixelRAG/blob/main/serve/src/pixelrag_serve/api.py) 用 FAISS 建立向量搜尋索引。
5. **檢索與閱讀**。[search](https://github.com/StarTrail-org/PixelRAG/blob/main/serve/src/pixelrag_serve/api.py#L398) 找出與問題最相關的圖片，交給多模態模型讀圖作答。

```
                    ┌──────────────────┐
                    │ 網頁 / PDF 源文件 │
                    └────────┬─────────┘
                             │
            [Render]         ▼
        [chromium] ──► 瀏覽器高性能渲染截圖 (875x8192)
                             │
            [Chunk]          ▼
   [chunk_article] ──► 垂直切片為 1024px 高度的小圖塊
                             │
            [Embed]          ▼
    [_init_direct_gpu] ──► GPU加速預處理 + Qwen3-VL-Embedding
                             │
            [Index]          ▼
        [api.py]   ──► 建構 FAISS IVF 索引庫
                             │
            [Serve]          ▼
        [search]   ──► 接收文本/圖像 Query 檢索 Top-K 圖片塊
                             │
            [Read]           ▼
        [vLLM / VLM]──► 視覺模型直接讀圖生成答案
```

## 2. Chromium 怎麼做到每秒輸出 109 張小圖？

一次處理數百萬個頁面時，光是等待網路回應、在程序之間傳送圖片和寫入磁碟，就可能拖慢整個流程。團隊直接修改 Chromium，並公開了[chromium-screenshot-patches.diff](https://github.com/StarTrail-org/PixelRAG/blob/main/chromium-screenshot-patches.diff)和[screenshot-throughput-optimization.md](https://github.com/StarTrail-org/PixelRAG/blob/main/docs/screenshot-throughput-optimization.md)。

他們在配備 AMD EPYC 7763、共 128 核心的機器上，使用 48 個 Chrome 工作程序，批次擷取維基百科頁面。把 JPEG 寫入磁碟也算進去，每秒可輸出 **109 張小圖（tiles）**，約為起初每秒 20 張的 **5.5 倍**。以下各步的變化率沿用作者數據，表中的吞吐量已取整數。

| 序號 | 優化手段 | 吞吐量 | 較上一步變化 | 關鍵原理 |
|---|-------------|-----------|---|-------------|
| 0 | 基準線 (Playwright, 輪詢等待 30ms) | 20 t/s | — | Node.js IPC 橋接層開銷 |
| 1 | 直接 CDP websocket 通訊 | 23 t/s | +14% | 繞過 Playwright 封裝 |
| 2 | `fonts.ready` 事件驅動 | 28 t/s | +22% | 棄用定時輪詢，改為字體/圖片事件觸發 |
| 3 | 客製 `rawFilePath` 補丁 | 33 t/s | +18% | 繞過 Websocket 的 Base64 編碼傳輸 |
| 4 | 多個瀏覽器程序 (48 workers) | 79 t/s | +140% | 讓多個 CPU 核心分擔工作 |
| 5 | 分階段協調並用號誌限制並行數 | 96 t/s | +22% | 減少多個截圖工作同時爭用硬體 |
| 6 | Work-stealing queue | 98 t/s | +2% | 改善工作分配 |
| 7 | `.jpg` Chromium 內建編碼 | 95 t/s | −3% | 包含 JPEG 壓縮與寫盤成本 |
| 8 | 每批處理 500 個頁面 | **109 t/s** | +15% | 分攤啟動和收尾所需的時間 |

### 2.1 用 `rawFilePath` 直接寫入檔案

透過 Chrome DevTools Protocol（CDP）截圖時，瀏覽器通常先把圖片編成 Base64，經由 WebSocket 傳給 Node.js 或 Python，再由接收端解碼、存檔。

PixelRAG 在 Chromium 的 `Page.captureScreenshot` 加入 `rawFilePath` 參數。取得原始 BGRA 像素資料後，Chromium 可交給內部的 `ThreadPool`，直接寫進共享記憶體檔案系統（`/dev/shm`）。Python 端只需要收到寫入完成的通知，省下傳輸整張圖片的時間。

### 2.2 直接在 Chromium 壓縮 JPEG

如果 `rawFilePath` 以 `.jpg` 結尾，Chromium 會在背景執行緒裡呼叫內建的 JPEG 編碼器。這樣可以減少寫入量，也省去 Python 逐張壓縮圖片的步驟。

### 2.3 用 `directClip` 擷取指定區域

截取長頁面時，`directClip` 透過 `CopyFromSurface` 直接複製指定的矩形區域，省去反覆捲動頁面或調整可視範圍的步驟。

多個工作同時執行時，截圖可能只抓到 `about:blank`，或頁面還沒畫完。團隊在複製前先呼叫 `ForceRedraw`，讓合成器提交最新畫面。作者報告的像素驗證測試全部通過（100%），但不同頁面的載入時序仍可能造成問題。

## 3. 怎麼切長圖、加快影像處理？

一張 875 × 8192 像素的長圖若直接送進嵌入模型，可能耗用大量視覺 token 和 GPU 記憶體。

### 3.1 每 1024 像素切一張

[chunk.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py) 裡的 [chunk_article](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py#L63) 沿著頁面高度切圖，每張高 1024 像素。如果最底下剩不到 28 像素，就併入前一張，避免留下模型難以處理的細長圖片。

根據程式碼註解，在作者的設定下，處理一張切片所需的視覺 token 約為處理完整圖片的八分之一。整體查詢成本還得看每次處理幾張圖片。

### 3.2 把影像前處理移到 GPU

大量建立向量時，裁切、縮放和正規化圖片都會占用 CPU。[embed.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/embed.py) 的 [_init_direct_gpu](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/embed.py#L569) 把 Transformers `Processor` 的部分工作移到 CUDA 裝置上，直接處理張量。根據專案紀錄，每批 64 張圖片的前處理時間從 CPU 的約 12 秒降到 GPU 的約 0.2 秒。這個比較只涵蓋前處理。

## 4. 用 LoRA 微調雙塔嵌入模型

團隊以 `Qwen/Qwen3-VL-Embedding-2B` 為基礎，讓模型學習如何把文字問題配對到正確的截圖。訓練程式見 [train_contrastors.py](https://github.com/StarTrail-org/PixelRAG/blob/main/train/train_contrastors.py)。

### 4.1 先練習文字配對（Text Warmup）

前 50 步（`--text-warmup-steps 50`）只用文字問題和相關段落配對訓練。目的是在加入大量截圖後，仍能保留模型理解複雜文字問題的能力。

### 4.2 挑出容易混淆的反例（Hard Negatives）

同一個網站的導覽列、背景和側邊欄往往完全相同，兩頁之間可能只差表格裡的幾個數字。若隨機挑出的反例都長得很不一樣，模型只靠版面就能分辨，沒必要讀懂表格。

團隊為每個問題挑出兩張外觀相似、內容卻無關的截圖，讓模型練習辨認局部細節。在作者的訓練比較中，問答分數從 **0.715 提高到 0.785**。換了資料集或基礎模型，改善幅度可能不同。

### 4.3 用 GradCache 降低記憶體需求

對比學習可以從較大的批次取得更多比較對象，但每張圖片可能就有數千個 token，整批同時訓練很容易耗盡 GPU 記憶體。

[train_contrastors.py](https://github.com/StarTrail-org/PixelRAG/blob/main/train/train_contrastors.py) 使用 GradCache，把一批 64 筆資料拆成每組 4 筆，分組處理，再依整批的對比損失更新梯度。如此一來，單張 H100 也能處理較大的對比學習批次。

## 5. 在 Claude Code 用 `pixelbrowse` 讀網頁

PixelRAG 也提供 Claude Code 可用的 `pixelbrowse` 技能，操作方式見 [SKILL.md](https://github.com/StarTrail-org/PixelRAG/blob/main/plugin/skills/pixelbrowse/SKILL.md)。以 React 或 Vue 製作的單頁應用為例，初始 HTML 可能只有載入 JavaScript 的 `<script>` 標籤。即使拿到完整 DOM，也可能得讀大量巢狀標籤，最後只看到一個 `<canvas>`，看不到裡面畫的統計圖。

這時可以讓 Claude 在本機執行 `pixelshot`，等頁面顯示後再截圖。

```bash
pixelshot https://news.ycombinator.com --output /tmp/pixelbrowse --tile-height 1568 --wait-network-idle
```
Claude 接著就能讀取 `/tmp/pixelbrowse/xxx.png.tiles/tile_0000.jpg` 這類圖片。

### 截圖時要留意的兩個參數<span id="-agent-讀圖核心訣竅"></span>

- **`--tile-height 1568`**。以 Claude 3.5 Sonnet 為例，圖片單邊超過 1568 像素時可能會按比例縮小。一張高 8192 像素的長圖縮小後，文字容易模糊。限制每張圖的高度可以減輕這個問題，但小字和密集圖表仍可能看不清。
- **`--wait-network-idle`**。瀏覽器觸發 `DOMContentLoaded` 時，畫面可能還只顯示載入中的框架。這個選項會等待網路閒置 500 毫秒，讓頁面有時間補上內容。若網頁持續輪詢或維持長連線，仍要檢查截圖是否完整。

## 6. 導入前該怎麼看這些數據？

| 官方展示或量測 | 可以合理推論 | 不能直接推論 |
| --- | --- | --- |
| 多種 QA／Agent benchmark 的最高 18.1% 改善 | 截圖對特定版面任務可能有優勢 | 所有文字任務都提升 18.1% |
| 維基百科批次渲染 109 tiles/s | 高併發渲染有優化空間 | 一般公司網頁或掃描 PDF 具有相同吞吐 |
| Batch=64 預處理從 12s → 0.2s | 可降低某一段 CPU 影像處理瓶頸 | 端到端檢索加回答加速 60 倍 |
| 像素原生截圖 | 可保留部分表格與視覺布局 | 自動解決 ACL、來源更新、引用定位及視覺誤判 |

建議在相同題集比較 **文字解析 RAG、視覺 RAG、混合方法**，分別量測 Recall、答案忠實度、第 95 百分位的回應時間、影像索引空間、使用者權限與更新延遲。截圖本身也可能包含登入狀態、個資、浮層或動態廣告；從擷取階段就需要處理授權和敏感內容。

來源：[PixelRAG 論文](https://arxiv.org/abs/2606.28344)、[官方程式庫](https://github.com/StarTrail-org/PixelRAG)、[渲染吞吐量紀錄](https://github.com/StarTrail-org/PixelRAG/blob/main/docs/screenshot-throughput-optimization.md)。這些數字沿用作者資料，**本文沒有重新執行 benchmark**。

## 延伸閱讀路徑

1. 回到 [Enterprise RAG 指南](/blog/65-enterprise-rag-guide/)，比較視覺檢索在完整檢索、重排、權限與評估流程中的位置。
2. 讀 [Open Knowledge Format](/blog/24-open-knowledge-format/)，對照「保留畫面」與「把知識整理成可攜格式」兩種策略。
3. 再以 [GraphRAG](/blog/35-graph-rag-llm/)比較像素相似度與顯式關係查詢各自適合回答的問題。
