---
title: "Square Couplets Master"
description: "Turn a wish or phrase into a traditional Lunar New Year calligraphy print with Gemini. Add an optional style reference and choose a model and output resolution."
pubDate: 2025-02-25
updatedDate: 2026-10-23
tldr:
  - "Enter a phrase and optionally upload an image to guide the style of your print."
  - "Use Gemini 2.5 Flash for quick drafts at 1K."
  - "Gemini 3.1 Flash and Gemini 3 Pro also support 2K and 4K."
  - "Preview your design before downloading it."
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: lab
subtitle: "Gemini · Spring Couplet Art · Calligraphy Art · React · Vite"
repoUrl: "https://github.com/poirotw66/Square_Couplets_Master"
metrics:
  - "Gemini 2.5 Flash"
  - "Gemini 3.1 Flash"
  - "Gemini 3 Pro"
  - "React · TypeScript"
impact: "Keyword → spring couplet art (1K/2K/4K)"
image: "/projects/square_couplets_master/gemini3-1-flash-萬馬奔騰.webp"
---

A *doufang* is a square piece of calligraphy often displayed as a diamond for Lunar New Year. In **Square Couplets Master**, enter a wish such as “health” or a phrase like “galloping horses.” You can also upload an image to guide Gemini’s style.

Choose a model and resolution (1K, 2K, or 4K), preview the result, and download it to print as a decoration or use on a greeting card.

---

## 1. Core Features

- **AI-Generated Square Couplets**: Automatically generates traditional-style square couplet artworks by simply entering keywords.
- **Reference Image Support**: Users can upload a reference image, and the AI will use its style to generate the artwork.
- **Multiple Resolutions**: Supports 1K, 2K, and 4K outputs; 2K/4K requires using newer image models.
- **Multiple Model Options**: Switch between Gemini 2.5 Flash (Fast), Gemini 3.1 Flash (Quality Balanced), and Gemini 3 Pro (Highest Quality) based on budget and quality needs.
- **Interactive Settings and Preview**: Adjust models and resolutions through the settings panel, and instantly preview and download the artwork on the results page.

---

## 2. Model and Resolution Selection

Choose a model based on the size of the print, your budget, and whether you’re still trying out compositions.

| Model | Supported Resolutions | Features | Recommended Use |
|------|------------|------|----------|
| **Gemini 2.5 Flash** | 1K | Low cost, fastest generation | Drafts, quick testing, rapid iteration |
| **Gemini 3.1 Flash** | 1K / 2K / 4K | Significantly better image quality than 2.5, supports high resolution | When better quality is needed but cost and speed are still concerns |
| **Gemini 3 Pro** | 1K / 2K / 4K | Richest details, best style understanding | Final products, print outputs, official releases |

> **Tip**: If your API Key has not enabled paid billing, it is recommended to start testing with Gemini 2.5 Flash or Gemini 3.1 Flash first; switch to Gemini 3 Pro when pursuing the highest quality.

---

## 3. Example Artworks and Interface Navigation

Below are multiple generation results and UI mockups using the keyword "Galloping Horses".

### 3.1 Galloping Horses Generation Comparison

- **Gemini 2.5 Flash (1K)**: Fast generation with good quality, suitable for quick testing and iteration.
  ![Gemini 2.5 Flash Galloping Horses](/projects/square_couplets_master/gemini2-5-萬馬奔騰.webp)

- **Gemini 3.1 Flash (2K/4K)**: Balances cost and speed with a significant improvement in image quality, suitable for most practical scenarios.
  ![Gemini 3.1 Flash Galloping Horses](/projects/square_couplets_master/gemini3-1-flash-萬馬奔騰.webp)

- **Gemini 3 Pro (2K/4K)**: Longer generation time, but with richer details and more accurate style understanding, suitable for final printed artworks.
  ![Gemini 3 Pro Galloping Horses](/projects/square_couplets_master/gemin3-萬馬奔騰.webp)

### 3.2 System Settings and Operations

- **Settings Panel**: In the settings panel, you can choose the model and output resolution to use, and manage configurations such as the Gemini API Key.
  ![Settings Panel](/projects/square_couplets_master/setting.webp)

- **Result Preview**: After generation is complete, you can preview the Doufang artwork on the results page and download the high-resolution image after confirmation.
  ![Generation Result Preview](/projects/square_couplets_master/result.webp)

---

## 4. NPM Packages and CLI Tools

The project also provides an NPM version of **Square Couplets Master Skills** and its corresponding CLI:

- Global Installation: `npm install -g @justin_666/square-couplets-master-skills`
- Initialization in project: `doufang init --ai cursor` (or windsurf / antigravity / claude)
- Common Commands:
  - `doufang-prompt`: Generates a square couplets prompt based on keywords.
  - `doufang-image`: Calls the Gemini image model to generate Doufang images (supports 1K/2K/4K).
  - `doufang-optimize`: Optimizes the prompt to reduce excessive blank space and improve composition.

Run these tools as slash commands in an IDE such as Cursor or use the CLI. Both support progress updates, version checks, and DEBUG mode.

---

## 5. Tech Stack and Deployment

- **Frontend Framework**: React 19, TypeScript, Tailwind CSS, Vite.
- **AI Integration**: Google Gemini 2.5 Flash, Gemini 3.1 Flash, Gemini 3 Pro image models.
- **Deployment**: The project is configured with GitHub Actions. It automatically builds and deploys to GitHub Pages upon pushing to the `main` branch.

## Related reading

- [Bloom Picker · Elegant Colors](/en/projects/bloom-picker/): Explore traditional color palettes when choosing the visual direction of an artwork.
- [BloomRender](/en/projects/bloom-render/): Compare general photo generation and editing when the task goes beyond couplet artwork.
