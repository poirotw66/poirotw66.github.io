---
title: "Learn New Words 02: 20 Engineering Concepts for Giving AI More Precise Software Requirements"
displayTitle: "Learn New Words 02: Write Requirements You Can Verify"
description: "Explore 20 engineering prompts. Each includes a ticketing use case and a trade-off, from interaction to rollout."
pubDate: 2026-12-24
updatedDate: 2026-12-24
tldr:
  - "Follow a ticket through its lifecycle and specify interaction outcomes, failure behavior, migration, and release evidence."
  - "Each of the 20 concepts includes a use case, a trade-off, and a prompt you can give an AI coding agent."
  - "Choose a concept that fits the problem and define how you will verify the result."
audience:
  - "Engineers using AI to change software, review implementations, or write acceptance criteria"
category: "AI Engineering"
tags: ["AI Agent", "Agentic Coding", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/163-learn-new-words-engineering-prompts/title_image.webp"
imageAlt: "Huahua fitting a heart into a wooden puzzle"
---

Two support agents open the same ticket. One raises its priority to Urgent. The other edits the description and saves. If that second update submits a full stale record, the ticket can quietly revert to its previous priority.

“Fix the occasional overwrite” leaves several decisions implicit. Once you know **optimistic concurrency control**, you can ask for a version check, decide what happens to the draft after a conflict, and have the coding agent demonstrate the behavior with two clients. The concept changes the implementation, the failure path, and the acceptance test.

[Part one explored how vocabulary expands the requirements you can imagine](/en/blog/162-learn-new-words/). Its heart demo used **optimistic UI** to decide when a screen should update. The ticket example asks when the server should accept an update. Both questions can matter in the same product, and each deserves its own requirement.

The 20 concepts below follow an illustrative ticket system. Paste any prompt into a coding agent and supply the relevant paths, representative workloads, and measured baselines from your project.

## What happens after the user acts?

Follow an agent from searching to opening a dialog and saving an edit. Visible updates, keyboard focus, data versions, and response timing each have a behavior to specify.

### 1. Focus Management

**When to use it.** A keyboard user opens the ticket dialog and needs a predictable place to start and to resume after closing.

**Trade-off.** A mature dialog component handles keyboard containment. The initial focus and the fallback when the opener disappears still depend on the workflow. [W3C Modal Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

**Ready-to-use prompt**

```text
Fix keyboard focus in the ticket dialog. Choose an appropriate initial
focus, keep Tab and Shift+Tab inside the modal, and restore focus to the
opener on close. If the opener no longer exists, focus the next logical
control. Verify both close paths using only the keyboard.
```

### 2. Accessible Status Messages

**When to use it.** Search results arrive or a ticket save completes. A screen reader user needs to hear the outcome while staying in the current task.

**Trade-off.** Status announcements can preserve focus. Announcing every update in an incremental search or stream can overwhelm the user. [WCAG 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

**Ready-to-use prompt**

```text
Use a polite status region for save confirmations and search results.
Announce the count once when the latest query settles, without moving focus.
Verify with a screen reader and report any unverified behavior.
```

### 3. Request Cancellation

**When to use it.** A search changes from `vpn` to `vpn mac` while the first request is pending. An older response may arrive last and overwrite the current results.

**Trade-off.** Aborting fetch stops the client from waiting. Downstream work stops only where cancellation propagates and is honored. Committed side effects require separate handling. [MDN AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)

**Ready-to-use prompt**

```text
Cancel the previous search fetch on query change or view unmount. Guard
rendering so a late response cannot overwrite the newest results. Test a
slow first request, a fast second request, and cancellation without an error
toast.
```

### 4. Interaction to Next Paint (INP)

**When to use it.** The API responds quickly, but filtering a large ticket list still feels sluggish. Break the interaction into input delay, processing, and presentation delay.

**Trade-off.** Splitting work can make the first visual update arrive sooner while increasing total completion time. Lab profiling helps diagnose the cause. Field INP reflects real visits. [web.dev Optimize INP](https://web.dev/articles/optimize-inp)

**Ready-to-use prompt**

```text
Profile opening and filtering the ticket list on a representative dataset.
Measure input delay, processing duration, and presentation delay. Fix the
largest measured contributor and report before and after timings under
identical conditions. Report field INP separately if available.
```

### 5. Optimistic Concurrency Control

**When to use it.** Two agents edit the same ticket. A version check at write time prevents the second save from silently overwriting the first.

**Trade-off.** Agents can edit without holding a lock throughout the session. Conflicts create work for the UI, which must retain the draft and help the user reconcile it. [MDN If-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match)

**Ready-to-use prompt**

```text
Load the same ticket in two clients and capture its strong ETag. Require
If-Match and check the version atomically with the write. Save an urgent
priority in client A, then edit the description in stale client B. Verify
HTTP 412, an intact draft in B, and the urgent priority on a fresh read.
Reapply the draft against the latest version and verify both changes
persist.
```

## How does the workflow handle downstream failure?

A provider outage, a crash after a database commit, and a permanently failing attachment job call for different decisions about stopping calls, delivering events, and isolating failed work.

### 6. Circuit Breaker

**When to use it.** The ticket provider keeps timing out. Pause calls temporarily, then probe recovery with limited traffic.

**Trade-off.** The breaker shortens failures and relieves pressure. A sensitive threshold may trip on brief noise, and a long cooldown delays recovery. [Azure Circuit Breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)

**Ready-to-use prompt**

```text
Add a circuit breaker around ticket-provider calls. Define which failures
count, expose state transitions, and cap half-open probes. Return an
explicit unavailable result while open. Use a fake clock to verify opening,
cooldown, recovery, and a failed probe.
```

### 7. Retry Budget

**When to use it.** The client, API, and SDK all retry. A downstream outage can turn each user action into a burst of attempts.

**Trade-off.** A retry budget bounds the extra load. Once exhausted, some requests that might have succeeded on another attempt will fail earlier. [Google SRE Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)

**Ready-to-use prompt**

```text
Trace retries across the client, API, and SDK. Assign retry ownership to one
layer, enforce a shared retry budget over a defined interval, and honor the
original request deadline. Retry only eligible operations. Simulate
sustained failure and report actual downstream attempts.
```

### 8. Request Coalescing

**When to use it.** A popular knowledge-base entry expires and many callers miss the cache together. An in-flight read can serve equivalent requests.

**Trade-off.** Upstream work falls, but waiters share its latency and failures. The key needs every tenant or authorization boundary that affects the result. [AWS Caching Challenges and Strategies](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)

**Ready-to-use prompt**

```text
Coalesce concurrent cache misses by resource, tenant, and effective
authorization scope. Share one upstream fetch per in-flight key. Release
waiters and clear the entry on success or failure. Verify same-key
coalescing, cross-tenant isolation, and recovery after an upstream error.
```

### 9. Transactional Outbox

**When to use it.** A ticket commits, then the process crashes before publishing its event. Store the pending event in the same transaction as the ticket.

**Trade-off.** A relay can publish later, which adds backlog monitoring and cleanup. A crash after publication but before acknowledgment can cause duplicate delivery. [AWS Transactional Outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)

**Ready-to-use prompt**

```text
Persist the ticket and outbox event in one database transaction. Publish
committed events from a retryable relay and deduplicate consumption using
stable event IDs. Test crashes before publication and after publication but
before marking the event dispatched.
```

### 10. Dead-Letter Queue (DLQ)

**When to use it.** An attachment job repeatedly fails. Move it aside after the attempt limit so the queue can continue processing.

**Trade-off.** Isolation gives operators a place to investigate and redrive jobs. It adds alerting, retention, and privacy work, and may create gaps in a strictly ordered workflow. [AWS SQS Dead-Letter Queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)

**Ready-to-use prompt**

```text
Move attachment jobs to a DLQ after the configured attempt limit. Record the
job ID and sanitized failure reason, alert on arrivals, and document
single-job redrive after repair. Verify that a failing job is isolated and
that later valid jobs complete where ordering permits.
```

## How do you change a running system?

Describe which versions can coexist, which existing behavior must survive the transition, and who owns the state when only part of a cross-service workflow completes.

### 11. Expand and Contract

**When to use it.** An API field needs a new name while old clients are still deployed. Support both formats, migrate callers, then remove the old format.

**Trade-off.** The stages enable incremental rollout and rollback. The compatibility window brings duplicate fields, conflict rules, and a decision about when usage is low enough to remove the old field. [Martin Fowler Parallel Change](https://www.martinfowler.com/bliki/ParallelChange.html)

**Ready-to-use prompt**

```text
Rename assigned_user to assignee using expand and contract. Inventory
callers, add compatible support for both field names, and define how
conflicting inputs are handled. Verify old and new clients. State the caller
evidence needed before removing the old field.
```

### 12. Anti-Corruption Layer

**When to use it.** An external ITSM system uses different status and error semantics. Translate those differences at the integration boundary.

**Trade-off.** The domain model can evolve independently. The boundary carries the cost of mappings, including vendor states with no direct equivalent. [Azure Anti-Corruption Layer](https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer)

**Ready-to-use prompt**

```text
Translate vendor ITSM payloads into domain types at the integration
boundary. Define status, identifier, and error mappings. Surface unknown
statuses explicitly. Test missing fields and unfamiliar statuses and check
that vendor codes stay within the integration layer.
```

### 13. Branch by Abstraction

**When to use it.** A team needs to replace ticket storage while feature work continues. Move callers behind a shared interface before introducing the replacement.

**Trade-off.** Cutover becomes incremental. Both implementations need support during migration, and the interface has to capture the behavior callers actually rely on. [Martin Fowler Branch By Abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html)

**Ready-to-use prompt**

```text
Introduce a ticket storage interface around the current backend and migrate
callers to it. Add the replacement behind the same interface and run both
through shared behavioral tests. Explain how cutover and rollback will
preserve writes made after the switch.
```

### 14. Consumer-Driven Contract Testing

**When to use it.** The frontend and backend release independently. The frontend can express the response fields and error codes it depends on, then have provider CI verify them.

**Trade-off.** This catches breaks in expressed expectations early. Complete business outcomes and deployment configuration still need their own verification. [Pact Documentation](https://docs.pact.io/)

**Ready-to-use prompt**

```text
Turn the ticket UI's actual expectations for success, validation errors, and
version conflicts into consumer contracts. Verify the contracts against the
provider in CI. Demonstrate that changing a required response field fails
verification.
```

### 15. Saga

**When to use it.** Ticket creation, attachment linking, and assignment cross service boundaries. If assignment fails, earlier completed steps need a business decision.

**Trade-off.** A saga makes retries and compensations explicit. Compensation can fail as well, and a sent notification may require a follow-up correction. [AWS Saga Orchestration](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html)

**Ready-to-use prompt**

```text
Model ticket creation, attachment linking, and assignment as a persisted
saga. Specify which steps can be compensated, which require manual
resolution, and what the user sees. Verify restart after each step,
duplicate delivery, and a failed compensation.
```

## What evidence justifies expanding a release?

Turning on a feature, exposing it to real traffic, and collecting evidence are separate rollout decisions. Define the affected cohort, the outcomes to watch, and when to stop.

### 16. Feature Flag

**When to use it.** The new assignment flow is deployed. Internal support agents should get access before everyone else.

**Trade-off.** Activation can happen independently of deployment. Each flag adds another path to support, and temporary flags need a removal condition. [Martin Fowler Feature Toggles](https://martinfowler.com/articles/feature-toggles.html)

**Ready-to-use prompt**

```text
Put the new assignment flow behind a server-side feature flag with stable
cohort assignment and the existing flow as the default. Verify both states
and define what happens to in-progress work when disabled. Record the owner
and flag removal condition.
```

### 17. Canary Release

**When to use it.** Let a small share of real users create tickets through the new version and use their outcomes to decide whether to expand.

**Trade-off.** The initial blast radius is smaller. Rare problems can stay hidden if the sample is too small or unrepresentative, or the observation window too short. [Google SRE Canarying Releases](https://sre.google/workbook/canarying-releases/)

**Ready-to-use prompt**

```text
Design a canary for ticket creation. Compare success rate, duplicate rate,
and p95 latency with a concurrent control. State the smallest regression
worth detecting. Use that and baseline traffic and variability to justify
sample size, observation window, and rollback rules. Identify missing data
and define when to pause for more evidence.
```

### 18. Shadow Traffic

**When to use it.** Compare a candidate search implementation under real requests. The current version answers users while the candidate receives copies for observation.

**Trade-off.** Mirroring exposes the candidate to a realistic input distribution at additional cost. It requires data controls and isolation from writes and notifications. [Istio Traffic Mirroring](https://istio.io/latest/docs/tasks/traffic-management/mirroring/)

**Ready-to-use prompt**

```text
Mirror an approved sample of read-only search requests to the candidate
service. Keep the primary response authoritative, cap shadow concurrency,
and verify that the candidate cannot write or send notifications. Compare
latency and top-result differences using sanitized telemetry.
```

### 19. Error Budget

**When to use it.** A team needs a basis for deciding whether to keep shipping or spend time on reliability. Use the failures allowed by the service-level objective (SLO).

**Trade-off.** The budget provides a shared decision rule. An indicator based only on HTTP 200 can miss submissions that responded successfully without creating a ticket. [Google SRE Error Budget Policy](https://sre.google/workbook/error-budget-policy/)

**Ready-to-use prompt**

```text
Propose an error-budget policy for ticket submission. Define an eligible
submission and a good outcome from the user's perspective. Use baseline data
to propose the SLO, measurement window, and rule for pausing risky releases.
Show how the dashboard represents zero traffic.
```

### 20. Context Propagation

**When to use it.** Ticket creation crosses an adapter, an API, a queue, and a worker. Operators need to follow the same operation through those boundaries.

**Trade-off.** Causal relationships survive service boundaries. Retries and batches need explicit span relationships, and propagated fields need privacy controls. [OpenTelemetry Context Propagation](https://opentelemetry.io/docs/concepts/context-propagation/)

**Ready-to-use prompt**

```text
Propagate W3C trace context from the ticket API through the queue to the
worker. Document when to use parent-child relationships or span links for
asynchronous work. Keep ticket content out of baggage. Demonstrate trace
continuity for one successful job and one retried job.
```

> **Huahua's engineering note**
>
> A mirrored search can tell you how often the top result changes. To decide whether it improved, review a sample against the questions users actually asked. Record ties and cases where neither result helps.

## Add evidence to your vocabulary notes

Part one kept five notes for each word: definition, problem, mechanism, trade-off, and prompt. Add a sixth: **evidence**. For a lost update, watch what two clients do with the same version. For interaction latency, compare measurements under the same data and device conditions. For a rollout, decide the observation scope, sample requirement, and stop condition before expanding.

Return to the two agents. A 412 response tells us the stale write was rejected. Now have the second agent reapply the draft to the current ticket and reopen it. If the new description and the urgent priority are both there, we have evidence that the agents could finish their work without losing either edit.
