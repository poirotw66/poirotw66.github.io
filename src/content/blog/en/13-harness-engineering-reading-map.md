---
title: "How to Read Harness Engineering: Setup and Verification for Long-Running Agents"
mobileLead: "Start where your agent gets stuck. Missing instructions, silent failures and lost progress across runs each call for a different reading path."
description: "A reading map for long-running agent harnesses—setup, verification, handoff—and how to read related notes on this site."
pubDate: 2026-05-29
updatedDate: 2026-10-19
tldr:
  - "If a new session loses progress, start with handoffs. If the interface looks finished but fails in use, start with acceptance tests."
  - "Before adding tools, run a baseline and compare each change on the same tasks."

audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Harness Engineering","Anthropic","Codex","Claude"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 10
image: "/blog/13-harness-engineering-reading-map/title_image.webp"
subtitle: "Find examples of handoffs, testing, and repository setup based on the problem you need to solve."
kind: guide
showToc: true
---
One agent loses its place halfway through a coding task. Another remembers every requirement but ships a page with a broken button. Both failed, but they need different fixes.

> **Huahua in one sentence**
>
> Meow! If I took over now, where would I find the progress notes? How would I check that the button works?
>
> **Huahua's engineering note**
>
> Record the steps that led to the failure. After each change, repeat those steps and see whether the same problem occurs.

## What does a harness do?

Think of **Agent = Model + Harness**. The model decides what to do next. The harness provides the environment for that work, including tools, memory, planning, project rules, tests, and handoff notes.

**Harness engineering** is the work of designing and maintaining that environment. If progress keeps getting lost, store handoff notes in the repository. If buttons keep breaking, give the agent a browser test that clicks the button and checks the result.

## Article index

The tables below group eight articles in the series (14–21) and three earlier case studies (09–11) by topic. Each article links to its original sources.

### Index and Extensions

| Number | Article | Description |
|------|------|------|
| **13** | **This Page** — How to Read Harness Engineering: Setup and Verification for Long-Running Agents | The starting point of the section (you are here) |
| 09 | [Harness Design for Long-Running AI Engineering](/en/blog/09-harness-design-long-running-apps/) | How developers and reviewers agree on acceptance tests |

### Practical Application and Long Tasks (OpenAI · Anthropic)

| Number | Article |
|------|------|
| 11 | [Harness Engineering: Making Codex Observable and Transferable](/en/blog/11-harness-engineering/) |
| 10 | [Harnesses for Long-Running Agents: Stable Delivery Across Contexts](/en/blog/10-effective-harnesses-for-long-running-agents/) |
| 17 | [16 Parallel Claudes Building a C Compiler](/en/blog/17-anthropic-parallel-c-compiler-agents/) |

### Concepts, Reviews, and Frameworks

| Number | Article |
|------|------|
| 16 | [Mitchell Hashimoto: The Origins and Six Stages of the Harness](/en/blog/16-mitchell-hashimoto-harness-origin/) |
| 14 | [Birgitta Böckeler: Control Loops and Trust](/en/blog/14-martin-fowler-harness-engineering-review/) |
| 15 | [LangChain: Anatomy of an Agent Harness](/en/blog/15-langchain-agent-harness-anatomy/) |
| 18 | [Phil Schmid: 2026 and Durability](/en/blog/18-phil-schmid-agent-harness-2026/) |
| 19 | [Parallel.ai: What is an Agent Harness](/en/blog/19-parallel-ai-what-is-agent-harness/) |

### How teams configure their tools

| Number | Article |
|------|------|
| 20 | [Ignorance.ai: The Emerging Playbook](/en/blog/20-ignorance-ai-harness-playbook/) |
| 21 | [HumanLayer: Practical Configuration for Skill Issues](/en/blog/21-humanlayer-skill-issue-harness/) |

## Choose a failure mode before choosing a harness

| Observed problem | Read first | Smallest experiment |
| --- | --- | --- |
| A new session loses the definition of done | [10 Long-running agents](/en/blog/10-effective-harnesses-for-long-running-agents/) | Write a handoff file and run the same end-to-end tests in a fresh session |
| A UI looks finished but fails in use | [09 Application harness](/en/blog/09-harness-design-long-running-apps/) | Independent evaluator plus executable QA contract |
| Agents read the wrong repository docs or violate architecture | [11 Codex Harness Engineering](/en/blog/11-harness-engineering/) | Link the right docs in AGENTS.md and add an architecture test |
| The team wants all skills, hooks, and subagents at once | [15 LangChain Harness](/en/blog/15-langchain-agent-harness-anatomy/) → [21 HumanLayer](/en/blog/21-humanlayer-skill-issue-harness/) | Measure a small baseline before adding components |

These are my suggested experiments. Compare how often the same problem recurs before and after the change. Agent count tells you little about reliability.

## Entry by Scenario (How to Choose Your First Article)

| Your Scenario | Suggested Starting Point |
|----------|----------------|
| Hearing about Harness for the first time, need to explain it to colleagues | [19 Intro](/en/blog/19-parallel-ai-what-is-agent-harness/) → return to the index above |
| Managing Codex / Claude Code, need to govern the repo | [11 OpenAI](/en/blog/11-harness-engineering/) → [21 HumanLayer](/en/blog/21-humanlayer-skill-issue-harness/) |
| Building long-running coding agents, cross-session | [10 Long Tasks](/en/blog/10-effective-harnesses-for-long-running-agents/) → [17 Parallel Stress Test](/en/blog/17-anthropic-parallel-c-compiler-agents/) |
| Looking for methodology, trust, and review logic | [16 Hashimoto](/en/blog/16-mitchell-hashimoto-harness-origin/) → [14 Böckeler](/en/blog/14-martin-fowler-harness-engineering-review/) |
| Want to compare OpenAI / Stripe / individual extreme practices | [20 Playbook](/en/blog/20-ignorance-ai-harness-playbook/) |
| Long-running **products**, not just a single repo | Add [09 Long-Running Apps](/en/blog/09-harness-design-long-running-apps/) |

## Recommended Reading Paths (Three Options)

### Path A · The Fastest (2–3 Articles)

1. This guide page
2. [11](/en/blog/11-harness-engineering/) or [19](/en/blog/19-parallel-ai-what-is-agent-harness/)
3. To modify a repo immediately: [21](/en/blog/21-humanlayer-skill-issue-harness/)

### Path B · Systematic Engineering (Recommended)

[16](/en/blog/16-mitchell-hashimoto-harness-origin/) → [14](/en/blog/14-martin-fowler-harness-engineering-review/) → [10](/en/blog/10-effective-harnesses-for-long-running-agents/) + [15](/en/blog/15-langchain-agent-harness-anatomy/) → [20](/en/blog/20-ignorance-ai-harness-playbook/) → [21](/en/blog/21-humanlayer-skill-issue-harness/) → [17](/en/blog/17-anthropic-parallel-c-compiler-agents/), [18](/en/blog/18-phil-schmid-agent-harness-2026/) as needed

### Path C · Including Long-Running Apps

Path B plus [09](/en/blog/09-harness-design-long-running-apps/)

## How the terms differ

| Concept | In One Sentence |
|------|--------|
| Prompt engineering | How to give instructions in a single turn |
| Context engineering | How to construct, compress, and inject context |
| **Harness engineering** | The entire execution environment: tools, state, validation, handover, governance |
| Eval / benchmark | Run the same tasks under different settings and compare the results |

## Using this index

Feel free to skip around. Pick a case that resembles your project, try the proposed change, then come back to compare alternatives.

## References

- Representative originals: the official article discussed in [OpenAI: Harness Engineering](/en/blog/11-harness-engineering/), [LangChain: The Anatomy of an Agent Harness](https://blog.langchain.com/the-anatomy-of-an-agent-harness/), and [Anthropic: Building a C compiler with a team of parallel Claudes](https://www.anthropic.com/engineering/building-c-compiler)
- Other topics on this site: [2026 New Rules for Startups and AI-Native Execution](/en/blog/12-the-founders-playbook/)
- Site-wide search: [Search Page](/search/) (Can filter by Blog and the keyword `Harness`)
