---
title: "Text2Podcast"
description: "Turn an article into a conversation between two speakers. Choose the episode length, edit the script, and track progress as Google Cloud TTS generates the audio."
pubDate: 2025-02-20
updatedDate: 2026-12-12
tldr:
  - "Automatically generate professional podcast audio from text content"
  - "Uses AI to convert text into a two-speaker dialogue script, combined with Google Cloud TTS for natural voice synthesis"
  - "Supports multiple length modes and real-time progress tracking"
  - "OpenAI · Google TTS · Dual Speakers · FastAPI · React"
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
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

Paste an article, speech, or notes into **Text2Podcast**. AI drafts a conversation for two speakers. Edit their lines and preview the voices before Google Cloud TTS (Gemini 2.5 Flash) generates the episode. Download the recording as an MP3 and the transcript as a PDF.

## Key Features

- **Smart Transcript Generation** — Uses AI to convert input text into a two-speaker dialogue script. Supports three length modes: SHORT (about 7 minutes), MEDIUM (about 15 minutes), and LONG (about 30 minutes).
- **Review and Edit** — Allows users to review and edit the AI-generated transcript, or regenerate a new version. Once confirmed, it proceeds to optimization and voice settings.
- **Two-Speaker TTS** — Uses Google Cloud TTS to synthesize natural voices. Users can select and preview voices for Speaker 1 and Speaker 2 respectively. The default voices are Kore and Charon.
- **Real-time Progress and Download** — Displays synthesis progress in real-time via SSE. Once completed, users can preview the audio and download the merged MP3 and transcript (PDF).

## System Interface and Workflow

These screenshots show the four steps from pasting text to downloading an episode.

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

Go back to the original exchange and change 24 to 21. That’s seventy percent of the 30 respondents, but the host still says eighty percent. Record both lines again and listen for changes in voice, timing, and the transition into the next segment. If the turns last 12 and 18 seconds, one retry produces 30 seconds of audio. That estimates work. Billing depends on the voice provider’s pricing unit.

For a segmented retry design I would retain script revision, voice and duration per turn. Allow one local retry before reviewing the written number. That’s how I plan to test this feature. The same material in [PPT2Preview](/en/projects/ppt2preview/) also needs visual synchronization.

## Related reading

- [PPT2Preview](/en/projects/ppt2preview/): Compare synchronized scripts, speech, and slides when the content needs a visual track.
- [Realtime Voice AI](/en/projects/realtime-voice-ai-project/): Continue with live streaming and tool integration when the task needs two-way conversation rather than a recorded program.
