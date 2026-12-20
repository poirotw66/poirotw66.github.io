---
title: "Teams Agent · IT support in conversation"
description: "An IT support proof of concept for Microsoft Teams that separates FAQ lookup, hybrid retrieval, clarification and confirmation before opening a simulated ticket."
pubDate: 2026-12-12
updatedDate: 2026-12-12
tldr:
  - "Channel and one-to-one messages share an IT support workflow."
  - "The proof of concept requires confirmation before creating a mock ticket."
audience:
  - "Engineers designing IT support or knowledge workflows"
tier: main
subtitle: "Python · Microsoft Teams · LangGraph"
impact: "Answer, ask a follow-up or request confirmation to open a ticket."
image: "/projects/teams-agent/title_image.webp"
---

## What is missing from “I can’t connect”?

“I changed computers and can’t connect. Could you install my software too?” This fictional message contains two requests. The first needs a service name. The second needs a package name. Searching for both at once makes it hard to tell which document answers which question.

My earlier [Agentic RAG project](/en/projects/agentic-rag/) focused on retrieval. Moving that problem into Teams added a decision about when to pause and ask the person for more information.

## Three decisions in one conversation

1. **Separate requests.** Check whether the message concerns IT support, then split a compound request into up to three issues in this proof of concept.
2. **Find support for an answer.** Try FAQ matches first, then hybrid retrieval over documents. Include sources so the person can check the answer. Ask a follow-up when an essential detail is missing.
3. **Wait for consent.** An unresolved issue can lead to a ticket proposal. The user still has to confirm creation. The prototype uses mock tickets to exercise this transition.

## Does the next turn update the right issue?

In a second turn, try “It’s the company portal.” I would check whether the reply updates the connection issue and leaves the software request open. If the next reply says “Never mind for now,” verify that no ticket was created. You can repeat this test to check the conversation flow, but it won’t tell you how often the assistant resolves real requests.

## Track each request separately

I track connectivity and software in separate columns, A and B. Each row shows what should happen to both requests after a reply.

| Reply | A, connectivity | B, software | Can a ticket be opened? |
| --- | --- | --- | --- |
| The company portal | Search with the site name | Preserve question | None |
| Leave software for now | Continue A | Pause | None |
| Still offline, open a ticket | Show a summary for A | Remain paused | Await confirmation |
| Confirm the portal ticket | Check summary A | Remain paused | One mock ticket for A only |

Replace the final reply with “Does the software also need manager approval?” The word “approval” occurs in a policy question. If a ticket appears, check whether confirmation was bound to a specific proposal before tuning the classifier. Record invocation counts alongside proposal IDs. Chat text alone cannot reveal duplicate execution.

## Who updates the knowledge?

The assistant searches published documents. [Teams Backoffice](/en/projects/teams-backoffice/) covers publishing and checking revisions. This public summary describes the design of a private proof of concept. The cover illustrates the workflow.
