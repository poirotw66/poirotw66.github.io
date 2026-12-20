---
title: "Nano Banana 2 Lite 與 Gemini Omni Flash：官方規格、預覽限制與導入判斷"
description: "整理 Google 公布的 Nano Banana 2 Lite 與 Gemini Omni Flash 規格、價格與預覽限制，並說明影像到影片管道在導入前應驗證的事項。"
pubDate: 2026-07-01
updatedDate: 2026-08-29
tldr:
  - "Google 公布 Nano Banana 2 Lite 文字轉圖約 4 秒、1K 圖像 0.034 美元；這些是官方數字，仍需用自己的提示詞與流量驗證"
  - "Gemini Omni Flash 仍是 preview：影片長度、參考媒體、場景延伸與人物一致性都有明確限制"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Industry Pulse"
tags: ["Gemini","Google","AI","多模態"]
kind: "article"
showToc: true
image: "/blog/32-gemini-omni-flash-nano-banana-2-lite/title_image.webp"
---
做一支室內設計短片，值得先產生幾張不同風格的房間圖片，讓使用者挑好再生成影片嗎？Google 的示範把工作分成兩步，由 **Nano Banana 2 Lite** 畫出靜態圖，再交給 **Gemini Omni Flash** 生成影片。發布時，前者已正式上線，後者仍在預覽階段。

以下速度、品質與價格均為 Google 公布的資料。導入前，建議用自己的提示詞和輸出解析度測量等待時間、失敗率和成本，並確認服務在目標地區是否可用。

## 1. Nano Banana 2 Lite：先讀官方規格，再做自己的基準

**Nano Banana 2 Lite**（模型代號：`gemini-3.1-flash-lite-image`）定位於快速構思與高吞吐量管道。Google 建議仍使用第一代 Nano Banana（`gemini-2.5-flash-image`）的開發者評估升級，但是否划算仍取決於既有提示詞相容性、品質門檻與回歸測試結果。

![Benchmark](/blog/32-gemini-omni-flash-nano-banana-2-lite/benchmark.gif)

### 核心優勢

*   **官方延遲數字**：Google 公布文字轉圖約 **4 秒**，適合列入互動原型與快速草圖的候選模型。
*   **官方價格**：1K 圖像為 **0.034 美元**；大量生成時還要把重試、審核、儲存與後處理成本算進去。
*   **品質主張**：Google 強調提示詞依從性、人物一致性與圖中文字能力；這些項目應用固定測試集自行驗證，不能只看官方 demo。

**API 呼叫範例 (Python)**：
```python
from google import genai
from PIL import Image
import io

client = genai.Client()

# 使用 Nano Banana 2 Lite 生成圖像
response = client.models.generate_content(
    model="gemini-3.1-flash-lite-image",
    contents="A futuristic cityscape at sunset, cinematic lighting"
)

# 獲取並儲存生成的圖像
for part in response.parts:
    if part.inline_data:
        image = Image.open(io.BytesIO(part.inline_data.data))
        image.save("output_nano_banana.png")
```

### 認識 Nano Banana 家族

Google 亦針對不同需求，將 Nano Banana 家族進行了明確的定位：

![Model Table](/blog/32-gemini-omni-flash-nano-banana-2-lite/model_table.gif)

*   **Nano Banana 2 Lite (Gemini 3.1 Flash Lite Image)**：以速度為優先，適合一次需要大量草圖的工作。
*   **Nano Banana 2 (Gemini 3.1 Flash Image)**：Google 定位為兼顧畫質、延遲與成本的通用選項。
*   **Nano Banana Pro (Gemini 3 Pro Image)**：面向準確度優先、需要較多控制與推理的複雜任務。

目前，Nano Banana 2 Lite 已在 Google AI Studio、Gemini API 以及 Gemini Enterprise Agent Platform 上線，並同步推廣至包含 Google 搜尋 (AI Mode)、Gemini App、NotebookLM 等眾多消費者產品中。

## 2. Gemini Omni Flash：preview 能力與限制要一起看

在今年的 Google I/O 大會上，結合了 Gemini 多模態推理與影片生成編輯能力的 **Gemini Omni** 首度亮相。而現在，**Gemini Omni Flash** (`gemini-omni-flash-preview`) 已正式透過 Gemini API 與 Google AI Studio 開放給開發者預覽測試。

這款模型支援文字、圖像與影片輸入，以及影片生成與對話式編輯。Google 公布的價格為每生成一秒影片 **0.10 美元**（與 Veo 3.1 Fast 相同）；這只是生成費用，產品端仍需計入重試與內容審核。

### Omni Flash 可以怎麼用？

你可以用日常語言描述要改的畫面，或提供參考圖片和影片，指明想保留的場景細節。Google 也示範了如何運用 Gemini 的背景知識安排歷史或生物題材的畫面，以及讓文字或圖形跟著畫面中的動作移動。實際效果仍要逐段檢查。

**API 呼叫範例 (Python)**：
```python
from google import genai

client = genai.Client()

# 上傳參考媒體（例如 Nano Banana 生成的圖片或一段基準影片）
# reference_media = client.files.upload(file="source_image.png")

# 使用 Gemini Omni Flash 進行影片生成或編輯
response = client.models.generate_content(
    model="gemini-omni-flash-preview",
    contents=[
        "Transform this scene to look like a watercolor painting, maintaining smooth motion.",
        # reference_media
    ]
)
```

### 當前預覽版的限制

值得注意的是，作為預覽版，Omni Flash 目前仍有一些限制：
*   官方預覽版目前最長約 **10 秒** 的影片。
*   Gemini API 尚未支援上傳音訊參考與場景延伸 (Scene Extension) 功能。
*   雖然 API 接受最長 3 秒的影片參考，但模型目前還無法完美處理。
*   在切換場景或平移鏡頭時的人物一致性仍有進步空間。

## 3. 串接判斷：先產圖，再產影片

Google 的 demo 採用一個容易理解的串接方式：先以 **Nano Banana 2 Lite** 產生靜態圖，再把圖像交給 **Gemini Omni Flash** 動畫化。搭配 **Interactions API** 可保留對話歷史與上下文，官方目前示範最多三次連續編輯。這是一種可測試的參考架構，不代表每種產品都應多加一道模型呼叫。

### Anywhere 和 Space Lift 的處理順序

下圖標出兩次模型呼叫的先後順序。

```mermaid
sequenceDiagram
    participant User
    participant App as App Frontend
    participant NanoBanana as Nano Banana 2 Lite<br>(Image Gen)
    participant OmniFlash as Gemini Omni Flash<br>(Video Gen)

    User->>App: 上傳原始照片 (如自拍或房間)
    App->>NanoBanana: API Request: 照片 + 風格提示詞 (Style Prompt)
    NanoBanana-->>App: 回傳高畫質靜態風格圖 (4秒內)
    App-->>User: 顯示圖片預覽選項
    User->>App: 點擊「轉換為影片」
    App->>OmniFlash: API Request: 靜態圖片 + 動態提示詞 (Motion Prompt)
    OmniFlash-->>App: 回傳高品質動態影片
    App-->>User: 播放電影級展示影片
```

### Google 的三個示範應用

- **Anywhere** 讓使用者上傳自拍照，挑選想去的地標，再把合成照片製成短片。
- **Space Lift** 從一張房間照片產生多種室內設計方案。使用者選好風格後，才生成房間導覽影片。
- **Omni Product Studio** 把 Nano Banana 2 Lite 產生的商品圖片製成宣傳短片。

## 多做一步產圖，划算嗎？

按照 Google 公布的單價，一段 10 秒影片的生成費用是 1 美元。若先做四張 1K 圖片供人挑選，會多花 0.136 美元。關鍵是，先選圖能不能減少重做影片的次數？

可以先用少量任務比較兩種流程，記下人物外觀改變、參考畫面不符等退件原因。把重試、審核和儲存費用都算進去，再除以最後能用的影片數量。若影片生成失敗，也要決定是否保留已選好的圖片，讓使用者稍後重試。

> **花花的一句話**
>
> 沙發顏色不對？先在圖片上改好，別等整支影片做完才發現，喵！🐾
>
> **花花的工程提醒**
>
> Google 公布的四秒是文字轉圖的時間。若要估計使用者實際等多久，還得計入排隊、傳輸和重試。

## 延伸閱讀

- 想看短影音摘要怎麼處理資料來源，可讀 [NotebookLM 短影音摘要](/blog/33-google-notebooklm-ai-clips/)。
- 若評估的是企業平台而非單一 API，可對照 [Gemini Enterprise Agent Platform](/blog/68-gemini-enterprise-agent-platform/)。
- 若要進一步看多媒體 AI 的產品化取捨，可讀 [Google Cloud × 訊連科技](/blog/41-google-cloud-cyberlink-ai-multimedia/)。

*資料來源：[Google 官方部落格：Start building with Nano Banana 2 Lite and Gemini Omni Flash](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-omni-flash-nano-banana-2-lite/)*
