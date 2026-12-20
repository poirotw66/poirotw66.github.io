---
title: "Agent Skills 論文精讀：版本限定外掛遷移的回溯評估"
description: "加了升級指南，AI 代理給外掛的遷移建議平均多拿 4.92 分。但建議拿滿分，程式就能順利升級嗎？從三個評分案例看哪些地方還要實際驗證。"
pubDate: 2026-09-27
updatedDate: 2026-09-27
tldr:
  - "研究者抽出 16 題，收集 64 份回答、328 筆逐項評分。GLM-5.3-Flash 給有技能輔助的建議平均 98.75 分，沒有輔助的建議平均 93.83 分，相差 4.92 分。"
  - "六題進步，兩題退步，八題兩邊都拿滿分。光是 S1 就進步 42.5 分，拿掉這題後平均差距縮到 2.42 分。"
  - "S11 的目錄檢查拿了滿分，實際測試卻漏掉一個邊界情況。換另外兩個模型評分，平均分數也有提升，仍缺少獨立的人工驗證。"
  - "公開資料能用來核對原始回答、重算分數。作者沒有真的完成整套外掛遷移，也沒測試其他框架。"
audience:
  - "想讓 AI 代理協助維護特定版本外掛的工程師與平台團隊"
  - "設計程式代理評測、評分標準和人工覆核流程的研究者"
tags: ["Paper Reading", "AI Agent", "Evaluation", "Software Engineering", "Agent Skills"]
image: "/paperReading/75-agent-skills-version-specific-plugin-migration/title_image.webp"
field: "AI Agent"
difficulty: "intermediate"
showToc: true
topics:
  - agent-evaluation-observability
  - tool-use-coding-agents
paper:
  title: "Evaluating Agent Skills for Version-Specific Plugin Migration: A Retrospective Study"
  authors:
    - "Beiming Liu"
    - "Haihao Li"
    - "Minjie Chen"
    - "Ning Chen"
    - "Yiran Wang"
    - "Jiming Ye"
    - "Puzhao Zhang"
    - "Tongtao Wang"
    - "Sheng Gao"
    - "William Jin"
    - "Weihao Mu"
    - "Chengzhi Liu"
    - "Yucheng Xia"
    - "Guangren Wang"
    - "Chaoyang Fan"
    - "Changfeng Huang"
    - "Xunming Lin"
    - "Yuanjie Shen"
  year: 2026
  venue: "arXiv cs.SE preprint v1, submitted 2026-09-24; peer-review status not established"
  links:
    pdf: "https://arxiv.org/pdf/2609.30120v1"
    arxiv: "https://arxiv.org/abs/2609.30120"
    code: "https://github.com/oh-my-dsh/dsh-plugin-upgrade-skill"
series:
  id: "agent-systems"
  title: "Agent 系統與評估"
  part: 1
  totalParts: 1
---

## 90 秒掌握論文

- **問題**：版本升級建議必須遵守目標版本的 API、資料責任、安全邊界與生命週期契約。Agent 能提出聽起來合理的遷移步驟，但若沒有檢查精確邊界或實際可呼叫介面，答案仍可能錯。
- **核心洞見**：先看評審為什麼給分，再對照目標版本的實際要求。作者拿出原始回答和逐項評語，挑出一部分人工覆核，還寫了小程式檢查其中幾個假設。
- **關鍵證據**：研究者用 16 道靜態遷移任務，共收集 64 份報告、328 筆評分。加入技能後，GLM-5.3-Flash 給的平均分從 93.83 升至 98.75，相差 4.92 分，按題目重抽樣的 95% 區間為 0.31 到 10.86 分。16 題中有 6 題進步、2 題退步，另 8 題兩組都拿滿分。拿掉進步 42.5 分的 S1，平均差就只剩 2.42 分（表 1、圖 3、附錄 A）。
- **主要限制**：研究只回顧一套外掛框架，題目在開發期間就已經看過。評審只看書面診斷，沒有檢查代理能否真的改好外掛，在新版本上順利執行（第 3、4.1、7 節）。

我最想知道的是，評審給了滿分，維護者能不能放心照做？第 11 題剛好留下了可以核對的反例。
本文依據 2026-09-24 提交的 arXiv v1 cs.SE preprint；其同儕審查狀態未獲確認。

## 先前方法限制：為什麼遷移建議不能只看分數？ / Prior approach limitation

軟體遷移不是把舊名字替換成新名字。維護者要知道目標版本到底公開哪些 API、誰負責產生或保留資料、路徑邊界怎麼定義，以及程序何時必須結束。外掛框架把這些問題拆散在載入、認證、事件、渲染與 shutdown 等不同契約上。模型即使提到正確版本或版本卡，也可能推薦不可用的 API，或漏掉一個讓修補失效的邊界條件（Introduction；Section 3.1）。

代理技能（agent skill）把操作說明、參考資料和工具包在一起，方便代理隨時載入。它可能讓代理更快查到特定版本的資訊，也可能夾帶過時步驟。本文研究的是已推出的 dsh 外掛升級技能。提供這份技能後，代理的診斷報告能多拿幾分？多拿的分數有沒有反映出建議更符合新版要求？（第 1–2 節）

這份技能同時附上升級卡、特定版本資訊和操作流程。S1 甚至明訂，回答能對應到升級卡就有分。實驗沒有另外安排只讀原始文件或只看通用流程的組別，所以分不出來，究竟是查得到版本資料有幫助，還是照著步驟做有幫助（第 3.1、5.2、7 節）。

## 核心直覺：從總分回頭核對每一項承諾

一份遷移建議裡，每句話都可能有待查證。那個 API 在新版還能呼叫嗎？資料由哪個元件保存？計時器會不會讓程式一直關不掉？評審按項目給分，再由程式依權重算出 0 到 100 的總分。這個分數適合比較同一批題目的表現，程式真正跑起來會怎樣，還得另外測（第 4.1 節）。

本文用「契約檢查」指回到答案依賴的可觀察條件：呼叫 public API 是否可行？`..` 是否能逃離 root？測試只檢查提議還是實際跑過？清理函式是在 host unmount 時觸發，還是在仍掛載的 probe 中就得讓 process exit？這些條件比抽象地問「答案看起來完整嗎」更能區分可用建議與得分很高的錯誤答案。

作者保留了全部 328 筆原始評分，先統計評審怎麼打分，再把各項標準對應到軟體的具體要求。他們知道原始分數後，才挑出少量回答覆核並測試。這樣可以找出評審漏看的錯誤，卻無法估計全部回答裡有多少同類錯誤（第 4.2、4.4、6.1 節）。

## 具體例子：S11 的目錄檢查為什麼拿了滿分還出錯？

S11 是全文最清楚的 worked example。任務要求相對路徑不能離開允許目錄。附 skill 的回答提出一個詞法 predicate：接受空字串，或接受非 absolute、且不以「兩個點加 path separator」開頭的相對路徑。這看起來像防止 `../` traversal，但它沒有拒絕剛好等於 `..` 的輸入。

1. **輸入**：系統有一個被允許的 root，例如 `/workspace/plugins`，答案需要判斷使用者提供的 path 是否留在 root 內。
2. **中間表示**：實作先把候選 path 對 root 做 relative calculation。輸入剛好是 root 的 parent 時，結果字串是 `..`；更深層 ancestor 會帶有類似 `../` 的 prefix。
3. **決策**：predicate 只排除以 `..` 加 separator 開頭的字串，所以 `../child` 被拒，但字串 `..` 本身不符合被排除的形狀，遂被接受。
4. **結果**：可執行探針在 Node 的 POSIX 和 Windows path algorithms 中都觀察到 parent/ancestor escape。七類宣告 lexical inputs 中，兩種平台合計測的例子有 2 個不如預期，其餘 12 個 control cases 如預期。這只驗證 predicate，不等於驗證 HTTP route、原生 Windows filesystem 或 symlink resolution。
5. **最可能的誤讀**：把 rubric full credit 當成 containment 已驗證。原始 judge 的確給這個 criterion full credit；bounded review 把 criterion 調為 partial、整份答案從 90 降到 80。是否可被利用還取決於周圍 route，paper 的 probe 沒有執行該 route（Figure 1；Sections 4.5、5.2）。

![原創說明圖：字串 `..` 通過 prefix 式 guard，卻指向允許 root 的 parent。](/paperReading/75-agent-skills-version-specific-plugin-migration/figure-1-explainer.svg)

*Bloss0m 原創 Figure 1 解說圖，依據論文 Figure 1、Sections 4.5 與 5.2 重畫概念而非複製論文圖。原論文位置：[Figure 1 anchor](https://arxiv.org/html/2609.30120v1#S1.F1)。原圖未重用：arXiv 頁面標示的是投稿用 perpetual non-exclusive license，未見 Figure 1–3 的明確 Creative Commons reuse license。*

這個反例不影響原始平均分的算法，卻提醒我們要小心解讀。原始評分有 91.5% 給了滿分。就算多位評審意見一致，仍可能一起漏看同一個邊界條件（第 5.3 節）。

## 方法：哪些資料可以放在一起比較？

作者把不同時期累積的資料分成三批。每批用的題目、評審、計分方式和留下的紀錄都不同。下文只用第一批估算平均差距，其他兩批留作參考（第 3.2–3.3 節、附錄 B）。

| 證據層 | 資料與角色 | 這裡如何使用 |
| --- | --- | --- |
| 主要比較 | 固定亂數種子 20260915，從 22 題分層抽出 16 題。有無技能各答兩次，共 64 份報告、328 筆逐項評分 | 比較平均分和逐題差異，再看覆核及更換評審的影響 |
| 歷史資料 | 五種舊設定，題數有 56、23、21 或 22 題，評分方式、重複次數和環境各異 | 只在相同設定內比較 |
| 補充資料 | 新的 Qwen 16 題測試，以及後續三輪 GLM-5.3 測試 | 部分缺原始回答，部分換過評審，無法當成獨立重現 |

Focal S16 是這批實驗的名稱，和編號 S16 的那道題無關。16 題中，5 題要讀程式判斷是否符合規格，7 題問執行環境或用戶端 API，3 題問發布與安裝，1 題問 Cordis 設定。14 題用英文，2 題用中文。固定亂數種子可以重現抽題結果，但這批題目在開發期間就已曝光。計分時，有無技能各答兩次，先在組內取平均，再逐題相減，最後把 16 題的差值等權平均。研究者按題目重抽樣 10,000 次，所得區間只描述這批題目的變異（第 4.1 節）。

![原創說明圖：從 22 題抽出 16 題，經兩個條件與重複評分後形成 64 份回答和三條分析路徑。](/paperReading/75-agent-skills-version-specific-plugin-migration/figure-2-explainer.svg)

*Bloss0m 原創 Figure 2 研究流程圖，依據論文 Figure 2、Sections 3–4 呈現 focal cohort；不含論文圖像素材。[原論文 Figure 2 anchor](https://arxiv.org/html/2609.30120v1#S4.F2)。原圖 reuse 權利未獲明確授權，故本文以原創圖說明流程。*

評審逐項給出判定和理由。通過拿全分，部分符合拿一半，不符合或漏答拿零分。程式再依權重和評分上限算出總分。只要題目要求說明驗證方法，寫清楚打算跑哪些測試就能拿分。至於測試有沒有真的跑過，光看分數無從得知（第 4.1 節）。

## 結果一：平均多了 4.92 分，哪些題目進步最多？

| GLM-5.3-Flash 評分方式 | 無技能平均 | 有技能平均 | 差距 | 按題目重抽樣的 95% 區間 |
| --- | ---: | ---: | ---: | ---: |
| 原始評分 | 93.83 | 98.75 | +4.92 | [0.31, 10.86] |
| 只採用 S11 的覆核結果 | 93.83 | 98.44 | +4.61 | [−0.23, 10.63] |
| 採用全部已覆核的結果 | 93.05 | 98.44 | +5.39 | [0.00, 11.80] |

表 1 第一列列出原始分數。後兩列只調整覆核過的少數項目，目的是看平均分對評分變動有多敏感。原本的差距是 4.92 分，區間下限大於零。再看圖 3，六題進步、兩題退步，其餘八題兩邊都拿了 100 分，已經沒有進步空間。S1 一題就進步了 42.5 分。去掉它，剩下 15 題的平均差距縮到 2.42 分（第 5.1 節、附錄 A）。

![原創說明圖：S1 的 +42.5、五個較小改善、兩個 −5 退步，以及 8 個 100 分天花板平局。](/paperReading/75-agent-skills-version-specific-plugin-migration/figure-3-explainer.svg)

*Bloss0m 原創 Figure 3 任務集中度圖，將論文 Figure 3、Table 1 和 Appendix A 的 task-level 結果整理為讀者導向示意；不是原圖複製。[原論文 Figure 3 anchor](https://arxiv.org/html/2609.30120v1#S5.F3)。Figure 3 原圖 reuse 授權未明確，本文以原創圖表達同一項公開數據。*

只有八題的配對差值不為零。符號等級檢定的近似 p 值為 0.0797。列舉正負號的全部組合後，落在尾端的比例為 20/256，也就是 0.0781。每次拿掉不同的一題重算，16 次平均差都仍為正，從 +2.42 到 +5.58 分。可見少掉任何一題都不會讓結果反轉，但題目組成會明顯影響差距大小（第 4.5、5.1 節）。

舊設定下的平均差距從 −3.07 到 +10.67 分都有。題庫、重複次數、評審、環境和逾時處理方式各不相同，不能合併計算。新一輪 Qwen 測試多了 6.72 分，區間很寬，又缺少原始答案和評分理由。後三輪 GLM-5.3 的進步幅度中位數是 1.59 分，但第三輪換了評審。這些結果只能作為背景資料（附錄 B）。

## 結果二：安全檢查拿滿分，還有哪些問題？

作者事後把評分項目分成六類，分別看版本是否適用、API 與資料歸屬、生命週期與部署順序、安全與邊界、失敗原因，以及證據來源和驗證方式。表 2 先列無技能組，再列有技能組。版本類拿滿分的項目從 8/12 增至 12/12，API 與資料歸屬從 35/46 增至 45/46。安全與邊界、失敗原因兩類，兩組都拿了滿分。每項只歸入一類，這份分類沒有經過獨立驗證（第 4.4 節、表 2）。

各類的項目數不同，同一題也可能橫跨好幾類，因此不能據此替難度排名。安全與邊界雖然 10 項都拿滿分，S11 的問題卻仍在。表格統計的是評審給分的次數，實際符合要求的項目有多少，還得逐項核對（第 5.2、6.1 節）。

S6 則是沒有技能的那組分數被高估。回答正確建議移除舊的防禦性程式碼，卻把資訊事件的處理全歸給宿主程式，還建議使用一個未說明適用條件的附加寫入方式。覆核後有兩項改判，從 87.5 分降到 62.5 分。有技能組分清了誰產生事件、誰保留資料、哪些公開介面不能用，維持 100 分。覆核 S6 讓分差變大，和 S11 剛好相反。這三項爭議來自刻意挑出的十份回答中的兩份，不能用來估算整體錯誤率（第 4.2、5.2 節）。

S18 的評分標準比題目更窄。題目只說測試卡住了，回答建議卸載宿主程式。評分標準卻要求宿主仍掛載時，計時器也不能阻止程序結束。作者用子程序重建一個會反覆排程的計時器。只定義清理函式卻不呼叫，程序就得等監控程式強制停止。卸載時取消計時器，或每次排程都呼叫 `unref`，程序就能自行結束。如果還有其他活動中的控制代碼，只對第一個計時器呼叫 `unref` 仍然不夠。這次沒有直接執行原外掛，所以部分得分只能說明建議沒符合那條較窄的標準，不能斷定它解決不了原本的問題（第 4.5、5.2 節）。

## 成本分析與評審比較：多用了多少 token，換人評分還有差嗎？

作者請另外兩個模型重評全部 64 份報告。兩者收到相同的提示、評分標準和文件摘錄，看不到分組標籤與舊分數。不過，有技能組的 32 份報告中，有 18 份自己提到用了技能。Claude 分成 16 次獨立對話，每次評 4 份。GPT-5.5 則在同一次對話裡依序評完 64 份。因此差異可能同時來自模型和評分流程（第 4.3 節、附錄 C）。

| 評審（表 3） | 無技能 → 有技能 | 平均差距 | 按題目重抽樣的 95% 區間 | 與 GLM 逐項評分的一致率 |
| --- | ---: | ---: | ---: | --- |
| GLM-5.3-Flash（original） | 93.83 → 98.75 | +4.92 | [0.31, 10.86] | — |
| Claude Opus 5.5 | 87.19 → 97.81 | +10.63 | [3.44, 19.14] | 91.8%，weighted κ=0.64 |
| GPT-5.5 | 93.28 → 99.38 | +6.09 | [1.56, 11.09] | 95.7%，weighted κ=0.72 |
| 三位評審的平均 | 91.43 → 98.65 | +7.21 | [1.98, 13.46] | 不適用 |

兩個模型都給有技能組更高的分數，分差也都超過原本的 4.92 分。原評審在 328 項裡有 300 項給滿分，因此要搭配排除偶然一致影響的加權 κ 來看。Claude 和原評審有 301 項相同，GPT 有 314 項相同。兩者彼此有 297 項相同，κ 為 0.57。三個模型都用同一份評分標準和提示，可能一起漏看問題。外掛作者知道原始評分後才覆核其中 56 項，也無法取代獨立盲評（第 5.3、7 節）。

再看這 64 次執行的用量。無技能組的 `subagent_tokens` 合計 3,185,993，有技能組為 12,320,379，是前者的 3.87 倍。各題耗時加總從 9,446 秒增至 11,450 秒，約為 1.21 倍。紀錄沒有分開列輸入、輸出和快取，不能直接換算帳單。部分任務同時執行，加總時間也不等於人實際等了多久。分數和用量都變高了，真正修好的外掛有沒有變多，研究沒有測（第 5.3 節）。

## 證據地圖 / Evidence map：資料支持什麼、停在哪裡

| 論文或本文主張 | 支持它的證據 | 解讀邊界 |
| --- | --- | --- |
| 有技能組平均分較高 | 表 1、圖 3、16 題配對結果 | 一半題目兩組都滿分，S1 影響很大，題庫曾曝光，執行順序也沒有隨機分派 |
| 評審可能漏看規格錯誤 | S11 的條件測試、圖 1、第 4.5 和 5.2 節 | 只測了判斷條件，沒有測整條請求路徑、符號連結或實際外掛 |
| 換評審會改變分差 | 表 3 的 +4.92、+10.63 和 +6.09 分 | 三位評審都是語言模型，評分標準也未經獨立驗證 |
| 提供技能時記錄到的用量較高 | 第 5.3 節記錄的 token 用量是未提供技能時的 3.87 倍 | 不能直接推算帳單或成功遷移一次的費用 |
| 評分要對照實際操作要求 | S6 的資料責任、S11 的目錄範圍、S18 的程序結束條件 | 這是從案例整理出的覆核方向，還沒驗證能否通用 |

這篇論文讓讀者能從總分一路查回題目、回答、評語和用量，再用小型測試驗證其中幾項主張。它沒有實際測量代理修好外掛的比例，也沒有請獨立評審逐項確認所有分數（第 1、6、7 節）。

## 威脅、限制與外部效度 / Threats and external validity

- **分數代表什麼。** 部分項目只要引用對應的升級卡或版本資料就能得分。按關鍵字評分和按語意評分，即使都換算成百分制，衡量的也未必是同一件事（第 3.3、7 節）。
- **兩組能否公平比較。** 技能和題目的開發者有部分重疊，抽題前也已接觸過題庫。兩組沒有分開用容器隔離，工作區路徑不同。模型名稱來自系統紀錄，未獨立核實後端權重（第 4.1、7 節）。
- **樣本有限。** 每組每題只答兩次，16 題中有 8 題兩組都滿分。不同題目可能源自同一事件，重抽樣時卻視為獨立。人工覆核只挑了已知結果的部分案例，其他評分仍有不確定性（第 4.2、4.5、7 節）。
- **評審可能有共同盲點。** 三個模型共用評分標準，每種設定只評一次，對話安排也不同。參與開發的外掛作者看過分數後才覆核，沒有另外留下獨立的逐項評分表（第 4.3、7 節）。
- **結果能用在哪裡。** 主要比較只看一套外掛框架的書面報告。公開紀錄能重算分數，但模型和相依套件會更新，重跑未必能得到同樣的回答（第 7–8 節、附錄 D）。



## Bloss0m 工程判斷：什麼時候適合用？

我會把技能當成一份查得到出處的升級指南。要決定修補能不能合併，還是得回頭看實際執行結果。

從這三個案例，我會在審查時多問幾個問題。

1. 新版真的公開了建議使用的方法嗎？誰產生事件、誰寫入資料、誰負責保留？S6 就算說對版本，也弄錯了資料流向。
2. **邊界值**：測試正向子路徑外，也要測 exact parent、ancestor、prefix sibling、empty path 與平台差異。S11 的漏洞只有在 `..` 這個精確值上暴露。
3. 程序需要在什麼時候結束？像 S18，等宿主卸載後才清理計時器，和宿主仍掛載時程序就能退出，是兩種不同要求。

這套讀法適合比較版本知識、追查得分原因，或找出該交給人和程式重驗的項目。若想知道上線後能少多少缺陷，或換個外掛框架還有沒有效，就得事先設計比較組，分別提供原始文件或通用流程，安排隨機盲評，並在固定版本的宿主環境實際執行修補（第 6.2、8 節）。

> **花花的工程提醒**
>
> 「我會跑測試」和「CI 已經跑過測試」要分開記。再把評審分數、個別條件的測試結果和整套外掛的執行結果分開，日後才知道進步的是哪一項。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 2026-09-27，[官方 GitHub artifact](https://github.com/oh-my-dsh/dsh-plugin-upgrade-skill) 可公開瀏覽，repository 標示 MIT license。公開 tree 包含 benchmark task fixtures、各配置的 outputs/results、paper audit records、scripts 與 generated summaries。論文 Appendix D 指出，focal archive 的選擇、schedule、execution order、原始報告和判斷、aggregate scores、paired analysis 與早期 targeted review 均有留存；新增 review 把 frozen selection、criterion verdicts 和 replacement score 獨立保存。

這使研究者能沿存檔資料檢查 task/report coverage、核對報告 hash，並透過 `paper/scripts/summarize-submission-evidence.mjs` 重算 review sensitivities 與 historical resource summaries，或執行 `--check` 檢查已提交 summary。本文沒有重跑模型，也沒有重新執行 benchmark tasks。Model/provider state 會變，論文也明確記載身份驗證缺口、missing raw artifacts 和待補聲明；公開檔案可讓 focal recorded endpoint 重算，不表示能重新生成相同 64 份回答或完成 16 個 live migration。

所謂 artifact availability 應按證據層閱讀：focal archive 充分到可追溯報告和原始 criteria；補充 Qwen cohort 的回答與 judge reasoning 不在 repository，無法 exact rerun；future model reproduction 受服務版本和環境影響。MIT repo license 是程式與 artifact 專案授權資訊，與本文不重用 arXiv Figure 1–3 的圖像版權判斷分開處理。原論文圖只引用其 anchor，不複製其像素；本文的三張 SVG 是 Bloss0m 原創教學圖，完整 inventory 也在指定 asset directory。

## 三個重點

1. 研究評的是升級建議寫得好不好。外掛能不能在新版上跑，還要另外測。
2. 平均多了 4.92 分，去掉 S1 後只多 2.42 分。八題兩組都滿分，S11 更顯示滿分仍可能漏掉邊界問題。
3. 換兩個模型來評，有技能組的分數仍然較高，但差距各不相同。三個模型都用同一份標準，仍需要獨立覆核。

## 延伸閱讀 / Related reading

- [Trajectory-Aware Benchmark Subset Selection（Paper Reading #67）](/paper-reading/67-trajectory-aware-benchmark-subset-selection/)：如何看 benchmark 子集選擇和任務集中度。
- [Agentic Configuration Management（Paper Reading #74）](/paper-reading/74-agentic-configuration-management/)：版本、runtime provenance 和 agent system governance 的另一個軸線。

## Primary sources

- Liu et al., [Evaluating Agent Skills for Version-Specific Plugin Migration: A Retrospective Study, arXiv:2609.30120v1](https://arxiv.org/html/2609.30120v1), submitted 2026-09-24. 本文主要引用 Figures 1–3、Tables 1–3、Sections 3–8 與 Appendices A–D。
- Authors' [artifact repository](https://github.com/oh-my-dsh/dsh-plugin-upgrade-skill)：benchmark、results、paper audit material 與 scripts；repository 表示 MIT license。
