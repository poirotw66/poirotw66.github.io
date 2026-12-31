---
title: "Agentic RAG Needs Multi-Run Evaluation: What Changes When the Same Question Runs Ten Times"
description: "A deployed enterprise documentation-QA agentic RAG system ran each of 739 questions ten times: the correct page was retrieved in at least one run for 69.4% of questions, but in all ten for only 50.9%. This reading explains how the authors align execution traces pair by pair, attribute each divergence to the first differing step, and what that attribution can and cannot show."
pubDate: 2026-12-31
updatedDate: 2026-12-31
essence:
  - ["Problem", "Agentic RAG decides what to search, how often, and how many parallel queries to issue. Rerunning the same question can change both the retrieval path and the answer, and a single-run score cannot show it."]
  - ["Core idea", "Run every question ten times, report 'hit in at least one run' separately from 'hit in all ten', then align the traces of non-equivalent answer pairs and attribute each to its earliest differing step."]
  - ["Evidence", "Across 739 questions, the hit rate is 69.4% any-run, 50.9% every-run, and 61.5% per-run; of 8,092 divergent pairs, retrieval accounts for 43.9% and a different round-1 parallel query count for 20.1%."]
  - ["Boundary", "One anonymized deployed system; the correct page is a proxy, the LLM judge is not validated against humans, attribution is first-difference rather than an intervention-tested cause, and threshold sensitivity is untested."]
tldr:
  - "For the same agentic RAG system and the same 739 questions, the correct page is found in at least one run for 69.4% of questions and in all ten runs for only 50.9%. A single-run score of 61.5% sits in between and cannot tell you which kind of system you have."
  - "Reruns usually keep the meaning but change the wording: mean BERTScore 0.90, mean BLEU 0.49. Surface-level comparison misreads behavior change."
  - "After aligning the traces of non-equivalent answers, the earliest difference most often appears in retrieval planning; a different number of round-1 parallel queries alone accounts for 20.1% of divergent pairs. This counts first points of difference; the authors have not yet tested whether fixing that decision reduces divergence."
  - "Another 185 pairs followed the same retrieval pipeline yet stated contradictory facts. Run-to-run variability is not only evaluation noise; it can reach the user directly."
audience:
  - "RAG engineers building regression tests for enterprise knowledge bases or documentation QA"
  - "Technical leads who must judge whether agent evaluation scores are stable before setting a release bar"
tags: ["Paper Reading", "RAG", "Agentic RAG", "Evaluation", "Enterprise AI"]
topics:
  - retrieval-rag
  - agent-evaluation-observability
image: "/paperReading/108-agentic-rag-multi-run-evaluation/title_image.webp"
imageAlt: "Original concept cover: one question releases ten run traces that fork at the first retrieval step, most reaching the same document while a few drift away, symbolizing the rerun variability that multi-run evaluation reveals; not a figure from the paper."
field: "Information Retrieval"
difficulty: "intermediate"
paperType: "empirical"
showToc: true
paper:
  title: "Agentic Systems Need Multi-Run Evaluation: A Study of Retrieval and Response Variability in a Deployed Enterprise RAG System"
  authors:
    - "Karan Gupta"
    - "Sumit Bhatia"
    - "Yunyao Li"
  year: 2026
  venue: "NeurIPS 2026 Workshop AABA4ET; arXiv:2611.31266 v1 (2026-10-21)"
  links:
    pdf: "https://arxiv.org/pdf/2611.31266v1"
    arxiv: "https://arxiv.org/abs/2611.31266"
---

<!-- paper-reading-no-body-figures: arXiv v1 (CC BY 4.0) contains no figures; its evidence is reported in six tables and one algorithm, which this reading summarizes in text and Markdown tables. -->

Watch the explainer video below for a quick overview of the study (about 3 min 25 s, narrated in Mandarin with a Gemini synthetic voice and burned-in Traditional Chinese subtitles):

<div
  data-youtube-facade
  data-mode="video"
  data-video-id="l6c66c36fkg"
  data-title="Agentic RAG multi-run evaluation explainer video (Mandarin with Traditional Chinese subtitles)"
  data-poster="/paperReading/108-agentic-rag-multi-run-evaluation/title_image.webp"
  data-play-label="Play video (3:25 · Mandarin)"
></div>

## Run the same question again: will it find the same page?

Suppose your RAG system scores a 61.5% retrieval hit rate on a fixed question set. That number could come from two very different systems. In one, most questions hit reliably every time and a few always miss. In the other, many questions succeed some of the time, and this run happened to land at about six in ten. Run once, both report exactly the same score.

In a traditional RAG pipeline the retrieval step is mostly fixed: the same query goes in and the same documents come out. Agentic RAG lets the model decide what to search for, how many searches to run, whether to issue several in parallel, and when to stop. Because those decisions are sampled from the model, rerunning a question can follow a different retrieval path and end with a different answer. Yet RAG evaluation tools such as RAGAS, ARES, and RAGChecker, and agent benchmarks such as AgentBench, WebArena, and SWE-bench, still usually run each item once and report one score (§1).

Karan Gupta, Sumit Bhatia, and Yunyao Li of Adobe ran each of 739 questions ten times on a deployed agentic RAG system that answers product-documentation questions. They asked two things: how much results change across reruns, and at which pipeline step the difference first appears. Their conclusion is that single-run evaluation hides reliability and consistency problems, and that in their system divergence most often begins in retrieval planning rather than in final text generation.

This reading follows arXiv v1, submitted on October 21, 2026, which the authors mark as accepted at the NeurIPS 2026 AABA4ET workshop (2nd Workshop on Agentic AI Benchmarks and Applications for Enterprise Tasks); it is a workshop paper. The paper has no figures. Its evidence sits in six tables and one algorithm, summarized below in prose and tables.

## What existing evaluation misses

The authors group related work into three strands and explain why each falls short (§1).

The first is single-run quality evaluation. RAG evaluation tools score faithfulness, relevance, and groundedness, and agent benchmarks score task completion, but neither measures whether a system's output is stable across repeated executions.

The second is input-sensitivity research. Mizrahi et al. show that semantically equivalent instruction templates change model performance and rankings, and POSIX quantifies how behavior shifts under intent-preserving prompt rewrites. These studies vary the input. Agentic systems add another source of variability: with the input held fixed, the system can still make different intermediate decisions.

The third has begun to study rerun behavior. τ-bench's pass^k requires an agent to succeed k times in a row, and the score drops sharply relative to a single run; Mehta (2026) observes that rerun trajectories tend to fork at early steps. The authors argue that this work establishes that inconsistency exists and roughly when it starts, but not exactly at which step two runs diverge, nor how much of the variance each pipeline step contributes. Answering that requires attributing the divergence between runs to specific steps.

## A worked example of "divergence"

Section 3 gives a concrete case. A user asks, "please describe the type of admin and usage reporting in Product B" (product names are anonymized). One run issued four parallel searches in the first retrieval round, covering topics such as audit logs and reporting analytics; another issued three searches focused on admin reporting and report types. The same question produced different retrieval plans in round one.

Walking through this example shows the authors' unit of analysis:

1. **Input:** the same question, model, tools, document collection, and decoding settings, rerun ten times (§2).
2. **Trace:** each execution leaves an ordered step record, such as which document-collection configuration was loaded, the pre-retrieval reasoning, which queries were issued in round one, the reasoning after reading the results, whether a second round followed, and the final answer.
3. **Pairs:** the ten runs are paired, giving $\binom{10}{2}=45$ answer pairs per question.
4. **Equivalence check:** an LLM judge first decides whether the two answers convey the same answer. Equivalent pairs are set aside; only non-equivalent pairs are analyzed.
5. **Alignment and attribution:** the two traces of a non-equivalent pair are aligned to find the first step at which the runs act differently. If the final answers in the example above are non-equivalent, the pair is attributed to "different round-1 parallel query count".

Appendix B adds a few edge cases. For "is Product A a data management platform?", one run loaded a configuration, searched, reasoned, and answered in three steps; another loaded the configuration and answered directly without retrieval. That is a trace-depth divergence. For "what is a development sandbox?", two runs followed exactly the same retrieval pipeline; one answered that "production sandboxes cannot be reset", the other that "production sandboxes can be reset, with caution". That is a generation divergence, and the facts contradict each other.

## Three lenses: hit reliability, answer consistency, divergence attribution

The authors describe the same 7,390 executions with three sets of measurements (§2).

### Retrieval reliability: per-run, any-run, and every-run

A run counts as a Hit when the question's ground-truth documentation page (GT URL) is among the pages it retrieves.

- **Per-run hit rate:** the share of the 7,390 runs that hit, equivalent to the expected value of a traditional single-run evaluation.
- **Any-run hit rate:** a question counts as solved if it hits in at least one of its ten runs, the best case.
- **Every-run hit rate:** a question counts as solved only if it hits in all ten runs, the worst case.

The gap between any-run and every-run measures how much retrieval moves between reruns. The authors stress that a per-run score always sits between the two without saying where, so two systems with the same per-run score can differ greatly in reliability (§4).

### Answer consistency: stable meaning, unstable wording

For the 45 answer pairs per question, BERTScore measures semantic similarity and BLEU measures surface overlap, with the mean, minimum, and maximum reported. When BERTScore is high but BLEU is clearly lower, the system is saying the same thing in different words. The authors call this the **behavioral consistency gap**.

### Divergence attribution: assign each difference to its earliest step

The authors treat an execution as a sequence of decision steps, so the taxonomy is not tied to one system (§2, Appendix A). The main categories are:

| Category | Detection (Appendix A, Table 3) |
| --- | --- |
| Routing | The two runs load different sets of tool or document-collection configurations |
| Retrieval | Different parallel query counts, different tool types, or substantially different query content |
| Reasoning | Reasoning text before retrieval, after round one, or after round two differs substantially |
| Trace depth | One run performs additional retrieval rounds or steps |
| Generation | The retrieval pipeline is identical and only the final answer differs |
| Miscellaneous | Round-3+ retrieval, step-5+ reasoning, or subagent differences |

Query and reasoning similarity use TF cosine over unigrams only, without IDF weighting. When two runs issue the same number of queries in a round, the queries are matched greedily one-to-one: the most similar pair is matched first and removed, then the next, and the similarity of the least similar matched pair becomes that round's divergence signal (Appendix A, Algorithm 1).

The fixed thresholds are as follows. A worst-matched query similarity below 0.40 flags query-content divergence; a reasoning-block similarity below 0.45 flags reasoning divergence. Pairs that pass every per-step test but have full-trace query similarity between 0.40 and 0.85 are classified as subtle wording divergence and counted under retrieval. Pairs above 0.85 with no other detected difference are attributed to generation. The authors state that these thresholds are a consistent operationalization, not universally calibrated cutoffs, so the proportions should be read under this setting.

## Result 1: the hit rate depends on how runs are aggregated

Across 739 questions with ten runs each, the retrieval hit rate is 69.4% any-run and 50.9% every-run, a gap of 18.5 percentage points; the per-run rate of 61.5% lies between them (§3). The authors conclude that no single number summarizes this system on its own, and that a deployment depending on correct retrieval every time cannot be judged from one execution.

Question counts make this concrete. The following approximations are Bloss0m's conversion of the paper's percentages; the paper does not report question counts. Of 739 questions, roughly 376 find the correct page every time, roughly 137 find it only some of the time, and roughly 226 never find it in ten runs. The middle group is the one a single-run evaluation misjudges most easily: counted correct in one evaluation, wrong in the next.

> **Huahua's engineering note**: If two versions differ by only a few points in single-run hit rate, first ask how much the old version varies against itself on a rerun. If the gap falls inside that rerun range, it is not yet an improvement.

## Result 2: the meaning mostly holds, the wording often does not

Averaged over the 45 answer pairs per question, mean BERTScore is 0.90 and mean BLEU is 0.49; across questions, per-question average BERTScore ranges from 0.86 to 0.94 while BLEU ranges from 0.34 to 0.69 (§3). The authors read this as reruns usually conveying the same answer while the exact wording changes each time. Exact-match or n-gram comparison between runs is therefore not a reliable signal of behavior change.

The result is also a reminder that consistency has more than one dimension. The same set of answers looks stable under a semantic metric and unstable under a surface metric, and picking the wrong metric leads to the opposite conclusion (§4). A BERTScore of 0.90 is still an average semantic similarity. It does not mean every pair is correct, and on its own it cannot catch the factual contradictions discussed next.

## Result 3: divergence most often starts in retrieval planning

Across all 8,092 non-equivalent answer pairs, the authors classify each by its earliest differing step (§3, Table 1; Appendix A, Table 4):

| Divergence type | Pairs | Share |
| --- | ---: | ---: |
| Routing | 476 | 5.9% |
| Retrieval (all rounds) | 3,555 | 43.9% |
| └ Round-1 parallel count | 1,623 | 20.1% |
| └ Round-1 query content | 439 | 5.4% |
| └ Round-2 parallel count | 302 | 3.7% |
| └ Round-2 tool type | 267 | 3.3% |
| └ Round-2 query content | 101 | 1.2% |
| └ Subtle wording (reclassified) | 823 | 10.2% |
| Reasoning (all steps) | 1,374 | 17.0% |
| └ Pre-retrieval (step 2) | 886 | 10.9% |
| └ Post-retrieval-1 (step 3) | 366 | 4.5% |
| └ Post-retrieval-2 (step 4) | 122 | 1.5% |
| Trace depth | 990 | 12.2% |
| Generation | 1,454 | 18.0% |
| Miscellaneous | 243 | 3.0% |

Retrieval is the largest category at 43.9%, and its largest sub-category, a different round-1 parallel query count, accounts for 20.1% on its own. Generation covers pairs whose retrieval pipeline is identical and whose text alone differs; the authors treat it as a residual that cannot be traced to an earlier step. Excluding generation, retrieval accounts for 53.5% of the divergences that can be tied to a specific step. The authors therefore identify retrieval planning as the main source of run-to-run inconsistency (§3).

This runs against a common intuition. Many people attribute the randomness of an LLM system to final text generation first, but in this system more divergence appears before generation (§4). The authors further suggest that part of the variability comes from the agent's planning process rather than being an unavoidable property of generation; making the parallel query count a deterministic function of the query, for example, might constrain this kind of divergence. They state that the effect of such interventions remains to be evaluated, and that generation-level variability persists after earlier stages are stabilized.

### 185 generation pairs contradict each other

The authors then use GPT-4o to break down the 1,454 generation divergences (Appendix A, Table 5): 840 pairs (57.8%) differ in completeness, 429 (29.5%) are ambiguous, and 185 (12.7%) contain contradictory factual claims. The development-sandbox question belongs to the last group. These 185 pairs show no difference at all in their retrieval traces yet can give the user opposite information. On that basis the authors argue that run-to-run variability is not merely evaluation noise (§4).

## Result 4: the agentic version gains completeness and gives up grounding

The authors also evaluate a non-agentic baseline that retrieves once and then generates (§2–3, Table 2). An LLM judge splits each answer into atomic claims and rates each for correctness and groundedness; comprehensiveness is rated over the whole answer.

| Metric (%) | Non-agentic | Agentic | Δ |
| --- | ---: | ---: | ---: |
| Retrieval hit | 61.8 | 61.5 | −0.3 |
| Correctness | 82.8 | 80.9 | −1.9 |
| Groundedness | 95.7 | 82.9 | −12.8 |
| Comprehensiveness | 74.4 | 97.0 | +22.6 |

Both systems have almost the same per-run retrieval hit rate, so the quality differences cannot be explained by retrieval hits alone. The agentic system is 22.6 percentage points more comprehensive, but the share of claims supported by retrieved documents is 12.8 percentage points lower, and correctness is 1.9 percentage points lower. The authors describe this as trading grounding for coverage and note that a single aggregate quality score would hide the trade-off.

Appendix C, Table 6 adds a behavioral detail from the same 739 queries. The agent first hits the correct page at step 1.43 on average, with 68.3% found at step one and 23.9% at step two; yet after the hit, 89.8% of runs and 96.7% of questions keep searching, and these extra searches do not change whether the correct page is retrieved. The paper does not measure the latency or cost of those extra searches, nor does it show that they cause the drop in groundedness; it does not analyze whether the two are related.

## Evidence map: author claims, evidence, and Bloss0m judgment

**Measurements the paper reports directly:** any-run, every-run, and per-run hit rates (§3); means and ranges of BERTScore and BLEU (§3); the category distribution of 8,092 divergent pairs (Table 1, Table 4); the breakdown of generation divergences (Table 5); the agentic versus non-agentic quality comparison (Table 2); and the rate of continued searching after a hit (Table 6). All of these are observations on one system and one question set.

**The authors' claims:** agentic RAG cannot be characterized by a single run or a single aggregate score, so reliable evaluation requires repeated execution; consistency is multi-dimensional; and divergence originates mainly in retrieval planning rather than generation (§4–5). The first two claims rest on direct measurement. The third is a first-difference statistic, not an intervention experiment, and the authors themselves list "whether constraining planning decisions reduces inconsistency" as future work.

**Bloss0m engineering judgment:** the following points are this reading's interpretation of the paper's numbers; the paper does not state them.

First, the 43.9% retrieval share includes 823 pairs (10.2%) of subtle wording divergence, which the paper defines as cumulative phrasing differences with no single clearly divergent step. Removing that group leaves 2,732 pairs that point to a specific retrieval step, about 33.8% (Bloss0m's calculation from Table 4). Retrieval remains the largest category, but the share that forks at one identifiable step is lower than the headline number.

Second, "different round-1 parallel count" is an exact count comparison: issuing one query more or fewer triggers it. Query-content divergence triggers only when similarity drops below 0.40. The count test is inherently the more sensitive of the two. Two runs with different counts may still retrieve largely the same documents. The paper does not report how much the retrieved pages actually differ in those pairs, and the authors acknowledge that they did not test how the proportions change under other thresholds (§6).

Third, "the earliest differing step" is not the same as "the step that made the answers differ". Two runs may issue one extra query in round one while the answer difference comes from later reasoning or generation. The first point of difference is a good place to start debugging, but proving a cause requires an intervention: fix one step and see whether divergence falls.

Fourth, only non-equivalent pairs are analyzed. Under the paper's setup, 45 pairs per question over 739 questions gives 33,255 pairs in total; the 8,092 divergent pairs are about 24.3% of them (Bloss0m's calculation; the paper does not report the total pair count). In other words, the LLM judge considered roughly three quarters of the pairs equivalent. That denominator shapes how common divergence appears, and the equivalence decision itself relies on an LLM judge that has not been validated against human labels.

## Limitations: how far the results reach

The limitations the authors list in §6 all affect interpretation:

- **The hit uses the ground-truth page as a proxy:** an answer can be correct while citing a different page, or retrieve the correct page and still be wrong. On this benchmark, Hit can miss real successes and count false ones. The 69.4% any-run rate means about three in ten questions never retrieved the designated page in ten runs; the paper does not separate how many of those reflect a label that accepts only one page.
- **One system, one setting:** product-documentation QA with anonymized product names. The authors expect the failure modes may transfer but not necessarily the exact percentages. The paper also does not disclose the agent's model or decoding temperature.
- **Ten runs per question:** enough to estimate any-run and every-run rates, but with limited precision for rare events. The paper does not report confidence intervals.
- **LLM judge:** the agentic versus non-agentic quality comparison uses a GPT-4o judge without human labels. The comprehensiveness and groundedness gaps should be read with this limitation in mind.
- **Sources of non-determinism:** the authors attribute rerun variation mainly to language-model sampling, but inference infrastructure can introduce non-determinism as well.
- **Fixed thresholds:** divergence classification uses fixed TF-cosine thresholds, and the proportions under other thresholds were not tested. The authors suggest treating the taxonomy as a reproducible attribution framework whose category proportions hold only for these thresholds.

In addition, the paper does not say whether the non-agentic baseline was also run ten times. Table 2 reports single-run quality for both, so it cannot be used to compare the rerun stability of the two architectures.

As of December 31, 2026, the paper provides no code, questions, or execution-trace data, and the system itself is anonymized. Readers can implement the same attribution procedure on their own systems from the algorithm and thresholds in Appendix A, but cannot recompute the paper's numbers. All figures in this reading are the authors' reported results; no experiment was rerun.

## Bloss0m engineering judgment: single-run versus multi-run evaluation

This section is Bloss0m's engineering synthesis built on the paper, not a procedure the authors propose.

### Looking back at this site's 100-question benchmark

This site's [Agentic RAG project](/en/projects/agentic-rag/) uses a fixed 100-question benchmark for regression testing: v22 reached a weighted accuracy of 98.0% (96 correct, 4 partially correct), and the previous v21 reached 97.5%. The 0.5-point difference amounts to one question moving from partially correct to correct. A separate [latency measurement of rule-first routing](/en/blog/157-rag-rule-first-routing/) compares the mean and P95 latency of two versions on the same 100 questions.

The public records on this site do not say how many times each question was rerun. If each question ran once, then under this paper's framework 98.0% is a per-run sample: it describes that run, not whether the next run would reproduce it. Whether the 0.5-point gap between versions exceeds the rerun variation of a single version cannot be determined from the current records. Latency is similar. In the paper, 12.2% of divergences come from one run taking an extra round or one fewer; if the questions at P95 happen to be ones with unstable trace depth, a single-run P95 will move as well.

That does not make those numbers wrong; they answer a narrower question. Model-decided steps in the project such as `plan_query` and `rewrite_query` sit exactly where the paper finds retrieval planning most likely to fork. Whether they change the number of queries across reruns has not been measured on this site.

### A multi-run evaluation to start with

The following is a Bloss0m-proposed starting point; the paper neither proposes nor validates it:

1. **Estimate your own rerun variation first:** pick one version and rerun the whole question set $k$ times (the paper uses $k=10$; for 100 questions that is 1,000 executions), reporting per-run, any-run, and every-run rates. With that baseline you know how large a version-to-version gap must be before it is worth trusting.
2. **Use the three numbers for different purposes:** any-run shows whether the system can find the answer at all; every-run suits a release bar, especially for questions where users act on the answer; per-run lines up with past single-run records.
3. **Keep the full trace:** for each execution, record the loaded configuration, the queries issued per round and their count, the reasoning blocks, and the retrieved pages. When a divergence appears, look at the earliest differing step before deciding which decision to fix.
4. **Check high-risk questions for factual contradictions:** a high BERTScore does not rule out contradiction. For operational questions about permissions, deletion, or resets, compare the key fact directly across reruns, such as whether something can be reset.
5. **Track continued searching after a hit:** if nearly nine in ten runs keep searching after finding the correct page, that is probably latency and cost that can be saved, but measure it on your own system first.

### When not to bother

If retrieval is a fixed pipeline and decoding is close to deterministic, rerun variation may be small; two or three reruns to confirm that are cheaper than ten. Multi-run evaluation costs $k$ times a single run, which is not cheap for an agentic system that calls several models per execution. Even with deterministic decoding, the authors note that inference infrastructure can introduce non-determinism, so measure it at least once instead of assuming it away.

> **Huahua's engineering note**: The cost of ten reruns is concrete; the risk of a single run is invisible. Start by rerunning the 20 questions that are asked most often or are most expensive to get wrong, and see how far their every-run hit rate is from the single-run score.

## Further reading

Several readings on this site continue from here: [Agents Are Systems, Not Models](/en/paper-reading/83-agents-are-systems-not-models-agentic-evaluation/) reruns scientific tasks five times and separates completion rate from score variation; [failure propagation and causal attribution in agentic RAG](/en/paper-reading/57-agentic-rag-causal-failure-attribution/) deliberately injects errors at chosen steps, supplying the intervention perspective this paper lacks; and [The RAT](/en/paper-reading/70-rat-unified-bayesian-rag-evaluation/) uses a Bayesian model to estimate retrieval success, abstention, and answer correctness separately.

## Primary sources

- [arXiv abstract: Agentic Systems Need Multi-Run Evaluation](https://arxiv.org/abs/2611.31266), Karan Gupta, Sumit Bhatia, Yunyao Li, 2026-10-21, CC BY 4.0.
- [arXiv v1 PDF](https://arxiv.org/pdf/2611.31266v1): §2 experimental setup, §3 results with Tables 1–2, §4 discussion, §6 limitations.
- [arXiv v1 HTML](https://arxiv.org/html/2611.31266v1): Appendix A divergence-attribution details (Algorithm 1, Tables 3–5), Appendix B examples, Appendix C search-continuation behavior (Table 6).
