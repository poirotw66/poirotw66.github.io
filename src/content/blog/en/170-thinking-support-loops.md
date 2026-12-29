---
title: "The Art of Thinking 06 | Why do customers keep chasing faster support?"
displayTitle: "Why do customers keep chasing faster support?"
subtitle: "The Art of Thinking 06 · Systems thinking"
mobileLead: "Join the messages about one order. A first reply can stop the service clock while the customer goes back to the end of the queue."
description: "Trace an address change through support and fulfillment to find a feedback loop and three events missing from a response-time report."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "One unresolved request can produce two tickets with excellent response times."
  - "Group related contacts by order and intent while retaining the original wait."
audience:
  - "Teams designing support workflows, reporting and automated replies"
category: "Practice Notes"
tags: ["Workflow", "Software Engineering", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/170-thinking-support-loops/title_image.webp"
imageAlt: "Huahua follows a red thread between an envelope and an inbox"
---

How did Huahua buy a third bunch of bok choy when she checked the fridge every time?

<div data-youtube-facade data-mode="video" data-video-id="uAJH9QFAaBk" data-title="EP06 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP06 · Mandarin" data-poster="/blog/170-thinking-support-loops/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP06 · Huahua’s everyday stories</summary>

“Do you really like bok choy that much?” Mom asked.

“How did we end up with three bunches? I bought every one of them!”

</details>

## What can you see when the door opens?

Every fresh purchase pushed the older greens farther back. Out of sight, they went back on the shopping list. Huahua put what needed eating first in a clear box right up front.

For a customer waiting on an address correction, the order screen is the front row of the fridge. If the old address is still there, what will they do next, even if support replies in seconds?

At 9 a.m. a customer realizes yesterday’s gift order has the wrong address. They email support. At 9:02 a reassuring reply arrives. “We’ve received your request.”

At ten the old address is still there. They reply asking for news. At 10:01 another message arrives. “We’ve received your request.”

Our fictional support center has had a fine morning. Two tickets, an average first response of ninety seconds. Pickup is half an hour away and the customer is hunting for a phone number.

## Follow the parcel

[Chapter 8 of The Art of Thinking (Taiwan edition)](https://www.sanmin.com.tw/product/index/001402452) takes up investigation. For a systems thinking exercise I’d close the monthly dashboard and follow this particular gift. What does the same event look like to each person handling it?

Support sees a change request. The warehouse sees a shipping label waiting to print. The customer sees a parcel a stranger might receive. Which action actually reroutes it?

Ask fulfillment first. Suppose updating the order works until the label prints. After that, someone has to intercept the parcel, void the old label and print another. The 10:30 pickup may be too late. The first print is the deadline that changes the work.

## Where did the second ticket come from?

Imagine a rule that closes tickets upon acknowledgment. A reply gets a new ID at the back of the queue. The first request already went to fulfillment. The second agent can’t see its progress and asks again.

A busy warehouse takes longer to change addresses. Longer waits prompt more inquiries. Each one sends another agent to the warehouse, interrupting the person who can actually fix the label. **Waiting has started to generate more waiting.**

That loop is a hypothesis. If fulfillment already combines duplicate requests, extra messages might never interrupt it. Pull the assignment history for this order and count how many times the warehouse actually received work.

## Three events to recover

| Event | Where to look | What it tells us |
| --- | --- | --- |
| First address request | Original message | When the wait began |
| First label printed | Print log | When interception became necessary |
| Address change took effect | Warehouse scan or amendment log | Where the package is headed |

If there’s no record of the change taking effect, keep the request pending. Filtering for completed work makes the most anxious customers disappear.

> **Huahua's engineering note**
>
> One order can involve an address change and a question about an invoice. Retrieve contacts by order ID, then check intent. Merging two requests can close one by mistake.

## Change where the second email goes

For a repeat inquiry about the same change, try routing the message back to the original owner with the warehouse status and deadline attached. Escalate imminent print jobs to someone who can actually stop the parcel.

After a week, count requests resolved before printing, those requiring reprints and those still unconfirmed. Then revisit that first acknowledgment. Does the agent now know enough to tell the customer what will happen next?

[Previous 05 Reframing a purchase](/en/blog/169-thinking-reframe-ai-purchase/) · [Next 07 Approval trade-offs](/en/blog/171-thinking-approval-tradeoffs/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
