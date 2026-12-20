---
title: "銀行不能停機，怎麼把單體系統拆成微服務？"
description: "從 AWS ProServ 的銀行案例看團隊如何釐清轉帳需求、分階段切換流量，並在實作前測試 API 契約。"
pubDate: 2026-07-15
updatedDate: 2026-08-29
tldr:
  - "團隊先讓新舊系統並行，再透過 API 閘道逐步分流。涉及轉帳限額等需要一致結果的操作，則交給共用服務協調。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["Enterprise AI","架構模式","AWS"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 2
kind: "article"
showToc: true
subtitle: "Decompose with Care — Architecture Patterns, Engineering Best Practices, and Hard Lessons from a Banking System Modernization Project"
image: "/blog/53-decompose-with-care-banking-modernization/title_image.webp"
---
一家東南亞銀行有超過 **2,000 萬名活躍使用者**，想把支援各種交易管道的單體平台遷移到 AWS，逐步拆成微服務。銀行要求遷移期間服務不中斷、帳務不能出錯。偏偏很多上下游系統不在專案團隊的控制範圍內，新舊系統得長期並行。

在《Decompose with Care》演講中，一位有超過 25 年金融與雲端架構經驗的 AWS ProServ 資深顧問，分享了這項專案遇到的四個難題。

> **資料來源與限制**
>
> 銀行規模、專案時程、重工比例與驗收測試時間都來自講者的說明。我沒找到可供核對的官方錄影或逐字稿，無法獨立確認這些數字。文末的 AWS 公開指引可用來核對系統拆分和漸進遷移的方法。
>
> **花花的一句話**
>
> 轉帳功能切換到新系統時，舊系統還能接到交易。兩邊怎麼知道同一位顧客今天還能轉多少錢？

關於金融業的平台設計與治理，另見[金融業 GenAI 平台工程](/blog/38-financial-genai-platform-engineering/)與[Enterprise Agentic AI 治理](/blog/39-enterprise-agentic-ai-governance/)。

## 1. 合約只寫了一句話，誰來決定驗收標準？

講者提到，光是確認合約裡一句需求的細節，就花了 **3 週**。業務、前後端與資安團隊的要求互相衝突，核心銀行 API 和前端又同時在改。資安與企業架構團隊直到後期才加入，否決了已經實作的設計。有項功能剛上線就收到 **10 多項**變更要求。

團隊因此調整了需求確認流程。

1. 一開始就找業務、前後端、維運、資安、企業架構與核心銀行團隊一起確認功能，以及安全性、效能和可觀測性等要求。
2. 先寫使用者故事和可檢驗的驗收標準，再進入細部設計。
3. 用 Amazon Q 等工具比對文件，找出遺漏與矛盾，再由有決策權的人簽核最終規格。

## 2. 每個業務概念都要拆成服務嗎？

以轉帳為例，一次操作會牽涉顧客、帳戶、限額與排程。每拆出一個獨立服務，團隊就得多維護一套部署、版本管理和整合測試。講者舉例，若一個服務只有 100 行業務邏輯，卻得寫 1,000 行樣板程式碼，就值得重新考慮。

團隊初期拆了 **5 到 6 個微服務**，後來花了不少時間處理版本相容和整合測試。講者建議，還沒釐清邊界時，先把相關功能留在同一個服務。

領域驅動設計（DDD）中的「限界上下文」（Bounded Context）提供了一個判斷方法。先確認「顧客」這個詞在同一個業務範圍內有一致的定義，再檢查不同流程是否需要各自的資料模型。

## 3. 新舊系統並行時，誰來核對轉帳限額？

團隊採用 Strangler Fig 模式，先讓請求通過 API 閘道。每完成一部分新功能，就把對應流量逐步切過去，其他請求繼續由舊系統處理。

```mermaid
flowchart TD
  Client[使用者與交易管道]
  GW[API 閘道器]
  Legacy[舊單體系統]
  NewSvc[新微服務群]
  Sync[資料一致性協調]

  Client --> GW
  GW -->|既有流量| Legacy
  GW -->|逐步分流| NewSvc
  NewSvc --> Sync
  Sync <-->|資料同步| Legacy
```

團隊把新舊系統共用的入口分成三層（3-Tier Facade）。

1. **API 閘道**決定每筆請求要送到哪一套系統。
2. **前端專用服務（Edge Service／BFF）** 依照手機 App、網路銀行等管道的需要整理結果。
3. **共用協調服務（Cross-cutting Service）** 負責需要同時查詢新舊系統的操作。例如，核對轉帳限額時，兩邊的交易都得計入。把檢查集中在這一層，可以避免各個微服務用不同方式計算剩餘額度。

## 4. AI 寫得更快，審查跟得上嗎？

引進 AI 後，程式碼審查和整合測試成了最花時間的環節。團隊採取了幾項做法。

- **先約定介面（Contract-First）**。用 OpenAPI、Swagger 或 GraphQL Schema 說明資料格式和操作，再依照這份契約讓 AI 產生模擬 API 與測試案例。
- **先提供模擬服務（Mock-First）**。後端完工前，前端就能測試整合，提早發現欄位或格式不符。
- **從第一天就執行 CI/CD**。把自動化測試、安全掃描和 API 規格差異檢查放進交付流程。
- **縮小合併請求（MR）**。用提示詞範本和專案指引約束 AI 產出，把每次變更控制在審查者看得完的範圍。結對寫程式時，兩人也能邊寫邊審。

關於如何把這些檢查放進開發流程，可參考[Harness Engineering／Vibe Coding 護欄](/blog/49-the-new-sdlc-with-vibe-coding/)。

## 講者報告的成效

講者表示，團隊的重工減少 **40% 到 70%**，使用者驗收測試（UAT）時間縮短 **30% 到 50%**。團隊同時改了需求簽核、服務劃分與測試流程，無法只靠這組數字判斷其中一項做法的效果。

## 遷移前可以先問的七個問題

1. 業務、資安、企業架構、維運與核心銀行團隊是否參與初期決策？
2. 誰負責簽核驗收標準？
3. 同一個服務裡，大家對「顧客」和「帳戶」的定義一致嗎？
4. 如果新服務出錯，閘道能把流量切回舊系統嗎？
5. 誰負責確保新舊系統算出的轉帳額度一致？
6. 在大量實作前，是否已有介面契約、模擬服務、測試和安全掃描？
7. 合併請求是否小到能逐項審查？AI 是否有明確的專案指引？

> **花花的工程提醒**
>
> 先挑一筆轉帳，從手機送出請求開始，追到新舊系統各自的限額檢查。若團隊說不清楚哪一步出錯時該怎麼復原，就先把這段流程測清楚，再擴大分流。

## 方法來源

- AWS ProServ 議程《Decompose with Care》— 本文案例敘事與數字的原始現場來源；公開錄影／逐字稿未檢得
- [AWS Prescriptive Guidance：Decomposing monoliths into microservices](https://docs.aws.amazon.com/pdfs/prescriptive-guidance/latest/modernization-decomposing-monoliths/modernization-decomposing-monoliths.pdf) — 服務拆分、領域邊界與遷移模式
- [AWS Prescriptive Guidance：The strangler fig pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/modernization-aspnet-web-services/fig-pattern.html) — 漸進替換、代理與回退思路
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) — Contract-First 與介面漂移檢查的規格背景
