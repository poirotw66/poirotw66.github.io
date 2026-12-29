---
title: "The Art of Thinking 08 | Who gets credit for shipping two days earlier with AI?"
displayTitle: "Who gets credit for shipping two days earlier with AI?"
subtitle: "The Art of Thinking 08 · Counterfactual thinking"
mobileLead: "Scheduled reviews began in the same week. The two days describe the combined change, and the tool’s individual contribution remains open."
description: "Use a fictional drop from 15 days to 13 to design a counterfactual comparison for the next licensing decision."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "Changing tools and review schedules together leaves a missing schedule-only comparison."
  - "Keep reviews consistent, match tasks and track reviewer load and rework."
audience:
  - "Engineering and data teams reporting AI trial results"
category: "Practice Notes"
tags: ["Research Methods", "Software Engineering", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/172-thinking-pilot-causality/title_image.webp"
imageAlt: "Huahua studies two plants, a shaft of sunlight and a watering can"
---

One great night on a new pillow. Would you recommend it to your family?

<div data-youtube-facade data-mode="video" data-video-id="hGhgVt14yLw" data-title="EP08 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP08 · Mandarin" data-poster="/blog/172-thinking-pilot-causality/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP08 · Huahua’s everyday stories</summary>

“No wonder you ignored all those videos I sent last night,” said her sister.

That reminded Huahua that her bedside charging cable had broken.

</details>

## The phone moved too

Her phone had spent the night charging in the living room. For several more nights Huahua kept it there and went back to the old pillow. She slept well enough to give her sister a free experiment to try before ordering anything.

Teams pick up new habits during AI trials too. If you were looking for the broken charging cable in your own trial, whom would you ask?

Slide one says “15 days before the pilot, 13 days after.” Slide two already projects annual savings across the company.

Go back a slide. Who else did something unusual during those two weeks?

Imagine a colleague raising a hand. “We used to review code whenever we could. The day the trial started, we put someone on review duty at two every afternoon.”

That sentence deserves a slide of its own.

## What did 13.5 days mean, and what does 13 mean?

In the opening example, coding took three days and everything else took twelve. Halve coding time and hold everything else fixed and you get 13.5 days. That was a conditional prediction.

Now imagine the pilot ran and its tickets averaged 13 days. That’s an observation inside our fictional case. It’s tempting to give AI 1.5 days of credit and the schedule the remaining half day.

Nobody measured how much coding time the tool actually saved on these tasks. And an earlier submission might just make the 2 p.m. review. The effects can interact in ways that defy a neat split.

## The missing comparison that matters to purchasing

[Chapters 10 and 11 of The Art of Thinking (Taiwan edition)](https://www.sanmin.com.tw/product/index/001402452) connect critical judgment with improving solutions. My counterfactual question is simple. When would the same work have shipped with the review schedule in place and no AI?

| Reviews | No AI | AI available |
| --- | --- | --- |
| As time permits | Earlier record of 15 days | Unobserved |
| Daily slot | Unobserved | Pilot average of 13 days |

If the team intends to keep the schedule, the purchase decision lives in the bottom row. A schedule alone that gets us to 13 days would leave no apparent delivery gain for the tool. A schedule alone that takes 14.5 days makes the same pilot worth pursuing. Both are hypothetical. Leave the cell blank.

## Narrow the next comparison

Start with one family of report changes. At intake, pair similar tasks by legacy formats, fields affected and assigned engineer. Within each pair randomly allow AI for one task and keep the usual process for the other. Use the same review rota and acceptance files.

Keep measuring request to delivery. Also log coding, queue time, hands-on review and rework. If someone gets access and skips the tool, retain the original assignment and note why. Excluding nonusers afterward could remove exactly the tasks the tool struggles with.

> **Huahua's engineering note**
>
> With a shared reviewer, ten extra submissions from one group can delay the other. Record daily queue depth to see how the groups affect each other.

## Rewrite the slide

“After introducing AI and scheduled reviews together, average delivery for this batch fell from 15 days to 13. We’ll keep the schedule and measure what additional benefit tool access brings.”

I’d put the annual savings slide away for now. Pick a recent win, write down one other change from the same week and draw the four cells. Which two cells is your next budget decision really comparing?

[Previous 07 Approval trade-offs](/en/blog/171-thinking-approval-tradeoffs/) · [Next 09 Forecasts](/en/blog/173-thinking-deadline-forecasts/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
