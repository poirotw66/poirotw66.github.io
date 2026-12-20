---
title: "Why Coding Agents Repeat Mistakes and Which Five Settings to Check"
description: "HumanLayer explains how project instructions, MCP, skills, subagents, and hooks help coding agents find information and check their work."
pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "Keep shared rules in AGENTS.md, load specialized instructions on demand, and use hooks to run mandatory checks."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Codex","Claude"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 18
image: "/blog/21-humanlayer-skill-issue-harness/title_image.webp"
showToc: true
---
An agent declares a task complete without running the tests. You add “Always run the tests” to the prompt. Next time, it forgets again. Could the system run the tests automatically when the agent tries to stop?

HumanLayer often encounters problems like this in established enterprise projects. The title *Skill Issue* plays on the idea that our skill in configuring an agent's working environment, or harness, affects its performance. [Hashimoto 16](/en/blog/16-mitchell-hashimoto-harness-origin/) makes a similar observation.

```
coding agent = AI model(s) + harness
```

This tenth entry in the [Reading Map 13](/en/blog/13-harness-engineering-reading-map/) closes Phase 2. It takes the team practices discussed in [Playbook 20](/en/blog/20-ignorance-ai-harness-playbook/) down to the level of individual settings.

> **Huahua in one sentence**
>
> Tired of asking whether the tests ran? Have the system check before the agent signs off. 🐾
>
> **Huahua's engineering note**
>
> Run the same task with the same model, change one setting at a time, and compare success rates and token usage.

Original Source:
**HumanLayer. Skill Issue: Harness Engineering for Coding Agents.**
Source: [HumanLayer, “Skill Issue: Harness Engineering for Coding Agents”](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents)

## When are the defaults worth changing?

HumanLayer treats harness engineering as part of context engineering. For coding agents, this means deciding which project information an agent sees, when it can use tools, and which steps software must enforce.

A model may already know its vendor's tools from post-training. GPT-5 Codex, for example, knows how to use `apply_patch`, and OpenCode may need a compatibility layer. But familiarity alone cannot predict performance. In the [Terminal Bench](/en/blog/15-langchain-agent-harness-anatomy/) results HumanLayer cites, Opus 4.6 ranked about 33rd with Claude Code and about 5th with another harness. Those rankings describe one evaluation. They cannot tell you how much your own project would benefit.

Following [Schmid 18](/en/blog/18-phil-schmid-agent-harness-2026/), start with project rules and checks the default tools cannot handle yet. Remove custom settings as the defaults catch up.

## 1. What belongs in AGENTS.md or CLAUDE.md?

These files load with a session. HumanLayer and Matt Pocock recommend keeping only information that applies to nearly every task, such as build and test commands, prohibited actions, and links to detailed documentation. Skip directory listings the agent can get by running `ls`.

ETH Zurich examined 138 instruction files. In HumanLayer's account, automatically generated instructions sometimes hurt performance while increasing token use by about 20%. Human-written instructions improved results by only about 4%. More instructions alone offer no guarantee. HumanLayer keeps its own file under 60 lines, a useful example rather than a universal limit.

As in [OpenAI 11](/en/blog/11-harness-engineering/), treat the root file as an index. Move API examples and Linear or Jira instructions into subdirectories or skills. Use actual mistakes to decide which guidance to add, as discussed in [Playbook 20](/en/blog/20-ignorance-ai-harness-playbook/) and [Hashimoto 16](/en/blog/16-mitchell-hashimoto-harness-origin/).

## 2. How many MCP tools do you need?

Loading every tool description up front can consume much of the context window before the agent reads any code. Chroma uses the term *context rot* for the decline in performance that can accompany longer inputs. Anthropic's MCP tool search lets agents find tools first and load full descriptions on demand.

HumanLayer replaced its Linear MCP integration with a small command-line tool and six examples in CLAUDE.md. That saved tokens on both tool definitions and lengthy API responses. For GitHub, Docker, or databases with mature CLIs, try filtering the output with `grep` or `jq`.

Check where tools come from, too. An untrusted description can contain malicious instructions. Before starting a local server with `npx` or `uvx`, verify whose code will run.

## 3. Separate task-specific instructions into skills

An agent working on payments rarely needs the entire authentication and deployment manuals. Give each area its own `SKILL.md` explaining when to consult supporting files, use templates, or run command-line tools. These are the guides described in [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/), loaded on demand.

A skill can include executables. An instruction file alone cannot provide a working MCP integration. Malicious skills have appeared in public registries, so review the instructions and code bundled with third-party skills.

## 4. Let subagents sift through search results

HumanLayer had limited success giving subagents job titles such as frontend or backend engineer. It got better results by delegating searches and asking subagents to return only what the main agent needed to make a decision.

```text
Parent Agent (Planning, Integration)
    │
    ├─► Sub-session: Heavy grep, file reading, intermediate tool output
    │
    └─► Parent only receives: Concise conclusions + filepath:line or URLs (progressive disclosure)
```

For example, Opus could plan the work while Sonnet or Haiku searches files. If the harness lacks native subagents, MCP can start a separate session. Set time limits and cap the depth of delegation. The aim here is to reduce how much the main agent must read. In [Carlini 17](/en/blog/17-anthropic-parallel-c-compiler-agents/), the aim was to split compiler development across 16 containers.

## 5. Use hooks for mandatory checks

Claude Code hooks and OpenCode plugins can run code in response to events. Before a tool runs, a hook can block a dangerous shell command or database migration. Afterward, it can supply context, notify a Slack channel, or update a preview environment.

Take the opening example. When the agent tries to finish, a Stop hook could run Biome and `turbo typecheck`. On success, omit thousands of lines of logs. On failure, send diagnostics back through standard error and use the exit code to tell the harness to keep working. The test logs in [Carlini 17](/en/blog/17-anthropic-parallel-c-compiler-agents/) and the sensors in [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/) follow a similar principle.

## Can the agent act on a failed check?

HumanLayer calls this **back-pressure**. A failed check keeps the agent working and tells it what to fix. Type checks and builds catch some coding errors. Unit and integration tests check behavior, and coverage thresholds can prompt the agent to add tests. Playwright or agent-browser can verify end-to-end interactions. Changes that pass these checks still need the human review described in [Playbook 20](/en/blog/20-ignorance-ai-harness-playbook/).

There are limits. A full test suite that takes five minutes or more can slow every iteration. Overly narrow permissions can leave subagents repeatedly trying unavailable tools. Pick one recurring error and see whether a hook catches it. Remove hooks that mostly generate noise. Share useful settings in the repository and assign someone to maintain them.

## Further reading

The [13 Reading Map](/en/blog/13-harness-engineering-reading-map/) covers the full series. Phase 1 articles [10](/en/blog/10-effective-harnesses-for-long-running-agents/), [11](/en/blog/11-harness-engineering/), and [14–16](/en/blog/14-martin-fowler-harness-engineering-review/) introduce the concepts and team case studies. Phase 2 articles [17–20](/en/blog/17-anthropic-parallel-c-compiler-agents/) cover parallel development, tool selection, and how teams supervise agents.

## Series Guide

- [Reading Map 13](/en/blog/13-harness-engineering-reading-map/)
- [20 Ignorance Playbook](/en/blog/20-ignorance-ai-harness-playbook/) · [19 Parallel.ai Explained](/en/blog/19-parallel-ai-what-is-agent-harness/)

Original Source:
**HumanLayer. Skill Issue: Harness Engineering for Coding Agents.**
Source: [HumanLayer, “Skill Issue: Harness Engineering for Coding Agents”](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents)
