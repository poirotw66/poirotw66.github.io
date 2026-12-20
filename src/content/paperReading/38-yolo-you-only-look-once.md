---
title: "YOLO 論文精讀：單次前向運算的即時物件偵測"
description: "YOLO 如何把物件偵測改寫成單次前向傳播的迴歸問題，並在速度與定位誤差間取捨；本文聚焦原始版本，不混用後續 YOLO 系列結果。"
pubDate: 2026-08-28
updatedDate: 2026-10-30
tldr:
  - "YOLO 讓一個 CNN 看一次整張圖，就能預測物體的位置和類別，省掉 R-CNN 先找候選區域、逐一分類再修正位置的步驟。"
  - "PASCAL VOC 設定 S=7、B=2、C=20，輸出 7×7×30 tensor；輸入 448×448。VOC 2007（Table 1）：YOLO 63.4% mAP、45 FPS；Fast YOLO 52.7% mAP、155 FPS。對照 Fast R-CNN 70.0% mAP／0.5 FPS、Faster R-CNN VGG-16 73.2% mAP／7 FPS。"
  - "失敗型態（Figure 4）：YOLO 以定位錯誤為主（19.0%），背景誤報少於 Fast R-CNN（4.75% vs 13.6%）。VOC 2012 test YOLO 57.9% mAP；後來 YOLOv2/v3/v8 與 COCO 2017 排行榜不屬本 PDF。"
audience:
  - "讀過 AlexNet 和 ResNet，想了解影像分類與物件偵測有什麼不同的開發者。"
  - "需要判斷 VOC-era mAP／FPS 能否外推到現代 one-stage 產品或影片串流的技術負責人。"
tags: ["Paper Reading", "Computer Vision", "Object Detection", "YOLO", "Deep Learning"]
image: "/paperReading/38-yolo-you-only-look-once/title_image.webp"
field: "CV"
difficulty: "intermediate"
showToc: true
topics:
  - computer-vision-foundations
paper:
  title: "You Only Look Once: Unified, Real-Time Object Detection"
  authors:
    - "Joseph Redmon"
    - "Santosh Divvala"
    - "Ross Girshick"
    - "Ali Farhadi"
  year: 2016
  venue: "CVPR 2016 (arXiv 1506.02640 v5)"
  links:
    pdf: "https://arxiv.org/pdf/1506.02640v5"
    arxiv: "https://arxiv.org/abs/1506.02640"
    doi: "https://doi.org/10.1109/CVPR.2016.91"
    project: "https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html"
series:
  id: "yolo-you-only-look-once"
  title: "YOLO 原始論文精讀"
  part: 1
  totalParts: 1
---

讀法可搭配 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。在本站的 CV 基礎方法主線中，YOLO 接在 [AlexNet（上）](/paper-reading/01-alexnet-paper-reading-part-1/)／[（下）](/paper-reading/02-alexnet-paper-reading-part-2/) 與 [ResNet](/paper-reading/37-resnet-deep-residual-learning/) 之後。AlexNet 證明大型 CNN 可以有效訓練，ResNet 讓更深的分類骨幹更容易優化；YOLO 則將物件偵測改成整張圖一次前向，同時迴歸邊界框與類別，並把吞吐量（FPS）列為核心證據。

## 90 秒掌握論文 / The paper in 90 seconds

- **問題**：2016 年前主流偵測器（DPM、R-CNN、Fast/Faster R-CNN）把分類器或區域提議、特徵、分數、後處理拆成多段管線，難以端到端優化，測試也慢（例如 R-CNN 逾 40 秒／張、Fast R-CNN 約 0.5 FPS）。
- **核心洞見**：讓**單一卷積網路同時預測物體位置和類別**。網路讀入整張圖，就能輸出各處的邊界框與類別機率。訓練時，可以直接根據偵測誤差調整整個網路（Sections 1–2、Figures 1–2）。
- **關鍵證據**：PASCAL VOC 2007（Table 1，train 2007+2012）：**YOLO 63.4% mAP、45 FPS**（Titan X、無 batch）；**Fast YOLO 52.7% mAP、155 FPS**。同表對照 Fast R-CNN **70.0% mAP、0.5 FPS**；Faster R-CNN VGG-16 **73.2% mAP、7 FPS**。Figure 4：YOLO 定位錯誤 **19.0%** 為主，背景誤報 **4.75%** 遠低於 Fast R-CNN **13.6%**。
- **主要限制**：每格只能預測兩個框，還得共用一組類別機率，遇到聚在一起的小物體容易漏掉。原版只測 VOC 的 20 類物體，沒有逐像素分割。VOC 2012 測試集上的 **57.9% mAP** 也低於當時的最高成績。

**評估偵測器時，把速度和準確度放在一起看。** 原版 YOLO 在 VOC 2007 上達到 63.4% mAP、45 FPS。換成今天的影片和硬體，兩個數字都得重測。

> **花花的一句話**
>
> ResNet 讓更深的分類網路也能訓練。YOLO 問的是另一件事：能不能只看一次整張圖，就把裡面的物體都框出來？

## 版本與閱讀範圍 / Version and reading scope

本文讀的是 [Redmon et al., CVPR 2016](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html) 對應的 [arXiv:1506.02640 v5](https://arxiv.org/abs/1506.02640)（2016-05-09 修訂）。PDF 標示 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)；CVPR camera-ready 另受 IEEE 條款約束。作者順序以 PDF 為準：**Joseph Redmon、Santosh Divvala、Ross Girshick、Ali Farhadi**（University of Washington、Allen Institute for AI、Facebook AI Research）。

本文聚焦 Section 2 統一偵測公式與網路、Section 2.2–2.4 訓練／推論／限制、Section 3 與兩階段偵測對照、Section 4.1–4.4 實驗（Table 1–3、Figure 4–5），以及如何重現原始 Darknet 實作。後來的 YOLO 版本和 COCO 2017 排名另當別論。

## 讀者真正要回答的問題

當你已能訓練 AlexNet／ResNet 級 CNN，卻要把 **多物件、多類別、帶框** 的偵測做成可部署系統時，該沿用 R-CNN 式「先提議再分類」，還是把整張圖編碼一次、直接迴歸框與機率？Redmon et al. 選後者，並用 VOC mAP **與** FPS 同時報告取捨。

讀實驗時，留意兩個問題。**省去候選區域的步驟後，每秒能多處理幾張圖？最常犯的錯又變成什麼？**

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接支持** | Figure 1–3 定義單次管線、S×S 網格與 24 conv + 2 fc 架構；Equation (1)(3) 與 S=7,B=2,C=20→7×7×30；Table 1 VOC 2007 mAP/FPS；Figure 4 錯誤分解；Table 2 Fast R-CNN+YOLO 75.0% mAP；Table 3 VOC 2012 YOLO 57.9% mAP。 |
| **作者主張** | 統一架構極快、全圖上下文減少背景誤報、表示可泛化到藝術品（Figure 5）；YOLO 可為 Fast R-CNN 重打分以互補錯誤。 |
| **論文未證明** | 超越當時最高 mAP 的整體 SOTA；小物體／密集群體；任意資料集上的即時 SLA；後續 YOLO 家族或 COCO 數字。 |
| **Bloss0m 工程判斷** | 挑選偵測器時，先用自己的影像測量速度和定位誤差，尤其要檢查小物體密集的畫面。 |

## 先前方法為何不足 / Why the previous approach is insufficient

Section 1 與 3 把脈絡寫清楚。**DPM** 用滑動視窗與分離的特徵／分類管線。**R-CNN** 以 Selective Search 產生約 2000 個候選框，再跑 CNN 特徵、SVM、框調整與 NMS——每段獨立訓練，測試逾 **40 秒／張**。**Fast R-CNN** 加速分類階段，仍依賴 Selective Search（約 **2 秒／張** 產生提議），整體 **0.5 FPS**（Table 1）。**Faster R-CNN** 用神經網路提議，VGG-16 版 **7 FPS、73.2% mAP**，仍非即時。

[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 討論如何訓練更深的分類網路。它在 COCO 上做的實驗，是替 Faster R-CNN 換掉擷取特徵的網路。YOLO 則連偵測流程本身都改了。

> **花花的工程提醒**
>
> YOLO 跑得快，Fast R-CNN 卻比較會找準位置。把兩者的預測合起來，在 VOC 2012 可以達到 **70.7% mAP**，高於單用 YOLO 的 57.9%。

## 核心直覺 / Core intuition

先不要背 24 層細節。想像一張含人、狗、車的街景：**兩階段法** 先問「哪裡可能有物體？」再對每塊 patch 分類與修框；**YOLO** 把圖縮到 **448×448**，用一個 CNN 輸出 **7×7 網格**，每格負責「中心落在格內」的物體，預測 **2 個框**（座標、confidence）與 **20 類條件機率**，合併成 **7×7×30**（Figure 2、Section 2）。

推論時，整張圖的 7×7 網格共產生 **98 個候選框**（7×7×2；每格 2 個），再以 class×confidence 分數過濾；NMS 可再增加 **2–3% mAP**（Section 2.3），但整體後處理仍比 R-CNN 的多段管線簡單。

這三種做法容易混淆。看看模型接下來會做什麼，就能分辨：

- **Faster R-CNN（兩階段）**：RPN 提議 + RoI 分類；**73.2% mAP、7 FPS**（Table 1）——準但慢。
- **YOLO（本篇）**：單網路迴歸；**63.4% mAP、45 FPS**——犧牲部分 mAP 換即時。
- **後續的 YOLO 版本**：改 anchor、FPN、COCO 訓練等；**數字不屬 2016 PDF**。

## 用一個例子看懂完整流程 / A worked example

用 Figure 1 的街景來看，YOLO 如何在同一張圖上框出人、狗和馬。

1. **Input**：原始 RGB 圖 resize 至 **448×448×3**（Figure 1 step 1）。
2. **Intermediate representation**：24 層 conv + 2 層 fc 輸出 **7×7×30** tensor——每格 2 組 $(x,y,w,h,\text{conf})$ 與 20 維 $\Pr(\text{class}\mid\text{object})$（Figure 2–3、Section 2）。
3. **Model or system decision**：對每框計算 Equation (1) 的類別分數 $\Pr(\text{class}_i)\times \text{IOU}$；閾值過濾低分框；NMS 去重（Section 2.3）。
4. **Output**：整圖上少量框與標籤（Figure 1 step 3，圖中標示 Person、Dog 與 Horse；這些是示意預測，不是整個測試集的準確率）。
5. **Likely failure point**：物體中心落在格界線、或 **小物體／密集群體**——每格僅 2 框且共享一組類別機率（Section 2.4）；定位偏差對小框 IOU 傷害大，故 Figure 4 顯示 **localization 19.0%** 為 YOLO 主錯誤來源。

## 技術機制 / Technical mechanism

### 網格、框與類別（Section 2）

- 圖分 **S×S** 格；物體 **中心** 落在哪格，該格負責偵測。
- 每格 **B** 個框，各含 $(x,y,w,h,\text{confidence})$；confidence $=\Pr(\text{Object})\times \text{IOU}_{\text{pred}}^{\text{truth}}$。
- 每格一組 **C** 個條件類別機率。VOC：**S=7, B=2, C=20** → **7×7×30**。

### 損失與訓練（Equation 3、Section 2.2）

多部分 sum-squared error：座標（$\lambda_{\text{coord}}=5$）、含物體 confidence、不含物體 confidence（$\lambda_{\text{noobj}}=0.5$）、類別。訓練時每物體只指派 **IOU 最高** 的框預測器負責。VOC 2007+2012 訓練約 **135 epochs**；batch 64、momentum 0.9、weight decay 0.0005；學習率 $10^{-3}\to10^{-2}$（75 epoch）再遞減。ImageNet 預訓練前 20 conv（224 輸入），偵測時升至 448。

### 架構（Figure 3、Section 2.1）

**24 conv + 2 fc**（GoogLeNet 啟發，以 1×1 降維 + 3×3 conv 取代 inception）。**Fast YOLO** 為 **9 conv** 的輕量版，其餘訓練／測試設定相同。

![YOLO 論文 Figure 1：resize → 單次 CNN → 閾值與 NMS 的三步偵測管線。](/paperReading/38-yolo-you-only-look-once/paper/figure-1-detection-pipeline.webp)

*Figure 1，論文 Section 1：統一偵測管線示意。原圖見 [arXiv PDF Figure 1](https://arxiv.org/pdf/1506.02640v5#page=1)。圖檔自 CVPR 2016 camera-ready PDF 擷取；版權屬作者／IEEE，本文保留來源，作學術評論用途，並依 [arXiv reuse terms](https://info.arxiv.org/help/license/index.html) 標註。*

![YOLO 論文 Figure 2：S×S 網格上每格預測 B 框與 C 類，編碼為 S×S×(B·5+C) tensor。](/paperReading/38-yolo-you-only-look-once/paper/figure-2-grid-model.webp)

*Figure 2，論文 Section 2：偵測即迴歸的張量視角。原圖見 [arXiv PDF Figure 2](https://arxiv.org/pdf/1506.02640v5#page=2)。擷取與授權說明同 Figure 1。*

![YOLO 論文 Figure 3：24 層卷積 + 2 層全連接，輸出 7×7×30。](/paperReading/38-yolo-you-only-look-once/paper/figure-3-architecture.webp)

*Figure 3，論文 Section 2.1：偵測網路架構（448 輸入）。原圖見 [arXiv PDF Figure 3](https://arxiv.org/pdf/1506.02640v5#page=3)。擷取與授權說明同 Figure 1；長條架構圖在窄欄排版下可讀性有限，細節以 PDF 為準。*

## 如何解讀實驗結果 / How to read the evidence

### Table 1：mAP 與 FPS 同表（Section 4.1）

**問題**：有沒有同時 **>30 FPS** 且 mAP 明顯高於先前即時法？**控制**：PASCAL VOC **2007** test；YOLO／Fast YOLO 訓練 **2007+2012**。**觀察**：Fast YOLO **52.7% mAP、155 FPS**；YOLO **63.4% mAP、45 FPS**——作者稱 Fast YOLO mAP 約為其他即時法 **兩倍**。**邊界**：Faster R-CNN VGG-16 **73.2% mAP** 高 **~10 mAP** 但僅 **7 FPS**；Fast R-CNN **70.0% mAP、0.5 FPS**。這是 **速度—精度取捨表**，不是 COCO 契約。

### Figure 4：錯誤型態互補（Section 4.2）

**問題**：YOLO 為何 mAP 低於 Fast R-CNN 卻能互補？**方法**：Hoiem et al. 錯誤分解（correct／localization／background 等）。每類取前 N 個預測，N 為該類真實物體數，再對 20 類平均；以下比例以這批 top-N 預測為分母，不是全部錯誤中的占比。**觀察**：YOLO **localization 19.0%** 高於 Fast R-CNN **8.6%**；YOLO **background 4.75%** 遠低於 Fast R-CNN **13.6%**（約 3×）。**邊界**：解釋 Table 2 的 **+3.2 mAP** 重打分，不是單模型無條件超越。

![YOLO 論文 Figure 4 與 Table 1–2（同頁擷取）：VOC 2007 mAP/FPS 對照與 Fast R-CNN vs YOLO 錯誤圓餅圖。](/paperReading/38-yolo-you-only-look-once/paper/figure-4-error-analysis.webp)

*Figure 4 與 Table 1–2，論文 Section 4.1–4.3。原圖見 [arXiv PDF 第 6 頁](https://arxiv.org/pdf/1506.02640v5#page=6)。本頁擷取含表格與圓餅圖，排版較擠；數字以 PDF 原文為準。擷取與授權說明同 Figure 1。*

### Table 2–3：組合與 VOC 2012（Section 4.3–4.4）

**Table 2**：最佳 Fast R-CNN **71.8%**；加 YOLO 重打分 → **75.0%（+3.2）**；僅換 Fast R-CNN 變體 ensemble 僅 **+0.3~0.6**。**Table 3**：VOC **2012 test** 公開榜 YOLO **57.9% mAP**（唯一即時列）；**Fast R-CNN+YOLO 70.7%**。作者在 Section 4.4 將 bottle、sheep、tv 等小物體類別與 R-CNN 或 Feature Edit 比較，概括約 **8–10 個百分點**落差；實際差距依類別與對照列而異，cat、train 等類別反而較高——**類別切片** 不能簡化成單一句「輸贏」。

## 設計選擇與診斷 / Design choices and diagnostics

- **網格粗細**：S=7 強制空間分工，限制每格物體數與小物體（Section 2.4）。
- **λ_coord / λ_noobj**：降低空格對損失函數的影響，避免大量背景格子主導訓練（Section 2.2）。
- **√w, √h**：寬或高偏差相同時，大框受到的懲罰比小框輕（Section 2.2）。
- **NMS**：+2–3% mAP，非 R-CNN 級依賴（Section 2.3）。
- **YOLO VGG-16**（Table 1）：**66.4% mAP、21 FPS**——更準但作者後文聚焦更快模型。

## 研究限制與可能影響結論的因素 / Limitations and threats to validity

1. **粗網格與每格 2 框**：難以處理鳥群等密集小物體（Section 2.4）。
2. **定位為主錯誤**：Figure 4；不應把 VOC mAP 劣勢只歸因「分類差」。
3. **資料與類別**：VOC 20 類自然影像；不等於開放詞彙或 COCO 80 類。
4. **年代硬體**：45 FPS 在 Titan X；今日需重測你的裝置與解析度。
5. **不要混入後續結果**：YOLOv2 anchor、YOLOv3 COCO、YOLOv8、RT-DETR 等皆屬後續方法。
6. **與 ResNet 分開記**：ResNet 教分類殘差；本篇教偵測管線——COCO +6 mAP 轉移表不能反向寫進 YOLO 單次迴歸證據。

## Bloss0m 工程判斷：什麼時候適合用？ / Bloss0m’s engineering assessment: when does this approach fit?

**何時值得參考？** 如果影片每秒要處理數十張畫面，可以先試單次偵測。把網路推論和刪除重複框（NMS）的時間加起來，再看這個速度下的 mAP 能否滿足需求。

**何時不要照搬？**

- 需要 **SOTA mAP** 且可接受兩階段成本——Table 1 顯示 Faster R-CNN 仍更高 mAP。
- **小物體／密集場景**——先讀 Section 2.4 與 VOC 2012 類別切片。
- 把 **63.4% VOC 2007** 寫進 COCO 或 YOLOv8 產品 SLA。
- 混淆 **Ultralytics 倉庫** 與 **2016 論文**——後者是歷史起點，不是現成部署契約。

> **花花的判斷**
>
> 同一個偵測器，在你的攝影機和顯卡上每秒能處理幾張？測速度時，別忘了也數一數漏掉了幾個物體。

## Artifact 與可重現性 / Artifacts and reproducibility

截至 2026-10-30，論文與 Darknet 程式碼仍公開可讀，初版模型權重能否取得則有待確認。

- **論文**：[arXiv abs](https://arxiv.org/abs/1506.02640)、[PDF](https://arxiv.org/pdf/1506.02640v5) 可讀、可存取；[CVF open access](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html) 可開啟。
- **程式／模型**：論文指出原始實作使用 Darknet（Section 2.2），[pjreddie/darknet](https://github.com/pjreddie/darknet) 目前仍公開可讀。歷史 `pjreddie.com/yolo/` 入口目前顯示作者首頁，不能據此保證原始預訓練權重仍可取得。重現須另外確認原始版本設定、權重與 VOC 切分；現代 PyTorch 重實作屬後續移植，不等同原始訓練日誌。
- **資料**：PASCAL VOC 2007/2012 可取得；與 ImageNet 預訓練切分不同。

想先驗證流程，可以用一小部分 VOC 影像跑一次推論，解碼 **7×7×30** 的輸出，再測 FPS、定位錯誤和背景誤報的比例。子集測試還不能算重現了 63.4% mAP。

## 三個重點 / Three things to remember

1. **技術想法**：偵測＝整圖一次 CNN 迴歸 S×S 網格上的框與類別；控制點是去掉 propose-then-classify 管線。
2. **證據**：VOC 2007 Table 1——YOLO **63.4% mAP、45 FPS**；Fast YOLO **52.7%、155 FPS**；Figure 4 定位錯多、背景錯少；Fast R-CNN+YOLO **75.0%** 來自錯誤互補。
3. **邊界**：VOC 2012 **57.9%**，並受粗網格與小物體限制；這不是 YOLOv3／v8 或 COCO 的結果。AlexNet→ResNet→YOLO 這條基礎方法主線，依序處理分類訓練、深度殘差與統一即時偵測。

## 延伸閱讀

若尚未讀過起點，回到 [AlexNet（上）](/paper-reading/01-alexnet-paper-reading-part-1/)、[（下）](/paper-reading/02-alexnet-paper-reading-part-2/) 與 [ResNet](/paper-reading/37-resnet-deep-residual-learning/)。讀法見 [三遍掃描法](/blog/08-efficient-paper-reading-three-pass/)。本篇是 **原始 YOLO**；序列轉換的下一節見 [Transformer（原始）](/paper-reading/39-attention-is-all-you-need/)。

## Primary sources

- [Redmon et al., “You Only Look Once: Unified, Real-Time Object Detection,” CVPR 2016 / arXiv:1506.02640 v5](https://arxiv.org/abs/1506.02640)
- [CVF open-access camera-ready](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html)
- [DOI 10.1109/CVPR.2016.91](https://doi.org/10.1109/CVPR.2016.91)
- [YOLO project page (historical)](http://pjreddie.com/yolo/)
