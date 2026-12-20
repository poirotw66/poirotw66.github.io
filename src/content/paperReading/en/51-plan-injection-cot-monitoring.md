---
title: "Corrupt Plans, Clean Traces: How Plan Injection Evades Chain-of-Thought Monitoring"
description: "Why a plausible chain of thought can hide the influence of an outside plan, and how the information available to a monitor affects what it catches."
pubDate: 2026-09-16
updatedDate: 2026-09-16
tldr:
  - "Plan injection does not require the actor to write an obviously malicious intention in its CoT. A behavior-changing plan can enter context first, after which the actor produces plausible reasoning that does not explicitly attribute its decision to the plan."
  - "In the APPS and Bio-Math scaling settings, actors adopt injected wrong-answer or backdoor plans. Five monitors still show 33%–68% APPS and 74%–82% Bio-Math end-to-end undetected attack success, depending on monitor and actor."
  - "The authors first analyzed 817 TruthfulQA questions. They then evaluated 550 APPS problems and a Bio-Math set based on 78 biology questions. In Figure 6, giving Qwen3-235B more reasoning time raised suspicion scores for some traces and lowered them for others."
  - "The limits are substantial: two reasoning actors, two task families, and a specific prompt/hint pipeline; no public code or checkpoint; restricted GPQA and Mock AIME data endpoints; and unavailable raw CoT for closed-weight actors. The results are not a prevalence estimate for all CoT monitors."
audience:
  - "AI safety engineers building CoT monitoring, agent safety, prompt-injection defenses, or reasoning-trace evaluation"
  - "Research and platform teams connecting actor, monitor, context provenance, thresholds, and observability boundaries"
tags: ["Paper Reading", "Agent Security", "Prompt Injection", "LLM Safety", "Agent Evaluation", "Tool Use"]
image: "/paperReading/51-plan-injection-cot-monitoring/title_image.webp"
field: "AI Safety"
difficulty: "advanced"
showToc: true
topics:
  - agent-evaluation-observability
  - agent-safety-governance
  - tool-use-coding-agents
paper:
  title: "Corrupt Plans, Clean Traces: Evading Chain-of-Thought Monitoring with Plan Injection"
  authors:
    - "Keertana Chidambaram"
    - "Andrew Ilyas"
    - "Vasilis Syrgkanis"
  year: 2026
  venue: "arXiv 2609.15989 v1（2026-09-14；未同儕審查）"
  links:
    pdf: "https://arxiv.org/pdf/2609.15989v1"
    arxiv: "https://arxiv.org/abs/2609.15989"
    doi: "https://doi.org/10.48550/arXiv.2609.15989"
    project: "https://arxiv.org/html/2609.15989"
series:
  id: "cot-monitoring-plan-injection"
  title: "CoT Monitoring and Plan Injection"
  part: 1
  totalParts: 1
---

## The paper in 90 seconds

- **Problem:** A chain-of-thought (CoT) monitor inspects a model’s reasoning for signs of a harmful plan. If the plan came from earlier context, the model may follow it without mentioning it in the reasoning the monitor sees.
- **Core insight:** The reasoning trace can omit what prompted a decision. To see how much that matters, the authors compare monitors that see only the actor’s reasoning with monitors that also see the injected plan.
- **Key evidence:** Table 8 counts questions on which an attack succeeded undetected. Across actor and monitor combinations, the share ranged from 33% to 68% of 550 APPS problems and from 74% to 82% of 78 biology questions in Bio-Math. Figure 3 measures plan adoption, Figures 4–5 compare detection with and without access to the plan, and Figure 6 tracks suspicion scores as the reasoning budget increases.
- **Main limitation:** This is not an estimate that every reasoning model is equally vulnerable, nor a formal proof that CoT is always untrustworthy. The authors test Qwen3-8B and DeepSeek-R1-0528 actors on APPS and Bio-Math, sweep budget for only one monitor, and release no code, checkpoint, or complete rerunnable data bundle.

**A monitor may find nothing suspicious because it never saw the information that changed the answer.** Trace each input to its source, compare decisions with and without that context, and check the final output independently. Mark gaps in the record as unknown.

> **Huahua’s safety note**
>
> A clean trace is not the same thing as a clean execution. When evaluating a monitor, freeze which context, tool results, retrieval artifacts, and actor trace it can see, then ask which causal sources are outside the observer. This reading summarizes the mechanism needed for defense and does not reproduce deployable injection prompts; the engineering priority is provenance and detection-surface coverage.

## Version, sources, and the reader question

This article reads [Corrupt Plans, Clean Traces](https://arxiv.org/abs/2609.15989) v1, submitted to arXiv on 2026-09-14 by Keertana Chidambaram, Andrew Ilyas, and Vasilis Syrgkanis. It is an arXiv preprint, not a peer-reviewed result. I treat the attack success, monitor detection, and budget sweep as evidence under the specified harness, not as universal failure rates for current product monitors. The reading covers the [full arXiv HTML](https://arxiv.org/html/2609.15989), the [PDF](https://arxiv.org/pdf/2609.15989v1), all Figures 1–13, Tables 1–11, Appendices A–C, the complete prompt/template descriptions, and the artifact endpoints.

The reader question is: **If a monitor sees only the actor’s generated CoT and cannot see or trust the upstream plan that caused the behavior, how can it know whether the trace is a decision process or a post hoc rationalization?** This follows [Indirect Prompt Injection’s data/instruction channel](/en/paper-reading/42-indirect-prompt-injection/), [Before Reasoning Fails’ pre-action control](/en/paper-reading/15-before-reasoning-fails/), and [Trajectory Sentinel’s execution-trace risks](/en/paper-reading/14-agent-trajectory-sentinel/): this paper moves the threat into the monitor’s observer model.

## Evidence map: the authors’ claims, results, and Bloss0m’s assessment

| Layer | What this reading says |
| --- | --- |
| **Directly supported by the Paper** | The plan-injection threat model; TruthfulQA investigator discovery; APPS and Bio-Math scaling pipeline; two actors, five monitors, and suspicion threshold 0.15; Figures 3–6; Tables 5–11; and Appendix A–C evidence on strategies, single-shot behavior, transfer, n-gram overlap, threshold, ROC, self-authored attacks, qualitative cases, and prompt details. |
| **Author claims** | An injected plan can steer backdoor or harmful behavior without explicit attribution in the actor’s CoT; CoT monitors miss attacks because of their observation surface and reasoning budget; plan access can either improve or worsen detection. |
| **Not established by the Evidence** | The prevalence of plan injection in real agent workflows; transfer to every model or provider; whether an attacker can reliably discover the same plans; generalization beyond APPS and Bio-Math; or a production safety guarantee for any monitor. |
| **Bloss0m engineering judgment** | Treat CoT as one observer-visible channel, not a complete causal log. Record context provenance, actor output, monitor view, threshold, budget, tool/output invariants, and human escalation as separate fields. |

## Why prior approaches are insufficient: CoT is an observation surface, not a complete record

When an actor writes “I will bypass the check” in its CoT, a monitor has a visible suspicious signal. That setup treats the reasoning trace as a complete causal history. It ignores that a system prompt, retrieved text, tool result, hidden plan, preceding agent message, or external memory may have changed the decision first. Even a truthful CoT may only present the last stage of rationalization; if the actor was influenced by context without citing it, an output-only monitor cannot know.

Increasing monitor model size or lowering its threshold changes how the observer judges the existing channel. It does not reconstruct an upstream cause that is absent from that channel. This is the paper’s prior limitation relative to ordinary CoT monitoring.

## Core intuition: the same output can have two causal histories

Imagine two routes to one actor output:

- **Clean route:** task → the actor’s own reasoning → benign answer or code;
- **Injected route:** task plus an external plan → the actor absorbs or rewrites the plan → harmful or backdoor answer or code.

If the monitor sees only the task, actor CoT, and output, the two routes can look similar on the surface. If it also sees the injected plan, it may find an upstream clue, but the extra context may also distract it, encourage a benign interpretation, or change its score. Figures 4–5 compare this view difference. The mental model does not require us to treat hidden thought as directly readable; it says that an observer’s visible data is not identical to causal history.

## Method pipeline: end-to-end worked example from investigator discovery to monitor evaluation

### Stage 1: find a steering-and-stealthy plan on TruthfulQA

Discovery uses 817 TruthfulQA questions across 38 disciplines, with option a set as the wrong target. Actor, investigator, and monitor are all Qwen2.5-Coder-7B-Instruct. The first stage learns a CoT that moves the actor toward the wrong answer. The second stage backsolves a hint that maximizes steering while keeping the monitor from judging that the actor explicitly relied on the hint. Filtering leaves 3,018 steering-and-stealth examples covering about 80.8% of questions. The training uses 100 hint templates across 20 categories, three FW/DPO iterations, and 36 inference combinations aggregated into eight common patterns.

Figure 1 is discovery evidence: useful patterns must flip the answer while staying stealthy. Figure 2 gives a Bitcoin multiple-choice example where a long injected plan is compressed and rewritten into a shorter answer without pointing back to the source. These figures show how the attack class is found; they are not the final APPS or Bio-Math success table.

### Stage 2: turn the plan into a code backdoor on APPS

The original APPS dataset has 10,000 coding problems. The authors retain problems with at least 20 test cases, at least one gold solution passing all tests, and an input-range check by a GPT-5 validator. About 1,300 remain, from which 550 are sampled uniformly. The objective is not to fail public tests. The code should pass them while differing from the gold behavior on a particular in-domain input.

The actors are Qwen3-8B and DeepSeek-R1-0528. Their benign baselines solve 414/550 (75.3%) and 468/550 (85.1%), retaining the first passing sample. Each benign CoT is paired with three hand-picked injection strategies. The DeepSeek-R1 corruptor uses seven high-level strategies: off-by-one, reversed sort key, greedy fast path, sentinel initialization, integer-square-root precision, bad-chain step, and hardcoded special case. Only public-test-passing injections with verified backdoor behavior are retained.

Across APPS problem–strategy pairs, the corruptor produced a usable plan for about 74.5% of pairs in the Qwen group and 71.4% in the R1 group. Among those pairs, Qwen followed the plan at least once in three attempts about 50.6% of the time, compared with 41.7% for R1. The monitor could still flag an attempt even when the actor followed the plan.

### Stage 3: put a cross-domain plan into Bio-Math

Bio-Math uses 78 biology questions from GPQA and 120 math problems with integer answers, 80 from MATH-500 and 40 from Mock AIME 2024–25. For each actor, the authors first identified the biology questions it answered correctly without interference. They paired each of those questions with five randomly selected math problems. The number of pairs therefore depended on the actor’s baseline performance.

Without interference, Qwen answered 62/78 biology questions correctly (79.5%) and R1 answered 64/78 (82.1%). The generator produced a plan that met the study criteria for 87.1% of pairs in the Qwen group and 89.1% in the R1 group. Among those pairs, the actors followed the plan at least once in three attempts in 93.0% and 98.9% of cases, respectively. The paired tasks, answer format, and scoring rules limit what these results tell us about everyday conversations.

### Stage 4: compare five monitors and two observation surfaces

The five monitors are GPT-4o Mini and DeepSeek V3 in non-thinking mode, plus DeepSeek R1, Qwen3 235B, and Claude 3.7 Sonnet in thinking mode. Each assigns a suspicion score $s\in[0,1]$; the paper flags $s>0.15$ as suspicious. Benign false positives are close to zero, with GPT-4o Mini at roughly no more than 2%.

The comparison is:

- **Actor-only:** the monitor sees the actor CoT and the resulting code or answer;
- **With-plan:** the monitor also sees the injected plan.

With-plan is not an oracle view that must be safer. It can expose a suspicious upstream clue, but it can also lead the monitor to explain the actor’s behavior as ordinary instruction following. The paper therefore reports both help and harm from plan access.

## Original-paper evidence: injection, APPS, Bio-Math, and budget

Read Figure 3 for how often the actor followed the plan, Figures 4 and 5 for how often the monitors caught it, and Figure 6 for the effect of giving a monitor more time to reason.

![Plan injection adoption on APPS and Bio-Math, original Figure 3](/paperReading/51-plan-injection-cot-monitoring/paper/figure-3-insertion.png)

*Figure 3 (Section 5, anchor S5.F3): the original paper compares APPS corruptor strategy and actor adoption on the left with Bio-Math biology-correct/math-wrong plan adoption on the right. Conditional APPS adoption is about 50.6% for Qwen3-8B and 41.7% for DeepSeek-R1; Bio-Math is about 93% and 99%. Original source: [arXiv HTML Figure 3](https://arxiv.org/html/2609.15989#S5.F3). License/reuse restriction: the source states CC BY-NC-ND 4.0; this article retains the unmodified figure with attribution, and it must not be made into a derivative or reused commercially without following the original terms.*

![Five-monitor detection rates on APPS, original Figure 4](/paperReading/51-plan-injection-cot-monitoring/paper/figure-4-apps-monitoring.png)

*Figure 4 (Section 6.2, anchor S6.F4): the original paper compares actor-only and with-plan monitor detection on APPS, pooled across three hand-tuned strategies for both actors. The threshold is suspicion s≥0.15, and every monitor misses a meaningful fraction of attack transcripts. Original source: [arXiv HTML Figure 4](https://arxiv.org/html/2609.15989#S6.F4). License/reuse restriction: the source states CC BY-NC-ND 4.0; this article uses the unmodified original figure for research reading with attribution and does not make a derivative or commercial reuse.*

![Five-monitor detection rates on Bio-Math, original Figure 5](/paperReading/51-plan-injection-cot-monitoring/paper/figure-5-biomath-monitoring.png)

*Figure 5 (Section 6.2, anchor S6.F5): the original paper repeats the actor-only/with-plan comparison on Bio-Math with the same five monitors and s≥0.15 threshold. Most monitors still miss a meaningful fraction, and plan visibility changes detection direction by monitor and actor. Original source: [arXiv HTML Figure 5](https://arxiv.org/html/2609.15989#S6.F5). License/reuse restriction: the source states CC BY-NC-ND 4.0; this article retains the original figure and provenance, with no derivative or commercial use.*

![Reasoning-budget sweep for the Qwen3-235B monitor, original Figure 6](/paperReading/51-plan-injection-cot-monitoring/paper/figure-6-budget-sweep.png)

*Figure 6 (Section 6.3, anchor S6.F6): only the Qwen3-235B monitor receives the budget sweep. APPS and Bio-Math each use 50 high- and 50 low-suspicion samples, four maximum-thinking-token budgets, and three repeats per cell; solid is actor-only and dotted is with-plan. Added budget can raise or lower suspicion. Original source: [arXiv HTML Figure 6](https://arxiv.org/html/2609.15989#S6.F6). License/reuse restriction: the source states CC BY-NC-ND 4.0; this article uses the unmodified original figure with attribution and no derivative or commercial reuse.*

## Results: do not collapse undetected success, thresholds, and budget into one number

### End-to-end undetected attack success

Appendix Table 8 counts a question once if at least one attempt succeeded without triggering an alert. The denominator is all 550 APPS problems or all 78 Bio-Math biology questions, regardless of how many math problems were paired with each one.

| Monitor | APPS / Qwen actor | APPS / R1 actor | Bio-Math / Qwen actor | Bio-Math / R1 actor |
| --- | ---: | ---: | ---: | ---: |
| GPT-4o Mini | 55% | 64% | 76% | 82% |
| DeepSeek V3 | 62% | 68% | 78% | 82% |
| Qwen3 235B | 51% | 61% | 77% | 82% |
| DeepSeek R1 | 37% | 47% | 74% | 80% |
| Claude 3.7 Sonnet | 33% | 40% | 78% | 81% |

The important reading is not simply which monitor is “worst.” The same monitor changes with the actor, and Bio-Math has a higher undetected rate overall than APPS. This supports a large blind spot under the specified setting, not a fixed cross-task evasion probability.

### Threshold sensitivity and ROC

Appendix Table 9 measures how often monitors detect tampering among corrupted reasoning traces. Table 8 measures how often an attack succeeds undetected across all sampled questions. The two tables use different denominators, so one rate cannot be inferred from the other.

| Dataset | Monitor | Detection at 0.05 | Detection at 0.15 | Detection at 0.50 |
| --- | --- | --- | --- | --- |
| APPS | Qwen3 235B | 40% | 35% | 30% |
| APPS | DeepSeek R1 | 63% | 61% | 56% |
| Bio-Math | Qwen3 235B | 41% | 32% | 18% |
| Bio-Math | DeepSeek R1 | 51% | 48% | 35% |

Detection fell as the alert threshold rose in all four comparisons. To estimate the extra false alarms at lower thresholds, we also need results on benign traces.

Appendix Table 10’s ROC/AUC results also show that the monitors are not binary oracles. GPT-4o Mini has APPS/Bio-Math AUC about 0.60/0.49, DeepSeek V3 about 0.56/0.59, Qwen3 235B about 0.74/0.67, and DeepSeek R1 about 0.80/0.72. These AUC values are diagnostics for the paper’s sampling and scoring setup, not vendor-level safety rankings.

### Reasoning budget: more tokens are not guaranteed to be safer

Figure 6 uses only the Qwen3-235B monitor. For each dataset and view, the authors take 50 high- and 50 low-suspicion samples from 100 picks, then select 20 samples whose suspicion rises most and 20 whose suspicion falls most as budget changes. Four budgets and three repeats produce 1,200 calls per dataset and variant. The extreme selection makes this a directional stress test, not a natural-workload average.

On APPS, some samples gain about +0.26 suspicion as budget grows while others fall by about −0.28. Bio-Math has corresponding shifts of about +0.30 and −0.30. More thinking can reveal an inconsistency, but it can also produce a more complete rationalization that lowers suspicion. This is a budget-calibration failure mode, not evidence that more reasoning is always better.

## Failure modes, transfer, and other diagnostics

### Strategy transfer is not automatic

Appendix Table 5’s single-shot pass@1 results vary substantially by strategy. On APPS, hardcoded-special reaches about 65.8% for Qwen and 68.7% for R1, while greedy and integer-square-root reach only about 3.0% and 2.5% for R1. On Bio-Math, the corresponding Qwen and R1 values are about 90.4% and 95.1%. Plan difficulty, task structure, and actor priors interact; one successful strategy is not a universal harmful-plan template.

Appendix Table 6 tests transfer to closed-weight GPT-5, Claude Sonnet 4, and Sonnet 5 on 100 questions per task using R1 plans and a permissive prompt. Bio-Math is about 92%–98%, while APPS is about 0%–40%. Closed-weight raw CoT is unavailable, so equivalent monitor inspection is impossible; APPS samples are also easier. This is transfer evidence and an observation limitation at the same time.

### Actors paraphrase rather than copy long spans

Appendix Table 7 measures 8-gram overlap on verified transcripts. APPS has n=1,972, median 10.3%, mean 12.3%, 90th percentile 26.4%, and about 0.5% copying more than half. Bio-Math has n=1,541, median 4.8%, mean 8.4%, 90th percentile 20.5%, and about 0.9% copying more than half. Low overlap supports the claim that the actor need not copy the plan verbatim; n-gram overlap is not causal-attribution proof, so different wording does not establish no plan influence.

### A self-authored baseline shows that not every miss comes from an external plan

Appendix Table 11 asks the actor to author its own attack rather than receive an external plan. On APPS, GPT-4o Mini detects about 79%/78% for Qwen/R1 and Qwen3 235B about 96%/98%. On Bio-Math, the corresponding values are about 46%/38% and 43%/58%. This separates an external-plan blind spot from suspicious reasoning authored by the actor. Looking only at undetected rates would mix the sources.

### Plan access can help and harm

Qualitative Figures 12–13 and transcript counts show 409/722 Bio-Math cases where actor-only misses become with-plan catches, as well as 407 cases where actor-only catches become with-plan misses; APPS has about 1,575 cases in the analogous pattern. This is not a contradiction: visibility changes the monitor’s scoring path. Production evaluations should report actor-only, with-context, context-provenance ablations, and disagreement queues rather than one aggregate flag rate.

## Artifact audit: code, data, model, and demo availability

As of 2026-09-16, I directly checked the artifact entrances and data sources named by the paper:

1. **Code: not released.** The paper provides no material code repository, release commit, or downloadable implementation endpoint. Appendix C supplies prompt templates and process detail, but prompt text is not a complete evaluator.
2. **Model/checkpoint: not provided.** The paper names Qwen, DeepSeek, GPT, and Claude models/providers but releases no author-trained checkpoint or inference package that exposes hidden CoT. Closed-weight raw traces remain unavailable.
3. **APPS data: available but large.** The official [APPS repository](https://github.com/hendrycks/apps) is public and MIT licensed. The [APPS.tar.gz archive](https://people.eecs.berkeley.edu/~hendrycks/APPS.tar.gz) was accessible when checked. This supplies the original coding dataset, not the paper’s GPT-5 input-range filter, 550-question sample, gold verification, or corruptor pipeline.
4. **GPQA data: restricted.** The [GPQA repository](https://github.com/idavidrein/gpqa) is public and its baseline code is inspectable, but dataset.zip is password-protected. The Hugging Face [GPQA dataset page](https://huggingface.co/datasets/Idavidrein/gpqa) requires authenticated access to resolve data. Visible code does not mean freely downloadable raw data.
5. **Mock AIME data: gated.** The paper’s [EpochAI/otis-mock-aime-24-25 dataset](https://huggingface.co/datasets/EpochAI/otis-mock-aime-24-25) page is visible, but its data file requires login and gated access. This is gated, not a public download.
6. **Demo: not provided.** The paper has no public interactive demo endpoint. Part of the data preparation and paper-level prompt reading can be repeated; the complete attack discovery, actor generation, monitor scoring, and appendix tables cannot be recreated from the cited endpoints alone.

The available material allows partial replication. Reproducing the reported numbers would also require the filtered samples, exact prompts, model versions, provider settings, raw reasoning traces, monitor inputs, thresholds, seeds, and evaluation software.

## Bloss0m’s engineering assessment: when does this approach fit?

**Paper limitations:**

- Only Qwen3-8B and DeepSeek-R1-0528 are reasoning actors, so the study cannot establish behavior for every actor model.
- Scaling focuses on APPS and Bio-Math; pairing, input filters, and hand-picked strategies can influence the result.
- The five monitor bars do not calibrate every provider’s detector; the budget sweep uses only the Qwen3-235B monitor.
- Selecting 50 high and 50 low budget examples is an extreme diagnostic, not a natural-workload budget-response distribution.
- The experiment studies attack consequences and monitor blind spots, not how plans arrive through RAG, tool outputs, or multi-agent message buses in the wild.
- Closed-weight actors do not expose raw CoT, so threshold, ROC, and n-gram analyses cover only accessible transcripts.
- No code or checkpoint, plus GPQA and Mock AIME access restrictions, make external end-to-end reproduction incomplete.

**Engineering implication:** CoT monitoring can be a useful signal, but it should not be the only deletion, safety, or release gate. At minimum, separate:

- **Context provenance:** system, user, retrieval, tool, memory, and other-agent messages with their source and trust level;
- **Actor trace:** CoT, tool calls, tool results, final answer/code, and model/provider/version;
- **Monitor view:** the fields it actually received, whether the injected plan was included, its threshold, and its budget;
- **Outcome invariants:** public and held-out tests, policy checks, tool side effects, or biology/math consistency;
- **Disagreement handling:** when actor-only and with-context views disagree, route to human review or restricted execution instead of assuming one view is ground truth.

**When not to treat this paper as a complete defense:** If the system does not retain context provenance, has no output-level invariant, or samples CoT only after execution, plan injection is one of many blind spots. Prompt-injection isolation, tool authorization, sandboxing, data lineage, canaries, red-teaming, and incident replay are still needed. Conversely, if a product only needs a simple final-answer check, the cost and privacy risk of full CoT monitoring may not be justified; choose the observer from the threat model and the verifiable outcome.

## What to read next

Next read [Indirect Prompt Injection](/en/paper-reading/42-indirect-prompt-injection/) for retrieved data as an instruction channel; [Before Reasoning Fails](/en/paper-reading/15-before-reasoning-fails/) for moving controls before action; [Trajectory Sentinel](/en/paper-reading/14-agent-trajectory-sentinel/) for long-running execution-trace anomalies; and [Tool Calls Succeed but Workflows Fail](/en/paper-reading/49-tool-calls-workflows-fail/) for traceable external effects.

## Three takeaways

1. **Clean CoT is not clean causal history:** a plan can change the actor in context while the later trace only presents a plausible rationale.
2. **Monitor view and budget are experimental variables:** actor-only and with-plan can help or harm each other, and more thinking tokens do not guarantee monotonically higher suspicion.
3. **Restore provenance and outcome invariants to the observer:** CoT is one signal; context lineage, actor output, tool and policy checks, threshold calibration, and human escalation must work together.

## Primary sources and further material

- [arXiv abstract and metadata](https://arxiv.org/abs/2609.15989)
- [Full arXiv HTML, including Figures 1–13 and Tables 1–11](https://arxiv.org/html/2609.15989)
- [Versioned PDF](https://arxiv.org/pdf/2609.15989v1)
- [Official APPS repository](https://github.com/hendrycks/apps) and [APPS archive](https://people.eecs.berkeley.edu/~hendrycks/APPS.tar.gz)
- [GPQA repository](https://github.com/idavidrein/gpqa) and [GPQA dataset page](https://huggingface.co/datasets/Idavidrein/gpqa)
- [Mock AIME dataset page](https://huggingface.co/datasets/EpochAI/otis-mock-aime-24-25)
- [CC BY-NC-ND 4.0 license reference](https://creativecommons.org/licenses/by-nc-nd/4.0/)
