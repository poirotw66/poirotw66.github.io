---
title: "What OpenAI, Stripe, and OpenClaw Have in Common in Harness Engineering"
description: "Charlie Guo compares how engineers at three organizations plan agent tasks, enforce architectural rules, and give agents feedback they can act on."
pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "When an agent stalls, look for a missing tool, rule, or check. A linter that explains how to fix the error can save a reviewer from repeating the same advice."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Architecture Patterns","Codex"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 17
image: "/blog/20-ignorance-ai-harness-playbook/title_image.webp"
showToc: true
---
How does one developer keep up with ten coding agents at once? What lets a Stripe engineer post a task in Slack and walk away until a pull request is ready?

In February 2026, Charlie Guo compared OpenClaw, OpenAI, and Stripe in an essay for Ignorance.ai. The three projects have very different tolerances for risk. In each case, engineers divide their attention between directing agents and improving the environment those agents work in. That second job is what this series calls **harness engineering**.

This is entry 9 in Phase 2 of the [Reading Map 13](/en/blog/13-harness-engineering-reading-map/). After [OpenAI 11](/en/blog/11-harness-engineering/) and [Hashimoto 16](/en/blog/16-mitchell-hashimoto-harness-origin/), Guo's comparison helps us see which practices transfer across teams.

> **Huahua in one sentence**
>
> Giving the same advice on every pull request? Let the tools catch that mistake while the agent is still working. 🐾
>
> **Huahua's engineering note**
>
> Ask the agent for a written plan and check the scope before it starts coding. If a problem keeps coming up during review, add guidance to AGENTS.md or automate the check.

Original Source:
**Ignorance.ai (2026). The Emerging "Harness Engineering" Playbook.**
Source: [Ignorance.ai, “The Emerging Harness Engineering Playbook”](https://www.ignorance.ai/p/the-emerging-harness-engineering)

## How teams divide the work

Guo previously traced the shift from Copilot completions to running several agents in the background. This time he noticed entire teams reorganizing. Greg Brockman described OpenAI engineers who once asked Codex mainly for unit tests. Agents now handle almost all their coding and much of their debugging and operations work.

The figures Guo cites give a sense of scale. The teams measured different things over different periods, so the numbers cannot tell us which team was more productive.

| Project | Workload | Human involvement |
|---|---|---|
| Peter Steinberger / OpenClaw | Over 6,600 commits in one month, often with 5–10 agents running at once | Steinberger makes architectural decisions and sometimes ships without reading every line |
| OpenAI internal product | A team that started with three engineers produced about a million lines in five months, averaging roughly 3.5 PRs per engineer per day | Engineers built the harness from scratch and deliberately left all coding to agents |
| Stripe Minions | Over 1,000 merged PRs per week | An engineer assigns a task in Slack. An agent writes the code, runs CI, and opens a PR for human review |

Brockman recommends appointing an **agents captain** on each team to decide where agents fit into daily work. After adopting the Codex app, Guo spent more time setting scope, assigning tasks, and reviewing changes.

These responsibilities shape the harness. If Codex keeps breaking a dependency rule, how can it catch and correct the mistake before review? [Hashimoto 16](/en/blog/16-mitchell-hashimoto-harness-origin/) describes this approach. In the terms used in [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/), agents need both guides that explain the rules up front and sensors that check the results.

## Four recurring practices

### 1. Automate architectural checks

OpenAI specifies which modules each layer can depend on. Codex wrote linters and structural tests to enforce those rules on every change. Other teams could use ArchUnit to prohibit imports across layers. Böckeler suggests that the ease of enforcing such constraints may eventually influence which technologies teams adopt.

Stripe gives agents prewarmed development environments called devboxes. They match the setup engineers use while keeping agents isolated from production and the public internet. Toolshed, an MCP service, provides access to over 400 internal tools.

### 2. Explain the fix in the error message

Brockman recommends listing the tools engineers rely on and assigning someone to make them available through a CLI or MCP. Fast tests and well-defined component interfaces help agents check their work after each change.

Guo felt more confident accepting changes once he told Codex exactly which checks to run before committing. OpenAI went a step further. When an agent violates an architectural rule, the linter explains how to fix the problem while the agent is still working.

### 3. Leave a record for whoever takes over

Think of AGENTS.md as a README for agents. It can cover build steps, tests, conventions, and common pitfalls. Claude Code defaults to `CLAUDE.md`, so teams using several tools need to check which instructions each one reads.

Every instruction in Hashimoto's Ghostty file traces back to a specific mistake. OpenAI keeps AGENTS.md short and links to designs, architecture diagrams, execution plans, and quality ratings in `docs/`. Background agents open PRs to update stale documentation.

In Anthropic's long-running experiments, covered in [10](/en/blog/10-effective-harnesses-for-long-running-agents/), each session resembled a handoff between engineers who had never met. A progress file and a feature list showed the next agent what remained. Agents were less likely to make unintended changes to test records in JSON than in Markdown.

### 4. Review the plan before coding

Boris Tane at Cloudflare considers separating planning from execution his most important change. It lets him make architectural decisions early, reducing rework and token use. Many coding tools now offer a dedicated planning mode.

In the experiment described in [10](/en/blog/10-effective-harnesses-for-long-running-agents/), Anthropic's initializer agent turned a high-level request into over 200 features. Each had test steps and initially carried a failing status. Later agents could work on one feature at a time and see how much remained.

## When should a person step in?

**Decide which jobs can run unattended.** Steinberger supervises 5–10 sessions and Guo runs 3–4. Both redirect agents as they work. Stripe relies on devboxes, Toolshed, and CI to let agents work independently until review. A team could start with tightly scoped tasks and keep monitoring complex changes. For work involving several agents, [Carlini 17](/en/blog/17-anthropic-parallel-c-compiler-agents/) shows how task locks prevented duplicate work across 16 containers.

**Decide what to look for in review.** Brockman argues that a person remains responsible for merged code. Even when PRs pile up, the review standard should be at least as high as for human contributions. Steinberger focuses on architecture and scalability in Discord discussions with contributors. Guo suggests asking whether a solution is too clever, whether an abstraction earns its keep, and how hard the code will be to change in six months.

## Four open questions

1. **How do we keep working code maintainable?** OpenAI has started using cleanup agents to find inconsistencies. The long-term effects remain unclear.
2. **Does the feature actually work?** As Böckeler points out, structural checks cannot establish functional correctness. Anthropic saw agents claim completion without end-to-end tests. Even automated browser tests can miss native alerts.
3. **Where should an older project start?** Turning on every rule in a ten-year-old codebase with few tests can generate a flood of warnings. Teams still need to decide which ones to address first.
4. **Who keeps improving the process?** Each update to a guide, check, or tool can save time on future tasks. Someone has to track recurring problems and maintain the workflow.

## Comparison with Phase 1 / Phase 2 Series

| Article | Position in the Playbook |
|------|-------------------|
| [OpenAI 11](/en/blog/11-harness-engineering/) | Million lines, AGENTS as directory, GC, layering |
| [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/) | Constraining the solution space, guides/sensors |
| [LangChain 15](/en/blog/15-langchain-agent-harness-anatomy/) | Component map, Terminal Bench |
| [Hashimoto 16](/en/blog/16-mitchell-hashimoto-harness-origin/) | Harness naming, error-driven AGENTS |
| [Schmid 18](/en/blog/18-phil-schmid-agent-harness-2026/) | 2026 Strategy, build-to-delete |
| [Parallel 19](/en/blog/19-parallel-ai-what-is-agent-harness/) | Definition and the five-step loop |
| [HumanLayer 21](/en/blog/21-humanlayer-skill-issue-harness/) | Tactical checklist for configuration |

## Where to start

Steinberger observed that people who love shipping products often adapt quickly. For someone who enjoys solving algorithmic puzzles, giving up the pleasure of writing the code can be harder.

Look at the last few PRs reviewers sent back. If the same error keeps recurring, ask the harness owner to update AGENTS.md or add repair instructions to a linter. If reviewers keep discovering that a change went in the wrong direction, review the plan before the agent starts editing multiple modules.

## Series Guide

- [Reading Map 13](/en/blog/13-harness-engineering-reading-map/)
- [21 HumanLayer Skill Issue](/en/blog/21-humanlayer-skill-issue-harness/) · [19 Parallel.ai Explained](/en/blog/19-parallel-ai-what-is-agent-harness/)

Original Source:
**Ignorance.ai (2026). The Emerging "Harness Engineering" Playbook.**
Source: [Ignorance.ai, “The Emerging Harness Engineering Playbook”](https://www.ignorance.ai/p/the-emerging-harness-engineering)
