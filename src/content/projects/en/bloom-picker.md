---
title: "Bloom Picker · Elegant Colors"
description: "Explore 250 traditional East Asian colors, check contrast against black or white text, and export a palette as CSS variables or JSON."
pubDate: 2025-03-01
updatedDate: 2026-10-23
tldr:
  - "Browse 250 traditional East Asian colors by their names in Traditional Chinese."
  - "Check whether black or white text meets WCAG 2.1 contrast thresholds."
  - "Save and reorder swatches, then export CSS variables or JSON."
  - "Try Color of the Day or Random Color for new combinations."
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: lab
subtitle: "Polished UI · Pantone · React · TypeScript · WCAG 2.1 Accessibility Compliance"
repoUrl: "https://github.com/poirotw66/bloom-picker"

metrics:
  - "React · TypeScript · Vite"
  - "WCAG 2.1 Contrast"
  - "250 Traditional Colors"
impact: "Pantone · one-click WCAG 2.1 contrast checks"
image: "https://github.com/poirotw66/bloom-picker/raw/main/image/gunjyo.png"
---

**Bloom Picker · Elegant Colors** brings together 250 traditional East Asian colors. Browse the names for inspiration, save a palette, and export it for your design system.

The palette keeps the traditional names but uses character forms familiar to readers in Taiwan, including Traditional Chinese equivalents for simplified Japanese forms.

👉 **Online Demo:** [www.bloss0m.com/bloom-picker/](http://www.bloss0m.com/bloom-picker/)

---

## 1. Core Features and Application Scenarios

- **Design and Brand Applications**: Provides complete CMYK / RGB / HSL / HEX color codes, with click-to-copy for HEX. Supports saving favorite colors, drag-and-drop sorting, and exporting as CSS variables or JSON.
- **Accessibility Compliance**: Built-in WCAG 2.1 contrast calculation automatically evaluates the contrast ratio against black or white text, displaying AA / AAA status to help strike a balance between aesthetics and readability.
- **Inspiration and Recommendations**: Built-in "Color of the Day" and "Random Color" features. The system recommends matching color swatches based on color distance and hue algorithms, lowering the barrier to color matching.

---

## 2. Interface and Preview

Pick a name in the sidebar to fade the entire background to that color. The URL includes the color’s name (for example, `#color-name`), so anyone you share it with can open the same swatch.

### 2.1 Main Visuals

| First Cherry Blossom | Ultramarine | Young Bamboo |
|------|------|------|
| ![First Cherry Blossom Main](https://github.com/poirotw66/bloom-picker/raw/main/image/ikkonome.png) | ![Ultramarine Main](https://github.com/poirotw66/bloom-picker/raw/main/image/gunjyo.png) | ![Young Bamboo Main](https://github.com/poirotw66/bloom-picker/raw/main/image/wakatake.png) |

### 2.2 Recommended Palettes and Concepts

| Creative Palette | Boundless Sky | Sprouting Green |
|----------|----------|----------|
| ![Creative Palette](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E5%89%B5%E6%84%8F%E9%85%8D%E8%89%B2.png) | ![Boundless Sky](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E8%92%BC%E7%A9%B9%E8%90%AC%E9%87%8C.png) | ![Sprouting Green](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E6%96%B0%E7%B6%A0%E8%90%8C%E8%8A%BD.png) |
| ![Creative Palette Concept](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E5%89%B5%E6%84%8F%E9%85%8D%E8%89%B2-img.png) | ![Boundless Sky Concept](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E8%92%BC%E7%A9%B9%E8%90%AC%E9%87%8C-img.png) | ![Sprouting Green Concept](https://github.com/poirotw66/bloom-picker/raw/main/image/bloom-picker-%E6%96%B0%E7%B6%A0%E8%90%8C%E8%8A%BD-img.png) |

---

## 3. Architecture and Tech Stack

The project is built with React and TypeScript, ensuring type safety and component reusability.

- **Framework and Build Tool**: React + TypeScript + Vite
- **Animation and Interaction**: Framer Motion for handling smooth color transition effects
- **Icons**: Lucide React
- **Color Logic**: Custom color distance and recommendation algorithms, WCAG 2.1 contrast calculation module

The project structure is clearly divided:
```text
src/
  ├── components/    # Sidebar, Detail Page, Recommended Palettes, Favorites List
  ├── data/          # 250 colors and recommended palette static data
  └── utils/         # Color conversion, WCAG calculation, Export tools
```

---

## 4. Development and Licensing

- **Local Development**: Run `npm install` and `npm run dev` to start the development server.
- **Deployment**: The built `dist` folder can be easily deployed to GitHub Pages (by configuring the branch path in Settings → Pages).
- **Licensing**: This project is licensed under the Apache License 2.0. The web structure and code are original to the project; the color code data is adapted from public Japanese traditional color data, used only for transcription and localization, and is not for commercial use.

## Related reading

- [BloomRender](/en/projects/bloom-render/): Compare prompting and editing workflows when moving from palette choices to generated images.
- [Square Couplets Master](/en/projects/square-couplets-master/): Explore another creative workflow connecting traditional visual themes with composition and style choices.
