---
title: "Claude Desktop 裝置檢查：程式能看見什麼，實際送出了什麼？"
displayTitle: "Claude Desktop 到底檢查了什麼？"
mobileLead: "Anthropic 承認曾對部分個人方案測試反詐騙裝置檢查，也公布了資料類別；但逆向工程看到的程式能力，不能直接當成每個帳戶實際上傳的內容。"
description: "從 Anthropic 公告與 Umber Finch 技術分析，拆解 AI 桌面程式的檢查能力、遠端啟動、實際傳輸與資料留存。"
pubDate: 2026-12-31
updatedDate: 2026-12-31
tldr:
  - "Anthropic 表示，Claude Desktop 的反詐騙測試在 2026 年 12 月 15 至 27 日間觸及少於 10% 的 Free、Pro、Max、Ultra 帳戶；個人帳戶即使在工作設備上使用也可能納入。"
  - "官方列出測試收集的資料類別，也承認程式能力比測試需求廣；研究者額外拆出的程式欄位不等於每個帳戶實際傳送的欄位。"
  - "評估桌面 AI 隱私時，要分開檢查程式能力、啟動條件、伺服器要求、實際上傳和資料留存。"
audience:
  - "使用 Claude Desktop 或其他 AI 桌面應用程式的工程師與一般使用者"
  - "負責端點軟體、隱私審查或 AI 工具導入的技術團隊"
category: "AI Engineering"
tags: ["AI Agent", "AI 安全", "Governance"]
kind: "article"
showToc: true
image: "/blog/177-claude-desktop-umber-finch/title_image.webp"
imageAlt: "花花用放大鏡檢查裝置與信封之間的透明閘門，象徵區分程式能力和實際傳輸的資料。"
---

Claude Desktop 的 Umber Finch 爭議，最容易被講成兩個互相衝突的結論：「Anthropic 說沒讀聊天，所以沒事」；或「研究者在程式裡找到很多檢查，所以每個人都被完整掃描」。兩者都把不同層次的證據混在一起。

比較可靠的讀法是：Anthropic 公開承認一項反詐騙測試及它所稱收集的資料類別，也承認測試程式的能力範圍比需求更廣；研究者則拆解客戶端程式，測出它能查哪些系統資訊，並捕捉到自己測試帳戶的一次伺服器往返。這些證據很重要，但仍不足以還原每個受測帳戶實際送出的完整內容與後續用途。

這個區分對所有在本機執行的 AI 客戶端都適用：看見一段程式碼，只能回答它「可能做什麼」；要回答它「對誰做了什麼、傳了什麼、保存多久」，還要有執行、網路與服務端證據。

## Anthropic 公開承認了哪些事

Anthropic 的 [Help Center 說明](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude)表示，測試在 2026 年 12 月 15 至 27 日間執行，觸及少於 10% 使用 Claude Desktop 的 Free、Pro、Max、Ultra 帳戶；Team、Enterprise、API，以及終端版 Claude Code 不在測試範圍。使用個人方案、但在公司或學校設備上登入的人，仍可能納入。Anthropic 說測試已對所有使用者關閉，並正在刪除收集的資料；官方頁面沒有提供逐帳戶名單或可獨立核對的刪除證明。

公司列出的資料類別包括雜湊後的裝置識別碼、處理器與記憶體等硬體資訊、作業系統及安全狀態、VPN 或代理使用情形、語言與時區、設備是否被遠端存取或由雇主管理，以及某些工具是否存在。Anthropic 也表示，測試沒有讀取聊天、文件或使用者輸入內容。這些是公司的公開說明，讀者應把它視為 Anthropic 對該測試的陳述，而不是外部稽核結果。

公告裡最關鍵的一句，是程式「比測試所需更廣」，可能有能力存取公司表示並未收集的資料。這承認了目的、程式能力與實際收集範圍沒有完全對齊；卻沒有因此證明所有程式可查的欄位都被送到伺服器。

## 逆向工程看到的是能力，不是每個帳戶的上傳紀錄

LiteLoaderCC 對 Windows 版 Claude Desktop 進行拆解，並於 [12 月 25 日的技術報告](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md)記錄方法與限制。研究者在自己的測試流程捕捉到伺服器回應列出 26 個檢查項目，之後的提交包含 20 個直接欄位、加密負載與硬體金鑰證明。這說明在那個測試帳戶、那個版本與那次往返中，遠端指令和資料提交確實存在；它不會告訴我們 Anthropic 對其他帳戶要求了什麼。

同一份報告也把解出的 WebAssembly 程式放進離線 harness 執行：它對測試環境做了 153 次原生查詢，產生 136 個欄位的報告。但執行程式的是普通 `node.exe`，不是 Claude；部分輸入是占位值，流程不連網也不送出報告。這組數字描述的是程式能力測試，不能當成一份真實使用者上傳給 Anthropic 的資料清單。

[Symbolic Software 的獨立逆向分析](https://symbolic.software/blog/2026-12-29-umber-finch/)追蹤了 Windows、macOS 與 Linux 路徑中的 185 個程式欄位，並指出只有 Anthropic 能確認個別帳戶是否執行檢查、伺服器要求了哪些欄位，以及公司保留了什麼。程式可在幾種作業系統查詢哪些訊號，仍不等於每個平台、每個帳戶都走過相同的執行路徑。

因此，看到「153 次查詢」或「185 個欄位」時，應先問它們是哪一種證據：靜態程式分析、研究者本機執行、研究者帳戶的封包，還是服務端對所有使用者的實際紀錄？數字本身不會自動回答這些問題。

## 把「檢查」拆成五個可驗證的問題

一個桌面客戶端的隱私審查，至少可以拆成五層：

1. **程式能力**：安裝包裡的程式可以呼叫哪些本機 API、讀取哪些裝置或工作階段訊號？
2. **啟動條件**：檢查是否只在登入後執行？是否由服務端授權、分群或遠端開關控制？
3. **伺服器要求**：服務端對某一次執行實際要求了哪些欄位？
4. **實際傳輸**：客戶端送出了哪些明文欄位、加密負載或識別資訊？哪些只是本機查詢後沒有使用？
5. **用途與留存**：服務端如何判斷、是否影響帳戶處置、資料保存多久，以及刪除如何驗證？

這五層需要不同材料：程式碼與反組譯可說明能力；版本與執行條件可界定觸發範圍；封包可觀察一次請求；只有服務端記錄、資料治理文件或獨立稽核，才可能回答群體層級的收集、用途和刪除問題。只拿其中一種材料，很容易把「能做到」誤寫成「對所有人都做了」，或把「公司說沒收」誤當成外部已證實。

> **花花的工程提醒**
>
> 加密能保護傳輸內容不被旁人直接讀取，但不會自行回答使用者同意了什麼、伺服器收到什麼、資料留多久。這些仍需要清楚的觸發說明、資料範圍與可驗證的治理紀錄。

## 這次爭議真正暴露的是透明度落差

反詐騙是合理的產品目標。大量建立帳戶、轉售帳戶或規避限制，確實可能傷害服務與其他使用者。問題在於，使用者通常只能看見桌面程式已安裝，卻不容易知道它是否等待服務端授權、授權後會查哪些本機狀態、或查到的結果以何種形式送出。

Axios 對 Mac 與 Windows 程式的檢視也指出，程式碼能力可以包含安全狀態及使用活動檢查，但它無法判定哪些電腦實際被檢查、Anthropic 收到了哪些資料或保留多久。[Axios 報導](https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool)與技術報告在這點上互相補足：前者呈現產品信任與告知問題，後者讓程式行為可被檢查；兩者都沒有服務端全體帳戶資料。

對軟體團隊而言，較好的做法不是只在隱私政策寫「可能收集裝置資訊」，而是說明目的、資料欄位、啟動條件、是否依帳戶或地區分流、保留期限和刪除方式。若程式能力大於某次測試需要，應把不需要的能力移出該流程，或至少讓使用者與管理者能檢視並控制它。

## 結論：別把可能性當成既成事實，也別把未知當成沒問題

目前能負責任地說：Anthropic 承認曾對一部分 Claude Desktop 個人方案執行反詐騙測試，公開了它所稱收集的資料類別，也承認程式能力超出測試需要；研究者則展示了更廣的本機查詢能力，並留下受限於特定版本、測試帳戶與離線環境的技術證據。公開材料仍沒有逐帳戶的完整執行、傳輸、留存與刪除紀錄。

這不是「程式被拆出來，所以每項資料都被上傳」，也不是「聊天沒被讀，所以其他檢查都不重要」。對 AI 桌面應用程式，真正有用的追問是：它能檢查什麼、什麼情況下會啟動、一次實際送出哪些資料，以及公司如何證明用途與留存符合承諾。

## Sources

- [Anthropic Help Center：Removing a fraud prevention test from Claude](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude)（官方說明；頁面標示本週更新，未標明精確發布日）
- [LiteLoaderCC：Claude 桌面端設備檢查 `umber-finch` 全流程分析報告](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md)（研究者報告；Windows 版本與測試範圍見文內，不能代表全體帳戶）
- [Symbolic Software：An Interactive Capability Map of Umber Finch](https://symbolic.software/blog/2026-12-29-umber-finch/)（2026-12-29 發布的逆向分析）
- [Axios：Claude users erupt over secret Anthropic tracking tool](https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool)（2026-12-29 更新的新聞檢視）
