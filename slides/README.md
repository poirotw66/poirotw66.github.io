# Bloss0m 互動簡報

執行指令時請在專案根目錄。

- `npm run dev` 啟動網站。從 `/lab/`、`/en/lab/` 或對應文章進入簡報。網址加上 `#3` 可直接開第三頁，切換頁面會重設當頁操作。
- `npm run slides:dev` 用 Open Slide 開啟中文版與講者筆記。簡報模式適合投影。網站使用相同 React 頁面與獨立播放器，讓手機可以單欄閱讀。
- `npm run slides:build` 驗證 Open Slide，輸出到 `.cache/open-slide/`。網站部署只需要原有的 `npm run build`。
- `npm run test:slides` 用 Chrome 驗證建置後的網站。找不到瀏覽器時可指定 `CHROME_PATH`。

新增一份簡報時，在 `slides/<id>/index.tsx` 匯出 Open Slide 的頁面陣列、`meta` 和 `notes`。用 `useText()` 配對中英文。在 `src/data/talks.ts` 填入文章 slug 和標題，再於 `slides/player.tsx` 登記動態匯入，並補上 `scripts/check-talks.mjs` 的操作測試。

三份示範均在本機計算。RAG 第四頁引用文章 #157 的開發環境量測。LINE 的分段合併與備援文字是為了示範交付邊界而設計的範例。
