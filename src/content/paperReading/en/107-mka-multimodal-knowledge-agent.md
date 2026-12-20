---
title: "MKA: How Multimodal Agents Complete Professional Work"
description: "Google DeepMind's MKA evaluates multimodal knowledge agents on end-to-end tasks spanning documents, charts, and spreadsheets. This reading explains Climb scoring, the vision ablation, and limits on reproducibility."
pubDate: 2026-11-16
updatedDate: 2026-11-16
essence:
  - ["Problem", "Single-answer multimodal benchmarks miss how an agent combines documents, charts, and tools to produce an inspectable professional deliverable."]
  - ["Core idea", "MKA scores work products across 200 cross-industry tasks and reports frontier criteria separately from criteria earlier models solve consistently."]
  - ["Evidence", "The authors report model WSR and a Gemini 4 Carbon vision-tool ablation; removing the tool reduced Climb WSR by 5.94 percentage points."]
  - ["Boundary", "The full 200 tasks are private; each model ran once per task, the vision ablation covered one model, and grader checks covered 50 tasks."]
tldr:
  - "MKA evaluates whether an agent can combine documents, charts, web sources, and tools to produce a usable deliverable, rather than answer one isolated question."
  - "In the authors' Gemini 4 Carbon ablation, removing the vision tool reduced MKA Climb WSR by 5.94 percentage points, while the difference on GDPval Overall was only 0.08 points. The value of vision depends on the task mix."
  - "The full 200-task evaluation set is not public; a 10-task Showcase is. Each model ran once per task, and the vision ablation covered one model, so the scores do not establish run-to-run reliability or broad workplace performance."
audience:
  - "Researchers and engineers building multimodal agents, tool use, and work-product evaluation"
  - "Technical readers interpreting AI capability benchmarks and their reproducibility limits"
tags: ["Paper Reading", "AI Agent", "Agent Systems", "Evaluation", "AI Research"]
topics:
  - agent-evaluation-observability
  - computer-vision-foundations
image: "/paperReading/107-mka-multimodal-knowledge-agent/title_image.webp"
imageAlt: "Original conceptual cover: visual signals from documents, charts, and tables feed one workflow, representing a multimodal agent combining sources into a professional deliverable; not a paper result figure."
field: "AI Systems"
difficulty: "intermediate"
paperType: "empirical"
showToc: true
paper:
  title: "MKA: Evaluating Multimodal Knowledge Agents on end-to-end professional tasks"
  authors:
    - "Anima Singh"
    - "Suhas Yogin"
    - "Weicheng Kuo"
    - "Ivor Rendulic"
    - "Ivan Jurin"
    - "Antoine Yang"
    - "Oran Kelly"
    - "Rohan Doshi"
    - "Hammad Ayyubi"
    - "Ioana Bica"
    - "Sergi Caelles"
    - "Matthew Conniff"
    - "Dan Graur"
    - "Anastasija Ilić"
    - "Ahmet Iscen"
    - "Chao Jia"
    - "Tomasz Kępa"
    - "Chunyuan Li"
    - "Noah Ó Donnaile"
    - "Filip Pavetic"
    - "Goran Petrovic"
    - "Khalid Salama"
    - "Zhicheng Wang"
    - "Polina Zablotskaia"
    - "Yiqian Zhang"
    - "Ming Zhao"
    - "Benjamin Caine"
    - "Mario Lučić"
    - "Melvin Johnson"
    - "Radu Soricut"
    - "Jean-Baptiste Alayrac"
  year: 2026
  venue: "Google DeepMind technical report (2026-11-10; not peer reviewed)"
  links:
    pdf: "https://storage.googleapis.com/deepmind-media/papers/mka_tech_paper.pdf"
    project: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/multimodal-knowledge-agent-benchmark/"
    code: "https://github.com/ArtificialAnalysis/Stirrup"
    dataset: "https://huggingface.co/datasets/google/multimodal-knowledge-agent"
---

<!-- paper-reading-no-body-figures: The technical report states © 2026 Google, All rights reserved; no permission to reuse its original figures was provided. -->

## The question: Can multimodal agents deliver professional work?

Many multimodal benchmarks ask whether a model can interpret one image or answer a question about a document. Professional work often takes several steps: inspect presentations and PDFs, compare charts, resolve inconsistencies, calculate values, and deliver a spreadsheet, document, or slide deck someone else can use. MKA (Multimodal Knowledge Agent) makes this end-to-end task its unit of evaluation. It measures whether an agent can work across sources and formats, rather than only whether a text answer is correct.

Google DeepMind released the report on November 10, 2026. It is a technical report, not a peer-reviewed paper. Figure 4's workforce-planning example makes the setup concrete: the agent must read workforce information from two different flowcharts, combine it, and create a spreadsheet. The challenge is not recognizing one image in isolation. It is carrying visual evidence through cross-source reasoning into a deliverable that meets the task requirements (§3, Figure 4).

This reading follows the report's design and author-reported results. The PDF states “© 2026 Google. All rights reserved.” No permission to reproduce its figures was provided, so the explanation uses prose and an original conceptual flowchart instead of copying a paper figure. The full 200-task benchmark is also not public; the public Showcase contains ten example tasks.

## From a folder of inputs to a deliverable

MKA contains 200 professional tasks across 10 industry sectors and 83 occupations, using 1,459 input files in total. The authors report that 88% of tasks require a standalone deliverable (§3, Table 1). Inputs can include documents, spreadsheets, slides, images, and web sources. A task gives the agent a folder and instructions; the agent inspects sources, uses tools, organizes information, and produces an output.

In the workforce-planning example, two flowcharts may each show part of a staffing plan. An answer based only on OCR text could miss the diagram's links, hierarchy, or grouping. Summarizing each file separately may also fail to place the combined information into the right spreadsheet rows. Success therefore depends on visual interpretation, source integration, tool use, and deliverable quality. That is the methodological point of the example, not a claim that every benchmark task needs the same visual reasoning.

```mermaid
flowchart LR
  A[Files in multiple formats] --> B[Agent inspection and visual reading]
  B --> C[Cross-source synthesis and calculation]
  C --> D[Document or spreadsheet deliverable]
  D --> E[Scoring against task criteria]
```

This is an original conceptual summary of the task flow, not a paper figure; individual tasks need not follow exactly these steps.

Imagine the agent misreads an arrow in Figure 4 and assigns a role to the wrong department. Every sum could be correct and the staffing plan would still be wrong. Even if the agent reads both charts correctly, it could leave a required column out of the spreadsheet. These are illustrative failures. The authors did not publish a run log or a separate failure analysis for this task.

## WSR and Climb: more than one aggregate score

Each task is described by explicit scoring criteria. Evaluators check the deliverable against those criteria and aggregate the results into a weighted satisfaction rate (WSR). For example, a staffing plan could cover most shifts but miss a critical handoff. The penalty depends on the weight assigned to that requirement. It is neither the fraction of tasks completed nor a user-satisfaction survey. Overall WSR covers all criteria. Climb WSR focuses on criteria that a panel of earlier models did not solve consistently, concentrating comparisons on the frontier capabilities the benchmark is designed to probe (§3.2, Tables 2–3).

The authors ran each of four earlier models three times. For a criterion to count as Regression, every model had to pass it in at least two of its three runs. If three models passed every time but the fourth passed only once, the criterion went into Climb. Tasks that consistently exhausted the panel’s context windows went entirely into Climb. The split yielded 6,396 Regression criteria across 180 tasks and 7,888 Climb criteria across all 200 tasks. These labels depend on the panel and threshold (Section 3.2).

| Measure | Question it answers | What it does not directly mean |
| --- | --- | --- |
| Overall WSR | How much of the weighted task criteria does the model satisfy? | Full-task success rate or productivity gain |
| Climb WSR | How much of the weighted criteria not consistently solved by the panel does it satisfy? | General reasoning ability or superiority at every job |
| Regression WSR | How much of the weighted criteria already handled consistently by the panel does it satisfy? | Tasks that no longer need evaluation |

> **Huahua's engineering note**: WSR aggregates weighted criteria; read which high-weight requirements were missed alongside the score.

Representative results in Table 3 report Fable 5.2 at 56.56% Climb WSR and 73.26% Overall WSR; Gemini 4 Carbon at 54.34% and 71.89%; Claude Opus at 53.01% and 70.98%; and GPT-6 Astra at 50.24% and 69.34%. These are author-reported results under one benchmark setup. They do not establish a general ranking for office work or overall product quality. Each model ran only once per task, so the study does not estimate variation across repeated agent runs.

Suppose the rubric gives far more weight to correct staffing totals than to column labels. Getting every label right may not make up for putting someone in the wrong department. The same spreadsheet can have both Climb and Regression criteria.

Choosing a model for your team also depends on how often you do each task, what errors cost, who reviews the output, and which data and tools the agent may access.

The 200 tasks span many occupations, but their mix may differ from your workload. The 88% figure describes how often the task requires a standalone deliverable. It tells us nothing about how many clients would accept the results.

## Evidence map: what the results support and what remains inference

**Directly supported by the paper:** Table 1 describes task scale and deliverable types; Table 3 reports model WSR across Overall, Climb, and Regression criteria; Table 5 compares Gemini 4 Carbon with and without its vision tool, including score, token, and turn changes; §6 describes limits such as one run per task, grader scope, and the single-model vision ablation. These are measurements in the authors' reported setup.

**Authors' claim:** MKA moves evaluation toward multimodal, end-to-end professional work, looking beyond text question answering to how agents handle realistic input formats and deliverables. Task counts, model comparisons, and the ablation provide empirical support, but do not show that the benchmark covers every occupation or task.

**Bloss0m engineering inference:** Retaining sources, tool traces, calculations, and deliverables together could help a team locate an agent's error type. This is an implication drawn from MKA's evaluation design; the paper does not directly compare whether preserving full traces improves debugging in production systems.

## A vision ablation shows that task mix matters

The authors ablated the vision tool on Gemini 4 Carbon. Removing `view_image` reduced MKA Climb WSR by 5.94 percentage points and Overall WSR by 4.58 percentage points. The number of turns rose to 1.28× the original, output tokens to 1.40×, and input tokens to 1.85× (§4.3, Table 5). This supports a specific observation: in MKA's tasks and this agent setup, direct access to images and charts helped performance and may have reduced the cost of text-based workarounds.

The same tool removal changed GDPval Overall WSR by only 0.08 percentage points, which the authors describe as not significant. That comparison matters: vision tools do not yield the same benefit on every benchmark. MKA includes multi-source tasks that rely on visual information; a benchmark centered on other work may show a different effect. This ablation covers only Gemini 4 Carbon and cannot establish the effect for other models or all vision tools.

The average score cannot tell us which images, tasks, or reasoning steps account for the difference. To decide where vision matters, group your own tasks by type and test each group with and without the tool.

The table's scores are weighted criterion rates; turns and tokens are cost observations. They are not elapsed time, monetary cost, or human completion time. Prices, parallel execution, and the cost of reviewing deliverables would need separate measurement. Accuracy or token use alone cannot show which setup is more economical for a particular team.



For implementers, the ablation also raises an interface question: if an agent receives only OCR text, flowchart arrows, spatial layout, and grouping may already be lost at input time. If it can call a vision tool, a team still needs to check which image it inspected, whether it examined important regions closely, and whether the resulting notes retain their source. These are design checks suggested by the task format. MKA does not compare OCR systems or vision tools individually, so they should not be presented as practices validated by the paper.

## How scoring connects the deliverable to the conclusion

MKA evaluates outputs with task-specific rubrics and aggregates criterion outcomes through an automated grading process (§3.2). The authors report a human–automated agreement study on 50 tasks and describe how they sampled and compared judgments. This is a bounded check on the grader, not proof that every criterion across all 200 tasks and domains is equally reliable. The report also notes that presentation can affect evaluation and some formats or content need more nuanced judgment (§5).

For example, will the grader consistently catch a missing column? Checking 50 tasks helps measure agreement with human reviewers, but both could still be applying an ambiguous rubric.



### Reproduction and generalization boundaries

The complete 200-task MKA set is not public. Google DeepMind provides a ten-task Showcase that illustrates the task style but cannot reconstruct the full benchmark distribution or reproduce its aggregate scores. The Stirrup harness used by the paper has public code, and Artificial Analysis says it independently evaluates MKA with the same harness. These resources support partial method inspection and external evaluation, but they are not an independent rerun on the complete private test set.

Several limitations directly affect interpretation (§6): each model ran once per task, so the reported confidence intervals reflect task sampling rather than run-to-run agent variation; the automated grader may make errors; the vision ablation covered one model; and internet access in the sandbox may let an agent obtain information beyond the supplied folder. The scores can compare the reported setups, but they cannot quantify repeated-run reliability or prove that an agent relied only on task inputs.

As of November 16, 2026, the public Showcase dataset is accessible, marked Apache 2.0, and contains ten tasks; the Stirrup code repository is public, and the report records version v0.2.1. These resources let readers inspect some tasks and the execution framework, but they do not include the full 200-task evaluation set or enable exact recalculation of every reported aggregate. Artificial Analysis provides an external evaluation entry point and an additional check; interpret its specific results and data availability according to its current documentation, rather than treating it as a replication on the complete private set.

## What MKA suggests for multimodal-agent engineering

MKA places image understanding inside a broader workflow question: can an agent connect visual evidence to other materials and produce an inspectable result? For system builders, that suggests an evaluation should retain more than the final text answer. Keeping source references, tool calls, calculations, and deliverables helps locate whether an error came from visual extraction, source integration, computation, or output formatting.

That is an engineering implication drawn from the paper's design, not a deployment rule tested by the authors. Before adoption, a team could use the public Showcase to understand the task shape, then build internal tests that reflect its own documents, charts, permissions, and review process. Repeated runs, human audits, and network isolation also need to be designed for the risks of the specific workflow. A benchmark score alone does not show that an agent is ready to own work independently.

When an answer misses a figure, inspect [multimodal indexing in RAG-Anything](/en/paper-reading/03-rag-anything/), then use [Agentic RAG failure attribution](/en/paper-reading/57-agentic-rag-causal-failure-attribution/) to locate where evidence was lost.

## Primary sources and further reading

- [MKA technical report PDF](https://storage.googleapis.com/deepmind-media/papers/mka_tech_paper.pdf), Google DeepMind, 2026-11-10, §§3, Tables 1–3, §4.3/Table 5, §6.
- [Google DeepMind project overview](https://blog.google/innovation-and-ai/models-and-research/gemini-models/multimodal-knowledge-agent-benchmark/), introducing MKA and its public examples.
- [Public MKA Showcase dataset](https://huggingface.co/datasets/google/multimodal-knowledge-agent), ten example tasks; not the full 200-task test set.
- [Stirrup evaluation harness](https://github.com/ArtificialAnalysis/Stirrup), the agent execution tool used by the paper; the report records version v0.2.1.
- [Artificial Analysis MKA evaluation](https://artificialanalysis.ai/evaluations/mka), an external evaluation entry point; interpret its methods and data availability according to its own documentation.

Figure 4's workforce-planning example supplies the task context. The flowchart in this article is an original conceptual illustration based on the report, not a reproduction of its figure. Because the report reserves all rights, no original paper figures are embedded here.
