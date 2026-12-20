---
title: "GPT-Live Voice Architecture: Full-Duplex Interaction, Delegation, and API Boundaries"
description: "How to evaluate GPT-Live's full-duplex and background-delegation design in ChatGPT Voice, how it differs from the Realtime API, and which failure modes voice teams should test."
pubDate: 2026-07-09
updatedDate: 2026-08-09
tldr:
  - "GPT-Live separates the continuous listen-and-speak loop from deeper search and reasoning work; the goal is to preserve conversational flow, not to eliminate every source of latency."
  - "GPT-Live is a ChatGPT Voice product name. Developers should select a documented Realtime API model instead of guessing or hard-coding an undocumented GPT-Live model ID."
audience:
  - "Engineers and product managers designing voice agents, support systems, or realtime multimodal experiences"
  - "Technical decision-makers assessing whether a ChatGPT Voice update maps directly to an API capability"
category: "Industry Pulse"
tags: ["OpenAI", "AI Agent", "Multimodal", "AI"]
kind: "article"
showToc: true
image: "/blog/46-openai-introducing-gpt-live/title_image.webp"
---

Imagine asking a voice assistant for train times on Friday, then interrupting it. “Wait, I meant Saturday.” The assistant has to hear you while it is speaking. It also has to avoid reading out Friday's trains if that search finishes after you change your mind.

OpenAI announced GPT-Live on July 8, 2026, as the model behind the new ChatGPT Voice experience. It can listen while speaking and delegate search or slower reasoning to another model, keeping the conversation open while work continues.

**Check the Realtime API catalog before using a ChatGPT product name as a model ID.**

As of August 9, 2026, the official [GPT-Live announcement](https://openai.com/index/introducing-gpt-live/) describes ChatGPT Voice and an API-audio update. The official [API model catalog](https://developers.openai.com/api/docs/models), however, lists the GPT-Realtime family and does not document a `gpt-live-1` slug that developers can safely copy into production code.

> **Huahua's take**
>
> When the user changes their mind, check that the background search changes too. 🐾

## What GPT-Live actually changes

Early cascaded voice systems ran speech-to-text, a text model, and text-to-speech in sequence. Each conversion could add latency or discard vocal nuance. Native audio models later handled audio input and output inside one model, but commonly retained discrete turns: the user finished speaking before the model responded.

OpenAI describes two changes in GPT-Live:

1. **Continuous interaction.** The model can listen and speak simultaneously while repeatedly deciding whether to listen, pause, respond, accept an interruption, or invoke a tool. That is the practical meaning of full duplex; it does not make network, tool, or model latency disappear.
2. **Delegation for deeper work.** Requests that need search, reasoning, or longer agentic work can be delegated while GPT-Live maintains the conversation. At launch, the Instant and mini variants used GPT-5.5 Instant in the background, while Medium and High used GPT-5.5 Thinking at different reasoning levels. OpenAI also says the backing model will change over time, so that launch configuration is not a durable integration contract.

Decide when to report progress, how to cancel a task, and how to check that a result still matches the user's latest request.

## ChatGPT Voice and the Realtime API are different products

GPT-Live is an OpenAI-managed ChatGPT experience. OpenAI controls routing, interface behavior, model updates, and rollout. With the Realtime API, the developer owns sessions, tool authorization, business state, and recovery behavior.

The currently documented [GPT-Realtime-2.1](https://developers.openai.com/api/docs/models/gpt-realtime-2.1) supports speech-to-speech interaction, tool use, and configurable reasoning effort. Its model page also describes improved silence, noise, interruption, and alphanumeric handling. It has a 128,000-token context window and a 32,000-token maximum output; higher reasoning effort can increase latency and output-token use. Check the API model page for these limits before planning an integration.

On July 31, the GPT-Live release page added that supported audio produced through ChatGPT Voice and the OpenAI API includes SynthID watermarking. The API model pages should still be the direct source for model IDs, prices, and endpoint support. If the catalog does not list the expected GPT-Live model, wait for documentation or use a listed Realtime model instead of inventing a slug.

## Failure modes a voice agent must handle

Go beyond a quiet-room demo and test these situations.

- **False turn endings and interruptions:** silence, noise, or overlapping speakers can create a false boundary. An interruption can also leave old audio or background work running.
- **Stale delegated results:** the user may change the request while a task is in flight. Check that the result still answers the latest request before reading it aloud.
- **Repeated tool side effects:** replay, reconnect, or retry can repeat a purchase, appointment change, or email. Side-effecting tools need idempotency keys and explicit confirmation.
- **Fluency masking factual error:** natural prosody does not remove hallucinations. Amounts, dates, names, and alphanumeric codes still need read-back or visual confirmation.
- **Weak privacy and disclosure controls:** microphone data, transcripts, tool inputs, and retention need separate review, and users should know that they are interacting with AI.

> **Huahua's engineering note**
>
> Treat interruption as distributed cancellation: stopping audio is only the first step. Cancel or mark background work, reject stale results, and prevent already-triggered tool side effects from running twice.

## What to evaluate before launch

Do not stop at answer accuracy. A voice-agent test suite should measure time to first audio, end-to-end completion latency, false endpoint rate, interruption recovery, background-task cancellation, tool success, and human escalation. Support and transaction flows should add noise, accents, code read-back, network jitter, and repeated changes of mind.

A useful architecture separates an interaction layer, task layer, and safety layer. The interaction layer owns audio, sessions, and turn-taking. The task layer runs search, reasoning, and tools. The safety layer owns identity, authorization, confirmation, and audit logs. For the surrounding agent design, continue with the [AI Agent guide](/en/blog/64-ai-agent-guide/), the [2026 MCP overview](/en/blog/34-model-context-protocol-mcp/), and the [enterprise AI agent security architecture](/en/blog/43-enterprise-ai-agent-security/).

## Primary sources

- [OpenAI: Introducing GPT-Live](https://openai.com/index/introducing-gpt-live/) (July 8, 2026; updated July 31, 2026)
- [OpenAI API: Models](https://developers.openai.com/api/docs/models) (model and product boundaries)
- [OpenAI API: GPT-Realtime-2.1 model](https://developers.openai.com/api/docs/models/gpt-realtime-2.1) (capabilities, limits, and pricing)
