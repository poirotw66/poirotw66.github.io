---
title: "The Art of Thinking 05 | Rewrite “Which AI tool should we buy?” three ways"
displayTitle: "Rewrite “Which AI tool should we buy?” three ways"
subtitle: "The Art of Thinking 05 · First principles"
mobileLead: "Remove the product name and ask separately about delivery, quality and cost. Each question changes what evidence belongs in the trial."
description: "Revisit a 15-day feature and use first principles to separate objectives, constraints and means in a purchasing brief."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "Write down what cannot be sacrificed before comparing shortcuts."
  - "Finding time savings and agreeing who can accept a risk require different conversations."
audience:
  - "Technical leads drafting purchase requests and trials"
category: "Practice Notes"
tags: ["Workflow", "Software Engineering", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/169-thinking-reframe-ai-purchase/title_image.webp"
imageAlt: "Huahua sits with an eraser beside a fork drawn on a chalkboard"
---

The shelves are full. What would you measure before buying another bookcase?

<div data-youtube-facade data-mode="video" data-video-id="jbNn1dc7PRI" data-title="EP05 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP05 · Mandarin" data-poster="/blog/169-thinking-reframe-ai-purchase/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP05 · Huahua’s everyday stories</summary>

“I’ve already measured the wall,” said Huahua.

“Are all these books yours?” Mom asked.

</details>

## Take out those eight books first

Eight belonged to the library. A bagful had been promised to a friend. The cookbook was handier in the kitchen. Once the books went where they belonged, Huahua had a whole shelf free. The wall was exactly as wide as before.

I’ve seen purchasing spreadsheets as precise as that wall measurement. If we started by asking which job made us want a tool, what would go in the first column?

Cover the names of three AI products. What’s left on your scorecard?

Imagine columns for supported models, editor integrations and monthly price per seat. We weight the scores to two decimal places and declare a winner. A customer has one question. “How many days earlier will I get the next report change?”

There’s no column for that.

## Lay out what we know

Back to the fictional 15-day feature from the start of this series. Requirements took four days, coding three, review three, testing four and deployment one. The stages ran in sequence.

“Review took three days” sounds awfully close to “The reviewer worked for three days.” If the change spent two and a half days in a queue, a tool that drafts comments twice as fast can touch at most the remaining half day.

My version of first principles here is simple. Separate what the records show from what we want and what we propose doing. We have five durations. We want delivery in ten days. AI is one proposal on the table.

## Give the same budget three different jobs

[Chapter 7 of The Art of Thinking](https://www.pearson.com/en-au/subject-catalog/p/art-of-thinking-the-a-guide-to-critical-thought/P200000002180/9780321953315) discusses framing problems and issues. Rewrite the purchasing question three times, giving a different objective priority each time.

**Delivery.** “Keeping existing acceptance tests, how can we deliver this kind of report in 10 days instead of 15?” I’d ask when a usable sample file arrived last time. If it came on day four, try having the customer attach a de-identified sample to the original request.

**Quality.** “With the same 15 days, how can we catch more column mix-ups before release?” Find a legacy file with a different column order. Have each candidate implement the change. Hold back another file with matching names in different positions and see whether an amount lands in the quantity field.

**Cost.** “What does each accepted report cost under the same checks?” Now subscriptions enter the calculation alongside setup, review and repair time. Two days in a queue feel long to the customer but may consume very little staff time.

## Someone has to choose the priority

Product may be willing to pay extra to ship by month-end. Operations may insist every legacy format pass before release. Another demo won't settle that disagreement.

I’d put both requests in one sentence and ask the owners to underline what cannot move. Suppose compatibility becomes mandatory, delivery time becomes the objective and licensing gets a spending cap. Now we can eliminate unsuitable options.

> **Huahua's take**
>
> Give “buy nothing and request the sample file earlier” a row on the scorecard. Let it compete under the same rules.

## Leave the meeting with one sentence

“Within budget and with every legacy format passing, which approach gets this kind of report to the customer within ten days?”

Cover the product name on your next purchase request. Finish that sentence before choosing whom to invite. The first person you need might be the colleague with the sample file.

[Previous 04 Meeting design](/en/blog/168-thinking-meeting-inversion/) · [Next 06 Support loops](/en/blog/170-thinking-support-loops/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
