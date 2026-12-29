---
title: "The Art of Thinking 07 | What happens the day after you remove an approval?"
displayTitle: "What happens the day after you remove an approval?"
subtitle: "The Art of Thinking 07 · Second-order thinking"
mobileLead: "Check what the review actually caught. Drop an idle queue, but find a new place for a check that catches otherwise invisible failures."
description: "Follow a small export change through three review policies to examine second-order effects on the next person in line."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "Follow each proposal one handoff further and name the new work it creates."
  - "Replay old tickets against a proposed rule to find changes that would slip through."
audience:
  - "Teams reducing approval delays while maintaining export compatibility"
category: "Practice Notes"
tags: ["Workflow", "Software Engineering", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/171-thinking-approval-tradeoffs/title_image.webp"
imageAlt: "Huahua catches a line of dominoes falling toward a tiny vase"
---

Huahua hit snooze just once. Why did she still feel shortchanged?

<div data-youtube-facade data-mode="video" data-video-id="RdlFI4ZfXIg" data-title="EP07 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP07 · Mandarin" data-poster="/blog/171-thinking-approval-tradeoffs/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP07 · Huahua’s everyday stories</summary>

“I gained ten minutes in bed and spent twenty standing at the bus stop.”

</details>

## Check the next bus

With a bus every two minutes, Huahua might have been happy with the trade. This time the next one came at eight and she stood the whole ride. The value of ten extra minutes in bed depended on the next line of the timetable.

Workflow diagrams have a next line too. Cross out the day spent waiting for approval and keep your finger on the page. Follow the arrow. What lands on the next person’s desk?

A two-word edit takes ten minutes and waits a day for a manager’s approval. You propose waiving approval for small changes next month.

Now reveal the edit. “Order amount” becomes “Order total.”

It might make the screen easier to understand. Put it in the first row of the CSV file sent to a distributor every morning and their importer may fail to find “Order amount” tomorrow.

I have one more question. **Who will be the first to discover the change?**

## What did a day in the queue buy?

[Chapter 9 of The Art of Thinking (Taiwan edition)](https://www.sanmin.com.tw/product/index/001402452) deals with generating solutions. My rule for practicing second-order thinking is to come up with three options and give each one a tomorrow morning.

Start with last month’s approval comments in this fictional team. A manager who only checked ticket numbers did little for compatibility. If that person once caught a change because they remembered a legacy customer, preserve that knowledge. Right now it lives in one person’s head.

## Give all three proposals a tomorrow

**Remove the gate.** Ship this afternoon. If the export inherits the label, the distributor discovers it first. They contact support, send a sample and wait for a replacement. Some of the day you saved turns into someone else’s wait.

**Route by impact.** A peer can clear display copy. Changes to external headers go to someone familiar with the integration. This creates a classification job. If the screen and export share a translation dictionary, the ticket title alone will lead you astray.

**Run the checks in parallel.** As implementation starts, send the proposed first row to the distributor’s contact. When the code is ready, compare the actual output against the agreed row. The two queues can overlap, but a late change to the columns may require fresh confirmation.

## What behavior will the new rule reward in a month?

Suppose management starts celebrating the team with the most exempt tickets. Would anyone split a single change into five tiny ones?

There’s no need to guess motives. Combine the changes scheduled to ship together and produce a real file. If the screen says “Order total” and the file still says “Order amount,” we have a concrete agreement to preserve. Save that example as an acceptance test for the next person.

> **Huahua's engineering note**
>
> Run the old importer against the file. Matching a list of header names can miss a reader that takes amounts by column position.

## Start by removing yesterday’s approvals

Pull ten completed tickets. Hide the final review comments, apply the new rule and then reveal the record. Find one change a reviewer stopped that your rule would have let through.

If you can point to an earlier, cheaper check that would catch it, try removing the wait. If the only remaining answer is “the distributor will tell us tomorrow,” ask whose time you’ve saved.

[Previous 06 Support loops](/en/blog/170-thinking-support-loops/) · [Next 08 Causality in trials](/en/blog/172-thinking-pilot-causality/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
