---
title: "Harness Engineering Explained: Birgitta Böckeler's AI Coding Workflow"
description: "When a coding agent repeats a mistake, should you update the docs or add a test? Birgitta Böckeler’s framework helps teams decide where to intervene."

pubDate: 2026-05-29
updatedDate: 2026-12-12
reviewedDate: 2026-12-12
tldr:
  - "Guides explain the rules before an agent acts. Sensors flag problems after a change."
  - "Tests written by the same agent can pass while sharing the implementation’s misunderstanding of the requirements."

audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Harness Engineering","Architecture Patterns","Anthropic"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 11
image: "/blog/14-martin-fowler-harness-engineering-review/title_image.webp"
showToc: true
---
Suppose your team prohibits direct database queries from the UI, but a coding agent keeps adding them. Should you put the rule in `AGENTS.md` or add an architecture test?

In her April 2026 article [Harness Engineering](https://martinfowler.com/articles/harness-engineering.html), Birgitta Böckeler distinguishes a **guide**, which steers the agent before it acts, from a **sensor**, which checks the result afterward. She focuses on the **outer harness**. That includes code, configuration, and rules your team adds around the product. The product’s built-in system prompts, retrieval, and orchestration fall outside her scope.

> **Huahua in one sentence**
>
> Meow! If I’ve taken a wrong turn, show me how to get back on track.
>
> **Huahua's engineering note**
>
> Make a test fail on purpose. Can an agent locate and correct the violation using the error message alone?

## Why use both guides and sensors?

A model can generate different code for the same request. It may also lack the context to understand why the team isolates database access. The outer harness aims to improve first attempts and help the agent fix mistakes before review.

With only a test, the agent may have to rediscover the rule every time the build fails. With only documentation, a violation can go unnoticed.

Combine both, and the error message itself can guide the next change. For example, “This screen queries the database directly. Use the order service instead. See the order lookup page for an example.” Böckeler describes this as a positive use of prompt injection.

### Comparison Examples from the Original Text

| Direction | Computational / Inferential | Implementation Example |
|-----------|----------------------------|------------------------|
| Coding Conventions | Feedforward · Inferential | AGENTS.md, Skills |
| New Project Setup | Feedforward · Both | Skill description + bootstrap script |
| Code Modification | Feedforward · Computational | Code mod tools like OpenRewrite |
| Module Boundaries | Feedback · Computational | ArchUnit in pre-commit / hooks |
| Review Methods | Feedback · Inferential | "How to review" type Skills |

## Core Framework 2: Computational and Inferential

| Execution Type | Characteristics | Typical Tools |
|----------------|-----------------|---------------|
| **Computational** | Deterministic, fast, CPU | Tests, linters, type checkers, structural analysis |
| **Inferential** | Semantic, slow, expensive, non-deterministic | AI code review, LLM-as-judge |

- **Feedforward** can be mixed: Writing conventions in a Skill (inferential) + one-click bootstrap (computational).
- On **feedback**: Computational is suitable to run on **every change**; inferential is suitable when tasks are clear and you are willing to accept probabilistic results to add semantic judgment.

Böckeler cites the intuition from **Ashby's Law of Requisite Variety**: The complexity of the controller must match that of the controlled system; for Agents, this means you cannot rely on just one type of sensor for everything.

## Where to intervene when a mistake recurs

Check what guidance the agent saw before acting and how soon it learned of the mistake. Böckeler calls this the steering loop. Agents can also help improve both steps by extracting examples from the codebase or writing structural tests for module dependencies.

## When should each check run?

- **Before commit**, run linters, quick tests, and lightweight agent reviews.
- **After integration**, run slower mutation tests or reviews that require a view of the whole repository.
- **On a schedule**, look for dead code, gaps in test coverage, and vulnerable dependencies.
- **In production**, track service-level objectives and unusual log entries. A model could also review a sample of responses.

Making every PR wait for every model review adds cost and delay. Decide which checks must pass before merging based on the consequences of failure.

## Three goals for a harness

### 1. Is the code maintainable?

This is where tools are most mature. Böckeler compares the kinds of problems conventional checks and models can catch.

| Failure Mode | Computational Sensors | Inferential Sensors | Notes |
|--------------|-----------------------|---------------------|-------|
| Duplicated code, high complexity, missing tests, architectural drift, style violations | Reliably caught | — | Cheap, mature |
| Semantic duplication, redundant tests, brute-force patches, over-engineering | Partially | Partially possible, expensive and unstable | Not suitable for every commit |
| Misdiagnosed problems, excessive features, misunderstood requirements | — | Occasionally | **If humans haven't clearly defined what is needed, correctness cannot be guaranteed** |

The last row matters. If the team hasn’t established what users need, a test suite can’t settle that question.

### 2. Can the architecture meet operational requirements?

Architectural fitness functions help track whether a system continues to meet its goals. For example, document performance targets and logging conventions in a skill. After a change, run a performance test and check whether the logs are detailed enough to diagnose failures.

### 3. Does the software behave as required?

Suppose guests should be able to view orders but never change them. An agent that assumes guests can edit orders may write both the implementation and its tests around that assumption. Every test could pass while the feature still violates the requirement.

Böckeler describes how Thoughtworks tried **approved fixtures**, where people confirm the test data and expected results first. That works in some projects. Compare [OpenAI’s repository rules](/en/blog/11-harness-engineering/) and [Anthropic’s feature lists and browser tests](/en/blog/10-effective-harnesses-for-long-running-agents/) to see which requirements still need human judgment.

## Why is it harder to add checks to an existing project?

New projects can choose tools that make verification easier. Strong typing supplies a type checker. Clear module boundaries make ArchUnit rules feasible. Frameworks such as Spring take care of some implementation details for the agent.

An older system may lack clear module boundaries. Even projects built from a shared template can drift as later template updates fail to reach existing services. Instructions that depend on model interpretation are harder to regression-test because the same guidance can produce different results across runs.

## Which decisions still need people?

An engineer looking at a 300-line function might remember how long it took to debug and know when the team would accept that debt to meet a deadline. From code alone, an agent may struggle to distinguish a habit from a convention that protects compatibility. Writing down shared rules frees people to make these calls.

## How other teams use these checks

- **OpenAI** uses custom linters and structural tests to enforce layers and periodically cleans up code that drifts from those rules.
- **Stripe Minions** selects relevant linters before pushing so the agent can address problems early.
- **Thoughtworks** combines agents and custom linters to check API quality.

## How to Read Alongside OpenAI and LangChain

| Dimension | OpenAI 11 | Böckeler 14 | LangChain 15 |
|-----------|-----------|-----------|--------------|
| Question | How to govern a million-line agentic repo? | How to design trust and control? | What primitives make up a Harness? |
| Keywords | AGENTS.md, layering, GC, merge culture | guides, sensors, regulation types | files, bash, sandbox, compaction |
| Open problem | Human attention | behaviour harness, harness quality metrics | Behavior verification still relies on test stacks |

## Pending Questions to Clarify (Research and Tool Opportunities)

Böckeler intentionally leaves open questions for teams and tool vendors to align on:

1. As a Harness grows, how can teams ensure guides and sensors **remain consistent and don't fight each other**?
2. Sensors **never triggering**—does this mean good quality, or insufficient detection?
3. How should an Agent make **trade-offs** when instructions and feedback conflict?
4. Can we evaluate **the coverage and quality of the harness itself**, just like coverage / mutation?
5. Feedforward and feedback are scattered across IDEs, pre-commits, CI, and runtime—is a platform for **unified configuration and inference** needed?

## Takeaways and Recommendations: An Audit Checklist for Teams

If you can only do one thing this week, start with these questions.

1. List the **same type of repeated errors** the Agent has made in its last 10 runs → map each to whether a guide or a sensor needs to be added.
2. Tag whether each control is **computational** or **inferential** → inferential ones should be forbidden from defaulting to "run on every commit."
3. Draw the sensors on a **timeline**: pre-commit, CI, nightly, production monitoring.
4. Open a separate column for **behaviour**: What are "definition of done" and "verification" right now? Are you overly relying on AI-written tests?
5. Ask every quarter: Are we **steering** the Harness, or just steering prompts?

Return to the database example. Ask the agent to build a similar feature and see whether it picks the right module. Then deliberately add a forbidden query and check that the test fails. The first exercise tests the guide. The second tests the sensor.

## Series Guide

- [Harness Engineering Reading Map](/en/blog/13-harness-engineering-reading-map/)
- [LangChain Harness Anatomy](/en/blog/15-langchain-agent-harness-anatomy/) · [Hashimoto's Six Phases](/en/blog/16-mitchell-hashimoto-harness-origin/)

Original Source:
**Birgitta Böckeler (2026). Harness engineering for coding agent users.**
URL: [martinfowler.com](https://martinfowler.com/articles/harness-engineering.html)
