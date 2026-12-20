---
title: "What Is Grok 4.5? Capabilities, Benchmarks, and Adoption Decisions"
mobileLead: "Grok 4.5 is SpaceXAI’s model for coding and agent workflows. Its API supports a 500,000-token context, adjustable reasoning, tool calls, and structured output."
description: "A source-backed review of Grok 4.5's API specifications, coding benchmarks, availability, and the limitations teams should validate before adoption."
pubDate: 2026-07-10
updatedDate: 2026-08-09
tldr:
  - "Grok 4.5 supports coding and agent workflows. Its API offers a 500K context window, configurable reasoning, tool calling, and structured outputs."
  - "xAI's benchmark and token-efficiency figures come from its own tests. Run the same tasks on your repositories with your usual tools and permissions, then compare total cost per completed task."
audience:
  - "Software engineers and platform teams evaluating coding-agent models"
  - "Technical leaders responsible for model selection, cost, and risk governance"
category: "Industry Pulse"
tags: ["AI Agent", "Machine Learning", "Cursor", "Developer Tools"]
kind: "article"
showToc: true
image: "/blog/47-spacexai-grok-4-5/title_image.webp"
---

As of August 9, 2026, **Grok 4.5 is an officially released SpaceXAI model**. The [launch announcement](https://x.ai/news/grok-4-5) positions it for coding, agentic tasks, and knowledge work. The [developer guide](https://docs.x.ai/developers/grok-4-5) confirms the API model ID `grok-4.5` and support through the Responses API and Chat Completions.

If you switch your coding agent to Grok 4.5, how much time will engineers save on corrections? The benchmarks suggest which tasks to try first. To measure changes in quality, latency, cost, and risk, run those tasks in your own environment.

> **Huahua in one sentence**
>
> Pick a few bugs your team has already fixed and see whether Grok 4.5 can pass the original tests with the same permissions.

## Availability and Pricing

| Dimension | Official information as of 2026-08-09 | Adoption implication |
| --- | --- | --- |
| API | Model ID `grok-4.5`; Responses API and Chat Completions | Existing OpenAI-compatible clients can support a controlled trial |
| Input and output | Text and image input, text output; 500K context window | Large repositories still need context selection; capacity is not retrieval quality |
| Reasoning and tools | Low, medium, or high reasoning; function calling, web search, X search, and code execution | Tool permissions and sandboxing directly affect success and risk |
| Knowledge and recency | Knowledge cutoff February 1, 2026; current information requires search tools | Model memory is not a source for current dependencies or security notices |
| Pricing | US\$2 per million input tokens, US\$0.30 cached input, and US\$6 output | Measure retries, tool results, and compaction across the full task |
| Where to use it | xAI API, Grok Build, Cursor on all plans, and Office add-ins | Permissions, data policies, and latency may vary by platform |

The announcement says Grok 4.5 was **“trained alongside Cursor,”** but it does not explain data exchange, training responsibility, or the scope of joint development. Describing this as “co-trained by SpaceXAI and Cursor” would go beyond the public evidence.

## What xAI Disclosed About Training

xAI says Grok 4.5 was trained across tens of thousands of NVIDIA GB300 GPUs on material spanning coding, science, engineering, and math, with deduplication, quality scoring, and domain-focused selection. Its reinforcement-learning stage covered hundreds of thousands of multi-step software-engineering and technical tasks with automated and model-based grading. An asynchronous training stack allowed long agent rollouts to proceed while learning continued elsewhere.

The public pages leave out parameter count, network architecture, the full training mix, and details of safety training. When evaluating coding performance, also consider the inference budget, tool interfaces, and execution harness.

For long tasks, the developer guide recommends `prompt_cache_key` to route a conversation for reliable cache hits and context compaction for long agent loops. This reinforces the lesson from Bloss0m's [long-running agent harness guide](/en/blog/10-effective-harnesses-for-long-running-agents/): a larger context window does not replace explicit state handoff, tests, and recovery points.

## What the Benchmarks Do—and Do Not—Show

xAI's launch post reports five software-engineering evaluations:

| Evaluation | Reported Grok 4.5 result | How to read it |
| --- | ---: | --- |
| DeepSWE 1.0 | 62.0% | Models used their providers' harnesses, so the execution environment was not uniform |
| DeepSWE 1.1 | 53% | Datacurve ran it with the mini-swe-agent harness |
| SWE Marathon | 29.0% pass@1 | Retest long tasks in your own repository |
| Terminal Bench 2.1 | 83.3% | Passing a controlled terminal test cannot guarantee safe operation in production |
| SWE Bench Pro | 64.7% resolve rate | Useful as a relative signal, not a result that generalizes to every language and repository |

The same announcement claims service speed of roughly 80 tokens per second. It also reports an average of 15,954 output tokens on SWE Bench Pro, about 24% of the 67,020 tokens Opus 4.8 (max) used. The savings in your environment may differ. Reasoning settings, harness behavior, retries, caching, and tool output can all change end-to-end cost.

In xAI's own figures, other models score higher on DeepSWE 1.0, DeepSWE 1.1, Terminal Bench 2.1, and SWE Bench Pro.

> **Huahua's engineering note**
>
> Record each model version and reasoning setting. Keep the harness, tool permissions, and retry limit constant, then compare total cost per successful task.

## Four Engineering Decisions Before Adoption

### 1. Build an acceptance set from your workload

Cover bug fixes, cross-file changes, test creation, dependency migrations, and failure recovery. In addition to pass rate, record unnecessary diffs, test validity, human correction time, and rollbacks. Bloss0m's review of [Self-Scaffolding for Agentic Coding: Ornith 1.0 Training and Evaluation Limits](/en/blog/69-ornith-1-0-self-scaffolding-llm/) offers a useful starting point for replayable comparisons.

### 2. Measure model cost separately from agent cost

Track input, cached input, output, search and code-tool usage, wall-clock latency, and retries. A 500K context window is not a reason to fill every request. Prompt caching only helps when prefixes remain stable enough to reuse.

### 3. Define tool permissions before optimizing success rate

When a coding model can call a shell, search, or external systems, default to least privilege, isolate secrets, constrain network and filesystem access, and require human approval for high-impact commands. The [AI Agent architecture, evaluation, and enterprise guide](/en/blog/64-ai-agent-guide/) covers the wider control plane.

### 4. Choose a version-change policy

`grok-4.5-latest` suits exploratory environments that accept ongoing changes. For reproducible CI or regulated workflows, confirm dated-version availability, retirement policy, and fallback behavior with the provider. A stable model name does not guarantee immutable backend behavior.

## Practical Assessment

The published API, pricing, and benchmarks make Grok 4.5 worth a trial. Give it and your current model the same issues, harness, permissions, tests, and cost accounting. Compare completion times and the amount of manual correction each model requires.

## Primary Sources

- [SpaceXAI: Introducing Grok 4.5](https://x.ai/news/grok-4-5)
- [SpaceXAI developer guide: Grok 4.5](https://docs.x.ai/developers/models/grok-4.5)
- [SpaceXAI model detail: `grok-4.5`](https://docs.x.ai/developers/models/grok-4.5)
- [Official SpaceXAI Grok Build repository](https://github.com/xai-org/grok-build)
