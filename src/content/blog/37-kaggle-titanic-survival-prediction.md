---
title: "Kaggle Titanic：從 0.74 到 0.816，特徵工程比調參重要"
mobileLead: "排行榜分數提高時，先對照交叉驗證結果。兩者走向不一致，就該檢查特徵和驗證方式，再決定是否繼續調參。"
description: "我用了兩套特徵、CatBoost 和隨機森林預測鐵達尼號乘客生還率。交叉驗證和公開排行榜給出不同答案時，我怎麼決定留下哪一版？"
pubDate: 2026-07-06
updatedDate: 2026-11-16
tldr:
  - "換了特徵後，公開排行榜分數從 0.782 升到 0.81578。用 Optuna 調參雖然讓交叉驗證分數提高，排行榜分數卻掉到 0.794。"
audience:
  - "對 AI Engineering、實作方法與技術決策感興趣的工程師及產品團隊。"
  - "想知道產品實際能做什麼、該怎麼用的讀者。"
category: "AI Engineering"
tags: ["Machine Learning","Data Engineering","AI"]
kind: guide
showToc: true
subtitle: "891 筆訓練資料、418 筆測試資料，為什麼三種做法都拿到 0.81578？"
image: "/blog/37-kaggle-titanic-survival-prediction/title_image.webp"
---
![Kaggle Titanic 生存預測 — Public LB 0.81578](/blog/37-kaggle-titanic-survival-prediction/title_image.webp)

參加 Kaggle 的 [Titanic - Machine Learning from Disaster](https://www.kaggle.com/competitions/titanic)，我碰到最難的問題是怎麼挑最後一版模型。有一版在本機交叉驗證（CV）拿到最高分，送上公開排行榜（Public LB）後，反而輸給調參前的版本。

競賽要求根據乘客資料預測誰能生還，以答對的比例（accuracy）計分。訓練集只有 891 筆，測試集有 418 筆。下面記錄每一步改了什麼，以及我最後為什麼停在 **0.81578**。原始碼目前沒有公開，[Lab 專案頁](/projects/titanic/)有精簡摘要。

> **花花的一句話**
>
> 同樣拿到 0.81578，兩個模型猜對的乘客可能不一樣，喵！🐾
>
> **花花的工程提醒**
>
> 固定交叉驗證的分組，保留每筆預測。排行榜同分時，逐筆比對才知道兩個模型在哪裡意見不同。

## 哪些欄位值得先看？

這是一道小樣本的表格二元分類題。我先從訓練資料整理出幾個線索。

| 特徵 | 觀察 | 含義 |
| ---- | ---- | ---- |
| `Sex` | 女性生還率 ~74% vs 男性 ~19% | 「婦女幼兒優先」政策 |
| `Pclass` | 1 等 > 2 等 > 3 等 | 艙等與逃生資源相關 |
| `Name` | 含 Mr/Mrs/Miss/Master 等稱謂 | 可萃取 `Title`，代理年齡與社會角色 |
| `Cabin` | 訓練集 77% 缺失 | 先想辦法推估甲板位置，再決定如何編碼 |

如果只看性別，把女性全判為生還、男性全判為罹難，分數約為 **0.765**。排行榜上也有 1.0 的滿分，但這道題能從歷史紀錄查到答案，滿分未必反映模型能力。相關討論見 [How top LB got their score](https://www.kaggle.com/tarunpaparaju/how-top-lb-got-their-score-use-titanic-to-learn)。

我從常用的稱謂（Title）、家庭人數（FamilySize）、年齡與票價缺值填補做起，用 `StratifiedKFold` 分成五組，搭配 CatBoost 和隨機森林（RF）比較結果。每次修改後都提交一版，方便對照本機和排行榜的分數。

## 七輪實驗和一次集成

| 步驟 | 改動 | 五折 CV | 公開榜 | 觀察 |
|---|---|---|---|---|
| 1–2 | 基本特徵、獨熱編碼和 RF | 約 0.83 | 0.74–0.75 | 直接把甲板欄位做獨熱編碼，測試集表現不穩 |
| 3–4 | CatBoost、軟投票 | 約 0.83 | 0.77–0.78 | 換模型後略有進步 |
| 5 | 815 筆記本的特徵搭配 CatBoost | 0.824 | **0.81578** | 比上一步多約 3.4 個百分點 |
| 6 | 沿用步驟 5 的特徵，用 Optuna 調參 | 0.847 | 0.794 | CV 上升，公開榜下降 |
| 7 | 簡化 Geeky 教學的目標編碼流程 | 0.763 | 0.734 | 前處理和原作有落差 |
| 7b | 依照 Geeky 筆記本重做前處理，再用 RF | 0.836 | **0.81578** | 分別擬合標準化器和編碼器 |
| 集成 | 平均步驟 5 和 7b 的生還機率 | 0.833 | **0.81578** | 和兩個單一模型同分 |

### 步驟 5 改了哪些特徵？

步驟 3 用 CatBoost 搭配自己設計的特徵，CV 有 0.838，公開榜卻只有 0.768。步驟 4 用軟投票把公開榜提高到 0.782。接著我把 [Kaggle 815 notebook](https://www.kaggle.com/code/eu1234/titanic-81-57-leaderboard-top-1-no-cheating) 的做法移植到 `features_kaggle815.py`。

- 合併訓練集和測試集的欄位資料，計算填補票號、甲板和票價所需的統計量。
- 加入 `Status`、`Lucky_family` 等反映乘客背景的特徵。
- 分幾個步驟推估甲板位置，避免像步驟 2 那樣把所有缺值都填成 `U` 再做獨熱編碼。
- 使用 CatBoost，樹深設為 4，迭代 1,000 次，學習率為 0.0005。

CV 降到 0.824，公開榜卻升到 **0.81578**。這次合併資料計算統計量是為了重現競賽做法。若要模擬新資料陸續進來的情況，事先看完整批測試資料就不合適了。

### 步驟 6 的 CV 最高，為什麼沒選它？

我用 Optuna 試了 50 組 CatBoost 超參數。平均 CV 升到 **0.847**，增加 2.3 個百分點，公開榜卻降到 **0.794**，少了約 2.2 個百分點。

只有 891 筆訓練資料，反覆拿同一組切分調參，可能挑中恰好符合這幾組資料雜訊的設定。我在[部署模擬與評估覺醒](/blog/25-deployment-simulation/)談過另一種離線測試和實際表現不一致的情況。兩者成因不同，卻都提醒我先想清楚驗證資料能代表誰。

### 步驟 7 和 7b 相差 7.3 個百分點

我也試了 [Geeky Codes 進階 FE 教學](https://geekycodes.in/python/titanic-advanced-feature-engineering-tutorial/)。第一次簡化了目標編碼和標準化流程，CV 是 0.763，公開榜是 0.734。第二次在 `features_geeky837b.py` 裡逐步比對原始筆記本，把 `StandardScaler` 和編碼器分開擬合，CV 升到 0.836，公開榜回到 **0.81578**。

這次重做讓我特別注意每個步驟用了哪些資料估計統計量。只看特徵名稱，很容易漏掉這些差別。

### 兩個模型同分，平均後會更好嗎？

步驟 5 和 7b 對 418 名乘客中的 10 人做出不同判斷，預測一致率為 **97.6%**。我把兩者預測的生還機率取平均，用 0.5 作為分類門檻，預設輸出檔為 `submission_step_blend.csv`。

集成後有 6 筆預測和步驟 5 不同，CV 為 0.833。公開榜仍是 **0.81578**，相當於答對 418 筆中的約 341 筆。這次兩個模型的預測太接近，平均後沒有提高分數。最後我選步驟 5 當主要展示版本，保留集成結果作為比較。

```bash
pip install -r requirements.txt
python train.py              # 預設 blend
python train.py --step 5     # CatBoost 單模
python train.py --step 7b    # RF 嚴格移植
```

上述指令需要尚未公開的原始碼。當時我用 `train.py` 統一啟動訓練，把兩套特徵分別放在 `features_kaggle815.py` 和 `features_geeky837b.py`，研究紀錄則放在 `docs/ml-research-best-model.md`。

## 下一次我會保留哪些做法？

1. **先看特徵。** 這次改變特徵帶來的公開榜進步，比換分類器或搜尋超參數更大。
2. **分開記錄兩種分數。** 固定驗證分組，逐筆保存折外預測（OOF），才能追查哪些乘客的判斷改變了。
3. **防止資料洩漏。** 評估新資料的表現時，應在每一折的訓練部分擬合填補、編碼和標準化流程，再套用到驗證部分。可用 `Pipeline` 管理步驟。
4. **先重現，再簡化。** 確認能跑出參考筆記本的結果，再逐項改動。
5. **知道何時停手。** 三種做法在公開榜同分，再繼續針對這 418 筆資料調整，也很難知道模型對新乘客的預測會不會更好。

這些習慣也適用於企業資料分析。保留前處理程式和驗證紀錄，日後發現上線表現和離線測試不一致，才有辦法回頭追查差異。

## 延伸連結

- **程式碼**：目前未公開提供
- **Lab 專案摘要**：[/projects/titanic/](/projects/titanic/)
- **Step 5 參考 notebook**：[Titanic 81.57% — no cheating](https://www.kaggle.com/code/eu1234/titanic-81-57-leaderboard-top-1-no-cheating)
- **Step 7b 參考教學**：[Advanced Feature Engineering Tutorial](https://geekycodes.in/python/titanic-advanced-feature-engineering-tutorial/)
- **競賽主頁**：[kaggle.com/competitions/titanic](https://www.kaggle.com/competitions/titanic)
