---
title: "Google Colab CLI：給 AI Agent 用的雲端終端"
description: "用 Colab CLI 從本機送出 Python 程式，先用 CPU 驗證工作階段，再用 GPU 範例練習上傳資料、取回產物與釋放資源。"
pubDate: 2026-07-09
updatedDate: 2026-12-12
reviewedDate: 2026-12-12
tldr:
  - "先用具名 CPU 工作階段驗證輸出，再申請 GPU。"
  - "資料集要另外上傳，停止機器前先檢查下載的檔案。"
audience:
  - "對 AI Engineering、實作方法與技術決策感興趣的工程師及產品團隊。"
  - "希望拿到可執行重點，而不只是行銷摘要的讀者。"
category: "AI Engineering"
tags: ["AI Agent","Gemini","Machine Learning","Developer Tools","CLI"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 21
kind: "article"
showToc: true
image: "/blog/45-google-colab-cli/title_image.webp"
---

[Google Colab CLI](https://github.com/googlecolab/google-colab-cli) 能把本機寫好的 Python 程式送到雲端執行。要把這段工作交給 Agent，先用一個不讀資料、不要求 GPU 的小程式確認三件事。程式在哪裡執行？輸出能不能取回？工作結束後誰來釋放資源？

## 快速安裝與環境配置

官方支援 Linux 和 macOS。Windows 使用者可以在 WSL 的 Linux 環境先驗證本機指令。以下以 [google-colab-cli 0.8.1](https://pypi.org/project/google-colab-cli/0.8.1/) 為例。

```bash
uv tool install google-colab-cli==0.8.1
colab new --help
colab exec --help
```

在 WSL 的 Ubuntu 環境中，已用這個版本核對說明頁。兩個子指令都接受 `-s` 指定工作階段，`exec` 另有 `-f` 可以讀本地檔案。若找不到 `colab`，先確認 uv 的工具目錄已加入 PATH。下面的遠端流程依官方範例整理，這次沒有登入帳號或配置雲端機器。

## 先用 CPU 確認工作階段

選一個沒有在使用的工作階段名稱，依提示完成登入。配置成功後，沿用同一個名稱執行與查詢。

```bash
colab new -s smoke
echo 'print(6 * 7)' | colab exec -s smoke
colab status -s smoke
colab stop -s smoke
```

預期標準輸出包含 `42`。如果建立失敗，先確認帳號權限與額度。若已建立但後續指令失敗，仍要檢查 `colab sessions`，手動停止這次建立的工作階段。別將本機終端機關閉視為已經釋放資源。

> **花花的工程提醒**
>
> `colab exec --timeout` 限制的是等待輸出的時間。長時間沒有輸出的程式可能觸發逾時。重試前先確認原本的工作是否還在跑。

## 把本機資料、訓練腳本與輸出分開處理

假設要讓 Agent 在 T4 上跑一次微調，先由人確認資料可離開本機、帳號有可用額度，並約定輸出位置。以下假設本機有 `dataset.jsonl` 和 `train.py`，腳本會讀取 `/content/dataset.jsonl` 並寫出 `/content/adapter.bin`，相依套件也已備妥。

```bash
colab new -s trainer --gpu T4
colab upload -s trainer dataset.jsonl /content/dataset.jsonl
colab exec -s trainer -f train.py
colab download -s trainer /content/adapter.bin ./adapter.bin
colab log -s trainer -o execution.ipynb
colab stop -s trainer
```

`-f` 傳送的是腳本內容，腳本讀取的其他檔案要另外上傳。下載時先寫遠端路徑，再寫本地路徑。停止前確認檔案可以開啟，並核對大小或雜湊值。若只需要追查錯誤，可以把執行紀錄匯出成筆記本，搭配 `colab repl` 檢查還留在遠端的變數。

## 哪些步驟適合交給 Agent？

讓 Agent 依照核准的檔案清單上傳、執行、下載與檢查結果。把 GPU 類型、最長執行時間、重試次數與費用上限交給外層工作流管理。每次都記下工作階段名稱，讓失敗處理程序能在下載失敗或使用者取消時找到該停止的機器。

## 延伸閱讀路徑

1. 先以 [AI Agent 實戰指南](/blog/64-ai-agent-guide/)確認工具權限、停止條件與人工核准邊界。
2. 再讀[長時間 Agent 的 Harness 設計](/blog/10-effective-harnesses-for-long-running-agents/)，處理 timeout、checkpoint、重試與資源清理。
3. 上正式環境前，用[部署前模擬](/blog/25-deployment-simulation/)演練額度耗盡、工作中斷與產物下載失敗。
