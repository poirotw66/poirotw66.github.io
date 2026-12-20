---
title: "What Changed Between the Original Meta Muse Spark and Version 1.2?"
description: "From the original Muse Spark through 1.1 and 1.2, this article separates Meta's published multimodal, parallel-agent, coding, and API capabilities from undocumented internals."
pubDate: 2026-07-08
updatedDate: 2026-08-29
tldr:
  - "The original Muse Spark centered on native multimodality, tool use, visual chain of thought, and parallel agents for scaling test-time reasoning."
  - "Meta did not publish MCTS, PRM, DPO, or a fixed Planner/Actor/Verifier router as the implementation, so those details should not be presented as confirmed."
  - "Version 1.1 expanded tools, computer use, and public API access; 1.2 shifted further toward coding and Muse Code, making version labels essential."
audience:
  - "Engineers and product teams tracking frontier models and agent-platform evolution"
  - "Readers who need to separate model announcements, vendor benchmarks, and engineering inference"
category: "Industry Pulse"
tags: ["AI", "Meta", "Multimodal", "AI Agent"]
kind: "article"
showToc: true
image: "/blog/61-meta-muse-spark/title_image.webp"
---
Meta introduced Muse Spark in April 2026 as the first Muse model from Meta Superintelligence Labs. Versions 1.1 and 1.2 followed within months. Which release introduced parallel reasoning, when did the API open up, and where does Muse Code fit in?

I used Meta’s announcements to trace when each capability became available, how developers could access it, and what Meta tested. Some details of how the agents coordinate remain unpublished.

> **Huahua in one sentence**
>
> Muse Spark evolved from demonstrating multimodal reasoning and parallel agents toward usable APIs and coding agents; the version number matters more than the family name.

## What Meta disclosed about the original Muse Spark

[Meta's original announcement](https://ai.meta.com/blog/introducing-muse-spark-msl/) describes Muse Spark as a natively multimodal reasoning model with tool use, visual chain of thought, and multi-agent orchestration. Published examples include visual localization, interactive annotations, and Contemplating mode, which runs multiple agents in parallel.

Meta reported 58% on Humanity's Last Exam and 38% on FrontierScience Research for Contemplating mode. These are vendor-reported results. Without independent reproduction, they should not be converted into accuracy or return-on-investment claims for a specific workload.

Meta also described three scaling axes:

1. **Pre-training**: architecture, optimization, and data-curation changes intended to improve capability per unit of training compute.
2. **Reinforcement learning**: performance trends as RL steps increase on training and held-out evaluations.
3. **Test-time reasoning**: thinking-time penalties for token efficiency and parallel agents for spending more reasoning compute at comparable latency.

The public material does not say that Contemplating mode uses MCTS plus a process reward model, nor does it disclose a fixed Planner/Actor/Verifier router. Applying those common patterns to the product is an architectural hypothesis, not a confirmed implementation.

## Health data: curation is public; the RLHF recipe is not

Meta says it worked with more than 1,000 physicians to curate data for more factual and comprehensive health responses, with demonstrations involving nutrition and muscles activated during exercise. The announcement does not say those physicians directly performed RLHF, and it does not publish a DPO recipe, CGM-based personalized advice pipeline, or 3D muscle-model training method.

The collaboration shows how Meta invested in health data. The announcement leaves open how the model was trained after pretraining and whether it is suitable for clinical use.

> **Huahua's engineering note**
>
> "Experts helped curate data" is not the same as a disclosed RLHF or DPO process. Medical use still needs separate checks for freshness, regional applicability, citations, refusal behavior, and escalation to a human professional.

## Which features arrived in each release?

| Version | Published focus | Access and interpretation |
| --- | --- | --- |
| Original Muse Spark | Multimodality, tool use, visual chain of thought, parallel agents | meta.ai and the Meta AI app; API initially in private preview |
| Muse Spark 1.1 | Tool and computer use, coding, one-million-token context, Meta Model API | The [July 2026 announcement](https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/) moved the API into public preview |
| Muse Spark 1.2 | Coding optimization and Muse Code | The [Meta developer entry point](https://developer.meta.com/ai/) presents 1.2 and Muse Code as the current developer line |

If you are evaluating 1.2 for coding, test that version on your own tasks. Before integrating it, check the current model IDs, pricing, regional availability, and preview terms.

## What engineering teams should test

I would start with two questions.

- **Do parallel agents reduce end-to-end latency?** Include orchestration, duplicated work, and synthesis in the measurement.
- **Do multimodality and computer use pass reproducible evaluations?** Test visual misreads, tool failures, long-horizon state drift, and permission overreach.

Before production adoption, pin the model version, preserve the evaluation set, record reasoning and tool costs, and require human approval for high-risk actions. Start with the [AI Agent practical guide](/en/blog/64-ai-agent-guide/) for an evaluation framework, then continue with [harness design for long-running agents](/en/blog/10-effective-harnesses-for-long-running-agents/).

## Primary sources

- [Meta: Introducing Muse Spark](https://ai.meta.com/blog/introducing-muse-spark-msl/)
- [Meta: Introducing Muse Spark 1.1](https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/)
- [Meta AI for developers](https://developer.meta.com/ai/)
