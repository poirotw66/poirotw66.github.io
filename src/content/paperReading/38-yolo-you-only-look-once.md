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

- **問題**：早期物件偵測常把找候選框和分類拆開處理，難以同時調整各步驟。論文第 3 節指出，R-CNN 測試一張圖要花 40 秒以上。即使換成 Fast R-CNN，表 1 的速度也只有 0.5 FPS。
- **核心洞見**：讓**單一卷積網路同時預測物體位置和類別**。網路讀入整張圖，就能輸出各處的邊界框與類別機率。訓練時，可以直接根據偵測誤差調整整個網路（Sections 1–2、Figures 1–2）。
- **關鍵證據**：表 1 比較了用 VOC 2007 和 2012 訓練、在 VOC 2007 測試的四個模型。原版 YOLO 在 Titan X 上逐張處理影像，達到 **63.4% mAP、45 FPS**。Fast YOLO 達到 **52.7% mAP、155 FPS**，Fast R-CNN 為 **70.0% mAP、0.5 FPS**，Faster R-CNN（VGG-16）為 **73.2% mAP、7 FPS**。圖 4 在每個類別取分數最高的 N 個偵測結果，N 等於該類別的實際物體數。YOLO 的結果中有 **19.0%** 定位錯誤，另有 **4.75%** 把背景當成物體，後者低於 Fast R-CNN 的 **13.6%**。
- **主要限制**：每格只能預測兩個框，還得共用一組類別機率，遇到聚在一起的小物體容易漏掉。原版只測 VOC 的 20 類物體，沒有逐像素分割。VOC 2012 測試集上的 **57.9% mAP** 也低於當時的最高成績。

**部署前，請用自己的影片和硬體同時測試準確度與速度。** 論文中的 63.4% mAP 和 45 FPS 只代表原版 YOLO 在上述條件下的表現。

> **花花的一句話**
>
> ResNet 讓更深的分類網路也能訓練。YOLO 問的是另一件事：能不能只看一次整張圖，就把裡面的物體都框出來？

## 版本與閱讀範圍 / Version and reading scope

本文讀的是 [Redmon et al., CVPR 2016](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html) 對應的 [arXiv:1506.02640 v5](https://arxiv.org/abs/1506.02640)（2016-05-09 修訂）。PDF 標示 [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)；CVPR camera-ready 另受 IEEE 條款約束。作者順序以 PDF 為準：**Joseph Redmon、Santosh Divvala、Ross Girshick、Ali Farhadi**（University of Washington、Allen Institute for AI、Facebook AI Research）。

本文聚焦 Section 2 統一偵測公式與網路、Section 2.2–2.4 訓練／推論／限制、Section 3 與兩階段偵測對照、Section 4.1–4.4 實驗（Table 1–3、Figure 4–5），以及如何重現原始 Darknet 實作。後來的 YOLO 版本和 COCO 2017 排名另當別論。

## 讀者真正要回答的問題

想在一張圖裡找出不同種類的物體，需要先圈出可能的位置，再逐一分類嗎？Redmon 等人試著只讓網路看一次整張圖，就直接預測每個框的位置和類別機率。他們把偵測準確度（mAP）和每秒處理的影像張數（FPS）列在同一張表上，讓讀者看到加快速度的代價。

讀實驗時，留意兩個問題。**省去候選區域的步驟後，每秒能多處理幾張圖？最常犯的錯又變成什麼？**

## 證據地圖 / Evidence map

| 分類 | 這篇論文能告訴我們什麼？ |
| --- | --- |
| **論文直接支持** | Figure 1–3 定義單次管線、S×S 網格與 24 conv + 2 fc 架構；Equation (1)(3) 與 S=7,B=2,C=20→7×7×30；Table 1 VOC 2007 mAP/FPS；Figure 4 錯誤分解；Table 2 Fast R-CNN+YOLO 75.0% mAP；Table 3 VOC 2012 YOLO 57.9% mAP。 |
| **作者主張** | 統一架構極快、全圖上下文減少背景誤報、表示可泛化到藝術品（Figure 5）；YOLO 可為 Fast R-CNN 重打分以互補錯誤。 |
| **論文未證明** | 超越當時最高 mAP 的整體 SOTA；小物體／密集群體；任意資料集上的即時 SLA；後續 YOLO 家族或 COCO 數字。 |
| **Bloss0m 工程判斷** | 挑選偵測器時，先用自己的影像測量速度和定位誤差，尤其要檢查小物體密集的畫面。 |

## 先前方法為何不足 / Why the previous approach is insufficient

論文第 1、3、4 節比較了幾種偵測流程。DPM 使用滑動視窗，分開處理特徵和分類。R-CNN 先用 Selective Search 找出約 2,000 個候選框，再依序抽取 CNN 特徵、用 SVM 分類、調整框的位置，最後用 NMS 去除重複框。各階段分開訓練，測試時每張圖要花 40 秒以上。Fast R-CNN 加快了分類速度，但光是找候選框仍要約 2 秒，整體速度只有 0.5 FPS。Faster R-CNN 改用神經網路找候選框，VGG-16 版在 VOC 2007 達到 7 FPS 和 73.2% mAP（表 1）。

[ResNet](/paper-reading/37-resnet-deep-residual-learning/) 討論如何訓練更深的分類網路。它在 COCO 上做的實驗，是替 Faster R-CNN 換掉擷取特徵的網路。YOLO 則連偵測流程本身都改了。

> **花花的工程提醒**
>
> YOLO 速度較快，Fast R-CNN 則能更準確地框出物體。表 3 的 VOC 2012 測試結果顯示，單用 YOLO 的 mAP 為 57.9%，單用 Fast R-CNN 為 68.4%，合併兩者的預測後提高到 **70.7%**。

## 核心直覺 / Core intuition

先不要背 24 層細節。想像一張含人、狗、車的街景：**兩階段法** 先問「哪裡可能有物體？」再對每塊 patch 分類與修框；**YOLO** 把圖縮到 **448×448**，用一個 CNN 輸出 **7×7 網格**，每格負責「中心落在格內」的物體，預測 **2 個框**（座標、confidence）與 **20 類條件機率**，合併成 **7×7×30**（Figure 2、Section 2）。

推論時，每格預測 2 個框，整張圖共有 **98 個候選框**（7×7×2）。模型先將類別機率乘以框的信心分數，濾掉低分框，再用非極大值抑制（NMS）去除重複框。作者在第 2.3 節指出，這一步讓 mAP 再提高 **2–3%**。

表 1 中的兩個模型都用 VOC 2007 和 2012 訓練，再用 VOC 2007 測試。它們在速度和準確度上各有優勢。

- **Faster R-CNN** 先用區域提議網路（RPN）找出候選區域，再分類。VGG-16 版達到 73.2% mAP，速度為 7 FPS。
- **原版 YOLO** 用同一個網路預測位置和類別，達到 63.4% mAP，速度為 45 FPS。
- **後續版本**有些改用錨框、特徵金字塔或 COCO 訓練資料，評測結果須另行比較。

## 用一個例子看懂完整流程 / A worked example

用 Figure 1 的街景來看，YOLO 如何在同一張圖上框出人、狗和馬。

1. **輸入**：將 RGB 影像縮放至 **448×448×3**（圖 1 第一步）。
2. **網路輸出**：在 PASCAL VOC 的設定下，24 層卷積和 2 層全連接層會輸出 **7×7×30** 的張量。每格的 30 個值包括兩組 $(x,y,w,h,\text{conf})$，以及兩個框共用的 20 個類別機率 $\Pr(\text{class}\mid\text{object})$（第 2 節，圖 2、3）。
3. **篩選預測框**：依公式（1）計算每個框的類別分數 $\Pr(\text{class}_i)\times \text{IOU}$，濾掉低分框，再用 NMS 去除重複框（第 2.3 節）。
4. **輸出**：整圖上少量框與標籤（Figure 1 step 3，圖中標示 Person、Dog 與 Horse；這些是示意預測，不是整個測試集的準確率）。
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

作者用 VOC 2007 和 2012 的資料訓練 YOLO 與 Fast YOLO，再用 VOC 2007 測試集評估。Fast YOLO 達到 **52.7% mAP、155 FPS**，原版 YOLO 則是 **63.4% mAP、45 FPS**。兩者都超過每秒 30 張。作者指出，Fast YOLO 的 mAP 約為當時其他即時偵測器的兩倍。同表的 Faster R-CNN（VGG-16）達到 73.2% mAP，比 YOLO 高 9.8 個百分點，速度只有 7 FPS。Fast R-CNN 則為 70.0% mAP、0.5 FPS。

### Figure 4：錯誤型態互補（Section 4.2）

**問題**：YOLO 為何 mAP 低於 Fast R-CNN 卻能互補？**方法**：Hoiem et al. 錯誤分解（correct／localization／background 等）。每類取前 N 個預測，N 為該類真實物體數，再對 20 類平均；以下比例以這批 top-N 預測為分母，不是全部錯誤中的占比。**觀察**：YOLO **localization 19.0%** 高於 Fast R-CNN **8.6%**；YOLO **background 4.75%** 遠低於 Fast R-CNN **13.6%**（約 3×）。**邊界**：解釋 Table 2 的 **+3.2 mAP** 重打分，不是單模型無條件超越。

![YOLO 論文 Figure 4 與 Table 1–2（同頁擷取）：VOC 2007 mAP/FPS 對照與 Fast R-CNN vs YOLO 錯誤圓餅圖。](/paperReading/38-yolo-you-only-look-once/paper/figure-4-error-analysis.webp)

*Figure 4 與 Table 1–2，論文 Section 4.1–4.3。原圖見 [arXiv PDF 第 6 頁](https://arxiv.org/pdf/1506.02640v5#page=6)。本頁擷取含表格與圓餅圖，排版較擠；數字以 PDF 原文為準。擷取與授權說明同 Figure 1。*

### Table 2–3：組合與 VOC 2012（Section 4.3–4.4）

**Table 2**：最佳 Fast R-CNN **71.8%**；加 YOLO 重打分 → **75.0%（+3.2）**；僅換 Fast R-CNN 變體 ensemble 僅 **+0.3~0.6**。**Table 3**：VOC **2012 test** 公開榜 YOLO **57.9% mAP**（唯一即時列）；**Fast R-CNN+YOLO 70.7%**。作者在 Section 4.4 將 bottle、sheep、tv 等小物體類別與 R-CNN 或 Feature Edit 比較，概括約 **8–10 個百分點**落差；實際差距依類別與對照列而異，cat、train 等類別反而較高——**類別切片** 不能簡化成單一句「輸贏」。

## 設計選擇與診斷 / Design choices and diagnostics

- **網格大小**：原版 YOLO 把圖分成 49 格（S=7）。每格的兩個框共用同一組類別機率，幾個小物體的中心若落在同一格，就很難一一辨識（第 2.4 節）。
- **座標和背景的權重**：訓練時提高座標誤差的權重，降低無物體框的信心分數誤差權重，避免大量背景框主導訓練（第 2.2 節）。
- **寬高的平方根**：計算誤差時，模型先對寬和高開根號。若寬度或高度都差同樣多的像素，小框受到的懲罰較重（第 2.2 節）。
- **非極大值抑制（NMS）**：原版 YOLO 用它去除重複框。作者報告，這一步可讓 mAP 再提高 2–3%（第 2.3 節）。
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

- 如果準確度優先，且能接受兩階段偵測的耗時，表 1 中採用 VGG-16 的 Faster R-CNN 在 VOC 2007 上比原版 YOLO 有更高的 mAP。
- 若要偵測小物體或密集排列的物體，先看第 2.4 節的限制與 VOC 2012 的各類別結果。
- VOC 2007 的 **63.4% mAP** 只描述原版 YOLO 的表現。換成 COCO 或 YOLOv8 都要重新測量。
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
