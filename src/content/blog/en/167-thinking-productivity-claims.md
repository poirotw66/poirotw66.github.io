---
title: "The Art of Thinking 03 | What should you ask about a 50% productivity gain?"
displayTitle: "What should you ask about a 50% productivity gain?"
subtitle: "The Art of Thinking 03 · Critical thinking"
mobileLead: "Identify the unit, the baseline and the people and tasks included. A gain in hourly output translates differently into a time budget."
description: "Rebuild an AI demo claim from six tickets and see why two valid percentages imply different staffing estimates."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "Six hours down to four saves about a third of the time while raising hourly output by half."
  - "Keep incomplete tasks and acceptance criteria visible when comparing runs."
audience:
  - "People turning product demos into budget proposals"
category: "Practice Notes"
tags: ["Research Methods", "Software Engineering", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/167-thinking-productivity-claims/title_image.webp"
imageAlt: "Huahua measures two stacks of cards of different heights"
---

The second tea was half price. Did Huahua save NT\$40?

<div data-youtube-facade data-mode="video" data-video-id="mFsghgqLNm4" data-title="EP03 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP03 · Mandarin" data-poster="/blog/167-thinking-productivity-claims/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP03 · Huahua’s everyday stories</summary>

“One costs NT\$80 and I got two for NT\$120!”

“You saved NT\$40 compared with what?” Mom asked.

</details>

## One receipt, two answers

If a friend had joined her, two teas would usually have cost NT\$160. But Mom was out and Huahua had walked in planning to spend NT\$80. Now she had two cups to finish on her own.

Whenever a percentage fills a slide, I picture that extra tea. How much would I have spent without the offer? Without the tool, how much work would we have done in how much time?

A slide reads “AI improved productivity by 50%.” You’re about to paste it into next week’s budget request. Someone in finance has already changed six hours to three in the spreadsheet.

Hold off on saving. The slide could be entirely accurate and the three-hour estimate could still be wrong.

[Chapter 4 of The Art of Thinking](https://www.pearson.com/en-au/subject-catalog/p/art-of-thinking-the-a-guide-to-critical-thought/P200000002180/9780321953315) puts reading, listening and viewing together. Here’s my exercise for a fictional demo where the headline, the speaker and the bars on the chart all seem to agree. Reconstruct the percentage yourself.

## Which column changed?

Assume one person does all the work in both runs. Six tickets pass acceptance in six hours the first time and four hours the second time.

| Measure | Before | With the tool | Change |
| --- | --- | --- | --- |
| Total time for six tickets | 6 hours | 4 hours | Down about 33% |
| Average time per ticket | 60 minutes | 40 minutes | Down about 33% |
| Tickets per hour | 1 | 1.5 | Up 50% |

There’s the speaker’s 50% in the third row. Finance needed the first row. Taking a reciprocal makes a full hour of difference to the budget.

If hourly output increases by a factor of 1.5, the same work takes 1 ÷ 1.5 of the original time, about two thirds. When a speaker says “twice as fast,” I want a unit beside the number.

## Which run set the baseline?

Now the presenter adds that a new hire spent six hours on their first encounter with the system. The next day they repeated the same tasks with the tool. By then they knew how to run the tests and where to look.

The tool may have helped. Familiarity also fits the table. I’d ask for another set of comparably difficult tasks and vary the order. Let some participants use the tool first and others second. Look for a pattern where the second attempt always wins.

## Who did what, and what disappeared?

Were the participants maintainers or newcomers? Were all six changes copy edits, or did one involve a data migration? If eight tasks were assigned and the slide counts only the six completed both times, where did the other two get stuck?

Suppose those two are the ones that keep wrecking the team’s weekly plan. The demo can still be useful for sizing simple edits while leaving the manager’s main scheduling question open.

> **Huahua's engineering note**
>
> Ask to keep one unfinished task and its intermediate versions. That’s where you can estimate the effort someone else will inherit.

## Write a sentence you could put in a budget

I’d write, “A new hire used AI on a second pass through the same six tasks. Total time fell from six hours to four. This comparison cannot separate practice from the tool’s contribution.”

Finance now has four hours to enter in the example and a reason to hold off multiplying it by headcount.

Find a product screenshot you saved recently. Cover the percentage and try to recover it using the axes and caption alone. The missing number is a good question for the next demo.

[Previous 02 Three clocks](/en/blog/166-thinking-different-clocks/) · [Next 04 Meeting design](/en/blog/168-thinking-meeting-inversion/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
