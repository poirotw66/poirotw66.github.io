---
title: "Which FAQs can skip a model call?"
mobileLead: "Route high-confidence FAQs through rules and leave ambiguous requests to the model. Mean workflow latency fell from 3.630 to 2.606 seconds in a later evaluation."
description: "Rules cut mean latency by 1.024 seconds. Here’s when an FAQ can skip query analysis and how to test for false matches."
pubDate: 2026-12-12
decisionNumber: 1
tldr:
  - "A fast path needs a clear condition for when a rule applies."
  - "The mean fell by 1.024 seconds. The quality score comes from a different evaluation."
audience:
  - "Engineers reviewing implementation trade-offs"
category: "AI Engineering"
tags: ["RAG","Enterprise AI","Evaluation"]
cluster: "enterprise-rag"
clusterRole: "case"
clusterOrder: 60
kind: "article"
showToc: true
image: "/projects/agentic-rag/title_image.webp"
imageAlt: "Agentic RAG project illustration"
---

## One verb can change the route

“How do I reset my password?” and “I reset my password. Why can’t I sign in?” share the same keywords. A standard procedure may resolve the first. The second person has already tried it. I use this illustrative pair to test where a rule should stop.

In my early [Agentic RAG project](/en/projects/agentic-rag/), preprocessing had to decide how much analysis a query deserved. A model could judge every question through a common path, at the cost of making routine requests wait. A keyword match alone risks sending the second person back to the same instructions.

## Give rules the first pass and keep a fallback

A high-confidence FAQ can skip query analysis. Ambiguous or context-dependent requests still go to the model for a decision about clarification, retrieval or another response. Saving the analysis call does not imply that the entire answer is model-free.

For each rule I would keep a near match that should take a different route. The second question above belongs in that set. Inspect the branch as well as the final answer. A later step might have rescued a bad routing decision.

## What did that second measure?

| Direct workflow | Mean | P95 |
| --- | ---: | ---: |
| v23 baseline | 3.630 s | 6.280 s |
| Rules first | 2.606 s | 5.636 s |

The mean fell by 1.024 seconds and P95 by 0.644 seconds. These measurements cover 100 fixed queries in a development environment. They cannot predict end-to-end production latency.

The frequently quoted 98.0% weighted accuracy belongs to an earlier v22 run with 96 fully correct and four partially correct answers. Checking for a quality regression requires scoring both routing versions on the same questions. The [evaluation timeline](/en/projects/agentic-rag/#case-timeline) separates the evidence.

## When should a rule cover less?

If adding an exception starts catching unrelated requests from another department, I would narrow the rule and return uncertain inputs to the general path. Rules have a maintenance cost. Beside latency, I would track how often the system answered directly when it should have asked a question.
