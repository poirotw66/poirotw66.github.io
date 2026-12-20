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
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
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

Upload a PDF or PPTX deck and a Markdown outline to **PPT2Preview**. Gemini 2.0 Flash drafts a narration for each slide. Edit the script and choose a voice, then combine the slides and narration into an MP4.

## Key Features

- **Upload & Projects** — Supports simultaneous uploading of PDF/PPTX slides and Markdown outlines. Users can customize the project name and reopen it from the project history.
- **AI Script Generation** — One-click generation of voiceover scripts using Gemini 2.0 Flash based on slide content and outlines. Supports short/medium/long mode optimization and manual editing.
- **Multi-voice TTS** — 30 Google Cloud TTS voices (14 female, 16 male), supporting Traditional Chinese. Users can preview and select voices on the settings page.
- **Video Synthesis & Download** — Synchronizes voiceovers and slides page-by-page, displaying real-time progress via WebSocket. Once completed, users can preview and download the MP4 video.

## System Interface & Workflow

These screenshots show how to turn slides into a narrated video in four steps.

### Home

The home page outlines the four steps and lets you start a new project.

![PPT2Preview Home](/projects/ppt2preview/1_home.webp)

### Step 1: Upload Files

Upload a Markdown outline and a PDF or PPTX deck. Once the upload finishes, you can rename the project.

![Upload Complete](/projects/ppt2preview/2_update.webp)

### Step 2: Generate Script

Gemini 2.0 Flash uses the slides and outline to write a separate narration for each slide.

![Generate Script](/projects/ppt2preview/3_script.webp)

![After Script Generation](/projects/ppt2preview/4_scipt_after.webp)

### Step 3: Optimize Script

Choose a short, medium, or long version, or edit individual slides by hand. Save the script before generating the narration.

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

If I add partial updates, I’ll regenerate the edited slide’s audio, recalculate the timing of later slides, and render the whole video. I’d try one new recording and one render. If they’re still out of sync, I’d keep the clips and timeline for debugging.

## Related reading

- [pdf2ppt: Convert NotebookLM PDFs to Editable PPTs](/en/projects/pdf2ppt/): Start with editable presentation reconstruction when the source PDF slides need revision.
- [Text2Podcast](/en/projects/text2podcast/): Compare an audio-only, two-speaker workflow when the content does not need slides.
