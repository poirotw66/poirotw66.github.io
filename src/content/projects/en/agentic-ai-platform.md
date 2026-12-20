---
title: "LINE Chatbot · n8n Workflow Platform"
description: "A LINE Chatbot built on n8n that uses Google Gemini to analyze user input and intelligently route it to 19 sub-workflows, covering RAG, fact-checking, news, image generation, and web scraping."
pubDate: 2025-01-01
updatedDate: 2026-11-16
tldr:
  - "LINE Chatbot platform built on n8n, using Gemini semantic routing to dispatch across AI tasks"
  - "Main workflow manages Webhook and intent dispatch; 19 subflows are maintained independently"
  - "Unified Result Adapter and message segmentation comply with LINE Messaging API contracts"
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: flagship
featuredOrder: 1
subtitle: "n8n · Google Gemini · LINE Messaging API · Multi-agent Routing"
metrics:
  - "1 main flow + 19 subflows"
  - "Google Gemini"
  - "RAG · FACT · Images · News"
impact: "1 main workflow routes modularly across 19 subflows (RAG, fact-check, image, news)"
image: "/projects/agentic-ai-platform/title_image.webp"

---

## Context

One person might ask how to deploy a service, another might want the latest news, and a third might ask for an image. They all use the same LINE chat. How should the bot decide where to send each request?

## Challenge

- If a separate Bot is built for each type of need, maintenance and user experience become fragmented; if a single workflow handles all types, the logic becomes too massive and difficult to scale.
- AI is needed to identify intent and route it to the correct sub-workflow, and the response must conform to LINE's display constraints (e.g., automatically segmenting long text into a maximum of 5 messages).

## Solution

Gemini identifies what the user wants. The main n8n workflow selects a subflow to summarize documentation, check a claim, look up news or stock prices, generate an image, or read a web page. It formats the result for LINE and splits longer replies into up to 5 messages.

### Architecture Overview

**Main Workflow [MAIN] LINE CHATBOT**: Receives LINE Webhook → Calls Gemini to analyze the message → Routes to sub-workflows based on content type → Aggregates AI responses → Sends segmented messages back to LINE.

The **19 Sub-Workflow Modules** are divided into:
- **AI Agents**: 1399 RAG, MCP RAG, RAG Pipeline, ITR, FACT, CB, DR
- **Information Processing**: NEWS, News Agent Scrape, STOCK
- **Image Processing**: IMAGE Generator, Food Image, Image Editing, Image Module
- **Web Processing**: WEB, LINE CHATBOT Crawl
- **Tool Support**: SUBS Module, Database Query Tool, FACT linebot workflow

```text
LINE Webhook → [MAIN] LINE CHATBOT (Gemini Intent Analysis) → Route Dispatch
    ├── RAG (Knowledge base retrieval)
    ├── FACT (Fact checking)
    ├── NEWS / STOCK (Real-time data)
    ├── IMAGE (Image generation & editing)
    └── WEB / CRAWL (Web scraping)
    → Result Adapter Normalization → Segmentation (≤ 5 messages) → LINE Reply API
```

### Representative Path: Technical Document Q&A (RAG)

Tracing a user prompt such as "How do I deploy the service described in this document?":
1. **Webhook Ingestion**: The main flow parses the incoming LINE POST request, extracting message text and `replyToken`.
2. **Intent Classification**: Gemini performs semantic classification, outputting a `TECH` / `RAG` dispatch payload.
3. **Subflow Execution**: The `1399 RAG` subflow queries the backend knowledge base and receives grounded context.
4. **Adapter Normalization**: The `Result Adapter` converts raw answers into formatted Traditional Chinese no more than 500 Chinese characters, chunked into up to 5 LINE chat bubbles.

### Error Handling Boundaries and Author Responsibility

- **Implemented Safeguards**:
  - External API timeout guards and fallback messages.
  - One-time verification of LINE Webhook tokens to avoid duplicate processing.
  - Credential isolation: All API keys and secrets are injected via environment variables.
- **Production Enhancements Required**:
  - Cross-module distributed tracing (currently reliant on n8n execution history).
  - Automated exponential backoff and circuit breaking.
  - Human-in-the-loop escalation handoff.
- **My role** — I designed the n8n workflow, defined the routing rules, separated the subflows, and integrated the LINE Messaging API. The project uses Gemini and Jina through third-party APIs.

If independent tracing is later introduced outside the workflow, permissions, writer identity, retention, and failure behavior must still define who can alter the audit evidence. The [study of LLM agents tampering with their own traces](/en/paper-reading/77-llm-agents-can-easily-tamper-with-traces/) provides concrete experiments for assessing that trust boundary.

Use the [agent architecture guide](/en/blog/64-ai-agent-guide/) to compare routing decisions with the responsibilities of each subflow.

## Workflow Diagram (Can be paired with n8n course flowchart)

The workflow and subflow diagrams remain below; the separate showcase site is not currently publicly accessible.
### n8n Workflow Level 1
![n8n Workflow Level 1](/projects/n8n-course/n8n_lv1.webp)
### n8n Workflow Level 2 Example 1
![n8n Workflow Level 2 Example 1](/projects/n8n-course/n8n_lv2_workflow1.webp)
### n8n Workflow Level 2 Example 2
![n8n Workflow Level 2 Example 2](/projects/n8n-course/n8n_lv2_workflow2.webp)

## Tech Stack & Highlights

- **n8n** — Visual workflow design and execution
- **Google Gemini** — Message analysis and response generation
- **LINE Messaging API** — Webhook receiving and replying
- **RAG / MCP RAG / FACT** — Knowledge retrieval and fact-checking
- **Modularization** — Each function has an independent sub-workflow, making it easy to maintain and expand
- **GitHub Pages** — Previously used for the workflow showcase; use the diagrams retained on this page.

## Impact and Boundary Notes

- **Routing** — 1 main workflow dispatches requests to 19 subflows. When a feature fails, the team can investigate its subflow independently.
- **Formatting** — A shared Result Adapter translates outputs such as text and images into messages LINE can display.
- **Limitations** — This demo shows how routing works. There are no production measurements of concurrent load or service availability.

## Extension

- Add more sub-workflows (e.g., order tracking, form filling, appointment scheduling) to continuously expand capability boundaries.
- Change the main workflow's intent analysis to trainable or configurable rules, reducing reliance on a single model.
- Integrate internal APIs or CRM to complete business actions directly from conversations in one stop.

## Related Links

- **Repository**: Source code is not publicly available
- **Showcase site**: Not currently publicly accessible; see the diagrams above.
