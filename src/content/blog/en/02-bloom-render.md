---
title: "BloomRender User Manual: From Text-to-Image to ID Photos, Portraits, Travel Photos, and Virtual Try-Ons"
description: "Follow the screenshots to create images from text, edit portraits, lay out ID photos, make travel scenes, and try on outfits in BloomRender."
pubDate: 2025-03-10
updatedDate: 2026-10-23
tldr:
  - "BloomRender is an AI photo studio powered by Google Gemini"
  - "Start with a text prompt, then try ID layouts, portraits, travel scenes, or virtual outfits. Use the editor for finishing touches."
audience:
  - "Anyone making a résumé photo, profile picture, or virtual try-on"
  - "First-time BloomRender users who prefer a visual guide"
category: "Creator Tools"
tags: ["Gemini","AI Image Generation","Multimodal","Creator Tools"]

image: "/blog/02-bloom-render/title_image.webp"
showToc: true
---
If you have a scene in mind, start with **Generate Image**. If you already have a photo, go straight to **Portrait** for a headshot or **Try On** to see how an outfit might look. BloomRender uses the **Google Gemini API** to generate and edit images. All screenshots come from the [BloomRender project](/en/projects/bloom-render/).

> **Huahua in one sentence**
>
> Meow! Need a new headshot? Try “waist-up portrait, white background, natural light” and see what you’d like to change.
>
> **Huahua's engineering note**
>
> Change one setting at a time. Keep the composition and aspect ratio fixed, vary the lighting in the prompt, and compare the shadows on the face.

## 1. Text-to-Image: From Text Descriptions to Concept Art

### 1.1 Entering Prompts

![Entering prompts in the Generate tab](/projects/bloom-render/generate_1_prompt.webp)

- Go to the **"Generate Image"** tab at the top of the homepage.
- Enter the scene you want to create in the "Describe the image you want to create" text box, for example:
  - "Clean white background half-body portrait, suitable for resume use"
  - "Office background, natural light, smiling expression"
- Below, you can adjust:
  - **Aspect Ratio**: 1:1, 4:3, 3:4, 16:9, 9:16
  - **Image Count**: Generate 1 to 4 images at a time.

For more control over hair, clothing, lighting, and composition, adapt the **JSON prompt examples** in the manual.

**Tip** — Try a few images with a short prompt. Once you like the style, open your favorite in the editor.

### 1.2 Browsing the Generated Results

![Text-to-visual generation sample grid](/blog/02-bloom-render/title_image.webp)

- Once generation is complete, the interface will display a set of thumbnail cards:
  - Choose **Download** to save a PNG or **Edit This** to open the image in the editor.
  - If multiple images are generated at once, a **Download All as ZIP** option will appear at the top, allowing you to batch download all results.
- Save any images you want to keep before choosing **Generate New Images**. This clears the results so you can try another prompt.

## 2. ID Photos: Practice Framing and Layout with a Selfie

This example uses a selfie with a busy background to demonstrate framing and background color. Before submitting a photo, check whether the issuing authority accepts AI-generated or edited images.

### 2.1 Prepare an Everyday Photo

Choose a photo of one person with their face clearly visible. Here’s the prompt for our example.

![Solo everyday portrait prompt fields](/projects/bloom-render/idphoto_0_messy_prompt.webp)

Here’s the original photo, before any changes to the background.

![Casual solo portrait sample](/projects/bloom-render/idphoto_1_messy_image.webp)

### 2.2 Choose a Photo Type and Size

![Corrected ID portrait settings and descriptions](/projects/bloom-render/idphoto_3_gidp_messy_prompt.webp)

Complete these fields in the ID photo form.

1. **ID Type**: Select the actual ID specification you want to use (e.g., Taiwan ID, US Visa, resume photo).
2. **Retouch Level**: Choose "Natural" or "Moderate Beautification" to avoid over-editing.
3. **Output Specification**: Select the officially recommended size (e.g., 2×2 inch, 35×45 mm).
4. **Clothing**: You can choose to automatically apply a suit/shirt or upload your own clothing reference photo.

The tips beside the form explain which fields affect the photo specifications.

### 2.3 ID Photo Field Menu

![ID portrait field menu](/projects/bloom-render/idphoto_2_messy_idp.webp)

Use the field menu to specify: ID type, retouch level, background color (standard colors like white, blue, red, etc.), and clothing options (auto suit, custom photo, etc.).

### 2.4 Check the Framing and Background

![Portrait with a plain background](/projects/bloom-render/idphoto_4_gidp_image.webp)

Check that the person is centered and the background matches your selection. Compare the size and position of the face with the requirements before cropping or arranging the photos.

### 2.5 Complete ID Photo Layout Output

![ID portrait layout for the solo everyday shot](/projects/bloom-render/idphoto_5_idp.webp)

The results page shows the print layout alongside the photo type, size, retouching level, and clothing settings. Download a single image with the button beneath it or choose **Download All** for the set.

To adjust the crop, follow the [editing instructions](#3-editor-fine-tuning-final-touches).

## 3. Editor Fine-Tuning: Final Touches

Open the editor when you like the composition and want to change just a few details.

### 3.1 Entering Fine-Tuning Commands in the Editor

![Entering retouching commands in the editor](/projects/bloom-render/edit_1_prompt.webp)

In the main editor, you can:

- **Retouch** — Select an area and describe the change, such as “Smooth the wrinkles in the collar.”
- **Adjust**: Enter more precise commands in the adjustment panel, such as:
  - "Soften skin tone, retain facial details"
  - “Brighten the area around the eyes slightly and keep the natural skin texture.”
- Or use the brush/hotspot to process only specific areas.

### 3.2 Viewing the Fine-Tuned Results

![Results after retouching](/projects/bloom-render/edit_2_image.webp)

Use **Compare Original** to switch between versions. Zoom in to check skin texture, then look for halos or jagged edges around the hair and shoulders.

### 3.3 Sending ID Photos to the Editor for Detailed Adjustments {#photo-editor}

![Fine-tuning formal ID portraits in the editor](/projects/bloom-render/idphoto_6_edit.webp)

Import the photo from the previous section. Check the print preview to see whether the brightness or contrast needs adjusting.

**Tip** — Check the issuing authority’s editing rules first. Leave facial features, face shape, and skin tone unchanged.

## 4. AI Portraits: Resumes and Personal Branding Photos

### 4.1 Filling Out Portrait Requirements

![Portrait requirements and prompts](/projects/bloom-render/portrait_1_prompt.webp)

In **Portrait**, choose the intended use, size, and aspect ratio. Add a short description of the mood and lighting, such as “Résumé portrait, slight smile, natural window light, visible skin texture.”

### 4.2 Checking Half-Body Previews

![Half-body composition and lighting preview](/projects/bloom-render/portrait_2_half.webp)

In the preview, check whether the face is centered and the framing works for your résumé or LinkedIn profile. Try a different photo or adjust the crop in the editor.

### 4.3 Complete Portrait Results

![Complete portrait results](/projects/bloom-render/portrait_3_full.webp)

Choose **Download** to save a PNG, **Generate Again** to try another pose or expression, or **Send to Editor** to adjust skin tone, contrast, or the background.

## 5. AI Travel Photos: World and Taiwan Scenes

### 5.1 Choosing Travel Subjects and Styles

You can first decide on the subject's style (e.g., backpacker, urban traveler, couple traveling) and the overall atmosphere (realistic/postcard feel/film style). The project manual provides structured prompt examples for male and female subjects (character features, hairstyle, clothing, scene, and lighting), which can be rewritten as needed.

- Male subject example (selfie or everyday photo as input):

![Travel portrait subject and basic style for male](/projects/bloom-render/idphoto_0_messy_prompt.webp)

- Female subject example (can be paired with the form using descriptions like "Generate a female companion for the male subject"):

![Travel portrait subject and basic style for female](/projects/bloom-render/travel_0_girl.webp)

### 5.2 Setting Scenes using Maps and Forms

![World/Taiwan map and scene selection](/projects/bloom-render/travel_1_map.webp)

On the **Travel** tab, select a city or landmark on the world or Taiwan map. Use the form on the right to choose the weather, time of day, outfit, and pose. Decide whether to frame the subject from the waist up or include more scenery.

![More detailed travel condition settings](/projects/bloom-render/travel_2_setting.webp)

The form allows further fine-tuning of the atmosphere (relaxed, romantic, adventurous) and composition preferences (large proportion of figures, group photos, wide-angle landscapes, etc.).

![Group/Couple scene settings](/projects/bloom-render/travel_4_group_set.webp)

For group shots, choose the number of people and how they’re related. You can ask for a side-by-side pose, a selfie, or a photo taken by someone else.

### 5.3 Producing Solo, Couple, and Group Travel Photos

![Solo travel portrait results](/projects/bloom-render/travel_3_man.webp)

In solo shots, check that the landmark is still recognizable and that the light and colors match the weather and time of day.

![Couple or small group travel portrait results](/projects/bloom-render/travel_5_cuple_img.webp)

For a group shot, look at how people interact. Do their hands meet naturally? Are they looking at each other? Download individual images or the whole set, try again, or open a photo in the editor.

## 6. Virtual Try-On: Compare Outfits Using Your Photo

### 6.1 Upload a Photo and Choose Outfits

![Uploading character references and multiple pieces of clothing](/projects/bloom-render/tryon_1_set.webp)

In **Try On**, upload a well-lit photo of yourself against a plain background on the left. Use a full-length or waist-up shot. On the right, add photos of the clothes laid flat and shot from the front. The form shows upload limits and suggested aspect ratios.

### 6.2 Compare and Download Outfits

![List of try-on result cards](/projects/bloom-render/tryon_2_img.webp)

Each card shows one outfit. Compare the styles and pick your favorites. Send those images to the editor if you want to change the lighting or background.

### 6.3 Example: One Photo, Several Outfits

#### Upload Your Photo and the Clothes

![Female character and clothing examples](/projects/bloom-render/tryon_3_girl.webp)

Add your picture under **YOUR PHOTO** and the outfits under **CLOTHING PHOTOS**. The counter `1/5` means you’ve added one of five possible photos. Set **OUTPUT QUANTITY** to generate 1 to 4 images at a time.

#### Producing Multiple Try-On Results

![Female try-on results (multiple styles)](/projects/bloom-render/tryon_4_girl_img.webp)

Start with one or two garments. Check how the fabric sits on the body before adding more. Download a single image under its **STYLE** card, choose **Download All** for the set, or select **Try Again** for another round.

## 7. Recommended Learning Path

1. **Start practicing prompts in Generate** — Learn to use brief descriptions to control style and composition.
2. **Then move to structured forms like ID Photo / Portrait / Travel / Try On** — Familiarize yourself with how each field affects the results.
3. **Finally, use the editor to fine-tune details** — Utilize retouching, filters, and cropping to create the final product.

For more feature descriptions and project technical details, please see the [BloomRender Project Page](/en/projects/bloom-render/); for the complete illustrated manual and JSON prompt examples, refer to the [BloomRender User Manual on GitHub](https://github.com/poirotw66/bloom-render/blob/main/docs/BLOOMRENDER_MANUAL.md).

If your next task is a character sticker set, continue with [the LINE sticker publishing guide](/en/blog/03-line-sticker-quick-launch/) for image dimensions, packaging, and submission steps.
