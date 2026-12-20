---
title: "Inside an agent harness: How LangChain connects models to files, commands, and tests"
description: "Follow a bug fix to see why an agent needs files, Bash, a sandbox, memory, and tests. Then compare how different harnesses affect benchmark scores."

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "List the actions the agent needs to perform, then choose its tools, permissions, and feedback."
  - "The same model can score differently across harnesses. Evaluate the combination on your own tasks."

audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Multi-Agent","LangChain"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 12
image: "/blog/15-langchain-agent-harness-anatomy/title_image.webp"
showToc: true
---
Ask a model to fix a login bug. It might suggest a patch, but applying it requires finding the file, reproducing the problem, running tests, and trying the page in a browser. Where do those capabilities come from?

LangChain’s Vivek Trivedy puts it this way. **Agent = Model + Harness**. He includes all the code, configuration, and execution logic outside the model. His definition extends beyond [Birgitta Böckeler’s outer controls](/en/blog/14-martin-fowler-harness-engineering-review/) to include practices such as [OpenAI’s repository management](/en/blog/11-harness-engineering/). New to the topic? Start with the [series guide](/en/blog/13-harness-engineering-reading-map/).

> **Huahua in one sentence**
>
> Meow! If you want me to fix a door, hand me the key and let me try opening it afterward.
>
> **Huahua's engineering note**
>
> List the actions the task requires. For each one, choose a tool, limit its permissions, and make sure the agent can inspect the result.

## What goes into a harness?

A chat interface is a simple example. Each time you ask a follow-up question, the application includes earlier messages so the model can tell what you’re referring to. A coding agent needs more support.

| Desired action | What the harness provides |
| --- | --- |
| Recall previous changes | Chat history, progress notes, Git history |
| Edit code and run tests | File tools, Bash, and an execution environment |
| Check a new API | Web search or a documentation tool connected through MCP |
| Hand work to another agent | Task assignment, model selection, and handoff rules |

System prompts, skills, tool descriptions, hooks, and middleware for summarizing conversations, continuing tasks, and running checks also count.

## Files and Git let the next session pick up the work

To fix the login page, the agent reads the spec and locates the code. If a test report is too long, the agent can save it to a file and keep just the failures in the conversation. Another agent or a teammate can open the same report later.

Git records changes so the team can find the version that introduced a bug, compare revisions, and revert if necessary.

## Bash fills gaps in the tool list

Imagine searching ten thousand lines of logs for failed logins. Where permissions allow, a model can write a script, run it through Bash, inspect the results, and decide what to do next. This alternation of reasoning and action is known as ReAct. Browsers and databases can still have dedicated tools.

In [Böckeler’s terminology](/en/blog/14-martin-fowler-harness-engineering-review/), a script or test runner acts as a computational sensor when it detects a failure and reports it to the agent.

## A sandbox gives code a place to run

Decide which commands the agent can run, whether it needs network access, and where it can install dependencies. Create the sandbox on demand and remove it afterward. If tests need Node or Playwright, provide them up front or allow a controlled installation.

The agent can then launch the app, run tests, inspect logs and screenshots, and revise the code. [Anthropic’s long-running agent experiment](/en/blog/10-effective-harnesses-for-long-running-agents/) follows a similar sequence, starting the development server before using Puppeteer MCP to operate a browser.

## Memory and search supply information acquired after training

Store project conventions in `AGENTS.md` for later sessions. For a new API, try web search or a documentation tool such as Context7 through MCP. [OpenAI’s team](/en/blog/11-harness-engineering/) keeps project knowledge in the repository so agents can look it up without retraining.

## Keeping important details visible in long conversations

As old messages and tool output accumulate, models can overlook important constraints. This effect is often called **context rot**. Three techniques help manage the available space.

| Technique | How it works |
| --- | --- |
| Compaction | Summarize older messages as the context window fills up. |
| Tool output offloading | Keep the beginning and end of a long result in context. Save the full text for later lookup. |
| Progressive disclosure of skills | Start with short descriptions. Load the full instructions after selecting a tool. |

## What if the agent stops too soon?

Long tasks can generate millions of tokens of intermediate output. Without a clear breakdown, a later session may mistake partial work for a finished task. The article describes three complementary techniques.

1. **Files and Git**. Save the plan, history, and test results.
2. **Ralph Loop**. When the model tries to stop, a hook checks whether the task is complete. If work remains, a fresh context receives the original goal and reads the saved progress before continuing.
3. **Planning and verification**. Break the task into steps. After each one, run tests and return failures to the model or ask it to check the result.

[Anthropic’s handoff process](/en/blog/10-effective-harnesses-for-long-running-agents/) also stores feature lists and acceptance criteria in files. The original requirements remain available even after compaction.

## Model Training and Harness Co-Evolution

Claude Code, Codex, etc., often **incorporate the Harness during post-training**:

```
Useful primitive → Enters Harness → Next generation model becomes better at acting within that Harness
```

**Side Effect (Overfitting)**: Switching tool implementations might degrade performance. The Codex 5.3 prompting guide mentions the `apply_patch` format—theoretically, a smart model should be able to switch patching methods, but co-training binds it to a specific Harness.

**Insights from Terminal Bench 2.0** (emphasized in original text):

- The exact same **Opus 4.6** scores much lower on the Claude Code harness than on other harnesses.
- LangChain's previous article: By only changing the harness, the coding Agent went from Top 30 → **Top 5**.

**Practical Conclusion**: Choosing a model requires looking at its performance "on your tasks, on your harness," not just looking at the leaderboard. The ROI of investing in a harness might be greater than switching models.

## Will better models need less support?

Models might build in more planning, self-verification, and long-term consistency → some context injection will decrease.
But LangChain believes that **Harness Engineering will persist in the long term, just like Prompt Engineering**:

- Environments, tools, states, and verification loops make **any** model more efficient.
- Today's Harness often "compensates for model deficiencies," but it is also about **doing system design around model intelligence**.

**Research Directions for deepagents** (original text):

- Orchestrating hundreds of Agents concurrently on the same codebase
- Agents analyzing their own traces to fix harness-level failure modes
- **Just-in-time** assembly of tools and context, rather than full pre-configuration

## Comparison Table with Böckeler, OpenAI, and Anthropic

| Theme | LangChain 15 | Böckeler 14 | OpenAI 11 | Anthropic 10 |
|------|--------------|-----------|-----------|--------------|
| Define Harness | Everything outside the model | outer harness | Knowledge map + boundaries + observation | initializer + coding |
| State | Files, git, AGENTS.md | — | docs/, AGENTS.md | progress, feature list |
| Verification | In-sandbox tests, browser | sensors | E2E, UI, metrics | Puppeteer E2E |
| Long-Running | Ralph, compaction | Sensors throughout lifecycle | GC drift | Progressive features |

## Insights and Recommendations: From Component List to Implementation Order

When evaluating a coding agent, try these checks in order.

1. Can the agent read and write files and inspect Git history?
2. Is **Bash/code exec** enabled by default and safe (sandboxed)?
3. Are **Compaction + tool offload** enabled by default for long tasks?
4. Do **AGENTS.md / memory files** have a clear lifecycle?
5. Do **Plan + test hooks** define "done"?
6. Do you mistakenly believe that a **longer system prompt** can replace any of the above?

Try the login bug again. Can the agent find the file, reproduce the failure, fix the code, and verify the login in a browser? Start improving the harness at the first step that fails.

Original Source:
[Vivek Trivedy, “The Anatomy of an Agent Harness” (LangChain)](https://blog.langchain.com/the-anatomy-of-an-agent-harness/)
