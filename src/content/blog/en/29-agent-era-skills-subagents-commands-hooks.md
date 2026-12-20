---
title: "When to Use Skills, Subagents, Commands, and Hooks in Cursor, Claude Code, and Codex"
mobileLead: "Use skills for reusable knowledge and subagents for separate tasks. Commands start work on demand, while hooks run checks at specified events."
description: "A Cursor code review illustrates when to load task instructions, delegate research, run a command, or automate a check."
pubDate: 2026-06-24
updatedDate: 2026-06-24
tldr:
  - "Start a review with a command. The agent can load review criteria from a skill, delegate searches to subagents, and use hooks for mandatory checks."
audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "Cloud & Platform"
image: "/blog/29-agent-era-skills-subagents-commands-hooks/title_image.webp"
tags: ["AI Agent","Harness Engineering","MCP","Codex","Cursor"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 19
subtitle: "How the four features work together in a code review"
kind: guide
showToc: true
---
Every code review starts with pasting the same team guidelines. A change spanning several modules fills the conversation with search results. At the end, you still have to ask whether the tests ran. Each problem calls for a different tool.

In [LangChain's definition](/en/blog/15-langchain-agent-harness-anatomy/), **Agent = Model + Harness**. The model handles reasoning. The harness includes prompts, tools, workflows, and project knowledge. Settings in `.cursor/` or `.claude/` affect when the agent sees instructions and how it can use tools.

The examples below use Cursor, followed by a comparison with Claude Code and Codex. File locations and feature support vary by version.

> **Huahua in one sentence**
>
> Save your team's review instructions once and start the next review with `/review-code`. 🐾
>
> **Huahua's engineering note**
>
> Use a skill when the agent should choose instructions based on the task. Use a command when you want to decide exactly when a review starts.

## Which feature fits the job?

| Need | Feature | Code review example |
|---|---|---|
| Load specialized knowledge when needed | Skills | Read the team's review criteria |
| Keep large searches separate | Subagents | Find callers of a changed API and return file names and line numbers |
| Start a routine manually | Commands | Enter `/review-code` |
| Run checks on an event | Hooks | Test before the agent finishes |

## 1. Skills give agents a manual to consult on demand

Deployment, pull requests, and security reviews each have their own procedures. Putting every rule in a system prompt or AGENTS.md adds irrelevant detail to most conversations. Changing one deployment rule also means editing a file shared across tasks.

Skills use **progressive disclosure**. An agent reads the `name` and `description` first. If the skill fits the task, the agent reads `SKILL.md` and follows its directions to consult `reference.md` or use scripts in `scripts/` as needed. [HumanLayer's Harness analysis](/en/blog/21-humanlayer-skill-issue-harness/) recommends this approach for reusable guidance.

### File structure in Cursor

Each skill has its own directory. Here is a deployment example.

```
.cursor/skills/
└── production-deploy/
    ├── SKILL.md          # Required: Main instruction
    ├── reference.md      # Optional: Detailed reference
    └── scripts/
        └── smoke-test.sh # Optional: Executable script
```

In the frontmatter of `SKILL.md`, **only** `name` and `description` are required fields (there are also optional fields like `disable-model-invocation`):

```markdown
---
name: production-deploy
description: >-
  Deploy this project to production following team SOP. Use when the user
  asks to deploy, release, ship, or go live.
---

# Production Deploy SOP

When executing a deploy task, follow these steps strictly:

1. Run `npm run lint` and `npm run test`. Stop immediately on any failure.
2. Verify `.env.production` exists and required secrets are documented.
3. Build with `npm run build` only — do not use ad-hoc bundler flags.
4. After deploy, run the smoke test script in `scripts/smoke-test.sh`.
```

**Common Misconceptions Corrected:**

| Misconception | Actual Situation |
|------|----------|
| Skills are triggered by an array of keywords like `triggers: ["deploy"]` | Cursor Skills **do not** have an independent triggers field; triggering relies on how the agent interprets `description` |
| A Skill is a single `.md` file | The standard format is the **`skill-name/SKILL.md` directory structure** |
| Skill equals Slash Command | Skills can be **automatically selected** by the Agent; Commands are **manually triggered by the user with `/`** (see below) |

### Storage Location

| Level | Path | Scope |
|------|------|----------|
| Project | `.cursor/skills/` | Version-controlled with repo, shared by the team |
| Personal | `~/.cursor/skills/` | Available across all projects |

Claude Code also has a similar skill mechanism (commonly found in `~/.claude/skills/` or plugin ecosystems); Codex's skill support varies by product version, but the design ethos of "on-demand loading of domain knowledge" is the same.

## 2. Subagents keep search results in a separate conversation

Suppose you need to know which modules still call an older API. A search may return dozens of files, yet only a handful of calls matter for the decision. As the conversation fills with output, the model may struggle to find the relevant details. This decline in performance as context grows is known as *context rot*.

A subagent searches, reads files, and sorts the results in its own context. Only the findings and file locations need to return to the main agent.

```
[User Request]
      │
      ▼
[Main Agent — Plan, Delegate, Integrate]
      │
      ├──► [Subagent A: explore]  ──► Explore codebase in an isolated session
      ├──► [Subagent B: shell]    ──► Run diagnostic commands in an isolated session
      └──► [Subagent C: generalPurpose] ──► Write independent subtasks
      │
      ▼
[Main Agent only receives concise summaries from each subagent]
      │
      ▼
[Final result presented to the user]
```

In Cursor, Subagents are initiated via the **Task tool**, specifying the `subagent_type` (e.g., `explore`, `shell`, `generalPurpose`). The main Agent writes clear subtask prompts; the subagent executes in an **independent context**; upon completion, it returns a summary to the parent Agent.

Independent searches can run in parallel. One subagent might inspect the database schema while another checks test coverage. Where supported, a stronger model can plan while a lighter model searches files. Claude Code also supports subagents, though names and launch mechanisms vary.

In [HumanLayer’s experience](/en/blog/21-humanlayer-skill-issue-harness/), assigning titles such as “frontend engineer” or “backend engineer” helped little. Specify what to investigate and which evidence to return. For a few small edits, using Multi-file Edit with one agent can save the time spent delegating and merging results.

## 3. Commands let you start a routine manually

Save your team's review criteria in a Markdown file. In Cursor, type `/` and select a command to use the file's contents as the prompt for this turn. The prompt can reference project files with `@`.

Here is how commands and skills differ.

| Dimension | Commands | Skills |
|------|----------|--------|
| Triggered by | **User** manually selects `/command` | **Agent** automatically judges whether to load based on description |
| File Format | Pure Markdown, usually without frontmatter | `SKILL.md` + YAML frontmatter |
| Typical Use | Fixed workflow entry points (review, commit, write PR) | Domain knowledge and SOPs (deploy, security standards) |

### Actual Configuration Format (Using Cursor as an Example)

Commands are **Markdown files**, placed in:

| Level | Path |
|------|------|
| Project | `.cursor/commands/` |
| Personal | `~/.cursor/commands/` |

**The file name (excluding `.md`) is the command name.** For example, `.cursor/commands/review-code.md` corresponds to `/review-code`:

```markdown
# Code Review

Review the selected code as a senior architect. Focus on:

1. Time/space complexity — can it be optimized?
2. Security — SQL injection, XSS, auth bypass risks
3. Clean Code — naming, single responsibility, error handling

Output format:
- **Summary** (one line)
- **Critical issues** (must fix)
- **Suggestions** (nice to have)
```

Commit `.cursor/commands/` to Git so new teammates get the commands when they clone the project. If review criteria change often, reference `@docs/code-style.md` in the command to avoid maintaining two copies.

Cursor commands use Markdown. If you migrate a command to a skill and want to keep manual activation, set `disable-model-invocation: true`. Claude Code can provide commands through plugins or `~/.claude/commands/`. Codex CLI has its own interface. Check paths and formats when moving between tools.

## 4. Hooks run checks when an event occurs

If every edit needs formatting, attach a formatter to the `afterFileEdit` event. The system runs the script when it detects an edit, saving you from having to remind the agent each time.

Depending on the event, a hook can record an action, block a dangerous command, modify tool inputs, or process a file after a write. Scripts exchange JSON through standard input and output.

### Common Cursor hook events

Cursor supports hooks for agents, Tab completions, and application lifecycle events. Here are common agent events.

| Event | Trigger Timing | Typical Use |
|------|----------|----------|
| `sessionStart` / `sessionEnd` | Agent session starts / ends | Inject project index, clear cache |
| `beforeShellExecution` | **Before** executing a shell command | Intercept `rm -rf`, network requests, dangerous migrations |
| `afterShellExecution` | **After** a shell command | Audit outputs, capture artifacts |
| `preToolUse` / `postToolUse` | Before / after any tool call | General interception, rewrite tool input, inject context |
| `beforeReadFile` / `afterFileEdit` | Before reading / after writing a file | Access control, automatic Prettier / ESLint |
| `subagentStart` / `subagentStop` | Subagent starts / completes | Manage subagent types, chained follow-ups |
| `beforeSubmitPrompt` | Before the user submits a prompt | Scan for PII, secrets, policy violations |
| `stop` | When the Agent claims completion | Run typecheck / test; **feed stderr back to Agent only if failed** |

> **Naming Note:** Cursor uses camelCase event names (e.g., `afterFileEdit`, `sessionStart`), not `postEdit` or `onSessionStart`. Claude Code's hook event names are similar but not exactly identical; Cursor supports loading some third-party hook formats.

### Actual Configuration Format

`hooks.json` must include `"version": 1`:

```json
{
  "version": 1,
  "hooks": {
    "beforeShellExecution": [
      {
        "command": ".cursor/hooks/approve-network.sh",
        "matcher": "curl|wget|nc ",
        "failClosed": true
      }
    ],
    "afterFileEdit": [
      {
        "command": ".cursor/hooks/format.sh"
      }
    ]
  }
}
```

Hook scripts read JSON from stdin and write JSON responses to stdout. Taking `beforeShellExecution` as an example, the script could return:

```json
{
  "permission": "ask",
  "user_message": "This command may access the network. Please review.",
  "agent_message": "A hook flagged this as a possible network call."
}
```

**Key Behaviors:**

- Exit code `0`: Use the JSON response from stdout
- Exit code `2`: Blocks the action (equivalent to `permission: "deny"`)
- Other non-zero exit codes: Defaults to **fail-open** (action continues); if `failClosed: true` is set, it becomes fail-closed

Hooks are divided into **command-based** (shell scripts, deterministic) and **prompt-based** (LLM evaluation, suitable for policies hard to script). For scenarios requiring auditable behaviors, like approving dangerous operations, prioritize using command hooks.

### Let failed tests guide the next edit

[HumanLayer](/en/blog/21-humanlayer-skill-issue-harness/) recommends using a `stop` hook to run type checks and tests when the agent tries to finish. Skip verbose logs when checks pass. On failure, send relevant diagnostics back to the agent so it can fix the problem. Using check results to determine whether the agent should keep working is called **back-pressure**.

## How the pieces fit together in a code review

```
Enter /review-code (command)
  ↓
Load the team's review criteria (skill)
  ↓
Find affected call sites across 40 modules (subagents)
  ↓
Return a report with files, line numbers, and findings
```

If the user then requests fixes, `afterFileEdit` can run Prettier and ESLint after each change, and `stop` can run the tests. A read-only review never triggers `afterFileEdit`.

## Relationship with Rules, AGENTS.md, and MCP

These four are often confused with other Harness components. Let's clarify with a table:

| Mechanism | When it runs or loads | Main Content | Suitable For |
|------|----------|----------|------------|
| **AGENTS.md / Rules** | Injected into system prompt every time (or conditionally) | Global, concise, universally applicable | Build/test commands, things not to do, directory navigation |
| **Skills** | Loaded on-demand by Agent | Domain SOPs, processes, templates | Deployment processes, PR guidelines, domain API usage |
| **Commands** | Triggered by user via `/` | Complete workflow prompts | Code review, writing commit messages, generating PRs |
| **MCP** | Registered as tools, described in prompt | External APIs / services | GitHub, Linear, database queries |
| **Hooks** | Event triggered, non-prompt | Scripts / policies | Lint, secrets scanning, blocking dangerous commands |

Practical principles (echoing [HumanLayer](/en/blog/21-humanlayer-skill-issue-harness/) and [OpenAI Harness Engineering](/en/blog/11-harness-engineering/)):

- Keep AGENTS.md **concise** (<60 lines is a common goal); push details down to Skills
- MCP is **not a silver bullet**: If a mature CLI already exists, writing six examples in AGENTS often saves more tokens than a massive MCP schema
- When the Agent makes a mistake → **Update AGENTS, add a Skill, or add a Hook**, don't just swap the model

## Quick Reference by Platform

| Mechanism | Cursor | Claude Code | Codex |
|------|--------|-------------|-------|
| Skills | `.cursor/skills/*/SKILL.md` | `~/.claude/skills/` etc. | Depends on version; same concept |
| Subagents | Task tool + `subagent_type` | Built-in sub-agent | Limited support |
| Commands | `.cursor/commands/*.md` | plugin / commands directory | CLI `/commands` |
| Hooks | `.cursor/hooks.json` | `.claude/settings` hooks | No exact equivalent yet (OpenCode plugins are similar) |

Cursor specifically supports **loading third-party hooks in Claude Code's format**, reducing cross-tool migration costs. Cloud Agent (remote execution) will read `.cursor/hooks.json` within the repo but won't read `~/.cursor/` personal-level settings.

## Where to start

Think of the last task you repeated. If you keep pasting a long prompt, save it as `.cursor/commands/your-command.md`. For instructions that apply only to certain jobs, create `.cursor/skills/your-skill-name/SKILL.md` and specify what it does and when to use it in the `description` field.

If searching code takes most of the time, delegate the search to a subagent. If people keep missing a check, attach it to an event and trigger a failing test to confirm the agent receives the diagnostic.

> **Further Reading:**
> - [HumanLayer: The Skill Issue of Coding Agents](/en/blog/21-humanlayer-skill-issue-harness/) — Five common coding agent settings
> - [LangChain's Anatomy of an Agent Harness](/en/blog/15-langchain-agent-harness-anatomy/) — The component map of Agent = Model + Harness
> - [Cursor Official Docs: Agent Hooks](https://cursor.com/docs/agent/hooks)
> - [Anthropic Official Docs: Claude Code Hooks](https://docs.anthropic.com/en/docs/claude-code/hooks)
> - [Model Context Protocol (MCP) Specification](https://modelcontextprotocol.io/)
