---
title: "Mitchell Hashimoto's Six Stages of AI Adoption: From Dropping Chatbots to Harness Engineering"
description: "Mitchell Hashimoto asked an agent to redo his own commits, learned what to delegate, and used AGENTS.md and tests to prevent recurring mistakes."

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "Practice on a task you’ve already finished so you can compare the agent’s work with your own."
  - "Delegate familiar tasks, turn off desktop notifications, and check results at a natural break."

audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Codex","Agentic Coding"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 13
image: "/blog/16-mitchell-hashimoto-harness-origin/title_image.webp"
showToc: true
---
When Mitchell Hashimoto first tried Claude Code, almost every result needed fixing. He responded by doing something that seemed even more wasteful. He wrote the code himself, then asked the agent to do the same job from scratch.

Hashimoto, the creator of Ghostty and cofounder of HashiCorp, wrote this account himself in February 2026. He said he neither invested in nor advised AI companies. He respects people who choose to work without AI and expects his own views to change.

In his experience, a new tool usually slows him down at first. Then it becomes usable. Eventually it changes how he works. The following six steps trace that progression.

> **Huahua in one sentence**
>
> Meow! Give your new assistant a problem you already know how to solve.
>
> **Huahua's engineering note**
>
> Alongside the results, record the time you spend explaining the task, checking the work, and fixing mistakes.

## Step 1. Give the agent access to the project

While still skeptical about AI, Hashimoto pasted a screenshot of Zed’s command palette into Gemini and asked for a SwiftUI version. The result impressed him. Ghostty’s macOS command palette needed only minor changes to the generated code.

His next attempts went less smoothly. On existing projects, copying code, terminal output, and corrections back and forth often took longer than writing the code himself.

He still used chatbots daily. For programming, he wanted a model that could read files, run programs, make HTTP requests, and decide what to try next. [LangChain’s guide to agent harnesses](/en/blog/15-langchain-agent-harness-anatomy/) explains how those tools fit together.

## Step 2. Have an agent redo your commits

After every manual commit, Hashimoto had Claude Code repeat the work without seeing his solution. He kept at it until the result matched his own in functionality and quality. Doing everything twice slowed him down, but gave him a reliable basis for comparison. Three habits emerged.

1. Give each session a small, clearly defined task.
2. When requirements are vague, plan in one session and implement in another.
3. Provide tests or other checks so the agent can spot and fix its own mistakes.

He also learned which tasks were quicker to do himself. As models changed, he revisited those decisions. The tool was useful by now, but supervising it still took enough effort that he felt little faster.

## Step 3. Use the last half hour to prepare for tomorrow

By the end of the day, Hashimoto often lacked the energy to concentrate on code. He started assigning work in the last **30 minutes** so he would have something useful to read the next morning. Three tasks stood out.

| Task | What the agent does | How to use the result |
| --- | --- | --- |
| Research | Find libraries that meet language and license requirements. Compare strengths, drawbacks, maintenance, and community feedback. | Read the report and choose a library. |
| Parallel prototypes | Give each agent an idea to try and ask it to surface unexpected problems. | Pick a direction worth pursuing. |
| Issue and PR triage | Use `gh` scripts to divide up the classification work. Agents can report findings but cannot reply to people. | Prioritize high-impact issues that take little effort. |

Most tasks finished within half an hour. There was no overnight loop. This was the first point where he felt slightly more productive.

## Step 4. Delegate the sure bets

Each morning, Hashimoto reviewed the triage report and picked issues he was confident an agent could handle. He called these *slam dunks*. He ran one agent at a time in the background while concentrating on the programming he enjoyed.

One setting mattered. **He turned off desktop notifications.** Checking the results at a natural break helped him keep his train of thought.

There was a trade-off. Responding to Anthropic’s research on skill development, Hashimoto acknowledged that delegating a task meant getting less practice at it. Experienced engineers can choose which skills to keep sharpening. For junior developers still learning the fundamentals, those missed opportunities deserve particular attention.

By then he had little desire to go back. Even without a precise productivity figure, separating routine chores from the work he loved was worthwhile.

## Step 5. Turn recurring mistakes into guidance and checks

Whenever an agent made a mistake, Hashimoto spent time trying to prevent a repeat. He called this **harness engineering**. In [Böckeler’s terms](/en/blog/14-martin-fowler-harness-engineering-review/), his approach combined two practices.

- **Guidance before work begins.** If an agent keeps using the wrong command or API, write down the right one. Hashimoto said almost every line of Ghostty’s [AGENTS.md](https://github.com/ghostty-org/ghostty/blob/main/AGENTS.md) came from a real mistake. Once documented, those mistakes rarely recurred.
- **Checks after a change.** Write scripts to capture screenshots or run relevant tests. Document how to use them so the agent knows they exist.

[OpenAI’s team](/en/blog/11-harness-engineering/) describes similar practices in a large repository. Hashimoto shows how an individual maintainer can start with one instruction or script.

## Step 6. Keep an agent busy when there’s useful work

While improving the tools, he also started asking himself, “Is there something worth delegating right now?”

He preferred slower models that could work through problems in depth, such as Amp’s deep mode, comparable to GPT-5.2-Codex. A small change might take **30 minutes or more**, but he liked the results.

Always having an agent running was an aspiration. At the time of writing, he estimated that he could keep a background agent productively occupied for **10–20%** of a typical workday. He had little interest in supervising several at once. Finding useful tasks and describing them clearly was already a challenge.

## Three things to try this week

1. Pick a recent commit and ask an agent to redo the work without seeing your solution.
2. Add one line to `AGENTS.md` addressing last week’s most frequent mistake.
3. Disable desktop notifications and pick two convenient times to check the results.

To try these practices with a team, find a case like yours in the [Harness Engineering reading map](/en/blog/13-harness-engineering-reading-map/).

Original Source:
**Mitchell Hashimoto (2026). My AI Adoption Journey.**
URL: <https://mitchellh.com/writing/my-ai-adoption-journey>
