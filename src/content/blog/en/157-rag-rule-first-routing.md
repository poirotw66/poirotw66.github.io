---
title: "Which FAQs can skip a model call?"
mobileLead: "Route high-confidence FAQs through rules and leave ambiguous requests to the model. Mean workflow latency fell from 3.630 to 2.606 seconds in a later evaluation."
description: "Rules cut mean latency by 1.024 seconds. Here’s when an FAQ can skip query analysis and how to test for false matches."
pubDate: 2026-12-12
updatedDate: 2026-12-12
revisionSummary: "Adds password-reset counterexamples, a comparison of two routing rules and a paired latency and quality test."
decisionNumber: 1
tldr:
  - "A fast path needs a clear condition for when a rule applies."
  - "The mean fell by 1.024 seconds. The quality score comes from a different evaluation."
audience:
  - "Engineers designing FAQ routing and regression tests for enterprise search"
category: "AI Engineering"
tags: ["RAG","Enterprise AI","Evaluation"]
cluster: "enterprise-rag"
clusterRole: "case"
clusterOrder: 60
kind: "article"
showToc: true
image: "/projects/agentic-rag/title_image.webp"
imageAlt: "Agentic RAG project illustration"
---

## One verb can change the route

“How do I reset my password?” and “I reset my password. Why can’t I sign in?” can both retrieve the same manual. Send the first paragraph to the first person and they can get started. Send it to the second and their next message will probably be “I already did that.”

A retrieval test could give both queries full marks if the same manual is the expected source. The first person needs instructions. The second needs the next diagnostic step. **Two correct document matches can still produce one bad answer.**

In my early [Agentic RAG project](/en/projects/agentic-rag/), asking a large language model to analyze every query made even routine frequently asked questions (FAQs) wait for that first call. A later version put rules first and left uncertain cases to the model. What evidence should a rule have to earn that shortcut?

## Write down the request that should make a rule abstain

I would start with one sentence describing eligibility. The user wants instructions for resetting their own company account password and has yet to describe a failed attempt. Remove one condition at a time and see whether the same answer still works.

These examples assume a common company password guide. They are illustrative acceptance tests, separate from the project benchmark.

| Request | Expected route | Deciding detail |
| --- | --- | --- |
| How do I reset my company password? | Look up the instructions | The account and action are clear |
| How do I reset a colleague’s company password? | Check the process for acting on someone’s behalf | The requester and account holder differ |
| I still can’t sign in after resetting my company password | Troubleshoot sign-in | The reset already happened |
| I need a reset. Do email and the portal share a password? | Clarify the account relationship | The user is asking about two services |
| Still locked out | Read the prior turn or ask for context | The message alone omits what they tried |

The third row invites an ever-growing exclusion list. Block “still” today and tomorrow someone will type “changed it, same problem.” I would require positive evidence that the user wants instructions. When a required detail is missing, the general workflow takes over.

Try predicting the branch on [slide 3 of the routing demo](/en/slides/rag/#3). If two reviewers disagree on the expected branch, resolve the missing condition before adding that example to the test set.

## Which of two rules would you keep?

Consider a separate, hypothetical set of 100 queries. Reviewers identify 30 that can go straight to the manual. A broad rule recognizes the action alone. A narrower rule takes those matches and checks who owns the account and whether the user wants instructions. The numbers below illustrate the trade-off. The next section uses project measurements.

| Illustrative count | Broad rule | Narrow rule |
| --- | ---: | ---: |
| Sent down the fast path | 40 | 24 |
| Correctly sent there | 28 | 23 |
| Sent there in error | 12 | 1 |
| Eligible but handled by the general workflow | 2 | 7 |

Treat eligibility for the fast path as the positive class. Using the [definitions of precision and recall](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall), the broad rule has a precision of 28 out of 40, or 70%. The narrower rule gets 23 out of 24, about 95.8%. Recall falls from 28 of the 30 eligible questions to 23.

Here is how I would explain the cost to the support team. The narrower rule spends 16 more analysis calls. Eleven of those pull inappropriate requests back into the general workflow. Five go to questions that could have been answered directly. I would pay for those five if a false match sends someone back through a failed procedure. A meeting room location lookup deserves a separate decision.

> **Huahua's engineering note**
>
> Count missed shortcuts separately from wrong answers. One may cost an extra model call. The other may cost someone another trip to the service desk.

## What did that second measure?

The [project evaluation timeline](/en/projects/agentic-rag/#case-timeline) covers 100 fixed queries run directly through the workflow in development. A rule hit skips the initial model analysis. Strategy selection, query planning, rewriting and answer evaluation remain available. The [enterprise retrieval-augmented generation (RAG) guide](/en/blog/65-enterprise-rag-guide/) describes the work that follows routing.

| Workflow | Mean latency | 95th percentile (P95) |
| --- | ---: | ---: |
| v23 baseline | 3.630 s | 6.280 s |
| Rules first | 2.606 s | 5.636 s |

The mean fell by 1.024 seconds, about 28.2%. P95 fell by 0.644 seconds, about 10.3%. To improve the experience of the people waiting longest, I would first list the slowest query IDs in each run. Different requests can occupy the 95th percentile in each version. The difference between those percentiles tells us little about how much time any one person saved.

The 1.024 seconds also cannot tell us the duration of a model call. The mean mixes hits and misses and includes time spent downstream. To attribute the savings, collect branch counts and individual step timings. Measure end-to-end production latency separately, from sending the request to receiving the reply.

## Keep the quality score with its version

Another number looks tempting beside the latency results. The earlier v22 evaluation recorded 96 fully correct answers and four partially correct ones. Half a point for each partial brings the weighted score to 98.0%. Require every step to be present and the same answers score 96%.

To test for regressions, I would run both versions against the same document snapshot, questions and conversation histories. Keep the expected and actual branch, analysis time, total time and final grade for each query. Review previously correct answers that regressed first. Then inspect cases where both answers passed despite the new router taking the wrong branch. Those reveal mistakes a downstream step rescued.

If the faster version sends someone who already reset their password back to the reset guide, I would roll back that part of the rule. Keep the shortcut for explicit requests for instructions. Extend it when the tests can distinguish “I want to do this” from “I already did.”
