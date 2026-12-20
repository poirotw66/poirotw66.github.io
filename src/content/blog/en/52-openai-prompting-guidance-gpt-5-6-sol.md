---
title: "GPT-5.6 Sol Prompting: Which Rules Can You Cut?"
description: "OpenAI reported a 10% to 15% score increase in internal tests. Here’s how to test shorter prompts while keeping acceptance criteria and permissions clear."
pubDate: 2026-07-15
updatedDate: 2026-08-29
tldr:
  - "Remove duplicate rules and examples that have no measurable effect. Keep goals, acceptance criteria, and permission limits, then rerun the same tasks after each change."
audience:
  - "Engineers and product teams interested in AI Engineering, implementation patterns, and technical trade-offs."
  - "Readers who want to know what the product can do and how to use it."
category: "AI Engineering"
tags: ["Harness Engineering","OpenAI","Software Engineering","Agentic Coding","Evaluation"]
cluster: "ai-agent"
clusterRole: "signal"
clusterOrder: 23
kind: "article"
showToc: true
image: "/blog/52-openai-prompting-guidance-gpt-5-6-sol/title_image.webp"
---
A system prompt says “Always verify your work” three times. Which tests should the agent run? Replace those reminders with “Run unit tests and build the packages you changed.” The new instruction takes about as much space, but an engineer can check whether the agent followed it.

In *Prompting guidance for GPT-5.6 Sol*, OpenAI reports that trimming system prompts in internal coding-agent evaluations reduced token usage by 41% to 66% and API costs by 33% to 67%. **Task scores rose by 10% to 15%.** Those ranges describe specific tasks and settings. They cannot predict your savings or establish that shorter prompts always work better.

> **Huahua's take**
>
> Before cutting a rule, ask who checks it. If a test, tool permission, or sandbox can enforce it, put that check in the harness.

## 1. Find instructions that get in the way

Repeated instructions can contradict each other. Rigid sequences can keep a model calling tools after it has enough information. Start with four changes.

- Keep one copy of each rule.
- Remove examples and rerun evaluations. Restore examples that measurably improve results.
- Cut generic reminders to “think step by step.” Keep project-specific conditions for using tools.
- Hide tools the task does not require.

Keep the **user’s intended outcome, acceptance criteria, stopping conditions, permissions, and business rules** explicit.

## 2. Define the outcome and when to stop

Suppose a support agent must determine a customer's eligibility. “Call API-A, compare the data, fill in the form, and ask whether the customer is satisfied” lists steps but leaves out the basis for the decision. Try this instead.

```plaintext
Determine eligibility from the available account records and applicable policy.
Before replying, complete the authorized actions necessary for this request.
Return [completed_actions, customer_message, blockers].
If information is missing, ask only for fields needed to reach a decision.
```

Give the agent a way to tell when it has searched enough.

```plaintext
After each result, check whether you have the required data and calculations.
Once you can answer the question, stop calling tools and reply.
Never skip a required calculation or check to save a tool call.
```

## 3. Control response length with `text.verbosity`

According to the guide, GPT-5.6 defaults to shorter answers than GPT-5.5. Adding “Be concise” can push it to omit important details. The API accepts `low`, `medium`, or `high` for `text.verbosity`. For tighter limits, specify what to keep.

```plaintext
Lead with the conclusion. Keep supporting evidence, major warnings, and next steps.
Cut introductions, repetition, pleasantries, and unrelated background first.
```

## 4. When to use Programmatic Tool Calling

With Programmatic Tool Calling (PTC), the model writes code that runs in a sandbox, calls tools, and processes their results.

| Question | Direct calls | Programmatic calls |
| --- | --- | --- |
| Who chooses the next step? | The model reads a result and decides | Code follows predefined logic |
| Which tasks fit? | One-off actions, interpretation, human approval | Bulk filtering, joins, sorting, deduplication, aggregation |
| What goes back to the model? | Individual tool responses | A filtered result can save tokens |

A database search might separate bulk processing from interpretation.

```plaintext
Use PTC only to filter and deduplicate records.
Call only the read-only search_database tool.
Return filtered records in [evidence_schema] format.
Retry transient errors at most twice. Leave interpretation to the model.
```

## 5. Which actions need approval?

Separate routine actions from those that require confirmation so the agent can read files, analyze them, and run tests without repeated interruptions. Apply the corresponding permissions in the tools as well.

```plaintext
You may inspect relevant files, diagnose issues, analyze results, and plan.
You may make and verify non-destructive edits in authorized local directories or sandboxes.
Ask for confirmation before writing to external systems, deleting data, making payments, or expanding scope.
```

## 6. Specify tool dependencies

If a tool requires data from an earlier call, name that dependency. For the eligibility example, the instruction might read as follows.

```plaintext
Look up the account and check the applicable policy.
Record the eligibility decision only after confirming both are available.
```

For evidence gathering, consider limiting searches. Start with one broad keyword search. Allow a second when an essential ID, date, or source file is missing, or when the task calls for an exhaustive comparison.

## 7. When to increase reasoning effort

- Use `low` for simple tasks that need a quick response.
- Try `medium` as an evaluation baseline.
- Move to `high` or `xhigh` when tests show a meaningful improvement.
- Reserve `max` for tasks where quality takes priority, such as complex architecture reviews. Avoid setting it globally.

> **Huahua's engineering note**
>
> Before increasing reasoning effort, check for missing acceptance criteria, tool selection rules, and verification steps. Extra reasoning time may do little to fill those gaps.

## 8. Verify the work before delivery

Give the agent tools to run checks, then name the checks required for delivery.

```plaintext
After changing code:
1. Run tests that cover the changed behavior.
2. Run lint and type checks.
3. Build the affected packages.
List any checks you could not run and explain why in the final response.
```

## 9. A system prompt template

```markdown
Role: [Role and working context]
Personality: [Tone and collaboration style]
Goal: [What the user should receive]
Success criteria: [Observable conditions for completion]
Constraints: [Policies, permissions, business rules, and limits on actions]
Tools: [Available tools, when to use them, and prohibited operations]
Output: [Structure, length, format, and language]
Stop rules: [When to retry, use a fallback, ask for help, or stop]
```

## 10. Migrating to GPT-5.6 Sol

```mermaid
flowchart TD
    S1[1. Switch models and keep reasoning effort constant] --> S2[2. Run baseline tests with the existing prompt]
    S2 --> S3[3. Trim redundant rules, examples, and tools one at a time]
    S3 --> S4[4. Make small changes to address regressions]
    S4 --> S5[5. Rerun evaluations after every change]
```

If you change the model, increase reasoning effort, and rewrite the prompt at once, it becomes hard to explain the result. Pick a representative set of tasks and vary one condition at a time. Compare scores, token usage, total cost, and individual failures before deciding which changes to keep.

*Reference source: OpenAI 2026 Developer Guide [Prompting guidance for GPT-5.6 Sol](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)*

## Reading path

1. Use the [AI Agent practical guide](/en/blog/64-ai-agent-guide/) to place prompting back inside the full model, tools, memory, evaluation, and governance system.
2. Continue with [Harness Engineering](/en/blog/11-harness-engineering/) to see how success criteria, tool routing, and validation loops become an execution environment.
3. To test whether reasoning is genuinely controllable, read the evidence and limitations in [chain-of-thought controllability](/en/blog/06-reasoning-cot-controllability/).
