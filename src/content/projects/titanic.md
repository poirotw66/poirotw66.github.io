---
title: "Titanic：Kaggle 生存預測與特徵工程"
description: "Kaggle 鐵達尼號生存預測完整實作：研究、漸進式特徵工程、CatBoost 與 RF 集成。Public LB 0.81578。"
pubDate: 2026-07-06
updatedDate: 2026-12-12
tldr:
  - "Kaggle 鐵達尼號生存預測完整實作：研究、漸進式特徵工程、CatBoost 與 RF 集成"
  - "Public LB 0.81578"
  - "Kaggle · CatBoost · Feature Engineering · StratifiedKFold"
  - "三條 pipeline 公開分數相同，預測有差異"
audience:
  - "想了解專案架構、技術選擇和實作成果的工程師、技術主管與產品團隊。"
  - "正在評估技術方案，想參考實作經驗與成果數據的讀者。"
tier: lab
labZone: competition
subtitle: "Kaggle · CatBoost · Feature Engineering · StratifiedKFold"
metrics:
  - "Public LB 0.81578"
  - "pandas · CatBoost · sklearn"
  - "891 train / 418 test"
impact: "三條 pipeline 公開分數相同，預測有差異"
image: "/blog/37-kaggle-titanic-survival-prediction/title_image.webp"
---


[Kaggle Titanic](https://www.kaggle.com/competitions/titanic) 是入門表格分類的經典練習：依乘客特徵預測是否生還。本專案走完 **研究 → 漸進實作 → 提交 → 收尾** 的完整 ML 小循環，最終 **Public LB 0.81578**。

完整方法論與逐步教訓請見部落格文章：**[Kaggle Titanic：從 0.74 到 0.816，特徵工程比調參重要](/blog/37-kaggle-titanic-survival-prediction/)**。

---

## Context（情境）

訓練集有 891 名乘客，測試集有 418 名。模型要預測每個人是否生還，分數就是預測正確的比例（Accuracy）。我想釐清一個問題：加入新特徵後，交叉驗證（CV）分數變高了，為什麼公開排行榜（LB）的分數有時反而下降？

## Challenge（痛點）

- 早期 Tier 1 特徵 + 換模型（RF → CatBoost → voting）只能推到 LB ~0.78，CV 卻常高於 LB。
- 直接對 `Deck` 做獨熱編碼，或在交叉驗證之前就用全部資料估算缺失值，都可能讓折外預測（OOF）的分數過於樂觀，實際提交時分數反而下降。
- Optuna 把 CV 拉到 0.847，Public LB 反而降到 0.794。
- 把 Notebook 改寫成程式時，是否分開訓練縮放器和編碼器，會讓交叉驗證分數相差約 7%。

## Solution（架構＋做法）

單一入口 `train.py`，模組化 `features_*.py`：

```
data/train.csv, test.csv
    → features_kaggle815.py   (Step 5 — 815 notebook 特徵)
    → features_geeky837b.py   (Step 7b — 嚴格 ipynb 移植)
    → CatBoost / RF + StratifiedKFold
    → submission_step_blend.csv（預設：兩路存活機率平均）
```

| 提交檔 | 方法 | CV | Public LB |
| ------ | ---- | --- | --------- |
| `submission_step5.csv` | 815 notebook FE + CatBoost | 0.824 | **0.81578** |
| `submission_step7b.csv` | Geeky 嚴格移植 + RF | 0.836 | **0.81578** |
| `submission_step_blend.csv` | 兩路機率平均 | 0.833 | **0.81578** |

**這裡主要介紹 Step 5**。我也試著把兩個模型預測的生還機率取平均。和 Step 5 相比，有 6 名乘客的預測結果改變了，排行榜分數卻一樣。只看總分，無法知道哪幾筆改對了。

### 快速開始

原始碼目前未公開提供；以下指令說明當時的執行方式，需要取得專案後才能使用。

```bash
pip install -r requirements.txt
python train.py              # 預設 blend
python train.py --step 5     # CatBoost 單模
python train.py --step 7b    # RF 嚴格移植
```

## Impact（量化成效）

- **Public LB 0.81578**，較性別 baseline（~0.765）提升約 5 個百分點。
- Step 5 成熟特徵配方單獨將 LB 從 ~0.782 拉到 0.816（約增加 3.4 個百分點）。
- 三份提交在公開排行榜上**同分**，但這不代表它們對每位乘客都做出相同預測。

## 關鍵教訓

1. **特徵工程 > 調參** — 這次改用 Step 5 的特徵，效果比調整模型參數更明顯。資料少時，Optuna 可能選出只適合某幾次切分的參數。
2. **CV 高 ≠ LB 高** — 交叉驗證用的是 891 筆訓練資料，排行榜則用另一批乘客評分，兩邊的結果可能不同。
3. **重現原始流程** — 連縮放器和編碼器的訓練方式都要核對，否則交叉驗證分數可能相差約 7%。
4. **知道何時停** — 本次以 0.81578 收尾，後續改用固定切分比較。

## 六筆預測改變，要怎麼重查？

先用 PassengerId 對齊兩份提交，確認沒有重複或缺漏，再計算標籤不同的列數。假設乘客 A 從 0 改成 1、B 從 1 改成 0，兩份檔案預測生還的總人數完全相同。缺少真值時，兩筆都可能改對，也可能都改錯。公開分數無法指出是哪幾位乘客。

| 想隔離的影響 | 固定項目 | 比較方式 |
| --- | --- | --- |
| Step 5 特徵 | 模型、切分、種子 | 逐組移除特徵，記每折正確率差 |
| 集成 | 相同的折外預測與門檻 | 比較單模型與混合後翻轉的列 |
| 同行者資訊 | 特徵與模型 | 另以同行群組切分，觀察落差 |

這是後續消融設計。若提升集中在單一折，我會先檢查該折的乘客組成，再決定是否值得保留更複雜的模型。

## 延伸閱讀

- 程式碼與文件：原始碼未公開提供
- 完整實戰紀錄：[部落格文章](/blog/37-kaggle-titanic-survival-prediction/)
- 評估與離線指標脫鉤的類比：[部署模擬與評估覺醒](/blog/25-deployment-simulation/)
