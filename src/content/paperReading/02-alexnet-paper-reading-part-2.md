---
title: "AlexNet 論文精讀（下）：網路架構與訓練方法"
description: "從 Figure 1–3、Sections 3–6 重讀 ReLU、多 GPU、overlapping pooling、資料增強與 dropout 的證據。"
pubDate: 2026-03-19
updatedDate: 2026-08-24
tldr:
  - "作者用 ReLU 加快訓練，把模型分給兩張 GPU，靠資料增強和 Dropout 減少過擬合，再依驗證結果調降學習率。"
  - "作者分別測了幾項設計，沒有測遍所有組合。今天要沿用哪些做法，得看手上的硬體與實測結果。"
audience:
  - "想將經典 CNN 訓練細節轉為可測試工程假設的實作者。"
  - "需要辨識歷史硬體限制與一般性原理差異的讀者。"
tags: ["深度學習", "AlexNet", "ImageNet", "卷積神經網路", "論文精讀", "Computer Vision"]
image: "/paperReading/01-alexnet-paper-reading-part-1/paper-title.webp"
showToc: true
topics:
  - computer-vision-foundations
field: "CV"
difficulty: "intermediate"
paper:
  title: "ImageNet Classification with Deep Convolutional Neural Networks"
  authors:
    - "Alex Krizhevsky"
    - "Ilya Sutskever"
    - "Geoffrey E. Hinton"
  year: 2012
  venue: "NeurIPS 2012"
  links:
    pdf: "https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf"
    code: "https://github.com/BVLC/caffe/tree/master/models/bvlc_alexnet"
series:
  id: "alexnet"
  title: "AlexNet 精讀"
  part: 2
  totalParts: 2
---

## 90 秒掌握論文

- **問題**：AlexNet 有 6,000 萬個參數、65 萬個神經元。即使有 120 萬張 ImageNet 影像，模型仍然容易過擬合。當時每張 GPU 只有 3GB 記憶體，整個模型放不下，激活函數一旦飽和，訓練也會慢下來。
- **核心洞見**：作者讓兩張 GPU 分攤運算，用 ReLU 加快訓練，再用隨機裁切、調整色彩和 Dropout 減少過擬合。更新權重時則採用帶動量和權重衰減的隨機梯度下降法（SGD）。
- **關鍵證據**：PCA 色彩擾動使 Top-1 錯誤率降低超過 1%，重疊池化（Overlapping Pooling）使 Top-1 與 Top-5 錯誤率分別降低 0.4% 與 0.3%，ReLU 讓四層 CNN 在 CIFAR-10 上達到 25% 訓練誤差的速度比 $\tanh$ 快 6 倍；全系統在 ILSVRC-2010 達到 37.5% Top-1 與 17.0% Top-5 錯誤率，在 2012 競賽中以 15.3% Top-5 顯著領先次名的 26.2%（Section 3–6、Table 1）。
- **主要限制**：作者分別測試了幾項設計，沒有測遍所有組合。局部響應正規化（LRN）、雙卡分工和測試時平均 10 次裁切的預測，在今天的硬體上是否划算，還得另外測量。

[上篇](/paper-reading/01-alexnet-paper-reading-part-1/)比較了 AlexNet 在兩屆 ImageNet 評測中的成績。這一篇回到 NeurIPS 2012 的論文，跟著一張哈士奇的照片，看兩張 GPU 如何分工、模型怎麼學到能辨認其他狗的特徵，以及今天能重現哪些結果。

> **花花的工程提醒**
>
> 八層網路畫在紙上很簡單。真要訓練，先問三個問題。顯卡放得下嗎？前幾層的權重還在更新嗎？換一張沒看過的照片，模型還認得出來嗎？

## 理解前需要知道什麼

2012 年，影像分類常用手工設計的特徵。改用深層卷積網路，可以解決其中一些問題，也會帶來新的困難。

1. **傳統淺層方法與特徵工程的表達能力瓶頸**：過去的主流視覺管線依賴手工設計特徵（如 SIFT、HOG）結合局部編碼（如 Fisher Vectors、Sparse Coding）與支持向量機（SVM）。這類既有方法在千類規模、百萬張高解析度影像的 ImageNet 上難以捕捉複雜的階層化語義，難以透過增加資料量獲得持續突破。
2. **飽和激活函數造成的梯度消失瓶頸**：傳統神經網路廣泛採用飽和非線性激活函數，例如 Sigmoid $f(x) = (1 + e^{-x})^{-1}$ 或雙曲正切 $\tanh(x) = (e^x - e^{-x})/(e^x + e^{-x})$。這類函數在輸入絕對值較大時，導數迅速趨近於零（$\tanh'(x) \to 0$）。在多層反向傳播過程中，連續相乘的微小梯度使早期卷積層的權重更新近乎停滯，導致大網路訓練極端緩慢。
3. **單卡硬體顯存與運算頻寬的硬限制**：2012 年頂級桌面級加速晶片（NVIDIA GeForce GTX 580）僅具備 3GB 顯存。AlexNet 的前向特徵圖（activation maps）、反向梯度緩衝區與 6,000 萬個浮點參數，其記憶體需求遠超單張顯示卡容量。若無跨卡分散方案，該規模網路根本無法在單機環境執行。
4. **模型容量與有限資料間的嚴重過擬合**：網路具備 6,000 萬個參數與 65 萬個神經元，自由度極高。即便 ImageNet 擁有 120 萬張訓練影像，若僅以固定中心裁剪進行訓練，網路仍具備強大的死記能力；而傳統藉由訓練多個獨立大型網路進行模型集成（Ensemble）的成本過於昂貴。

因此，過去方法留下的核心困境在於：既需要巨大的參數量來擬合複雜資料，又缺乏能讓深層網路在合理時間內收斂、且不發生嚴重過擬合的系統性訓練方法。

## 核心直覺

**一張照片可以反覆拿來訓練，每次都讓網路看到稍微不同的版本。** 即使這次只看到狗的側臉、下次光線暗了些，答案依然是哈士奇。這是資料增強想讓模型學會的事。

要讓模型在有限的時間和記憶體內學會這件事，作者做了四項調整。

1. **讓梯度通過**。整流線性單元（ReLU）$f(x) = \max(0, x)$ 在正半軸的導數恆為 1。輸入再大，也不會因為這一步而縮小梯度。
2. **減少跨卡傳輸**。兩張 GPU 各負責一半的卷積核，只有部分層需要交換資料。
3. **變換影像，保留標籤**。每次讀入照片時，隨機裁切、左右翻轉，再用主成分分析（PCA）調整色彩。
4. **讓神經元少依賴固定搭檔**。Dropout 每次隨機關閉一部分神經元，相當於訓練許多共用權重的子網路。

## 用一個例子看懂完整流程

假設這張照片的標籤是「哈士奇（Siberian husky）」。訓練時會怎麼用它？測試時又怎麼決定答案？

1. **輸入與資料擴增（Input and label-preserving transformations）**：原始影像具有不同長寬比，系統先將短邊等比例縮放至 256 像素，並從中心裁切出 $256 \times 256$ 區塊。在訓練迭代中，資料管線在 CPU 上即時隨機抽取一個 $224 \times 224$ 的子區塊，以 50% 機率進行水平翻轉，並在像素 RGB 通道加上基於 ImageNet 全局協方差矩陣的 PCA 顏色擾動向量。此時，原本單一的靜態照片轉化為多樣化的動態訓練樣本。
2. **中間表徵與雙卡分流（Intermediate representation and split topology）**：增強後的 $224 \times 224 \times 3$ 影像輸入第一層卷積。96 個 $11 \times 11 \times 3$ 的卷積核被均勻分配至兩張 GPU（每張卡負責 48 個核）。隨後的第二層卷積核僅能讀取同卡上的第一層特徵圖；直到第三層卷積，兩張卡才進行跨卡全通道交換，使高階特徵能夠融合雙卡的早期感知；第四、五層卷積再度回歸局部卡內運算。
3. **訓練時使用 Dropout**。卷積層的輸出攤平後，送進兩層各有 4,096 個單元的全連接層（FC6 與 FC7）。訓練時，每個單元都有 $p = 0.5$ 的機率輸出零。模型不能總是仰賴同一組特徵辨認哈士奇。
4. **推論輸出與測試時集成（Output and test-time ensembling）**：在評測階段，關閉 Dropout 並將隱藏單元的輸出乘以 0.5。對於測試影像，系統從四個角落與中心提取五個 $224 \times 224$ 裁剪，連同各自的水平翻轉共獲得 10 個視角（10-crop）。網路對這 10 個區塊分別進行前向傳播，在 1,000 維的 Softmax 輸出層計算機率分佈並取算術平均，以平均機率最高的前五個類別作為 Top-5 預測。
5. **可能在哪裡出錯？** 如果裁切時切掉了耳朵，或照片的光線和訓練時差太多，模型就可能認錯品種。評估 10 個視角也要做 10 次前向運算，實際要多等多久，還得看硬體和批次設定。

## 技術機制

AlexNet 的系統實現建立在五層卷積與三層全連接層的組合上，並由非飽和優化、卡間通訊、正則化算子與隨機梯度下降共同驅動。

### 網路拓撲與雙 GPU 分割架構

論文 **Figure 2** 詳盡繪製了網路的層級維度與雙卡分割拓撲：

![AlexNet Figure 2：雙 GPU 卷積神經網路架構與層間連接維度。](/paperReading/02-alexnet-paper-reading-part-2/alexnet-architecture.webp)

*Figure 2，論文 Section 3.5 的網路架構與雙 GPU 分割：展示 224×224×3 輸入影像、五層卷積層與三層全連接層的尺寸，以及第二、四、五層在兩張 3GB GTX 580 上的局部卡內連接與第三、六層的跨卡通訊折衷。[原始 Figure 2 來源](https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf#page=4)。這張圖取自 NeurIPS 2012 論文集；版權屬原作者與出版方所有，本文作學術評論與教學引用，未主張 CC BY 授權。*

輸入尺寸在圖中標示為 $224 \times 224 \times 3$（若嚴格計算第 1 層 padding 則實際可能為 $227 \times 227 \times 3$），整個網路的前向層級運算可逐層形式化追蹤：

- **第一層卷積（Conv1）**：使用 96 個尺寸為 $11 \times 11 \times 3$ 的卷積核，步幅（stride）$s = 4$，padding 為 0。輸出特徵圖維度為 $55 \times 55 \times 96$。核被均分於兩張 GPU（每卡 48 核）。隨後接續 ReLU 激活、局部響應正規化（LRN）以及 $3 \times 3$（步幅 2）的重疊最大池化（Overlapping Max Pooling），空間維度降至 $27 \times 27 \times 96$；
- **第二層卷積（Conv2）**：使用 256 個尺寸為 $5 \times 5 \times 48$ 的卷積核，padding 為 2。此處兩張 GPU 上的卷積核**僅連接至同一張 GPU** 上的 Conv1 特徵圖。輸出為 $27 \times 27 \times 256$。同樣經由 ReLU、LRN 與重疊最大池化，空間維度降至 $13 \times 13 \times 256$；
- **第三層卷積（Conv3）**：使用 384 個尺寸為 $3 \times 3 \times 256$ 的卷積核，padding 為 1。此處發生**跨卡全連接**，GPU 1 與 GPU 2 上的核同時讀取 Conv2 來自兩張卡的全部 256 個特徵圖。輸出特徵圖維度為 $13 \times 13 \times 384$（每卡 192 特徵圖），接續 ReLU；
- **第四層卷積（Conv4）**：使用 384 個尺寸為 $3 \times 3 \times 192$ 的卷積核，padding 為 1。再度回歸**卡內局部連接**，每張卡僅讀取同卡上的 Conv3 輸出。接續 ReLU，輸出為 $13 \times 13 \times 384$；
- **第五層卷積（Conv5）**：使用 256 個尺寸為 $3 \times 3 \times 192$ 的卷積核，padding 為 1，維持卡內局部連接。接續 ReLU 與重疊最大池化，特徵圖空間維度最終降至 $6 \times 6 \times 256$（每卡 128 通道）；
- **全連接層（FC6、FC7 與 FC8）**：FC6 將兩張卡共 $6 \times 6 \times 256 = 9,216$ 個特徵展平，與 4,096 個神經元全連接；FC7 具備 4,096 個神經元；FC8 為 1,000 維輸出，接續 Softmax 函數計算交叉熵損失。FC6 與 FC7 均採用 ReLU 與 Dropout。

![AlexNet Figure 3：第一層卷積核在兩張 GPU 上分別學習到的 96 個 11×11×3 濾波器。](/paperReading/02-alexnet-paper-reading-part-2/conv1-kernels.webp)

*Figure 3，論文 Section 3.5 與 Section 6 的第一卷積層特徵可視化：上方 48 個卷積核由 GPU 1 學習，偏向無色彩的方向邊緣與紋理；下方 48 個卷積核由 GPU 2 學習，高度聚焦於大面積色彩斑塊，呈現雙 GPU 拓撲引發的特異化分工。[原始 Figure 3 來源](https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf#page=5)。圖表取自 NeurIPS 2012 論文集；版權屬原作者與 NeurIPS，本文供學術評論引用，未主張 CC BY 授權。*

### 非飽和激活函數（ReLU）的優化機制

傳統以 $\tanh(x)$ 為激活函數的神經元，在梯度下降中被作者定義為飽和非線性單元（saturating non-linearities）。當 $|x|$ 較大時，梯度 $\tanh'(x) = 1 - \tanh^2(x)$ 趨近於零。

AlexNet 採用 Nair 與 Hinton（2010）提出的整流線性單元：

$$
f(x) = \max(0, x)
$$

在 $x > 0$ 時，導數恆等於常數 1。這意味著無論網路前向層數多深，反向傳播的梯度不會因為激活函數本身的乘積效應而指數級衰減。作者在 Section 3.1 與 Figure 1 中以一個四層卷積網路在 CIFAR-10 上進行受控對照：達到 25% 訓練誤差時，ReLU 網路所需的迭代輪數僅為 $\tanh$ 網路的六分之一。

![AlexNet Figure 1：四層卷積網路在 CIFAR-10 上使用 ReLU 與 Tanh 的訓練誤差收斂速度對比。](/paperReading/02-alexnet-paper-reading-part-2/fig1-relu-vs-tanh.webp)

*Figure 1，論文 Section 3.1 的非飽和激活函數收斂診斷：實線為 ReLU，虛線為 tanh；達到 25% 訓練誤差時，ReLU 網路的速度比 tanh 快 6 倍，驗證了非飽和激活函數對加速梯度優化的關鍵作用。[原始 Figure 1 來源](https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf#page=3)。圖表取自 NeurIPS 2012 論文集；版權屬原作者與 NeurIPS，本文保留來源供學術評論，未主張 CC BY 授權。*

### 局部響應正規化（Local Response Normalization, LRN）

受神經生物學中側向抑制（lateral inhibition）現象的啟發，作者在特定卷積層的 ReLU 之後設計了 LRN 算子：

$$
b_{x,y}^i = \frac{a_{x,y}^i}{\left(k + \alpha \sum_{j=\max(0, i-n/2)}^{\min(N-1, i+n/2)} (a_{x,y}^j)^2\right)^\beta}
$$

其中 $a_{x,y}^i$ 代表在位置 $(x,y)$ 處應用第 $i$ 個卷積核並經由 ReLU 運算後的激活值，$N$ 為該層總卷積核數量。超參數設為 $k = 2$、$n = 5$、$\alpha = 1 \times 10^{-4}$、$\beta = 0.75$，並由驗證集決定。

LRN 看的是同一個位置上相鄰通道的反應強度。附近通道的激活值越大，公式中的分母就越大，當前通道的輸出也會跟著縮小。和 Batch Normalization 不同，**LRN 不減去平均值，也不統計同一批其他影像的數值**。

### 重疊池化（Overlapping Pooling）

傳統池化層通常設置池化單元尺寸 $z \times z$ 等於步幅 $s$（即 $s = z$），相鄰池化網格互不重疊。AlexNet 在 Section 3.4 採用 $s = 2$、$z = 3$ 的重疊設定（$s < z$）。相較於傳統不重疊池化（$s = 2, z = 2$），作者在相同網路維度下觀察到 Top-1 與 Top-5 錯誤率分別降低 0.4% 與 0.3%，並報告重疊池化在訓練中稍微不易陷入過擬合。

### 兩階段資料增強配方

為了抑制 6,000 萬參數帶來的過擬合，論文在 Section 4.1 設計了兩種計算成本低廉的資料擴增方法：

1. **隨機幾何平移與水平鏡像**：從 $256 \times 256$ 影像中隨機提取 $224 \times 224$ 區塊並進行水平翻轉。這在理論上為每張影像構造出 $(256 - 224 + 1)^2 \times 2 = 2,178 \approx 2,048$ 種位置與鏡像變換。但必須注意，這些樣本在空間上高度重疊相依，並非 2,048 倍的獨立新樣本；
2. **RGB 像素特徵空間 PCA 色彩抖動**：在 ImageNet 整體訓練集的像素 RGB 數值上執行主成分分析（PCA）。對每張訓練影像，設其協方差矩陣特徵向量為 $\mathbf{p}_1, \mathbf{p}_2, \mathbf{p}_3$，對應特徵值為 $\lambda_1, \lambda_2, \lambda_3$。每次該影像被輸入時，系統抽取服從高斯分佈 $\alpha_i \sim \mathcal{N}(0, 0.1)$ 的隨機變數，並將以下偏移量加到所有像素上：

$$
\Delta I_{xy} = [\mathbf{p}_1, \mathbf{p}_2, \mathbf{p}_3] [\alpha_1 \lambda_1, \alpha_2 \lambda_2, \alpha_3 \lambda_3]^T
$$

此操作旨在捕捉自然影像在光照強度與色彩分佈上的固有不變性（illumination invariance），同時保留物件的核心結構與類別標籤。

### 隨機失活（Dropout）

在 FC6 與 FC7 中，Dropout 機制以機率 $p = 0.5$ 將每個隱藏神經元的輸出設為 0。被失活的神經元既不參與前向傳播，也不參與梯度反向傳播。

在每一次前向輸入時，架構實質上都在抽樣一個獨特且共享權重的子網路結構。因為任何兩個神經元無法保證在下一次迭代中共同出現，模型被迫學習不能依賴特定合作者的穩健特徵。在推論階段，所有神經元均處於激活狀態，但其輸出純量乘以 0.5，在數學上近似於幾何平均所有子網路預測分佈。作者報告，缺乏 Dropout 將引發災難性過擬合，而引入 Dropout 的代價是收斂所需的迭代次數大約翻倍。

### 優化算法與動量機制

網路採用批次大小為 128 的隨機梯度下降法（SGD），衝量（momentum）設為 0.9，權重衰減（weight decay）設為 0.0005。權重向量 $w$ 的更新動態遵循：

$$
v_{t+1} = 0.9 \cdot v_t - 0.0005 \cdot \epsilon \cdot w_t - \epsilon \cdot \left\langle \left. \frac{\partial L}{\partial w} \right|_{w_t} \right\rangle_{D_i}
$$

$$
w_{t+1} = w_t + v_{t+1}
$$

其中 $i$ 為迭代索引，$v$ 為動量速度變數，$\epsilon$ 為學習率，$\langle \cdot \rangle_{D_i}$ 為第 $i$ 個批次 $D_i$ 上的目標函數梯度平均。作者在 Section 5 中明確指出：0.0005 的權重衰減在該設定下不僅扮演 L2 正則化角色，更實質降低了模型的訓練誤差。

初始學習率設為 $\epsilon = 0.01$，並遵循手動驗證集啟發式調校：每當驗證集錯誤率停止改善時，手動將學習率除以 10。在兩張 3GB GTX 580 顯示卡上，經歷約 90 個 epoch、歷時 5 至 6 天完成訓練，期間學習率總共縮減了 3 次。

## 如何解讀實驗結果

先分清楚兩個問題。只換掉一個元件，訓練速度或錯誤率會怎麼變？把所有元件組在一起，參賽成績又如何？競賽成績只能回答後者。

### 基準環境與評測維度

論文的核心實驗分佈於兩個主要資料集切分：
- **ILSVRC-2010 評測**：具備完整的訓練集（1.2M 影像）、驗證集（50,000 影像）以及**已公開標籤**的測試集（150,000 影像）。指標採用單一預測錯誤率（Top-1 error）與前五名候選未涵蓋標籤之錯誤率（Top-5 error）；
- **ILSVRC-2012 競賽**：測試集標籤完全未公開，僅能透過主辦方伺服器提交獲得測試評分。

對照基線（Baselines）涵蓋了當時基於手工特徵的頂尖系統：NEC 團隊的稀疏編碼（Sparse Coding）以及泛歐團隊的密集 SIFT 特徵結合 Fisher 向量編碼。

### 元件級受控診斷（Component Diagnostics）

論文在 Section 3 與 Section 4 報告了一系列局部消融數據：

1. **ReLU 優化加速（Section 3.1、Figure 1）**：在 CIFAR-10 上以四層卷積網路測試，ReLU 達到 25% 訓練誤差的速度比 $\tanh$ 快 6 倍。**邊界**：這是特定小型網路在固定訓練集上的收斂速度診斷，不能直接線性換算為 ImageNet 上的最終分類準確率增益；
2. **雙 GPU 分流效益（Section 3.2）**：相較於在單張 GPU 上訓練一個每層卷積核數量減半的較小網路，雙 GPU 拓撲使 Top-1 與 Top-5 錯誤率分別下降 1.7% 與 1.2%。**邊界**：作者在腳註 4 中坦承，單卡對照組的最後一層卷積與全連接層參數並未嚴格減半，因此該比較在參數規模上對單卡基準略微偏袒；
3. **局部響應正規化（Section 3.3）**：在 ImageNet 上，引入 LRN 使 Top-1 與 Top-5 錯誤率分別下降 1.4% 與 1.2%；
4. **重疊池化（Section 3.4）**：$s=2, z=3$ 相較於 $s=2, z=2$ 不重疊池化，使 Top-1 與 Top-5 錯誤率降低 0.4% 與 0.3%；
5. **PCA 色彩抖動（Section 4.1）**：作者報告色彩增強使 Top-1 錯誤率下降超過 1 個百分點；
6. **Dropout 消除過擬合（Section 4.2）**：缺乏 Dropout 時網路呈現實質的嚴重過擬合；引入 Dropout 使得訓練達到收斂所需的迭代次數約略加倍。

### 基準評測對比（Table 1 與 Table 2）

在 ILSVRC-2010 測試集上（Table 1）：
- **稀疏編碼（Sparse Coding 基線）**：Top-1 為 47.1%，Top-5 為 28.2%；
- **Fisher 向量（SIFT + FVs 基線）**：Top-1 為 45.7%，Top-5 為 25.7%；
- **AlexNet（單一 CNN）**：Top-1 降至 **37.5%**，Top-5 降至 **17.0%**。

在 ILSVRC-2012 競賽中（Table 2 與 Section 6）：
- 採用傳統特徵的亞軍方案， Top-5 錯誤率為 **26.2%**；
- 單一 AlexNet 模型在驗證集上的 Top-5 錯誤率為 **18.2%**；
- 合併五個 CNN 的預測後，驗證集與測試集的 Top-5 錯誤率都是 **16.4%**。
- 再加入兩個先用更多 ImageNet 資料預訓練的 CNN，七個模型合併預測，在測試集上的 Top-5 錯誤率降到 **15.3%**。

這次勝出的是完整系統。只看競賽成績，無法分辨網路深度、ReLU、雙卡分工、資料增強、Dropout 和學習率調整各自貢獻了多少。

## 證據地圖

先看作者測到了什麼，再看他們怎麼解釋，以及哪些結論還需要其他實驗支持。

### 論文直接證據

1. **ReLU 加速收斂診斷**：Section 3.1 與 Figure 1 證明，在 CIFAR-10 四層卷積網路中，使用 ReLU 取代 $\tanh$ 能將達到 25% 訓練誤差的優化迭代數縮短至六分之一；
2. **多 GPU 分割誤差降低**：Section 3.2 證明，雙卡非對稱拓撲相較於參數量受限的單卡模型，能降低 1.7% Top-1 與 1.2% Top-5 錯誤率；
3. **局部響應正規化與重疊池化微幅改善**：Section 3.3 與 3.4 報告 LRN 降低 1.4%/1.2% 錯誤率，重疊池化降低 0.4%/0.3% 錯誤率；
4. **資料增強與 Dropout 抑制過擬合**：Section 4.1 證明 PCA 色彩增強帶來 >1% 的 Top-1 改善；Section 4.2 證明 Dropout 成功阻止了 6,000 萬參數全連接層的過擬合，儘管收斂耗時加倍；
5. **ImageNet 基準突破**：Table 1 證明在 ILSVRC-2010 上取得 37.5%/17.0% 錯誤率，顯著超越 SIFT/Fisher 向量的 45.7%/25.7%。

### 作者因果解讀

1. **ReLU 為訓練大網路的必要前提**：作者主張若無 ReLU，受限於反向傳播梯度飽和，在當時的硬體條件下不可能在數天內訓練完成八層深度的卷積神經網路；
2. **雙 GPU 拓撲為兼顧容量與通訊的最佳折衷**：作者認為第二、四、五層卡內獨立、第三與全連接層跨卡連接的設計，是在 GTX 580 頻寬與顯存限制下最大化網路特徵容量的最佳架構；
3. **Dropout 實現了指數級子網路的隱式集成**：作者將 Dropout 描述為極低成本的集成近似，認為其阻止了特徵間脆弱的共適應現象；
4. **權重衰減也有助於訓練**。作者指出，在這組 SGD 設定下，0.0005 的權重衰減除了正則化的作用，也降低了訓練誤差。

### 論文未證明

1. **未給出全因子交叉消融（Full Factorial Ablation）**：論文的元件實驗多在不同階段、不同小型網路或不同資料子集上進行。論文未證明當移除 LRN 或重疊池化時，在包含完整 Dropout 與資料增強的全尺寸 AlexNet 上是否具備統計顯著的誤差差異；
2. **未證明雙 GPU 特殊連接優於全局資料並行**：受限於當年的自製 CUDA 程式庫，作者未與現代資料並行（Data Parallelism）進行吞吐量與通訊開銷的標準橫向對比；
3. **未證明 LRN 為通用歸一化解**：論文未與後續出現的批次歸一化（BatchNorm）或層歸一化（LayerNorm）進行比較，亦未證明其在更深層網路中的數值穩定性；
4. **未排除驗證集反覆調校帶來的選擇偏差**：學習率衰減節奏與 LRN 超參數均依據驗證集手動決定，論文未在多個隨機種子或獨立測試集上提供信賴區間（Confidence Intervals）。

### Bloss0m 工程化整理

1. **系統配方大於孤立技巧**：AlexNet 的本質是一套由底層硬體記憶體拓撲驅動的系統工程。過度神化其 11×11 卷積或雙卡通道分組，而忽略其背後的顯存約束與資料擴增邏輯，是常見的工程誤讀；
2. **歷史硬體限制的識別與剝離**：雙 GPU 通道分組與 LRN 是 2012 年特定的時代產物。在現代硬體與框架中，應果斷以分散式資料並行（DDP）與 BatchNorm/LayerNorm 替換之；
3. **分開測試三件事**。模型能學到多複雜的規律？訓練多久才會收斂？換一批沒看過的影像，準確率還剩多少？分別調整網路結構、優化器和正則化方法，比較容易找出問題。

## Artifact 與可重現性

想重現 **NeurIPS 2012** 這篇論文，先確認手上的程式碼是哪一個版本。

截至 **2026-08-09**，原論文作者於 Google Code 釋出的原生 `cuda-convnet` 專案已封存。原始碼仰賴特定硬體和舊版 CUDA 驅動程式，**下載後無法直接在現代環境執行**。後來的 [BVLC Caffe AlexNet 模型定義](https://github.com/BVLC/caffe/tree/master/models/bvlc_alexnet) 提供了 `prototxt` 和預訓練權重，可用來重建部分流程。

「重現 AlexNet」可能指三件不同的事。

1. **功能重建（Functional Reconstruction）**：在現代深度學習框架（如 PyTorch）中按照 Figure 2 搭建等效的卷積與全連接層序列，輸出形狀完全吻合。此層級在現代環境中可 100% 達成；
2. **協定重建（Protocol Reconstruction）**：嚴格落實 $224 \times 224$ 隨機裁剪、水平翻轉、PCA 色彩擾動、Dropout 比率 0.5、SGD 動量 0.9、權重衰減 0.0005 以及驗證集驅動的學習率手動階梯衰減。此協定可完整對齊；
3. **數值精確重建（Numerical Reconstruction）**：試圖在 ILSVRC 測試集上達成與原論文 Table 1（37.5%/17.0%）或 Table 2（15.3%）完全逐位元對齊的誤差數值。由於 ILSVRC 競賽官方未公開正式測試集標籤、原始資料解碼器隨機性、浮點運算非決定性以及作者原始學習率衰減決策包含人工介入，此層級在客觀上**不可嚴格復現**。

**獨立重現範疇聲明**：
本文核對了論文中的數據、公式和公開模型檔案，沒有重新訓練完整的 ImageNet 模型。文中的實驗結果都來自原作者。

## Bloss0m 工程判斷：什麼時候適合用？

結合機器學習工程實踐，以下對 AlexNet 下篇各項技術的適用情境提出明確判斷：

### 何時值得採用 AlexNet 的工程方法論

1. **建立卷積網路訓練的最小對照基線（CNN Baseline）**：當團隊需要在邊緣設備或特定領域自建小規模卷積網路時，AlexNet 展現了最經典的「資料增強 + ReLU + 動量 SGD + 階梯衰減」基礎配方，適合作為檢驗管線是否連通的第一步；
2. **讓 CPU 提前備妥資料**。GPU 還在處理上一批影像時，CPU 就可以開始解碼和增強下一批影像，減少 GPU 等待資料的時間。
3. **正則化手段的逐項量測意識**：將資料幾何擴增、特徵色彩擾動與 Dropout 的泛化收益分開量測，而非盲目同時疊加所有正則化技巧。

### 什麼時候不要直接套用

1. **切勿在生產代碼中保留局部響應正規化（LRN）**：LRN 運算繁瑣且缺乏跨樣本統計支持，早已被批次歸一化（Batch Normalization）與層歸一化（Layer Normalization）徹底取代。盲目引入 LRN 僅會增加額外的核心呼叫與顯存存取延遲；
2. **切勿複製雙 GPU 局部連接拓撲**：Figure 2 中第二、四、五層的卡內封閉與第三層的跨卡通訊，純粹是為了解決兩張 3GB GTX 580 顯存與 PCI-e 頻寬不足的無奈折衷。現代單張 GPU（如 24GB、80GB 顯存）可輕易容納整個模型，跨卡訓練應採用標準的分散式資料並行（DDP）或張量並行（Tensor Parallelism），硬編碼卡間通道分組只會帶來災難性的程式碼複雜度；
3. **即時服務先測單次裁切**。10 次前向運算的計算量接近單次的 10 倍。先量測準確率、延遲和費用，再看多裁切幾次值不值得。
4. **自動調整學習率**。當年研究人員得自己觀察驗證集的錯誤率。現在可以用 ReduceLROnPlateau 在進展停滯時降低學習率，也可以搭配預熱和餘弦退火（Cosine Annealing）。

關於更深層網路遭遇的退化問題（Degradation Problem）以及如何透過殘差捷徑取代平坦卷積堆疊，請參閱本系列的延伸閱讀：[ResNet 精讀：深度殘差學習的本質](/paper-reading/37-resnet-deep-residual-learning/)。

## 三個重點

1. AlexNet 用 ReLU 加快訓練，把網路分到兩張 GPU 上運算，再靠資料增強和 Dropout 減少過度擬合。
2. 圖 1 的小型卷積網路要達到 25% 訓練錯誤率，用 ReLU 所需的訓練迭代次數約為 tanh 的六分之一。AlexNet 在 ILSVRC-2010 的 Top-1 和 Top-5 錯誤率分別是 37.5% 和 17.0%。到了 2012 年，冠軍團隊合併多個模型的預測，Top-5 錯誤率為 15.3%，第二名為 26.2%。
3. 作者分別測試了幾項改動，沒有比較所有組合。今天要不要沿用雙 GPU 分工、局部反應正規化或十次裁切推論，得在自己的硬體和資料上比較速度與準確率。

## Primary sources

- [AlexNet 完整論文 PDF（NeurIPS 2012）](https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf)：Figure 1–3、Sections 3–6、Table 1–2。
- [BVLC Caffe AlexNet 模型定義倉庫](https://github.com/BVLC/caffe/tree/master/models/bvlc_alexnet)：可用來對照模型架構的 prototxt 和權重檔案。
- [AlexNet（上）：先用證據讀懂它為何改變 ImageNet](/paper-reading/01-alexnet-paper-reading-part-1/)：本系列第一部分，專注於競賽評測環境、問題意識與宏觀架構。
- [ResNet 論文精讀：深度殘差學習](/paper-reading/37-resnet-deep-residual-learning/)：深度卷積網路退化問題與殘差學習跳躍連接之後續演進。
