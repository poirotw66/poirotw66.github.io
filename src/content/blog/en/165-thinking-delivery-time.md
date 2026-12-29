---
title: "The Art of Thinking 01 | Why does delivery still drag when coding gets faster?"
displayTitle: "Why does delivery still drag when coding gets faster?"
subtitle: "The Art of Thinking 01 · Metacognition"
mobileLead: "Halving three coding days in a 15-day sequence leaves 13.5 days. Catching a release cutoff can change that arithmetic."
description: "AI halved coding time. Can a 15-day project ship in 10? Practice metacognition by testing that assumption before buying a tool."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "Record your first answer and the fact most likely to change it."
  - "Set coding time to zero to find the limit of a coding-only intervention."
audience:
  - "Engineers and product leads evaluating AI coding tools"
category: "Practice Notes"
tags: ["Workflow", "Software Engineering", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/165-thinking-delivery-time/title_image.webp"
imageAlt: "Huahua watches a tiny delivery van waiting at a railway crossing"
---

Why am I still in the kitchen half an hour after buying a dishwasher?

<div data-youtube-facade data-mode="video" data-video-id="dPvikqVPNjs" data-title="EP01 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP01 · Mandarin" data-poster="/blog/165-thinking-delivery-time/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP01 · Huahua’s everyday stories</summary>

Mom asked what Huahua was doing. “Clearing the table, packing up leftovers, taking out the scraps, wiping the stove… Wait. How long did I actually spend washing dishes?”

</details>

## What does a dishwasher have to do with AI?

The next night Mom started the timer when Huahua picked up the first dish. Eight minutes. Huahua had been counting from the moment she started clearing the table.

I do this at work. A request comes in Monday and ships Friday. I tell people the feature took a week to write. If someone held a stopwatch for me, when would I ask them to start it?

“Suppose AI cuts the time we spend writing code in half. Starting next month, can we promise customers a feature in 10 days instead of 15?”

Imagine being called on first. Give yourself ten seconds. Would you make that commitment? You get one question before answering. Would you ask about language support, adoption on the team, or something else?

I’d spend my question on **how many of those 15 days we actually spend writing code**.

## Give the tool every advantage

Take a fictional feature that moves through requirements, coding, review, testing and deployment in sequence. Nothing overlaps. Writing code takes three days. Everything else takes twelve.

Grant the demo its most appealing claim. Allow no time for setup, learning or fixing generated code. Coding now takes 1.5 days. Delivery takes 12 + 1.5 = 13.5 days. We saved a day and a half and still owe the customer another 3.5 days.

I like to push the calculation further. Imagine a button that writes the entire implementation instantly. The change can go to review right now. What happens to the other twelve days?

That extravagant assumption resolves one question before we sit through three vendor demos and a two-week trial. No vendor can meet the target by changing that step alone.

## What did you quietly equate?

Vincent Ryan Ruggiero opens [The Art of Thinking](https://www.pearson.com/en-au/subject-catalog/p/art-of-thinking-the-a-guide-to-critical-thought/P200000002180/9780321953315) with habits of thought and the foundations of judgment. This series follows the book from habits of thought to communicating a decision. Each installment adds an original workplace exercise. Let’s start with a small act of metacognition. **Keep the answer you gave before you had the figures.**

If you wrote “Yes, half of fifteen is 7.5,” keep that line. You applied a saving to the entire timeline. If you wrote “Impossible, we’ll have to rewrite everything the AI produces,” keep that too. You estimated rework without seeing a single review from this team.

Those answers send us looking for different records. One calls for a timeline. The other calls for changes with their revision histories intact. A scorecard of who guessed correctly loses that distinction.

## Can half a day buy a week?

Change one condition. The team closes the release list at noon on Wednesdays and deploys on Thursdays. A feature that ordinarily clears testing on Wednesday afternoon waits another week. This time it clears at 11 a.m. and ships tomorrow.

One component of our supposedly fixed twelve days now depends on when coding finishes. Glance at the release dates afterward and you might credit the tool with a whole week of productivity.

> **Huahua's engineering note**
>
> If the ticket only records when the change shipped, add the time it was ready to ship. The difference reveals the wait.

## Before the next purchase request

Take a recently delivered feature and finish this sentence. “I’d buy ___ because I believe ___ takes the most time. I can check that by looking at ___.”

I’d borrow a ticket and work backward from the moment the customer received the feature. We might still buy the tool to save engineers a day and a half of repetitive work. That benefit deserves a hearing of its own. I’d still owe the customer an explanation for those five days.

[Next 02 Three clocks](/en/blog/166-thinking-different-clocks/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
