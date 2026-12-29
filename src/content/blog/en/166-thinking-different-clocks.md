---
title: "The Art of Thinking 02 | How did one meeting turn into three different problems?"
displayTitle: "How did one meeting turn into three different problems?"
subtitle: "The Art of Thinking 02 · Analogical reasoning"
mobileLead: "Ask each person when their wait starts and what ends it. Three accurate clocks can measure three different waits."
description: "Follow a bowl of noodles from the kitchen to the table to find a hidden handoff in report delivery and the limits of the analogy."
pubDate: 2026-12-30
updatedDate: 2026-12-30
tldr:
  - "Give “slow” a start event, a finish event and a person waiting."
  - "An analogy should suggest a missing handoff and have a clear point where it breaks."
audience:
  - "Project leads working across engineering, product and support"
category: "Practice Notes"
tags: ["Workflow", "Software Engineering", "Time Management"]
kind: "article"
showToc: true
image: "/blog/166-thinking-different-clocks/title_image.webp"
imageAlt: "Huahua peers through a kitchen hatch at hot noodles and a service bell"
---

They both knew dinner had arrived. Why were the noodles still downstairs?

<div data-youtube-facade data-mode="video" data-video-id="T3yE9gF3k-c" data-title="EP02 · Huahua’s everyday stories in Mandarin" data-play-label="Play EP02 · Mandarin" data-poster="/blog/166-thinking-different-clocks/short-cover.webp" class="youtube-short"></div>

<details>
<summary>EP02 · Huahua’s everyday stories</summary>

“Weren’t you going down to get them?” Mom asked.

“Me? I thought you were going,” said Huahua.

</details>

## When exactly did dinner arrive?

Almost twenty minutes passed between the courier tapping “Delivered” and someone picking up the noodles. Next time Huahua got up and said, “I’ll go downstairs. You pause the show.”

I’d borrow that line for meetings. When someone says a report is ready, how far has it traveled? Once the file exists, who gets it to the customer? When did the customer start waiting?

At ten on Monday a product manager asks, “The customer says the report is still slow. Did we fix it last week?”

An engineer opens a chart. The query takes two seconds. The scheduler owner says the report is ready at seven every morning. Support pastes in yesterday’s email. At ten the customer was still asking where the file was.

Whose figures would you double-check first in this fictional meeting?

I’d put the verbs back into the conversation. Query the data. Generate the report. Receive the file. Three verbs, three clocks.

## Your noodles have been ready for ages

[Chapter 3 of The Art of Thinking](https://www.pearson.com/en-au/subject-catalog/p/art-of-thinking-the-a-guide-to-critical-thought/P200000002180/9780321953315) explores ways to broaden perspective. I like to borrow a setting everyone knows and nobody at the meeting owns. It gives people a moment off from defending their part of the system.

You order noodles. The cook says they took two minutes. The person at the pass rang the bell at seven sharp. At 7:20 you’re still at table three, waiting for dinner.

Few diners would suggest buying a more powerful stove. You’d probably look over your shoulder to see if the bowl sitting unattended at the pass was yours.

That’s what I like about analogical thinking. Move the conversation into a restaurant and someone will naturally ask, “Who heard the bell?”

## Who carries the bowl in a reporting system?

The engineer can check the database and the scheduler owner has a job log. What’s missing?

| Who waits | Start | Evidence the wait is over |
| --- | --- | --- |
| Query service | Query arrives | Last row returned |
| Scheduler owner | Job starts | Complete file written to its destination |
| Customer | Agreed delivery time | Can open the complete report for that day |

Suppose the file landed at seven and the notification service reported success at 7:01. Support asks the customer to forward the email. The link opens a page saying “Request access.”

Sharing permissions now deserve a look. Taking a second off the query won’t open the file. And if a successful email closes the ticket, support may need a fresh ticket just to record the rest of the wait.

## One bowl goes to one table

Deliberately stretch the comparison. Once the first customer opens the report, has everyone been served?

Three departments might share a file. Two still belong to the original groups. The third recently changed its name. The very same email works for some people and fails for others. Our restaurant now needs a dish that grows a different lock at every table. Time to retire the analogy.

> **Huahua's take**
>
> A useful analogy gives you another question to investigate. For a diagnosis, go back to the actual email, the account and that day’s file.

## Get three independent sentences

The next time someone says the system is slow, have everyone finish this privately. “I’m ___, I start waiting when ___, and I can walk away from the screen once ___.”

Arrange the answers in time order. Circle a spot where one person has declared victory and the next still can’t start. Trace one real file ID through that gap. Dinner might still be sitting at the pass.

[Previous 01 Delivery time](/en/blog/165-thinking-delivery-time/) · [Next 03 Productivity claims](/en/blog/167-thinking-productivity-claims/) · [All 12 exercises](/en/blog/176-thinking-one-page-proposal/#the-twelve-exercises)
