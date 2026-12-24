---
title: "Learn New Words 01: How Engineering Vocabulary Shapes What You Ask AI to Build"
displayTitle: "Learn New Words 01: Ask AI for More Specific Software"
description: "Try optimistic UI with a heart. Explore how game feel and vacuous truth shape what you ask AI to build."
pubDate: 2026-12-24
updatedDate: 2026-12-24
tldr:
  - "Engineering vocabulary helps you recognize behavior and turn it into a specific request."
  - "The heart demo compares waiting for confirmation with updating immediately, including what happens when a request fails."
  - "A Teams Agent prompt shows how to specify failure behavior and ask for evidence."
audience:
  - "Engineers who use AI to write software, design products, or review implementations"
category: "AI Engineering"
tags: ["AI Agent", "Agentic Coding", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/162-learn-new-words/title_image.webp"
imageAlt: "Huahua watching a paper heart rise from a book"
---

> You can only ask for what you can imagine.

“Make likes faster” could mean reducing server response time. It could also mean filling the heart as soon as someone taps it. Those requests sound close enough to get the same nod in a meeting, but they can send an AI coding agent to different parts of the code. Once I know the term **optimistic UI**, I can ask for the second behavior and consider a question I might have missed. What should the screen show if the server rejects the change?

As AI reduces the effort of implementing some ideas, approaches that used to feel too expensive become worth considering. We still need to recognize those approaches before we can ask for them. That is what I mean by **conceptual vocabulary**. Every concept you understand gives you another way to describe a problem, propose a design, or check the result.

## Game feel gives “make it smoother” a meaning

Imagine running off a platform and pressing Jump a moment too late. **Coyote time** gives the player a short grace period after leaving the edge. You can ask for a jump to succeed within that window and test both sides of its boundary. Make the window too generous and the character seems to jump from thin air.

“Make the hit feel stronger” also gives you several choices. **Hitstop** briefly pauses the relevant characters or scene when a hit lands, giving the player a beat to register it. An **impact frame** emphasizes the hit through a moment of visual contrast, distortion, or effects. One changes timing. The other changes what you see. Too much pause slows the rhythm, and too many effects make important hits harder to distinguish.

The same reasoning can travel outside games. If a menu keeps closing while someone moves the pointer from its trigger to an item, you could give them a brief grace period. The behavior to check is the pointer path and the timing of dismissal.

## Tap the heart and see when it changes

**Perceived latency** is how long the wait feels to the user. Two interfaces can take the same time to receive a server response and still feel different. **Optimistic UI** shows the expected result immediately, then reconciles it with the response. [React useOptimistic documentation](https://react.dev/reference/react/useOptimistic)

Both buttons simulate a 900 ms response and start in success mode. Tap each one and watch when the heart changes. Then switch to simulated failure and try again. The confirmation-first heart keeps its previous state. The optimistic heart changes immediately, then rolls back. The demo runs locally and illustrates the two timelines.

<iframe title="Compare optimistic and confirmed likes" src="/blog/162-learn-new-words/heart.html?lang=en" width="100%" height="340" loading="lazy" sandbox="allow-scripts" frameborder="0"></iframe>

A like is easy to reverse. If the next step depends on a confirmed result, such as receiving a real ticket number, give “submitting” and “created” distinct states.

Other UX terms point to different decisions. **Graceful degradation** keeps a core task available when a dependency fails. If recommendations go down, for example, manual search can remain usable with a clear indication of what happened. **Progressive disclosure** puts infrequent options behind an advanced control and gives the common task a clear entry point. **Information scent** asks whether that entry point provides enough clues about the destination. “Check ticket status” tells the reader what they will find after clicking. [NN/g on progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) · [NN/g on information scent](https://www.nngroup.com/articles/wrong-information-scent-costs-sales/)

## What does “it will finish” actually guarantee?

For work that runs in the background, I might ask for **liveness**. Assuming workers keep running and the provider eventually recovers, every accepted ticket job should eventually succeed or reach an explicit failure state. **Deadlock freedom** addresses cases where work becomes stuck because participants are waiting on each other. Two workers can avoid deadlock while a particular ticket sits in the queue indefinitely because it never gets a turn.

If the problem is concurrent ticket edits, I can ask which operations require **linearizability**. Each operation appears to take effect at some instant between its invocation and return. If one operation completes before another begins, that order must be respected. This describes externally observable behavior. The requirement still needs to identify which reads and writes need the guarantee. [Herlihy and Wing’s linearizability paper](https://www.cs.columbia.edu/~wing/publications/HerlihyWing90.pdf)

One of the most practical terms fits in a single assertion. Imagine an acceptance harness with this check:

```python
assert all(result.passed for result in test_results)
```

If test discovery produces an empty list, the assertion passes. Python documents that [`all()` returns true for an empty iterable](https://docs.python.org/3/library/functions.html#all). The statement is **vacuously true**. With no members in the set, there is no member that violates the claim.

> **Huahua's engineering note**
>
> A runner can collect ten tests and skip all ten. Compare required case IDs with the cases that actually ran, then check their outcomes. Report skipped cases separately.

## Turn a Teams Agent wish into an engineering request

I call the first pass Delusional Prompting. I give myself room to ask for the outcome before working out how to get there. For Teams Agent, that first pass might read like this.

```text
Make the agent faster, more reliable, and improve the user experience.
```

A few concepts let me specify when the user should see a response, what should survive a provider outage, and how to tell whether the change helped:

```text
Inspect the existing Teams Agent ticket flow and measure time to the first
user-visible acknowledgment and time to the final result separately.
Acknowledge receipt while work is pending. Show a ticket number only after
the ticket provider confirms creation.

Simulate a slow provider and a rejected submission. Keep knowledge
search usable. Show a clear failure on rejection. If a timeout leaves
the outcome unknown, show that status and check for an existing ticket
before retrying. Measure queue growth and search latency before
recommending backpressure or bulkhead isolation.

State the worker and recovery assumptions. Exercise concurrent jobs
under those conditions. Track each accepted job to a confirmed outcome
and report stalls at the test deadline. Fail acceptance if no cases run
or a required case is skipped, missing, or failed. Report actual case
counts and compare timings on the same scenarios before and after.
```

This is an illustrative prompt. **Backpressure** lets a saturated downstream component slow or limit incoming work. **Bulkhead isolation** separates resources so ticket submission cannot exhaust capacity needed for knowledge search. If those paths are already isolated, measurement might point to changing acknowledgment timing alone. Concurrent tests can show what happened in the cases they exercised. A general deadlock-freedom claim requires a model and an argument with a stated scope.

## Turn a new word into a request you can test

The same exercise works across disciplines. Pick a term based on the problem in front of you.

- **Interaction.** Affordance helps people see what they can do. Input buffering saves an early action until it can execute. Skeleton screens show the shape of loading content. Motion continuity connects visual states. Spatial memory helps people find controls in familiar places.
- **Reliability.** Backpressure slows incoming work. Load shedding drops work to protect capacity. Bulkhead isolation contains failures. Hedged requests send a backup when a call is slow, at the cost of more load. Tail latency describes the slow end of the latency distribution.
- **System behavior.** Idempotency gives repeated identical requests the same intended effect as one. With eventual consistency, replicas converge once updates stop. Deterministic replay recreates an execution from recorded inputs. Invariants specify what must hold. Design by contract makes preconditions, postconditions, and invariants explicit.
- **Testing and performance.** Property-based testing checks a property over generated cases. Metamorphic testing checks how outputs should change when inputs are transformed. Mutation testing checks whether tests catch controlled code changes. A counterexample disproves a claim. Mechanical sympathy means designing with the behavior of the underlying system in mind.

For each concept, I keep five notes. What is it? What problem does it solve? How does it work? What does it cost? How would I ask an AI to use it? Start with a ticket that asks for something “faster,” “smoother,” or “more reliable.” Replace one of those words with behavior a user can observe, then write down what should happen if the operation fails.

Try the heart demo again with a different question. Suppose you like the item on your phone while an older copy is open on your laptop. Should that stale copy be able to overwrite the change? [Part two follows that question into a ticket editor and 20 engineering prompts](/en/blog/163-learn-new-words-engineering-prompts/).
