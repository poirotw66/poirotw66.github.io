---
title: "Who formats a LINE reply across 19 workflows?"
mobileLead: "The main workflow picks a task, a subflow produces the result and a shared adapter prepares the LINE reply. A new task can reuse the same splitting logic."
description: "One adapter formats replies for 19 subflows. See how a LINE chatbot separates routing, task execution and delivery in n8n."
pubDate: 2026-12-12
decisionNumber: 2
tldr:
  - "Routing chooses a destination. The subflow performs the task."
  - "Shared formatting gives a single defect a wider reach."
audience:
  - "Engineers reviewing implementation trade-offs"
category: "AI Engineering"
tags: ["AI Agent","Architecture Patterns","Enterprise AI"]
cluster: "ai-agent"
clusterRole: "case"
clusterOrder: 61
kind: "article"
showToc: true
image: "/projects/agentic-ai-platform/title_image.webp"
imageAlt: "LINE workflow project illustration"
---

## Why should a news summary know the rules of LINE?

Someone pastes a news story and asks either “Summarize this” or “Check this claim.” The text could go to two workflows, yet both responses return to one chat. If both tasks split their own messages, a length change means finding two implementations.

On my [LINE and n8n platform](/en/projects/agentic-ai-platform/) the problem spans 19 subflows. A single canvas makes the first branches easy to trace. As it grows, adding a task requires thinking about intake, tools and delivery at once.

## Keep rules that change together in one place

The main workflow receives a message and uses Gemini to classify intent. Separate subflows handle retrieval, news and verification. A shared Result Adapter formats their output and splits long replies into at most five messages under this workflow’s delivery rules.

If a news summary gets longer, I want to check summary quality and shared splitting. Conversely, a formatting change should leave verification logic untouched. The [workflow illustration](/en/projects/agentic-ai-platform/#case-explorer) shows the handoffs.

## Where can a shared adapter fail?

One formatting defect can affect several tasks. I would test a short answer, a response longer than the delivery limit and an empty result. For that last case, inspect what reaches the chat even if the workflow reports success.

Nineteen counts independently maintainable subflows. Measuring routing accuracy would require a set of messages with expected destinations and a comparison against the actual assignments.
