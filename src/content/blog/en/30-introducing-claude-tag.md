---
title: "Using Claude Tag in Slack and Managing Team Access and Costs"
description: "A support ticket illustrates how Claude Tag shares context across a Slack team, reports progress, and uses channel permissions and budgets."
pubDate: 2026-06-29
updatedDate: 2026-08-29
tldr:
  - "Mention @Claude in Slack so colleagues can follow the task and take over in the same thread. Check tool access, billing, and handoff procedures before rollout."
audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "Industry Pulse"
tags: ["Anthropic","Claude","AI Agent","Multi-Agent"]
cluster: "ai-agent"
clusterRole: "signal"
clusterOrder: 7
kind: "article"
showToc: true
image: "/blog/30-introducing-claude-tag/title_image.webp"
---
A support rep posts a ticket in Slack. An engineer wants to know whether the team saw the same error last week. With Claude Tag, the rep can mention `@Claude` in the thread and ask it to compare records it has permission to read. The engineer can pick up the conversation with “Which release introduced the error?” without repeating the background.

Anthropic introduced **Claude Tag** in June 2026 to replace Claude in Slack. This article covers the features, plans, and billing terms announced at launch.

> **Huahua in one sentence**
>
> When a teammate takes over, the Slack thread shows what Claude checked and what still needs attention. 🐾
>
> **Huahua's engineering note**
>
> Try one ticket in a private channel. Check that Claude can access only the data it needs and measure how many tokens the investigation uses.

## How teams use Claude Tag

1. **Continue a shared conversation.** Channel members can see what Claude is working on and follow up on a colleague's question.
2. **Reuse project context.** Claude can refer to earlier decisions. With administrator approval, it can also consult related channels and other data sources.
3. **Follow up proactively.** With ambient behavior enabled, Claude can combine updates from multiple channels and flag unresolved threads that have gone quiet.
4. **Work in the background.** Some tasks take hours or days. Claude can schedule follow-up work and report in the thread when it finishes or needs help.

Anthropic reported that an internal version of Claude Tag generated about 65% of its product team's code at the time. That figure describes one team's usage. It cannot predict how many hours another team might save. Anthropic also described uses in support, product analytics, and bug investigations.

## Which plans qualify, and how do administrators set it up?

At launch, Claude Tag was available on **Claude Team and Claude Enterprise**. Individual Free, Pro, and Max plans were ineligible.

Administrators can use the Claude Console (`claude.ai/admin-settings/claude-tag`) to configure access.

1. Connect Claude Tag to the company's Slack workspace.
2. Grant access to internal APIs, databases, and other services by channel. For example, engineering might need repository access while sales does not.
3. Set the organization's monthly spending cap and add channel usage limits as needed.
4. Test in a private channel. Confirm that authorized data is available and restricted data stays out of reach.

Once configured, members can mention `@Claude` in an approved channel and describe the task. Direct messages use the individual's tool settings by default.

## Who pays for the work?

Under the launch terms, Team and Enterprise customers paid no additional subscription or seat fee to enable Claude Tag. Task execution was billed by API token usage. Reading a long thread, calling tools repeatedly, and proactively tracking work can use more tokens than answering a single question.

| Where the request starts | Billing |
|---|---|
| Public or shared channel | Organization's account |
| Direct message or personal Assistant Panel | Typically the individual's quota or separate API billing rules |

Anthropic offered launch credits to eligible Team and Enterprise organizations. Estimate ongoing costs without those credits as well.

## Is it worth adopting?

If your team already hands off support tickets in Slack, replay a few resolved cases. Can a colleague see what Claude has done, take over after an error, and determine the cost per ticket? Those results can tell you more about expanding the rollout than a count of generated lines of code.

Sharing one Claude across a team differs from coordinating multiple agents. The following articles explore those design choices.

- Start with the [complete AI Agent guide](/en/blog/64-ai-agent-guide/) for the responsibilities of tools, state, and evaluation.
- Before enterprise rollout, compare [Enterprise Agentic AI governance](/en/blog/39-enterprise-agentic-ai-governance/) and [enterprise AI Agent security](/en/blog/43-enterprise-ai-agent-security/).
- Official material: [Claude Tag documentation](https://www.claude.com/docs/claude-tag/overview) and [product page](https://www.claude.com/product/tag). Features, pricing, and eligible plans can change, so verify them before implementation.
