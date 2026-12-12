---
title: "Text2Podcast"
description: "Automatically generate professional podcast audio from text content. Uses AI to convert text into a two-speaker dialogue script, combined with Google Cloud TTS for natural voice synthesis. Supports multiple length modes and real-time progress tracking."
pubDate: 2025-02-20
updatedDate: 2026-12-12
tldr:
  - "Automatically generate professional podcast audio from text content"
  - "Uses AI to convert text into a two-speaker dialogue script, combined with Google Cloud TTS for natural voice synthesis"
  - "Supports multiple length modes and real-time progress tracking"
  - "OpenAI · Google TTS · Dual Speakers · FastAPI · React"
audience:
  - "Engineers, technical leads, and product teams evaluating real project architecture, trade-offs, and delivery results."
  - "Readers who want concrete outcomes and stack choices, not just a concept demo."
tier: main
subtitle: "OpenAI · Google TTS · Dual Speakers · FastAPI · React"
repoUrl: "https://github.com/poirotw66/Text2Podcast"
metrics:
  - "OpenAI API"
  - "Google Cloud TTS"
  - "FastAPI · React"
impact: "Text → dual-speaker podcast audio in one click"
image: "/projects/text2podcast/01-update.webp"
---

## Overview

**Text2Podcast** is a full-stack podcast generation application that automatically creates professional podcast audio from text content. It uses AI to convert text into a natural and fluent two-speaker dialogue script. After optimization, it synthesizes the script using Google Cloud TTS (Gemini 2.5 Flash) and outputs a merged MP3 file and a transcript (PDF). It is ideal for quickly transforming articles, speeches, or notes into listenable programs.

## Key Features

- **Smart Transcript Generation** — Uses AI to convert input text into a two-speaker dialogue script. Supports three length modes: SHORT (about 7 minutes), MEDIUM (about 15 minutes), and LONG (about 30 minutes).
- **Review and Edit** — Allows users to review and edit the AI-generated transcript, or regenerate a new version. Once confirmed, it proceeds to optimization and voice settings.
- **Two-Speaker TTS** — Uses Google Cloud TTS to synthesize natural voices. Users can select and preview voices for Speaker 1 and Speaker 2 respectively. The default voices are Kore and Charon.
- **Real-time Progress and Download** — Displays synthesis progress in real-time via SSE. Once completed, users can preview the audio and download the merged MP3 and transcript (PDF).

## System Interface and Workflow

The following screenshots correspond to each step of the operational workflow.

### Step 1: Upload Content

Enter or paste the text you want to convert into a podcast, select a length mode (SHORT / MEDIUM / LONG), and click "Start Generation". The backend will generate the initial transcript and navigate to Step 2.

![Upload Content](/projects/text2podcast/01-update.webp)

### Step 2: Review and Edit Transcript

Review the AI-generated two-speaker dialogue script. You can directly edit the text or click "Regenerate" to create a new version. Once confirmed, proceed to Step 3 for optimization.

![Edit Transcript](/projects/text2podcast/02-edit.webp)

### Step 3: Confirm Script and Voices

Review the optimized line-by-line script (Speaker 1 / Speaker 2). You can edit, delete, or insert new sentences line by line. After confirming the voice settings, click "Generate Audio" to proceed to Step 4.

![Confirm Script and Voices](/projects/text2podcast/03-confirm.webp)

### Step 4: Generate and Download

Displays the synthesis progress in real-time via SSE. Once completed, you can preview the audio, download the merged MP3 and transcript (PDF), or "Create New Podcast" to return to Step 1.

![Generate and Download](/projects/text2podcast/04-result.webp)

### Settings Page: Voice Selection

Select TTS voices for Speaker 1 and Speaker 2. You can preview the voices, reset to defaults, or return to the homepage.

![Voice Settings](/projects/text2podcast/05-setting.webp)

## Tech Stack

- **Backend** — FastAPI, OpenAI API (Transcript Generation), Google Cloud TTS (Gemini 2.5 Flash), Pydub (Audio Processing), SSE-Starlette (Real-time Progress).
- **Frontend** — React 18, TypeScript, Vite, React Router, Axios.

## Use Cases

Suitable for quickly converting long articles, speeches, notes, or scripts into listenable podcasts. Use cases include knowledge-based programs, audiobook previews, internal training, or content repurposing, allowing you to generate two-person conversational audio without having to record it yourself.

## How much audio changes when one number changes?

Use a fictional pilot with 120 invitations, 30 replies and 24 people willing to return. The host asks “Will eighty percent come back?” The guest explains that the figure measures intent among respondents. Play audio alone and ask a listener for the denominator. If they say all invitees, rewrite the host line as “Of the thirty respondents, how many would return?”

Correct 24 to 21. Editing only the guest’s number leaves the host saying eighty percent. Mark both dependent turns and compare speaker identity, pauses and the transition into the next segment. If the turns last 12 and 18 seconds, one retry produces 30 seconds of audio. That estimates work. Billing depends on the voice provider’s pricing unit.

For a segmented retry design I would retain script revision, voice and duration per turn. Allow one local retry before reviewing the written number. This is an acceptance proposal. The same material in [PPT2Preview](/en/projects/ppt2preview/) also needs visual synchronization.

## Related reading

- [PPT2Preview](/en/projects/ppt2preview/): Compare synchronized scripts, speech, and slides when the content needs a visual track.
- [Realtime Voice AI](/en/projects/realtime-voice-ai-project/): Continue with live streaming and tool integration when the task needs two-way conversation rather than a recorded program.
