---
title: "BloomRender 操作手冊：從文字生圖到證件照、形象照、旅遊照與虛擬試穿"
description: "用 BloomRender 從文字生圖，或上傳照片製作形象照、旅遊照和虛擬試穿圖。跟著截圖設定尺寸、調整光線，練習證件照排版與下載。"
pubDate: 2025-03-10
updatedDate: 2026-10-23
tldr:
  - "BloomRender 是以 Google Gemini 驅動的 AI 照片工作室"
  - "從文字生圖開始，再試試證件照排版、形象照、旅遊照和虛擬試穿。最後用編輯器調整細節。"
audience:
  - "想自己製作履歷照、社群頭像或試穿圖的人"
  - "想跟著截圖學會 BloomRender 各項功能的初學者"
category: "Creator Tools"
tags: ["Gemini","AI Image Generation","多模態","Creator Tools"]

image: "/blog/02-bloom-render/title_image.webp"
showToc: true
---
手邊只有一段畫面描述？從 **Generate Image** 開始。已經有照片，就直接跳到需要的功能，例如製作履歷照用 **Portrait**，想看衣服穿在身上的樣子就用 **Try On**。BloomRender 透過 **Google Gemini API** 生成和編輯圖片。以下截圖都來自 [BloomRender 專案](/projects/bloom-render/)。

> **花花的一句話**
>
> 喵～想換一張履歷照？先試試「白底、自然光、半身照」，看看效果再加細節。
>
> **花花的工程提醒**
>
> 每次只改一個設定。例如，先固定提示詞和比例，只換光線描述，比較兩張圖的臉部陰影。

## 1. 文字生圖：從文字描述到示意圖

### 1.1 輸入提示詞（Prompt）

![在 Generate 分頁輸入提示詞](/projects/bloom-render/generate_1_prompt.webp)

- 進入首頁上方的 **「Generate Image」** 分頁。
- 在「Describe the image you want to create」文字框中輸入你想要的畫面，例如：
  - 「乾淨白底半身人像，適合履歷使用」
  - 「辦公室背景、自然光、微笑表情」
- 下方可調整：
  - **Aspect Ratio**：1:1、4:3、3:4、16:9、9:16
  - **Image Count**：一次生成 1～4 張圖。

想更精確地指定髮型、服裝、光線和構圖，可以參考操作手冊裡的 **JSON 提示詞範例**，按欄位填入自己的需求。

**建議**：先用簡短的描述試幾張，選好風格後，再到編輯器調整細節。

### 1.2 瀏覽生成結果

![文字生圖生成結果](/blog/02-bloom-render/title_image.webp)

- 生成完成後，介面會顯示一組縮圖卡片：
  - 按 **Download** 下載單張 PNG，或按 **Edit This** 在編輯器中繼續修圖。
  - 若同時生成多張，上方會出現 **Download All as ZIP**，可將所有結果打包下載。
- 想換風格時，先下載要保留的圖片。按 **Generate New Images** 會清除目前結果，讓你重新輸入提示詞。

## 2. AI 證件照：用自拍練習構圖與排版

這裡用一張背景雜亂的自拍，示範如何調整人像位置和底色。若要正式送件，請先確認受理單位是否接受 AI 生成或修改的照片。

### 2.1 準備一張日常的照片

先選一張看得清楚五官的單人照。下圖示範如何描述原始照片。

![單人日常照提示](/projects/bloom-render/idphoto_0_messy_prompt.webp)

這是範例中的原始照片，背景還沒整理。

![單人私下照片](/projects/bloom-render/idphoto_1_messy_image.webp)

### 2.2 設定證件類型與輸出尺寸

![修正後的證件照設定與描述](/projects/bloom-render/idphoto_3_gidp_messy_prompt.webp)

在證件照表單中逐項設定：

1. **證件類型**：選擇實際要使用的證件規格（例如台灣身分證、美國簽證、履歷照）。
2. **修圖等級**：選擇「自然」或「適度美化」，避免過度修飾。
3. **輸出規格**：選擇官方建議尺寸（例如 2×2 inch、35×45 mm）。
4. **服裝**：可選擇自動套用西裝／襯衫，或上傳自備服裝參考照。

表單旁的提示會指出哪些設定會影響照片規格。

### 2.3 證件照欄位選單

![證件照欄位選單](/projects/bloom-render/idphoto_2_messy_idp.webp)

使用欄位選單指定：證件類型、修圖等級、背景顏色（白、藍、紅等標準色）、服裝選項（自動西裝、自備照片等）。

### 2.4 檢查人像位置與底色

![自拍調整為單色背景的正面人像](/projects/bloom-render/idphoto_4_gidp_image.webp)

先確認人物有沒有置中、底色是否正確，再對照所需規格檢查臉部大小和位置。確認後再裁切、排版。

### 2.5 完整 ID Photo 排版輸出

![單人日常照的證件照排版](/projects/bloom-render/idphoto_5_idp.webp)

結果頁會列出證件類型、尺寸、修圖等級和服裝設定，旁邊是排版預覽。要存單張就按圖片下方的下載按鈕，整批下載則選 **Download All**。

輸出格式也可透過編輯器進行微調或裁切，見下方 [編輯器步驟](#3-編輯器微調最後的修飾)。

## 3. 編輯器微調：最後的修飾

如果構圖已經滿意，只有幾個細節想改，可以直接在主編輯器處理。

### 3.1 在編輯器輸入微調指令

![在編輯器中輸入修圖指令](/projects/bloom-render/edit_1_prompt.webp)

在主編輯器中可：

- **Retouch（修圖）**：選取想修改的區域，再說明要改什麼，例如「撫平衣領的皺褶」。
- **Adjust（調整）**：在調整面板輸入更精細的指令，例如：
  - 「柔和膚色，保留臉部細節」
  - 「稍微提亮眼周，保留自然膚質」
- 或使用畫筆／熱區（hotspot），只對特定區域進行處理。

### 3.2 查看微調後的成品

![修圖後的結果](/projects/bloom-render/edit_2_image.webp)

用「比較原圖」切換前後兩張照片。放大看看皮膚有沒有磨得太平，再沿著頭髮和肩膀檢查背景邊緣是否有殘影或鋸齒。

### 3.3 將證件照送入編輯器做細節調整 {#photo-editor}

![正式證件照在編輯器中的微調](/projects/bloom-render/idphoto_6_edit.webp)

把前面的照片匯入編輯器，先看列印預覽，再決定是否需要調整亮度與對比。

**小提醒**：如果是正式證件照，先核對受理單位的修圖限制，別自行改動五官、臉型或膚色。

## 4. AI 形象照（Portrait）：履歷與個人品牌照片

### 4.1 填寫形象照需求

![形象照需求與提示](/projects/bloom-render/portrait_1_prompt.webp)

在 **Portrait** 選擇用途和尺寸比例，再補上一句想要的氛圍與光線。例如「履歷用半身照，微笑，窗邊自然光，保留皮膚紋理」。

### 4.2 檢查半身預覽

![半身構圖與光線預覽](/projects/bloom-render/portrait_2_half.webp)

上傳照片後，看看半身預覽中的臉是否置中，留白是否適合履歷或 LinkedIn 頭像。你可以換張照片，或到編輯器重新裁切。

### 4.3 完整形象照成果

![完整形象照結果](/projects/bloom-render/portrait_3_full.webp)

想保留這張照片就按**下載**，存成 PNG。想試別的表情或姿勢，選**再次生成**。只想改膚色、對比或背景，就選**送入編輯器**。

## 5. AI 旅遊照（Travel）：世界與台灣場景

### 5.1 選擇旅遊主角與風格

可先決定主角風格（例如背包客、城市旅人、情侶旅遊）與整體氛圍（寫實／明信片感／膠片風）。專案手冊中提供男女主角的結構化 prompt 範例（人物特徵、髮型、服裝、場景與光線），可依需求改寫。

- 男主角範例（自拍或日常照作為輸入）：

![旅遊照主角與基本風格男主角](/projects/bloom-render/idphoto_0_messy_prompt.webp)

- 女主角範例（可依「為男主角生成女性伴侶」等描述搭配表單）：

![旅遊照主角與基本風格女主角](/projects/bloom-render/travel_0_girl.webp)

### 5.2 使用地圖與表單設定場景

![世界／台灣地圖與場景選擇](/projects/bloom-render/travel_1_map.webp)

在 **Travel** 分頁的世界地圖或台灣地圖上點選城市或景點。接著在右側表單選擇天氣、時段、服裝和姿勢，再決定要拍半身照，還是拉遠鏡頭多留些風景。

![更細節的旅遊條件設定](/projects/bloom-render/travel_2_setting.webp)

表單可進一步微調氛圍（放鬆、浪漫、冒險）與構圖偏好（人物大比例、多人合照、廣角景觀等）。

![團體／情侶場景設定](/projects/bloom-render/travel_4_group_set.webp)

拍合照時，先選人數和彼此的關係，例如情侶、朋友或家人，再指定要並肩入鏡、自拍，或由別人掌鏡。

### 5.3 產出單人、情侶與團體旅遊照

![單人旅遊照結果](/projects/bloom-render/travel_3_man.webp)

看單人照時，先確認人物有沒有擋住景點，再看光線和色調是否符合所選的天氣與時段。

![情侶或小團體旅遊照結果](/projects/bloom-render/travel_5_cuple_img.webp)

合照則要多看一眼人物互動。牽手時手指自然嗎？兩人對望時，視線有對上嗎？滿意的照片可以單張或整批下載，也可以重新生成或送到編輯器調整。

## 6. AI 虛擬試穿（Try On）：用自己的照片試搭衣服

### 6.1 上傳人物與多套服裝

![上傳人物照與多件服裝](/projects/bloom-render/tryon_1_set.webp)

在 **Try On** 左側上傳光線均勻、背景簡單的全身照或半身照，右側上傳衣服的照片。把衣服攤平，從正面拍，讓領口、袖子和下襬都看得清楚。可上傳的件數和建議比例會顯示在畫面上。

### 6.2 比較穿搭並下載圖片

![試穿結果卡片列表](/projects/bloom-render/tryon_2_img.webp)

每張卡片顯示一套穿搭。先比較衣服的版型和搭配效果，挑出喜歡的幾套。想改背景或光線，再把那幾張送到編輯器。

### 6.3 示範：一張照片試穿多套衣服

#### 上傳人物與服裝

![女性人物與服裝範例](/projects/bloom-render/tryon_3_girl.webp)

把單人照放在 **YOUR PHOTO**，再到 **CLOTHING PHOTOS** 上傳服裝照。畫面中的 `1/5` 表示已上傳 1 張，最多可放 5 張。用 **OUTPUT QUANTITY** 選擇一次產生 1～4 張試穿圖。

#### 產出多套試穿結果

![女性試穿結果（多種風格）](/projects/bloom-render/tryon_4_girl_img.webp)

先試一兩件，看看衣服和身體銜接得是否自然，再增加件數。每張 **STYLE** 卡片下方都能下載該張圖片。整批下載請按 **Download All**，想重試就按 **Try Again**。

## 7. 建議的學習路徑

1. **先從 Generate 練習提示詞** — 學會用簡短描述控制風格與構圖。
2. **再進入 ID Photo / Portrait / Travel / Try On 等結構化表單** — 熟悉各欄位對結果的影響。
3. **最後使用編輯器微調細節** — 利用修圖、濾鏡與裁切，打造最終成品。

更多功能說明與專案技術細節請見 [BloomRender 專案頁](/projects/bloom-render/)；完整圖文手冊與 JSON prompt 範例可參考 [GitHub 上的 BloomRender 操作手冊](https://github.com/poirotw66/bloom-render/blob/main/docs/BLOOMRENDER_MANUAL.md)。

若接著要製作角色貼圖，可讀 [LINE 貼圖上架指南](/blog/03-line-sticker-quick-launch/)，先釐清圖片尺寸、打包方式與送審步驟。
