---
title: "Phil Schmid: Why Agent Harness Is More Important Than Model Leaderboards in 2026"
description: "Does an agent still follow the original instructions after 100 tool calls? Phil Schmid explains how to evaluate long tasks and decide which steps to remove as models improve."

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "Compare models on the same tasks with the same tools. Check where each run first departs from the instructions."
  - "Save failed runs and replay them after model upgrades to see which workarounds you still need."

audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","OpenAI","Evaluation"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 15
image: "/blog/18-phil-schmid-agent-harness-2026/title_image.webp"
showToc: true
---
Two models finish **1%** apart on a leaderboard. Will they still perform similarly after an hour of work?

In January 2026, Phil Schmid described how a model might solve a hard problem in one or two attempts yet forget an initial constraint, lose an intermediate result, or retry a failed approach by its 50th or 100th tool call. He calls the ability to sustain performance over time **durability**.

> **Huahua in one sentence**
>
> Meow! You took the right first step. A hundred steps later, do you remember where you were headed?
>
> **Huahua's engineering note**
>
> Record the first step where the agent departs from the instructions alongside the final result. When you switch models, check whether the failure recurs at the same point.

## How does a harness differ from a framework?

Schmid calls the infrastructure that manages long-running tasks an agent harness. He compares its components to the parts of a computer.

### The Computer Analogy (Core Metaphor from the Original)

| Component | Analogy | Responsibility |
|------|------|------|
| Model | CPU | Raw compute power |
| Context Window | RAM | Limited, volatile working memory |
| **Harness** | **Operating System** | Curating context, boot sequences (prompts/hooks), standard drivers (tool processing) |
| Agent (Your Logic) | Application | Apps running on the OS |

A framework such as LangChain provides building blocks for calling tools, chaining steps, and running loops. A harness makes some of those choices for you. It might summarize older messages, save state to files, or delegate independent tasks to subagents. Schmid’s examples include Claude Code, Claude Agent SDK, and LangChain DeepAgents.

## How can we compare models on long tasks?

Evaluations such as AIMO and SWE-Bench already consider models, tools, and environments together. Schmid wants to know more about what happens late in a run. [LangChain’s evaluation](/en/blog/15-langchain-agent-harness-anatomy/) shows how switching harnesses can change rankings. [Carlini’s compiler experiment](/en/blog/17-anthropic-parallel-c-compiler-agents/) shows how to check progress across nearly two thousand sessions.

A stable test environment serves three purposes.

1. **Compare models.** Keep tasks, tools, and constraints fixed. Change the model and see what users can accomplish.
2. **Reuse tested workflows.** Share tools and settings so developers can build on what already works.
3. **Improve incrementally (hill climbing).** Record the steps and scores. Change one setting, then rerun failed cases to see whether performance improves.

## Which steps can you remove after a model upgrade?

In *The Bitter Lesson*, Rich Sutton argues that general methods that benefit from more computation tend to outperform systems built around extensive hand-coded expertise over time. Schmid gives several examples of teams rethinking agent design.

| Case (Original) | Implication |
|--------------|------|
| **Manus** | **Refactored their harness five times** within six months to remove rigid assumptions |
| **LangChain Open Deep Research** | Architecture changed **three times** in one year |
| **Vercel** | Cut **80%** of agent tools → fewer steps, fewer tokens, faster |

A task that needed a hand-built pipeline in 2024 might take a single detailed prompt in 2026. [Hashimoto’s habit of documenting project rules](/en/blog/16-mitchell-hashimoto-harness-origin/) fits this approach. Keep important conventions in writing and make old workarounds easy to remove.

## How can a failed run inform future tests?

Schmid expects teams to use records of long tasks in future training. When an agent first goes wrong at step 100, the final answer alone rarely tells you which requirement it missed along the way.

He recommends starting with reliable, single-purpose tools. Let the model plan the steps, and set permissions, retry limits, and acceptance checks separately. Implementing those controls independently makes it easier to test and remove individual pieces later.

## Comparison With Other Articles in This Series

| Article | The Perspective Added by Schmid 18 |
|------|---------------------|
| [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/) | Why we need sensors; durability is a sensor problem on long chains |
| [LangChain 15](/en/blog/15-langchain-agent-harness-anatomy/) | Map of Harness components; Schmid explains why we should invest in the OS layer |
| [OpenAI 11](/en/blog/11-harness-engineering/) | Organization-level harness; Schmid discusses evaluation and productization |
| [HumanLayer 21](/en/blog/21-humanlayer-skill-issue-harness/) | Configuration tactics; Schmid discusses strategy and model generations |

## A first experiment for your team

Choose a real task that takes at least 50 tool calls. Record the initial requirements, each action, and the final result. Each quarter, temporarily disable one workaround added for an older model and rerun the same tasks. Check correctness, time, and cost before deciding whether to remove it.

## Series Guide

- [Reading Map 13](/en/blog/13-harness-engineering-reading-map/)
- [17 Parallel Agent Compiler](/en/blog/17-anthropic-parallel-c-compiler-agents/) · [19 Parallel.ai Explained](/en/blog/19-parallel-ai-what-is-agent-harness/)

Original Source:
**Phil Schmid (2026). The importance of Agent Harness in 2026.**
Source: [Phil Schmid, “The importance of Agent Harness in 2026”](https://www.philschmid.de/agent-harness-2026)
