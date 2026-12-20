---
title: "Furbo 如何把 BLIP 推論成本降低約八成？從 GPU 遷移到 AWS Inferentia2"
description: "Tomofun 將寵物攝影機的影像模型搬到 Inf2，保留 GPU 備援、分開調整 API 和推論容量，並把 Docker 映像預先放進 AMI。"
pubDate: 2026-07-16
updatedDate: 2026-08-06
tldr:
  - "演講報告的成本降幅為 81.6%，AWS 技術文章則為 83%。兩者談的是特定推論工作的成本，不能套用到 Tomofun 的整張雲端帳單。"
audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["架構模式","AWS","Platform Engineering"]
kind: "article"
showToc: true
subtitle: "AWS × Tomofun — Hardware-Software Co-Optimization from Custom Silicon to 82% Inference Cost Savings"
image: "/blog/59-aws-inferentia-tomofun-furbo/title_image.webp"
---
Furbo 寵物攝影機要隨時留意狗狗在做什麼。據 Tomofun 的 Ricky 分享，光是跑影像描述模型 BLIP，每月就要花近 **10 萬美元**，約占公司 AWS 帳單的 **20%**。

Tomofun 把這項工作從 GPU 搬到採用 Inferentia2 晶片的 Inf2 執行個體。Ricky 在演講中報告的成本降幅是 **81.6%**，AWS 技術文章則記載 **83%**。兩份資料都指向約八成的降幅，但沒有足夠資訊解釋兩個數字的差異。

> **花花的一句話**
>
> 假設一項服務占總帳單兩成，這項服務省下八成，其他費用都不變，整張帳單就會少約 16%。

本文整理自 AWS 的 Howard 與 Tomofun 的 Ricky 合講的場次。架構、程式片段與壓測方法另參考 Tomofun 的林正信（Tibo）、Ray 和 AWS 的 Howard 合寫的 [Cost effective deployment of vision-language models for pet behavior detection on AWS Inferentia2](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/)。關於如何拆分帳單與共用部署環境，可參考[FinOps × Agent 治理](/blog/58-ecloudvalley-omifin-maiah-governance/)和[HoyaBit Bedrock AgentCore](/blog/56-aws-hoyabit-bedrock-agentcore/)。

## AWS 的晶片和開發工具怎麼配合？

Howard 介紹了 AWS 旗下 Annapurna Labs 十多年來的研發工作。從伺服器的網路、虛擬化，到模型訓練與推論，各有不同的晶片負責。

```mermaid
flowchart TB
  subgraph Stack[AWS Vertical AI Stack]
    Nitro[Nitro 6<br/>IO / Network / Security Offload]
    Graviton[Graviton 5<br/>ARM CPU]
    Trainium[Trainium 3<br/>Training]
    Inf2[Inferentia 2<br/>Inference]
    Neuron[Neuron SDK<br/>PyTorch / vLLM / HF]
  end
  Nitro --> Graviton
  Nitro --> Trainium
  Nitro --> Inf2
  Neuron --> Trainium
  Neuron --> Inf2
```

### 演講中提到的晶片

以下時程與效能數字依演講當時的說法整理。不同模型和硬體設定的結果不能直接互相比較。

| 產品 | 用途 | 講者提到的重點 |
| --- | --- | --- |
| Nitro 6 | 虛擬化、網路與安全 | 將底層 I/O 移到專用晶片，讓 CPU 留給使用者的工作 |
| Graviton 5 | Arm CPU | C9、M9 系列於 2026 年 6 月正式推出 |
| Trainium 3（Trn3） | 模型訓練 | 採台積電 3 奈米製程，講者當時預期於 2026 年下半年推出 |
| 第三代 NeuronLink 與 NeuronSwitch | 晶片互連 | 讓數百顆 Trainium 協同運算 |
| Inferentia2 | 模型推論 | 2022 年發表，案例包括 ByteDance、Airbnb 和 Autodesk |

演講也提到，Llama 2 測試的每個 token 成本降低 55%，吞吐量達原來的 4 倍。Autodesk 案例的預估降幅為 25%。這些數字與 Furbo 的測試分開計算。

### Neuron SDK 如何協助移植

Neuron SDK 支援 PyTorch Lightning、vLLM 和 Hugging Face。演講當時，原生 PyTorch 整合仍在測試，預計 2026 年下半年正式推出。

若需要進一步調校，工程師可以用 Neuron Kernel Interface（NKI）控制記憶體存取和算子編譯，或在 VS Code 中使用 Neuron Explorer，檢查晶片之間是否花太多時間等待同步。

## Tomofun 怎麼把 Furbo 的推論搬到 Inf2？

### 1. 先找出最花錢的模型

台灣公司 Tomofun 的 Furbo Dog Nanny 是一項訂閱服務，透過影像和聲音辨識進食、喝水、嘔吐、嚎叫等行為，也會提醒飼主留意疑似癲癇發作或火災警報等狀況。據講者說法，Furbo 在美國智慧寵物攝影機市場占有率超過 90%，服務曾協助救援超過一萬隻寵物。

負責描述影像的 BLIP 原本在 G4dn 等 GPU 執行個體上運作。團隊想降低數十萬台裝置全天候監控的費用，又希望保留已針對 PyTorch 調整過的模型程式碼。

### 2. 讓 API 和推論服務分別擴充

依 [AWS 技術部落格](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/)，Furbo 的寵物行為偵測服務採 **兩層自動擴縮** 設計：

```mermaid
flowchart TB
  Cam[Furbo 攝影機影像串流]
  CF[Amazon CloudFront]
  ELB[Elastic Load Balancing]
  API[第一層 Auto Scaling<br/>Pet-behavior API Servers]
  Inf[第二層 Auto Scaling<br/>BLIP Inference on Inf2]
  CW[Amazon CloudWatch<br/>Latency / Throughput / Errors]
  Alert[即時告警推播]

  Cam --> CF --> ELB --> API --> Inf --> Alert
  API --> CW
  Inf --> CW
  CW -->|依請求量擴縮| API
  CW -->|依請求量擴縮| Inf
```

1. 攝影機擷取的影像經過 CloudFront 和負載平衡器（ELB），進入第一層 API 伺服器。
2. API 把影像送到第二層推論伺服器。Inf2 容器會載入用 Neuron SDK 編譯的 BLIP 元件。
3. 遷移期間，API 可以在 GPU 和 Inf2 之間切換。團隊能逐步把正式流量交給 Inf2，攝影機端和後續警報流程都不必改寫。
4. CloudWatch 追蹤延遲、吞吐量與錯誤率。團隊先壓測每種機型能處理多少張影像，再依實際請求量增減兩層伺服器的數量。

### 3. 分開編譯 BLIP 的三個元件

在這個案例裡，Neuron 編譯時需要先固定輸入和輸出張量的形狀。Tomofun 把 BLIP 拆成影像編碼器、文字編碼器與文字解碼器，分別調整輸入輸出格式，保留預訓練模型的邏輯。以下程式片段以文字編碼器為例。

#### 先取出主要張量

用一層封裝讓 `forward` 只回傳第一個張量，方便追蹤和編譯。

```python
class TextEncoder(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, input_ids, attention_mask, encoder_hidden_states, encoder_attention_mask):
        output = self.model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            encoder_hidden_states=encoder_hidden_states,
            encoder_attention_mask=encoder_attention_mask,
            return_dict=False,
        )
        return output[0]
```

#### 把結果轉回原本的格式

下面的 `TextEncoderWrapper` 會把輸出包成只含一個元素的 tuple，讓原本呼叫模型的程式能繼續使用相同的介面。

```python
class TextEncoderWrapper(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = TextEncoder(model)

    @classmethod
    def from_model(cls, model):
        wrapper = cls(model)
        wrapper.model = model
        return wrapper

    def forward(self, input_ids, attention_mask, encoder_hidden_states, encoder_attention_mask, return_dict):
        output = self.model(input_ids, attention_mask, encoder_hidden_states, encoder_attention_mask)
        return (output,)
```

#### 追蹤運算並儲存編譯結果

先準備形狀與資料型別符合預期的測試輸入，再用 `torch_neuronx.trace()` 編譯 `model.text_encoder.model`，最後以 `torch.jit.save()` 儲存 TorchScript 檔案。

```python
inputs = (
    torch.ones((1, 8), dtype=torch.int64),
    torch.ones((1, 8), dtype=torch.int64),
    torch.ones((1, 577, 768), dtype=torch.float32),
    torch.ones((1, 577), dtype=torch.int64),
)
encoder = torch_neuronx.trace(
    model.text_encoder.model,
    inputs,
    compiler_args="--auto-cast-type fp16 --logfile log-neuron-cc.txt",
)
torch.jit.save(encoder, os.path.join(directory, "text_encoder.pt"))
```

部署時載入編譯產物：

```python
models.text_encoder = TextEncoderWrapper.from_model(
    torch.jit.load(os.path.join(directory, "text_encoder.pt"))
)
```

據講者估計，編譯約需 **2 到 3 小時**。影像編碼器與文字解碼器也分別編譯，部署時再把三個元件接起來。

#### 用攝影機常見問題做壓測

團隊針對每段影像詢問「狗在吠叫嗎？」「牠在玩嗎？」「牠在啃家具嗎？」等問題。AWS 文章指出，一台配備一顆 Inferentia2、32 GB 記憶體的 inf2.xlarge 就能達到所需的吞吐量與延遲。

演講展示的設定是 8 個工作程序（worker），並行數設為 8。伺服器執行緒不足時，用戶端同時送出更多請求，只會讓延遲快速上升。這組設定適用於該次測試，換模型或改變影像大小後都要重測。

下圖使用演講中的 81.6%。[AWS 官方技術文](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/)則以 GPU 隨需執行個體（On-Demand）為比較基準，報告在維持效能的前提下節省 83%。

```mermaid
flowchart LR
  BLIP[BLIP PyTorch Model]
  Wrap[Vision / Text Enc / Dec Wrappers]
  Trace[neuronx.trace 靜態編譯]
  Inf2[Inferentia 2 推理]
  Save[81.6% 成本節省]

  BLIP --> Wrap --> Trace --> Inf2 --> Save
```

### 4. 把 Docker 映像預先放進 AMI

流量突然增加時，新開的 EC2 執行個體還要下載 **3.6 GB** 的 Docker 映像。團隊改把映像放進自訂的 Amazon Machine Image（AMI），開機時就能直接啟動推論服務。

演講提到原本下載約需 9 分鐘，改用 AMI 後冷啟動省下約 2 分鐘，並另列 15% 的效能改善。這幾項數字的量測起點和基準未交代清楚，無法直接用 2 分鐘除以 9 分鐘來驗算。

### 5. 下一步還能省多少？

根據演講與[AWS 官方文](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/)，團隊當時的 CPU 使用率約 80%，NeuronCore 約 60%。講者估計繼續調校有機會再省 10% 到 15%，實際結果仍待測試。

團隊也計畫把更多多模態模型、參數量低於 100 億的語言模型，以及吠叫辨識等音訊工作移到 Inf2，並評估用 AWS Deep Learning Containers（DLC）簡化套件管理。

## 相關資源

| 資源 | 說明 |
| --- | --- |
| [AWS ML Blog：Pet behavior detection on Inferentia2](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/) | 完整兩層架構、BLIP Wrapper／編譯程式碼、壓測與 83% 降本數據 |
| [AWS Neuron 文件](https://awsdocs-neuron.readthedocs-hosted.com/) | Inferentia2 開發、編譯與部署參考 |
| [BLIP 論文（arXiv:2201.12086）](https://arxiv.org/pdf/2201.12086) | Bootstrapping Language-Image Pre-training 原始架構 |
| [Furbo 官網](https://furbo.com/) | 產品與 AI 功能介紹 |
| Tomofun 技術部落格 | 更多 AI、後端與前端開發實務 |
| Tomofun 職缺招募 | 前端、後端、App、韌體工程師 |

## 評估遷移前先量哪些數字？

1. 最貴的模型占雲端總費用多少？每處理一張影像要花多少錢？
2. 同一批請求在 GPU、Inf2 或 Graviton 上的吞吐量和延遲有何差異？
3. 固定輸入形狀與提前編譯會增加多少維護時間？
4. 擴充容量時，等待機器、下載映像和載入模型各要多久？
5. 預先把 Docker 映像放進 AMI 能省下多少啟動時間？
6. Neuron SDK、NKI 和 Explorer 是否支援團隊需要的操作與效能分析？

> **花花的工程提醒**
>
> 計時要從提出擴充請求，一路量到新機器能處理第一張影像。只量下載速度，很容易高估預先放入映像能省下的時間。
