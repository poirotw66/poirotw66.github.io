---
title: "PPT2Preview"
description: "Automatically convert slides and Markdown outlines into professional videos with AI voiceovers. Supports PDF/PPTX upload, Gemini script generation, multi-voice TTS, and one-click synthesis and download."
pubDate: 2025-02-15
updatedDate: 2026-12-12
tldr:
  - "Automatically convert slides and Markdown outlines into professional videos with AI voiceovers"
  - "Supports PDF/PPTX upload, Gemini script generation, multi-voice TTS, and one-click synthesis and download"
  - "Gemini · TTS · Slide-to-Video · FastAPI · React"
  - "Slides + outline → professional video with AI voiceover"
audience:
  - "Engineers, technical leads, and product teams evaluating real project architecture, trade-offs, and delivery results."
  - "Readers who want concrete outcomes and stack choices, not just a concept demo."
tier: aigc
featuredOrder: 4
subtitle: "Gemini · TTS · Slide-to-Video · FastAPI · React"
repoUrl: "https://github.com/poirotw66/ppt2preview"
metrics:
  - "Gemini 2.0 Flash"
  - "Google Cloud TTS"
  - "FastAPI · React"
impact: "Slides + outline → professional video with AI voiceover"
image: "/projects/ppt2preview/1_home.webp"

---

## Overview

**PPT2Preview** is a modern SaaS service that automatically converts slides and outlines into professional videos with AI voiceovers. After uploading a PDF/PPTX and a Markdown outline, Google Gemini 2.0 Flash generates a slide-by-slide voiceover script. The script is then optimized and synthesized via TTS to produce an MP4 video, making it suitable for presentation recording, tutorials, and product introductions.

## Key Features

- **Upload & Projects** — Supports simultaneous uploading of PDF/PPTX slides and Markdown outlines. Users can customize the project name and reopen it from the project history.
- **AI Script Generation** — One-click generation of voiceover scripts using Gemini 2.0 Flash based on slide content and outlines. Supports short/medium/long mode optimization and manual editing.
- **Multi-voice TTS** — 30 Google Cloud TTS voices (14 female, 16 male), supporting Traditional Chinese. Users can preview and select voices on the settings page.
- **Video Synthesis & Download** — Synchronizes voiceovers and slides page-by-page, displaying real-time progress via WebSocket. Once completed, users can preview and download the MP4 video.

## System Interface & Workflow

Below are the screenshots corresponding to each step of the operation workflow.

### Home

From the home page, users can quickly understand the product's value and the four main steps, and start a new project with one click.

![PPT2Preview Home](/projects/ppt2preview/1_home.webp)

### Step 1: Upload Files

Upload the Markdown outline and PDF/PPTX slides. The system will create a project and proceed to the subsequent workflow. The project name can be edited on the page after the upload is complete.

![Upload Complete](/projects/ppt2preview/2_update.webp)

### Step 2: Generate Script

One-click generation of the voiceover script using Gemini 2.0 Flash based on the slides and outline. Each section of the script corresponds to a single slide page.

![Generate Script](/projects/ppt2preview/3_script.webp)

![After Script Generation](/projects/ppt2preview/4_scipt_after.webp)

### Step 3: Optimize Script

Users can choose short/medium/long modes to re-optimize, or manually modify the copy for any page in the editor. Once saved, it will be used for TTS and video synthesis.

![Optimize Script](/projects/ppt2preview/5_optimize.webp)

### Step 4: Generate Video & Download

Select the TTS voice and video parameters for one-click synthesis, and check the real-time progress via WebSocket. Once completed, users can preview and download the MP4 video.

![Generate Video](/projects/ppt2preview/6_video.webp)

![Download Video](/projects/ppt2preview/7_download.webp)

### Settings & Project History

On the settings page, users can preview and select from 30 TTS voices. The project history page allows users to view past projects and reopen them, resuming from the corresponding step based on their current status.

![Voice Selection](/projects/ppt2preview/8_voice.webp)

![Project History](/projects/ppt2preview/9_history.webp)

## Tech Stack

- **Backend** — FastAPI, Google Gemini 2.0 Flash (script generation and optimization), Google Cloud TTS (Gemini 2.5 Flash TTS), MoviePy (video synthesis), pdf2image / python-pptx (slide processing), WebSocket for real-time progress.
- **Frontend** — React 18, TypeScript, Vite, Zustand, Glassmorphism UI, Responsive Design.

## Application Scenarios

Suitable for scenarios that require quickly converting presentation or tutorial slides into videos with voiceovers: online courses, product introductions, internal training, or remote sharing. It produces videos of consistent quality without the need for manual recording.

## Correct narration can still land on the wrong slide

Reuse the fictional survey from [Text2Podcast](/en/projects/text2podcast/). Slide one shows 120 invitations. Slide two shows 30 respondents and 24 willing to return. Slide three introduces follow-up plans. Pause on “twenty-four” and check that the denominator remains visible.

| Slide | Original interval | After three extra seconds on slide two |
| --- | --- | --- |
| 1 | 0–8 s | 0–8 s |
| 2 | 8–20 s | 8–23 s |
| 3 | 20–30 s | 23–33 s |

This hand calculation assumes no transition time. Switching at second 20 would make a survey result look like a future target. Listen to the second clip alone, then inspect frames at seconds 20, 22 and 23 to distinguish truncated speech from a stale transition.

For a partial regeneration design I would synthesize only the edited page, recalculate subsequent offsets and render the full video. Budget one voice retry and one render for the test. If alignment still fails, keep the clips and timeline for diagnosis before spending more on synthesis.

## Related reading

- [pdf2ppt: Convert NotebookLM PDFs to Editable PPTs](/en/projects/pdf2ppt/): Start with editable presentation reconstruction when the source PDF slides need revision.
- [Text2Podcast](/en/projects/text2podcast/): Compare an audio-only, two-speaker workflow when the content does not need slides.
