# 閱讀行為與內容複查

## 在本機看讀者行為

用瀏覽器開啟 [reader-dashboard.html](./reader-dashboard.html)，選擇本期與前期的 CSV。可以單獨匯入其中一種資料，或比對兩段天數相同、篩選條件一致的期間，例如連續兩個完整的 28 天。每份檔案使用 UTF-8、逗號分隔，每列一筆，上限 5 MB、50,000 筆。

| 資料來源 | 中文欄名 | 英文欄名 |
| --- | --- | --- |
| GA4 事件 | 事件名稱、事件計數 | Event name, Event count |
| GA4 期間使用者總計 | 總使用者人數、回訪使用者 | Total users, Returning users |
| Search Console 網頁 | 熱門網頁、點擊次數、曝光次數、平均排名（選填） | Top pages, Clicks, Impressions, Position |

GA4 事件可多匯出一個維度，例如 `page_path`、`deck`、`tool` 或 `path_id`。自訂維度需要先在 GA4 設定且已有資料。重複的事件會加總，請移除總計列。若簡報開啟次數穩定、完成次數下滑，可以依簡報代碼找出需要檢查的內容。查無結果和搜尋結果點擊需等同一分頁繼續瀏覽可啟用分析的頁面才會送出，可能低估直接離站的次數。

GA4 使用者只接受一列期間總計。回訪占比為回訪使用者除以總使用者，逐日加總會重複計入同一位讀者。事件次數不能直接當成人數，也無法據此判斷同一位讀者是否完成整條學習路徑。「—」代表沒有資料或分母為零。

Search Console 請選擇網頁報表，每個路徑一列。工具會移除網址查詢參數及片段，若有重複路徑，需先合併。點閱率採匯入的總點擊除以總曝光。報表列出曝光最多的頁面，標出高曝光且點閱率低於整體的頁面，以及兩期都有資料、點擊跌幅最大的頁面。請對照排名與曝光變化再決定是否改寫標題、摘要或內文。匯出筆數與篩選條件會影響總數。

只匯入彙總資料，勿提供使用者識別碼、搜尋字詞或個資。工具離線運作，資料只留在分頁記憶體中。按「清除報表」或重新整理即可清空。請把匯出的檔案留在專案目錄外。可用 `node scripts/check-reader-dashboard.mjs` 以合成資料測試匯入、比較、隱私及手機版面。

## 排定雙語內容複查

在專案根目錄執行下列指令。預設依台北日期列出前 15 組，JSON 包含完整清單。

```powershell
npm run review:content
node scripts/review-content.mjs --json
npm run review:content -- "--changed=agentic-rag,03-rag-anything"
```

工具依中文原稿判定每組的優先順序。費率每 30 天、API 每 60 天、工具每 90 天、架構每 180 天複查。部落格文章可以用 `reviewPolicy` 指定 `pricing`、`api`、`tool`、`architecture` 或 `event`。論文與專案採事件觸發，收到改版或勘誤消息後用 `--changed` 指定檔名去掉副檔名的部分。這個參數只影響當次報表。

到期只表示值得複查。核對原始資料和雙語範例後，再為兩篇部落格文章填寫實際的 `reviewedDate`（YYYY-MM-DD）。沒有查核日期時，工具會依序採用更新日或發布日。產生清單不會改寫文章或發布日期。

## 每週報告與畫面比對

GitHub Actions 的 Full Lighthouse Audit 每週日台北時間 10 點排程執行。開啟執行摘要即可閱讀複查清單，下載 `weekly-site-health` 可取得完整 JSON。中文標題依英數字詞與相鄰漢字比對，結果供人工辨別主題重疊。兩篇文章共用標題格式也可能被列入。若正文沒有其他文章連入，先從報告核對是否仍有導覽或集合頁入口。

也可以在完成 `npm run build` 後執行以下指令。輸出路徑放在專案目錄外可避免誤提交。

```powershell
node scripts/site-health.mjs "$env:TEMP/bloss0m-health"
node scripts/check-reader-views.mjs "$env:TEMP/bloss0m-views"
```

畫面檢查使用桌面暖色與 320px 深色兩種配置。CI 的 `reader-views` 產物包含當次畫面和 `results.json`。找不到基準時記為 new。從上次通過檢查的 main 快取取得基準後，若單一色彩通道差距超過 32 且變動面積超過 0.5%，會附上舊圖和差異遮罩供人工審閱。版面溢位與指定的 axe 違規會讓檢查失敗。視覺差異預設只提醒，避免正常的文章更新被判為錯誤。

本機要重現比對時，將先前產生的 `current` 圖片放到同一輸出目錄的 `baseline` 資料夾再執行。需要嚴格驗證時設定 `STRICT_SCREENSHOTS=1`，任何缺少基準或超過門檻的畫面都會導致失敗。

## 閱讀版面與內容複查

建置後執行 `npm run test:layout`，檢查所有輸出 HTML 的 KaTeX 樣式引用，並用 Chrome 抽測首頁、圖譜、文章、論文與專案。找不到 Chrome 時可指定 `CHROME_PATH`。

全站檢查依序執行 `node scripts/site-health.mjs` 和 `npm run test:layout:full`。每週工作流程會將同一組報告放在 weekly-site-health，下載後開啟 layout.html。報告連結指向正式站，測量使用本次建置的 dist。預設本機輸出在 `.cache/site-health/`。

- 版面使用 320、390、768、1280 像素，略過重新導向。檢查內文溢出、日期與閱讀時間重疊、章節按鈕遮擋。公式和表格可在區塊內橫向捲動。
- 中文正文少於 700 個非空白字元或英文少於 1,800 個會列入複查。先確認讀者能否跟著案例完成一項判斷，再決定是否補寫。標題相近只供編輯比較。
- 圖片細節、文字的正確性和觸控手感仍需人工抽查。互動簡報用 `npm run test:slides` 另測。
