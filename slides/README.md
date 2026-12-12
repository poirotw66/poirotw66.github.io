# Bloss0m 互動簡報

執行指令時請在專案根目錄。

- `npm run dev` 啟動網站。從 `/talks/`、`/en/talks/`、實驗室或對應文章進入簡報。網址加上 `#3` 可直接開第三頁，切換頁面會重設當頁操作。加上 `?text=1#3` 可讀第三頁文字版。播放器提供繼續上次進度的按鈕。
- `npm run slides:dev` 用 Open Slide 開啟中文版與講者筆記。簡報模式適合投影。網站使用相同 React 頁面與獨立播放器，讓手機可以單欄閱讀。
- `npm run slides:build` 驗證 Open Slide，輸出到 `.cache/open-slide/`。網站部署只需要原有的 `npm run build`。
- `npm run test:slides` 用 Chrome 驗證建置後的網站。找不到瀏覽器時可指定 `CHROME_PATH`。

## 新增簡報

1. 建立 `slides/<id>/metadata.ts`，用小寫英數與連字號命名資料夾。參考 `rag/metadata.ts` 填寫中英文標題、摘要、問題、解答與各頁文字，並指定文章 slug、專案、實驗與主題。每篇文章只能對應一份簡報。
2. 在同一目錄的 `index.tsx` 匯出 Open Slide 的頁面陣列、`meta` 和 `notes`。頁面標題取自 metadata，操作文案用 `useText()` 配對中英文。
3. 簡報目錄、文字版、播放器、搜尋與通用測試會自動載入新資料夾。若有特定操作流程，請在 `scripts/check-talks.mjs` 補上對應斷言。
4. 依序執行 `npm run slides:build`、`npm run build`、`npm run test:slides`。可在 `.cache/reader-views/` 查看中英文截圖與 `slide-results.json`。

三份示範均在本機計算。RAG 第四頁引用文章 #157 的開發環境量測。LINE 的分段合併與備援文字是為了示範交付邊界而設計的範例。
