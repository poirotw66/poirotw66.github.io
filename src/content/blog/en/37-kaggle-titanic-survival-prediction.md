---
title: "Kaggle Titanic: From 0.74 to 0.816, Feature Engineering Outperforms Parameter Tuning"
mobileLead: "When a leaderboard gain disappears in cross-validation, revisit the features and validation split before tuning another model."
description: "I tried two feature sets, CatBoost, and random forests on Kaggle’s Titanic dataset. What should you keep when cross-validation and the leaderboard disagree?"
pubDate: 2026-07-06
updatedDate: 2026-11-16
tldr:
  - "Changing the features lifted my public leaderboard score from 0.782 to 0.81578. Tuning with Optuna raised cross-validation accuracy but dropped the leaderboard score to 0.794."
audience:
  - "Engineers and product teams interested in AI Engineering, implementation patterns, and technical trade-offs."
  - "Readers who want to know what the product can do and how to use it."
category: "AI Engineering"
tags: ["Machine Learning","Data Engineering","AI"]
kind: guide
showToc: true
subtitle: "891 training rows, 418 test rows, and three ways to score 0.81578"
image: "/blog/37-kaggle-titanic-survival-prediction/title_image.webp"
---
![Kaggle Titanic Survival Prediction — Public LB 0.81578](/blog/37-kaggle-titanic-survival-prediction/title_image.webp)

The hardest part of Kaggle's [Titanic - Machine Learning from Disaster](https://www.kaggle.com/competitions/titanic) for me was choosing a final model. The version with my best cross-validation (CV) score lost to its untuned predecessor on the public leaderboard (Public LB).

The competition asks you to predict which passengers survived. Accuracy is the fraction of predictions you get right. With just 891 training rows and 418 test rows, small changes can move the score. Here is what I tried and why I stopped at **0.81578**. My code is private, but I posted a summary on the [Lab project page](/en/projects/titanic/).

> **Huahua in one sentence**
>
> Two models can both score 0.81578 and disagree about which passengers survived. 🐾
>
> **Huahua's engineering note**
>
> Keep the validation folds fixed and save individual predictions. When scores tie, compare the rows to see where the models disagree.

## Which columns were worth exploring?

I started this small binary classification problem by looking for patterns in the training data.

| Feature | Observation | Meaning |
| ---- | ---- | ---- |
| `Sex` | Female survival rate ~74% vs Male ~19% | "Women and children first" policy |
| `Pclass` | 1st class > 2nd class > 3rd class | Cabin class correlates with escape resources |
| `Name` | Contains titles like Mr/Mrs/Miss/Master | Can extract `Title` as a proxy for age and social role |
| `Cabin` | 77% missing in the training set | Try inferring the deck before encoding it |

Predicting survival for all female passengers and death for all male passengers scores about **0.765**. Historical records also make it possible to look up outcomes, so a perfect 1.0 on this leaderboard tells us little about a model's predictive skill. See [How top LB got their score](https://www.kaggle.com/tarunpaparaju/how-top-lb-got-their-score-use-titanic-to-learn).

I started with titles, family size, and imputed ages and fares. I used `StratifiedKFold` for five-fold validation and compared CatBoost with random forests (RF). After each change, I submitted predictions and recorded both scores.

## Seven experiments and a blend

| Step | Change | Five-fold CV | Public LB | Observation |
|---|---|---|---|---|
| 1–2 | Basic features, one-hot encoding, and RF | ~0.83 | 0.74–0.75 | One-hot encoding deck values directly gave unstable test results |
| 3–4 | CatBoost and soft voting | ~0.83 | 0.77–0.78 | Small gain from changing models |
| 5 | Features from the 815 notebook with CatBoost | 0.824 | **0.81578** | About 3.4 percentage points above Step 4 |
| 6 | Step 5 features with Optuna tuning | 0.847 | 0.794 | CV rose and leaderboard accuracy fell |
| 7 | Simplified target encoding from the Geeky tutorial | 0.763 | 0.734 | Preprocessing differed from the original |
| 7b | Original Geeky preprocessing with RF | 0.836 | **0.81578** | Fitted the scaler and encoder separately |
| Blend | Mean survival probability from Steps 5 and 7b | 0.833 | **0.81578** | Tied both individual models |

### What changed in Step 5?

My own features with CatBoost scored 0.838 in CV and 0.768 on the public leaderboard in Step 3. Soft voting brought the leaderboard score to 0.782 in Step 4. Then I adapted the [Kaggle 815 notebook](https://www.kaggle.com/code/eu1234/titanic-81-57-leaderboard-top-1-no-cheating) in `features_kaggle815.py`.

- I combined training and test features to compute imputation statistics for tickets, decks, and fares.
- I added passenger characteristics such as `Status` and `Lucky_family`.
- I inferred deck values in stages. In Step 2, I had simply filled every missing value with `U` before one-hot encoding.
- I used CatBoost with depth 4, 1,000 iterations, and a learning rate of 0.0005.

CV fell to 0.824 while the public score climbed to **0.81578**. I used the combined data to reproduce the competition approach. That setup would be a poor simulation of a system receiving new records one at a time.

### Why pass on the best CV score in Step 6?

I used Optuna to try 50 CatBoost hyperparameter settings. Mean CV rose by 2.3 percentage points to **0.847**. The leaderboard score fell by about 2.2 percentage points to **0.794**.

With only 891 training rows, repeated tuning against the same folds can favor settings that fit noise in those particular splits. I covered a different gap between offline testing and actual results in [Deployment Simulation and Evaluation Awareness](/en/blog/25-deployment-simulation/). The causes differ, but both cases made me ask which population my validation data represents.

### Why Steps 7 and 7b differed by 7.3 percentage points

I also tried the [Geeky Codes Advanced FE Tutorial](https://geekycodes.in/python/titanic-advanced-feature-engineering-tutorial/). My first version simplified target encoding and scaling. It scored 0.763 in CV and 0.734 on the leaderboard. In `features_geeky837b.py`, I checked each step against the notebook and fitted `StandardScaler` and the encoder separately. CV rose to 0.836 and the leaderboard score returned to **0.81578**.

Reproducing the notebook made me pay closer attention to which rows each preprocessing step used to fit its statistics. A list of feature names misses those details.

### Would averaging two tied models help?

Steps 5 and 7b disagreed on 10 of 418 passengers, giving **97.6%** agreement. I averaged the survival probabilities, applied a 0.5 threshold, and saved the labels to `submission_step_blend.csv` by default.

The blend changed six predictions from Step 5 and scored 0.833 in CV. Its public score stayed at **0.81578**, equivalent to about 341 correct predictions out of 418. The models agreed so often that averaging them offered little room for improvement. I chose Step 5 to showcase and kept the blend for comparison.

```bash
pip install -r requirements.txt
python train.py              # Default blend
python train.py --step 5     # CatBoost single model
python train.py --step 7b    # RF strict porting
```

The commands above require my unpublished source code. I used `train.py` as the entry point, kept the two feature sets in `features_kaggle815.py` and `features_geeky837b.py`, and wrote up the experiments in `docs/ml-research-best-model.md`.

## What I would keep for the next project

1. **Examine the features first.** In this experiment, changing the features delivered a larger public gain than switching classifiers or tuning hyperparameters.
2. **Record both scores.** Fix the folds and save out-of-fold (OOF) predictions so you can see which passengers changed classifications.
3. **Guard against leakage.** To estimate performance on new data, fit imputation, encoding, and scaling on the training portion of each fold before transforming the validation portion. A `Pipeline` can manage these steps.
4. **Reproduce before simplifying.** Match the reference notebook first, then change one step at a time.
5. **Know when to stop.** Three approaches tied on the leaderboard. Further tuning against these 418 rows would tell me little about accuracy on new passengers.

These habits carry over to enterprise data analysis. Keeping preprocessing code and validation records makes it easier to investigate why a deployed model performs differently from its offline tests.

## Extended Links

- **Code**: Not currently publicly available
- **Lab Project Summary**: [/projects/titanic/](/en/projects/titanic/)
- **Step 5 Reference Notebook**: [Titanic 81.57% — no cheating](https://www.kaggle.com/code/eu1234/titanic-81-57-leaderboard-top-1-no-cheating)
- **Step 7b Reference Tutorial**: [Advanced Feature Engineering Tutorial](https://geekycodes.in/python/titanic-advanced-feature-engineering-tutorial/)
- **Competition Homepage**: [kaggle.com/competitions/titanic](https://www.kaggle.com/competitions/titanic)
