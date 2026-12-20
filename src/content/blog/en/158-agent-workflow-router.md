---
title: "Who formats a LINE reply across 19 workflows?"
mobileLead: "The main workflow picks a task, a subflow produces the result and a shared adapter prepares the LINE reply. A new task can reuse the same splitting logic."
description: "One adapter formats replies for 19 subflows. See how a LINE chatbot separates routing, task execution and delivery in n8n."
pubDate: 2026-12-12
updatedDate: 2026-12-12
revisionSummary: "Traces three requests about one notice, with a sample handoff, message splitting tests and a troubleshooting table."
decisionNumber: 2
tldr:
  - "Routing chooses a destination. The subflow performs the task."
  - "A bug in the shared formatter can affect replies from all 19 subflows."
audience:
  - "Developers maintaining multiple LINE tasks in n8n"
category: "AI Engineering"
tags: ["AI Agent","Architecture Patterns","Enterprise AI"]
cluster: "ai-agent"
clusterRole: "case"
clusterOrder: 61
kind: "article"
showToc: true
image: "/projects/agentic-ai-platform/title_image.webp"
imageAlt: "LINE workflow project illustration"
---

## Should the summarizer have to handle LINE’s message limits?

Imagine someone posts a notice in a LINE group. “The North Service Center will suspend counter service on Saturday from 9 a.m. to noon. Online applications remain open.” Minutes later the version circulating in the chat reads “Everything is closed on Saturday.”

One person asks for a summary. Another wants to check the rumor. A third just wants to know where to submit an application on Saturday. All three paste the same text. A beautifully written summary still leaves the third person asking for a link.

In my [LINE and n8n platform](/en/projects/agentic-ai-platform/), one main workflow dispatches work to 19 subflows. Two decisions can easily get tangled here. Who can answer the question? Who makes sure the answer reaches the chat? The first depends on the task. The second involves delivery constraints every task shares.

## Hold the notice constant and change the last sentence

I would paste the same fictional notice into three test messages and change only the request at the end. This reveals whether the router saw anything beyond the word “notice.”

| Final sentence | Expected task | What a useful reply must preserve |
| --- | --- | --- |
| Give me a one-sentence summary. | Summarize | North Center, Saturday morning, counters closed, online service available |
| The group says everything is closed on Saturday. Is that true? | Verify a claim | The claim, the evidence and the limits of what can be confirmed |
| According to our handbook, where do I apply online? | Search documents | The handbook link and conditions, or a clear statement of what is missing |

The verification row is tricky. Reading the pasted text alone supports “The message you shared says online service remains open.” Confirming who issued the notice or whether the schedule has since changed requires a source to check against. A polished paraphrase can leave someone believing that check has already happened.

For a vague “Can you look at this?” I would ask “Do you want the highlights, or are you checking whether you can apply online on Saturday?” That is a proposed clarification. Try the [three routes in the demo](/en/slides/line/#2) and decide which ambiguity is worth an extra turn.

## Follow a document request through n8n

The project documents one route in detail. LINE delivers a message to the main workflow through a webhook. Gemini analyzes intent. A technical document request maps to a `TECH` or `RAG` category, and the `1399 RAG` subflow queries the knowledge base. The Result Adapter prepares the returned content for the LINE Reply API.

RAG stands for retrieval-augmented generation. Its job here is to ground the answer in the handbook. Suppose the router forwards only the rumor that everything is closed and drops “Where do I apply?” The correct link might be in the knowledge base and the workflow may never retrieve the relevant document.

At the [handoff between workflows](/en/projects/agentic-ai-platform/#case-explorer), hide the final answer and read only what the subflow received. Could someone taking over the task reconstruct the user’s request? That is a useful test of the tool boundaries described in the [AI agent guide](/en/blog/64-ai-agent-guide/).

## What must survive when a verification result gets shorter?

Suppose the verification task has only the forwarded message and cannot find the original notice. Here is an illustrative handoff I would use for testing. The field names are examples rather than an export from n8n.

```json
{
  "task": "verify",
  "claim": "Everything is closed on Saturday.",
  "finding": "The forwarded text only suspends counter service at the North Center in the morning. Online service remains open.",
  "evidence": "forwarded_text_only",
  "limitation": "The original notice is unavailable. The current schedule is unconfirmed."
}
```

An adapter that takes only `finding` could confidently announce “Online service remains open.” The verification step knew the evidence was limited. The formatter lost that information. Reviewing every routing decision would still miss the defect.

I would make the first message read “According to the text you shared, only the North Center counters close on Saturday morning. Online service continues. I couldn’t find the original notice to check for updates.” A phone notification that shows only the beginning still identifies the source.

> **Huahua's engineering note**
>
> Forward the first message alone to another reader. If they think the bot found the official notice, revise that message even if the remaining four explain everything.

## Where does the sixth paragraph go?

[LINE’s messaging documentation](https://developers.line.biz/en/docs/messaging-api/sending-messages/) allows up to five message objects per request. The project also targets a Traditional Chinese summary of at most 500 characters. Even a summary under 500 characters could end up split into six message objects, so test the two limits independently.

Freeze the subflow output and replay it through the adapter. Suppose the formatted response has six parts covering the finding, location, time, online service, source and verification limits. Taking the first five drops the very qualification that determines how much readers should trust the answer.

I would combine the finding and its limits in the first message, then put location and time together. If space is still tight, cut repetitive background and keep the source readers can check. The [splitting demo](/en/slides/line/#3) merges overflow into the fifth message. Put the caveat in the final paragraph and it survives delivery, but the reader has to scroll to the end to learn that the claim remains unverified.

## Where to look when the chat has no answer

Try switching the fallback reply on and off in the [empty-result demo](/en/slides/line/#4). “No matches” and “No result received” can look identical on a blank screen. In the first case a search completed and new keywords might help. In the second the search may never have finished. Asking the user to rephrase could waste their time.

| Symptom | First place to inspect | What to replay |
| --- | --- | --- |
| A verification request gets a summary | Task selection | Keep the notice and swap the final sentence |
| The right search task misses a known link | Query received by the subflow | Send a question with a known answer directly to the subflow |
| A qualification disappears from the chat | Result Adapter | Place the same caveat at the start and in paragraph six |
| An empty string becomes “No matches” | Subflow return status | Supply a completed search with no hits, an empty string and a timeout |
| The outgoing message looks complete but never arrives | Delivery request and response | Compare the submitted objects with the recorded response |

For a twentieth subflow, I would ask its owner for a normal result, a completed search with no matches and an execution failure. Connect the new task when the next step is clear to a reader in all three cases. Measuring how accurately the router chooses among the 19 existing subflows still takes a separate set of messages labeled with their expected destinations.
