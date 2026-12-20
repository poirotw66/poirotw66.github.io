---
title: "《幻獸帕魯》從 Kubernetes 搬到 GameLift，玩家存檔怎麼辦？"
description: "Pocketpair 怎麼保存遊戲進度、避免兩台伺服器同時寫入，並排查伺服器顯示正常卻無法加入遊戲的故障。"
pubDate: 2026-07-16
updatedDate: 2026-08-29
tldr:
  - "團隊把存檔放在 S3，重建伺服器時只允許一個實例寫入。監控也要檢查遊戲是否仍在運作，因為機器正常不代表玩家能連線。"
audience:
  - "評估持久遊戲伺服器與託管平台遷移的平台工程師"
  - "需要處理狀態、生命週期、IaC 與服務健康度的維運團隊"
category: "Cloud & Platform"
tags: ["架構模式","AWS","Platform Engineering","Kubernetes"]
kind: "article"
showToc: true
subtitle: "Pocketpair × AWS — Externalize State, Adapter Pattern, and Exactly-One Persistent Worlds on Ephemeral Compute"
image: "/blog/57-palworld-k8s-to-gamelift/title_image.webp"
---
儀表板全是綠燈，玩家卻進不了遊戲。Pocketpair 把《幻獸帕魯》（Palworld）官方伺服器從 Kubernetes 搬到 Amazon GameLift 後，就遇過這種狀況。機器還在跑，裡面的遊戲程序卻已經停了。

在 TGDF 2026，AWS 先介紹 GameLift，接著由 Pocketpair 平台工程師 **Keigo Yamauchi（ヤマウチ・ケイゴ）** 說明遷移過程。據他描述，每台伺服器最多約有 **128 個玩家基地**和約 **1,000 隻帕魯**。世界全天候運作，更換機器時必須保留玩家進度。

[TGDF 2026 官方網站](https://2026.tgdf.tw/)提供活動資訊。世界規模、部署時間、系統設計與故障案例來自講者分享，未公開的細節無法獨立核對。以下另用 AWS 文件說明 GameLift 的功能和壓力測試結果。

> **花花的一句話**
>
> 假設這台伺服器現在消失，下一台要去哪裡找存檔？如果舊機器又恢復了，誰還能繼續寫入？

## GameLift 替團隊接手哪些工作？

講者把自管伺服器比作買車，把託管服務比作叫車。AWS 接手部分機器維護與容量管理，遊戲團隊仍要決定如何配置資源、保護存檔和處理中斷。

[AWS 公開壓測](https://aws.amazon.com/blogs/gametech/amazon-gamelift-achieves-100-million-concurrently-connected-users-per-game/)曾模擬約 **1 億名玩家同時連線（CCU）**，每秒新增約 10 萬名玩家，每分鐘啟動超過 9,000 個運算實例。這是服務壓測的規模，不能當成 Palworld 的玩家人數或單一部署的容量保證。

### 部署與成本怎麼估？

| 項目 | 評估方式 |
| --- | --- |
| 地點 | 區域和 Local Zone 會變動，部署前查閱 [GameLift Servers service locations](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/gamelift-regions.html) |
| 費用 | 按每台機器實際承載的遊戲場次，估算機型、作業系統、地區與網路費用，也可比較 Graviton（ARM）機型 |
| 配對 | 使用 FlexMatch 時，仍需設定佇列、伺服器群組（fleet）和部署地點 |
| 延遲 | 玩家端可向各地的 UDP ping beacon 發送探測封包，量測來回時間（RTT） |

即使 CPU 使用率很低，一台機器能容納的遊戲場次也可能已滿。GameLift 可以依遊戲場次調整容量，避免還有玩家在排隊，系統卻因 CPU 負載低而遲遲不加開機器。

依[AWS 文件](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/fleets-spot.html)，Spot 比隨需執行個體（On-Demand）可能便宜 70% 到 90%，但容量隨時可能被收回，通常只會提前兩分鐘通知。GameLift 會避開中斷風險較高的機型，遊戲端仍得安排存檔、停止接收新玩家，並準備備援伺服器群組。

講者還提到，更新遊戲原本要 40 分鐘到 1 小時，後來縮短至約 8 分鐘。當時的目標是把全球部署壓到 5 分鐘以內。

## Pocketpair 怎麼保住同一個世界？

### 1. 把存檔移到 Amazon S3

遊戲啟動時從 S3 載入最新進度，運作期間定期同步，正常關機前再上傳快照。

```mermaid
flowchart LR
  Boot[啟動] -->|從 S3 載入最新存檔| Run[運行中]
  Run -->|定期同步寫入 S3| Run
  Run -->|關機快照上傳| Stop[關機 / 替換]
  Stop -->|GameLift 啟動新實例| Boot
```

團隊把檔案分成三類。現用存檔（Active Save）供玩家繼續遊戲，歷史快照（Snapshots）供故障時復原，匯出檔（Exports）則供開發者調查和除錯。

### 2. 讓轉接程式處理啟動和關機

GameLift 要求遊戲伺服器回報何時準備就緒、是否正常，以及何時結束遊戲。Pocketpair 寫了一層輕量的轉接程式（Adapter），負責和 GameLift 溝通。日後更換平台，這些差異就能集中在轉接程式處理，減少改動遊戲本身的需要。

### 3. 同一時間只讓一個實例寫入

團隊把每個世界的伺服器群組容量設為 **1**。實例意外消失時，GameLift 會重建。但如果重建期間兩個實例同時改寫同一份存檔，資料就可能損壞。因此團隊在外部限制同時執行的操作，並讓重複收到的相同要求只生效一次。

團隊也安排每 4 小時重啟一次。以下是從通知玩家到載入存檔的過程。

```mermaid
sequenceDiagram
  participant EB as EventBridge Cron
  participant L as Lambda
  participant W as Server Wrapper
  participant S3 as Amazon S3
  participant GL as GameLift

  EB->>L: 每 4 小時觸發
  L->>W: 通知存檔、告知玩家、正常關機
  W->>S3: 上傳最新存檔
  W->>GL: 程序結束
  GL->>GL: 偵測關機並啟動乾淨實例
  GL->>S3: 新實例載入存檔
```

### 4. 沿用原本的監控工具

團隊把 GameLift 指標接到既有的 CloudWatch、Slack 告警和 Grafana，維運人員可以繼續用熟悉的介面追查問題。

## 遷移後的三次故障

### Terraform 設定與發布版本不一致

CI/CD 更新容器映像時直接改了線上版本，Terraform 裡的紀錄卻還停在上一版。維運團隊下次執行 Terraform 時，就看到意料之外的變更。後來團隊改用不可變的映像摘要（digest）指定版本，並把每次發布的摘要寫回 Terraform 設定，減少實際部署與設定不符的情況。

### 儀表板正常，玩家卻進不去

原本的監控只檢查機器是否存活，沒有發現遊戲程序已經崩潰。團隊開始一起追蹤運作中的遊戲場次和玩家人數。如果世界本該持續運作，機器也正常，卻沒有任何遊戲場次，系統就自動重建。

### 社群伺服器清單不再顯示延遲

遷移後，玩家端原本用 ICMP 探測的目標已經無法反映新的部署地點。團隊改向當地的 GameLift UDP ping beacon 量測來回時間，並保留 ICMP 作為備案。

[AWS 的 UDP ping beacon 文件](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/reference-udp-ping-beacons.html)說明 UDP 更貼近多數遊戲流量，同時也建議大量 UDP ping 失敗時使用 ICMP 作為備案。這次故障無法證明 GameLift 一律封鎖 ICMP。遷移時，記得一併更新探測目標、通訊協定和備援方式。

> **花花的工程提醒**
>
> 重建測試時，讓玩家實際連回原本的世界，核對基地與帕魯是否還在。再查重建期間的寫入紀錄，確認沒有兩台機器同時更新同一份存檔。

## 遷移前的六項檢查

1. 舊機器消失後，新機器能從哪裡還原進度？
2. 啟動、健康回報和關機流程是否都由轉接程式處理？
3. 重建和重試時，什麼機制能防止兩個實例同時寫入？
4. 監控能否發現機器正常、遊戲卻已停止的狀況？
5. 部署設定記錄的是哪個映像摘要？
6. 玩家端的延遲探測目標、通訊協定和備援方式是否跟著更新？

若要把這些原則帶回一般平台工程，可接著讀[部署前模擬](/blog/25-deployment-simulation/)，建立故障與回復演練；也可比較[AWS × HoyaBit Bedrock AgentCore](/blog/56-aws-hoyabit-bedrock-agentcore/)，觀察不同工作負載如何把基礎設施責任交給託管平台。

## 主要來源

- [TGDF 2026 官方網站](https://2026.tgdf.tw/)
- [AWS：GameLift 1 億 CCU 壓測](https://aws.amazon.com/blogs/gametech/amazon-gamelift-achieves-100-million-concurrently-connected-users-per-game/)
- [AWS Docs：GameLift Servers service locations](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/gamelift-regions.html)
- [AWS Docs：GameLift Spot fleets](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/fleets-spot.html)
- [AWS Docs：GameLift UDP ping beacons](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/reference-udp-ping-beacons.html)
