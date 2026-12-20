---
title: "Efficient Academic Paper Reading: The Three-Pass Approach"
mobileLead: "Spend five to ten minutes checking the question and conclusion. Read the evidence on a second pass and reconstruct the method before using it."
description: "Use S. Keshav’s three-pass approach and Mu Li’s advice on reading figures to screen papers, evaluate experiments, and plan a literature review."

pubDate: 2026-03-18
updatedDate: 2026-08-29
tldr:
  - "Decide whether to continue on the first pass, check the method and evidence on the second, and reconstruct the experiment on the third."
  - "For a literature review, start with 3–5 recent papers and follow recurring citations to find studies worth reading closely."
audience:
  - "Students and engineers reading research papers, reviewing the literature, or reproducing experiments"

category: "Practice Notes"
tags: ["AI","Research","Productivity"]
image: "/blog/08-efficient-paper-reading-three-pass/title_image.webp"
subtitle: "A checklist for screening papers and reconstructing experiments"
kind: guide
showToc: true
---
Have you ever finished a paper, closed your laptop, and realized you couldn’t explain what the authors had solved? Next time, start with a question. Do you need to know what the paper is about, or are you planning to reproduce the work?

This guide pairs S. Keshav’s three-pass approach from *How to Read a Paper* with Mu Li’s advice on reading figures and tables. At the end of each pass, decide whether to keep reading.

> **Huahua in one sentence**
>
> Meow! Found out on the first pass that the paper isn’t relevant? You just saved yourself an afternoon.
>
> **Huahua's engineering note**
>
> Write down where you stopped and why. When the same citation turns up again, you can pick up where you left off.

## How many passes do you need?

- **First pass (5–10 minutes)**. Identify the research question and decide whether it matters for your work.
- **Second pass (30–60 minutes)**. Understand the method, experiments, and comparisons well enough to explain them without notes.
- **Third pass (1–5 hours)**. Reconstruct the experiment step by step, looking for hidden assumptions and missing details.

## First pass: check relevance in 5–10 minutes

The first pass involves only four tasks (Keshav's version):

- **Read the title, abstract, and introduction**
- **Scan section and sub-section headings** (skip the main text for now)
- **Read the conclusion/discussion**
- **Scan the references** (mentally tick off familiar ones, and note down unfamiliar but frequently occurring ones)

After doing this, force yourself to answer Keshav's "Five Cs":

- **Category**: What type of paper is this? A measurement? System? Analysis? New method? Prototype implementation?
- **Context**: Which works does it follow? What theories or common setups does it use?
- **Correctness**: Do the assumptions seem reasonable? Do the settings deviate from reality?
- **Contributions**: What does it actually add? A new method, dataset, observation, or engineering integration?
- **Clarity**: Is it well-written? Are the key definitions clear?

### What to write down after the first pass

Leave 3–5 sentences in your notes:

- **One-sentence summary**: What problem is this paper solving, and how do the authors approach it?
- **What makes it great**: The most critical result or highlight (could be a figure or a table).
- **Should I continue**: Stop here, read again, or plan to reproduce the experiment.

> The reminder from Mu Li's version is crucial: the task of the first pass is to "judge relevance," not to "understand it completely."

## Second pass: check the evidence in 30–60 minutes

The principle of the second pass is: **Walk through the paper from beginning to end, but deliberately ignore the most detailed proofs and derivations**, focusing your attention on the "chain of evidence."

Try these two exercises.

- **Label what each paragraph is doing with one sentence**: The introduction sets the problem, the method proposes a solution, the experiments validate it, and related work positions it.
- **Understand all key figures and tables**:
  - What do the x-axis and y-axis represent?
  - What setup does each point/line represent?
  - Are there error bars, control groups, or ablation studies?
  - How much does it differ from the baseline? Is the difference stable?

Mark the references you need to follow up on.

- Terminology, setups, or datasets you don't understand usually have sources in the references.
- If the paper is too difficult, try reading the earlier paper that introduced the method.

### What to write down after the second pass

After the second pass, you should be able to clearly explain without looking at your notes:

- **Problem definition**: Inputs/outputs, evaluation metrics, constraints.
- **Method outline**: What modules make up the method? What does each module solve?
- **Evidence summary**: Which three figures or two tables best support its claims?
- **Failures and limitations**: What limitations do the authors acknowledge? What do you think they missed?

## Third pass: reconstruct the experiment

Keshav's definition of the third pass is very precise: **Pretend you are going to re-implement what the authors did**. You don't necessarily have to write code, but you need to walk through it in your mind:

- If I were to use the same assumptions and data, how would I run the experiments?
- Which details are not clearly written and require guessing?
- Which parts seem obvious but are actually critical assumptions?

Mu Li's version is even more straightforward: the third pass requires you to "know what every sentence is doing" and be able to propose:

- **If I were to do it**: How would I implement it? How would I design the control group?
- **Can it be better**: Which parts could be stronger if modified? Which parts are actually unstable?

### What to write down after the third pass

Organize your notes into three sections.

- **Reproducibility checklist**: Data, preprocessing, models, training details, hyperparameters, hardware, evaluation.
- **Assumptions list**: What assumptions does each key conclusion rely on? Do the assumptions hold in your scenario?
- **Ideas for future work**: List 2–5 specific ways to extend the work.

## One-Page Checklist (Ready to Copy)

### First Pass (5–10 Minutes)

- [ ] I can state the problem this paper is solving in one sentence.
- [ ] I can name its three keywords (method/data/task).
- [ ] I can point out its main contribution (not the result).
- [ ] I can explain why I chose to stop or keep reading.

### Second Pass (30–60 Minutes)

- [ ] I can draw the workflow of the method (even just a block diagram).
- [ ] I understand the x/y axes and control groups of every key figure/table.
- [ ] I can explain the experimental design to someone else in 1 minute.
- [ ] I have circled 1–5 must-read references to catch up on.

### Third Pass (1–5 Hours)

- [ ] I can list the complete reproduction steps and missing information.
- [ ] I can point out at least 3 implicit assumptions or potential loopholes.
- [ ] I can propose at least 2 specific improvements or extended experiments.

## Doing Literature Surveys with the Three-Pass Approach: Converge First, Then Expand

Keshav also extends the three-pass approach to literature surveys. A simplified, actionable version is:

- **First, find 3–5 recent and relevant papers**: Only do the first pass for each to quickly gauge the research landscape.
- **Read their related work**: Look for repeatedly cited references and author names.
- **Identify the key papers**: List those frequently cited papers as candidates for the second/third pass.
- **Iterate when necessary**: If you find everyone is citing a work you haven't read, add it to your list and do a first pass on it.

## Try a 10-minute first pass

Write a short note using the Five Cs. Finish with “I’ll keep reading because…” or “I’ll stop here because…”. A specific reason will help you remember how the paper relates to your work when you revisit it.

For examples, browse [Paper Reading](/en/paper-reading/). Since 2026, each new article has covered one paper’s method, evidence, and limitations together. The earlier AlexNet review still has [part one](/en/paper-reading/01-alexnet-paper-reading-part-1/) and [part two](/en/paper-reading/02-alexnet-paper-reading-part-2/).

## Original Sources

- S. Keshav. *How to Read a Paper*. (Proposed the three-pass approach and Five Cs)
  - Reference link: [How to Read a Paper (University of Waterloo)](https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf)
- [How Mu Li Reads Papers](https://www.bilibili.com/video/BV1H44y1t75x?spm_id_from=333.788.videopod.sections&vd_source=a7e865d522e259242df4f313c5004cc9)

## Practice with this site's reading paths

- Use the [AI Agent method foundations map](/en/blog/91-agent-method-foundation-reading-map/) to identify how research questions build on one another.
- Use the [RAG method foundations map](/en/blog/92-rag-method-foundation-reading-map/) to compare control points across retrieval, generation, and evaluation.
- Or choose a topic path from the [paper-reading hub](/en/paper-reading/), complete a first pass, and decide whether the paper deserves deeper work.
