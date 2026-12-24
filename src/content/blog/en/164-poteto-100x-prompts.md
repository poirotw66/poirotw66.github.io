---
title: "AI performance optimization: How do you verify Poteto’s 100x prompt?"
displayTitle: "How do you verify Poteto’s 100x prompt?"
mobileLead: "Run both exports on the same orders and compare them row by row before comparing times. A missing order disqualifies the faster version."
description: "Two orders expose a flaw in an AI optimization. Use Lauren Tan’s four prompts to choose an index, cut code, test properties and reason about invariants."
pubDate: 2026-12-24
updatedDate: 2026-12-24
tldr:
  - "Treat 100x as a search target. Calculate which steps could disappear entirely and still leave the export too slow."
  - "Look up a customer once, but keep every order. Two purchases by the same customer expose a shortcut that loses data."
audience:
  - "Engineers who delegate performance work to coding agents and review the results"
category: "AI Engineering"
tags: ["AI Agent", "Agentic Coding", "Software Engineering"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 60
kind: "article"
showToc: true
image: "/blog/164-poteto-100x-prompts/title_image.webp"
imageAlt: "Huahua holds a stopwatch and points to a gap where two order slips have become one"
---

You buy a book in the morning and another in the afternoon. That evening, only the second purchase makes it onto the bookstore’s shipping list. The coding agent that optimized the export explains, “We only need to process each customer once.” How would you edit that sentence?

I’d change the verb. **Look up the customer’s name once. Ship both orders.**

In [a post on X, Lauren Tan (@poteto)](https://x.com/poteto/status/2126754224843473374) suggests setting goals that sound a little unreasonable. Her examples cover a hundredfold speedup, cutting half the code while preserving behavior, turning past bug fixes into property tests, and uncovering implicit invariants to prove or disprove.

The post reports no 100x benchmark. I’ll put those four prompts to work on a fictional order export. If an agent can replace the entire algorithm, what evidence should we ask for before accepting the change?

## Is 100x even possible?

Suppose an export takes 10 seconds. The target is 0.1 seconds. Customer lookups take 8 seconds, followed by 2 seconds to generate the file and write it to disk. The two stages run in sequence.

Even free lookups leave 2 seconds on the clock. The most we can gain from lookup changes alone is **10 ÷ 2 = 5x**. These are illustrative numbers, but they change the investigation. If the file really needs to be ready in 0.1 seconds, we need a breakdown of those last 2 seconds.

An agent might suggest returning a download link immediately and running the export in the background. The button would respond sooner. The warehouse still has to wait for the file to download before it can ship anything. Stopping the clock when the link appears answers a different question.

> **Huahua's engineering note**
>
> If the new version builds an index up front, time the first export separately from repeat runs. A nightly job with a fresh dataset every time may never see that second-run speed.

## What repeats: the lookup or the customer?

Assume each customer ID appears once in the directory. The original exporter scans that directory from the beginning for every order. If an agent offers to remove the loops and branches, the first thing I’d check is which records it indexes.

Here are two approaches in JavaScript. Customer 7 placed orders A and B.

```js
const orders = [
  { id: "A", customer: 7 },
  { id: "B", customer: 7 },
];
const byCustomer = new Map(orders.map(o => [o.customer, o]));
console.log([...byCustomer.values()]); // B

const names = new Map([[7, "Lin"]]);
console.log(orders.map(o => [o.id, names.get(o.customer)]));
// [["A", "Lin"], ["B", "Lin"]]
```

The first index has room for one order per customer. B overwrites A. The second indexes names and walks the original orders in sequence. Both use a `Map`. The difference is which side of the relationship can have repeated keys.

The prompt to cut half the code has a similar trap. Suppose the original exporter stops and reports the offending order ID when a customer is missing. The example’s `names.get()` would just return `undefined`. If those deleted lines handled that error, the snippet isn’t ready to replace the original.

## Turn the lost order into a property test

Keep A and B as a regression case. Then ask the agent what must hold for any number of customers, however many times each one shops.

This shipping list promises one row per order in input order. My rule would be: **Given a complete directory, the output sequence of order IDs must exactly match the input sequence.** Counting rows would let `[B, B]` through. Comparing sets would accept `[B, A]`.

That rule gives us a property to test. Tools such as [Hypothesis](https://hypothesis.readthedocs.io/en/latest/quickstart.html) generate inputs from strategies you specify. Give each order a distinct ID but draw customer IDs from a small pool so repeat customers are common. Make customer IDs unique too, and the broken implementation can sail through.

Put the faulty implementation back and run the test. If it misses the lost order, inspect the generator and the assertion. If it catches the bug, you’ve established that the check is useful, with limits. An exporter that writes Lin on every row still preserves the ID sequence. Check names separately.

## What can we prove, and what needs a decision?

In the second approach, assume a plain, dense input array and a callback that always returns normally. Output row `i` takes its `id` directly from input order `i`. Nothing filters or reorders the rows. Reasoning about each position explains why the ID sequence is preserved.

That argument covers the in-memory transformation. It falls short of a formal proof of the whole export. If the disk fills up halfway through a write, should anyone see a partial file? Settle the delivery contract first, then simulate a failed write. No number of test runs can decide whether the warehouse can use half a shipping list.

## A performance prompt for a coding agent

Use this as a task description for [pstack’s poteto-mode](/en/blog/152-pstack-poteto-mode-usage-guide/) or another coding agent. Substitute your own finish line and business rules.

```text
Explore a 100x speedup for order exports. Report actual gains
even if you miss the target. Time from request receipt until
the complete file is available for download. Profile each stage
and bound the gain from optimizing the slowest stage alone.

Identify redundant work. Explore cutting half the code while
preserving error handling and tests. List assumptions and give
counterexamples or reasoning. Flag unclear requirements rather
than changing delivery behavior.

Review relevant fixes and turn generalizable bugs into property
tests. Reproduce a lost order with two orders from one customer.
Show the test failing on the broken version. Compare IDs, order
and names row by row. Check missing-customer errors separately.

Repeat both versions on the same snapshot and environment.
Separate first and repeat exports. Include reproduction commands,
individual timings, peak memory and output differences.
Mark any checks you did not run as unverified.
```

I’d look for those two orders before opening the timing report. If both are there and the agent can explain the 5x ceiling, I already have an answer to the next engineering question: is it worth spending another hour on customer lookups?
