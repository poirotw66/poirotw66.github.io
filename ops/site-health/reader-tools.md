# 閱讀行為與內容複查

## 在本機看讀者行為

從 GA4 匯出同一期間的「事件名稱」和「事件計數」兩欄 CSV，也可使用英文欄名。直接用瀏覽器開啟 [reader-dashboard.html](./reader-dashboard.html) 匯入。重新整理會清空資料，請把匯出的檔案留在專案目錄外。

重複的事件會加總。「—」代表匯出檔沒有這項事件。事件次數不能直接當成人數，也無法據此判斷同一位讀者是否完成整條學習路徑。搜尋無結果的紀錄要等同一分頁前往可啟用分析的頁面才會送出，可能低估直接離站的次數。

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
