---
title: "MemGPT: How Language Models Manage a Limited Context Window"
description: "A deep read of Packer et al., arXiv:2310.08560 v2: finite context as RAM, OS-like tiers, and function-mediated paging. DMR moves GPT-4 from 32.1% to 92.5%; nested KV shows multi-hop lookup—not ACL memory governance."
pubDate: 2026-08-27
updatedDate: 2026-08-27
tldr:
  - "MemGPT borrows paging from operating systems. The model uses function calls to decide what stays in the context window, what goes into external storage, and what to retrieve later."
  - "Deep Memory Retrieval (Table 2): GPT-4 fixed-context 32.1% → +MemGPT 92.5%; GPT-4 Turbo 35.3% → 93.4%. That is an MSC multi-session consistency setup, not “the same model with a longer prompt.”"
  - "Nested KV (Figure 7): fixed-context models collapse to 0% at deeper nesting; MemGPT+GPT-4 can chain lookups. Success depends on calling tools correctly and keeping the right facts in memory."
audience:
  - "Engineers who are about to solve “long-term memory” by lengthening the system prompt or keeping an unbounded transcript, and need a paged working-set design instead."
  - "Leads who must place MemGPT, Reflexion, xMemory, and Argus as context paging, across-trial verbal reflection, hierarchical retrieval construction, and durable runtime governance."
tags: ["Paper Reading", "Agent Systems", "Agent Memory", "Context Management", "Tool Use"]
image: "/paperReading/28-memgpt-context-as-memory-paging/title_image.webp"
field: "AI Engineering"
difficulty: "intermediate"
showToc: true
topics:
  - agent-memory-adaptation
  - tool-use-coding-agents
paper:
  title: "MemGPT: Towards LLMs as Operating Systems"
  authors:
    - "Charles Packer"
    - "Sarah Wooders"
    - "Kevin Lin"
    - "Vivian Fang"
    - "Shishir G. Patil"
    - "Ion Stoica"
    - "Joseph E. Gonzalez"
  year: 2023
  venue: "arXiv / CoRR preprint (2310.08560 v2)"
  links:
    pdf: "https://arxiv.org/pdf/2310.08560v2"
    arxiv: "https://arxiv.org/abs/2310.08560"
    doi: "https://doi.org/10.48550/arXiv.2310.08560"
    code: "https://github.com/letta-ai/letta"
    project: "https://research.memgpt.ai"
series:
  id: "memgpt-context-as-memory-paging"
  title: "MemGPT deep reading"
  part: 1
  totalParts: 1
---

For the broader relationship among MemGPT and related methods, start from the [Agent foundations reading map](/en/blog/91-agent-method-foundation-reading-map/).

## The paper in 90 seconds

- **Problem:** Fixed-length context windows break long conversations and long-document analysis; naively lengthening transformer context raises quadratic cost, and long windows still may use middle tokens poorly.
- **Core insight:** Do not start by buying a bigger RAM stick. Treat the LLM’s prompt tokens as **main context (RAM)**, keep chat history and document stores in **external context (disk)**, and let function calls decide what to write out, retrieve, and evict—like OS virtual-memory paging.
- **Key evidence:** On Deep Memory Retrieval (Table 2), GPT-4 fixed-context accuracy is **32.1%** versus **92.5%** with MemGPT; GPT-4 Turbo moves **35.3% → 93.4%**. On Nested KV (Figure 7), fixed-context models fall to 0% at deeper nesting while MemGPT+GPT-4 keeps multi-hop lookup alive.
- **Main limitation:** The system depends on tool/function-call fidelity; the paging policy is itself an agent decision that can store or drop the wrong facts; the evidence is dialogue consistency plus sampled/synthetic document tasks—not ACL, audit, or rollback memory governance. Later Letta productization is not this paper’s experiment artifact.

Core engineering takeaway: **MemGPT's most useful contribution is treating memory management as paging over a fixed context window rather than simply adding more tokens. The OS metaphor does not by itself establish a deployable governed memory layer, and later product numbers do not belong in Table 2 or Figure 7.**

> **Huahua's take**
>
> Reflexion writes a lesson after failure and starts the next trial. MemGPT pages facts in and out of a fixed window inside a long interaction.

## Version and reading scope

This note reads [Packer et al., arXiv:2310.08560 v2](https://arxiv.org/abs/2310.08560), first posted on 2023-10-12 and revised on 2024-02-12. The PDF and [arXiv HTML](https://arxiv.org/html/2310.08560v2) are marked CC BY 4.0.

Author order follows the arXiv abstract page: Charles Packer, Sarah Wooders, Kevin Lin, Vivian Fang, Shishir G. Patil, Ion Stoica, and Joseph E. Gonzalez. Beyond the abstract, this reading examines main / external context, the function executor, the MSC / DMR / opener / DocQA / Nested KV setups, the main tables and figures, and artifact endpoints as of **2026-08-27**.

This is an **arXiv / CoRR preprint**, not a confirmed peer-reviewed proceedings version. The source TeX includes ICLR 2024 style files, but this note does not treat that as conference acceptance.

The release page is [research.memgpt.ai](https://research.memgpt.ai). As of 2026-08-27, `github.com/cpacker/MemGPT` redirects to [letta-ai/letta](https://github.com/letta-ai/letta) (Apache-2.0), while `memgpt.ai` redirects to the Letta product site. Later Letta product metrics, LoCoMo, and other memory-benchmark results are not included in these tables.

## The reader question

When a task already exceeds the model window, should engineering keep lengthening the prompt—or change **who decides what enters the window**? MemGPT’s answer is to treat finite context as a working set and let the model page through an OS-like hierarchy with tools.

**When does letting a model manage its own context improve its answers?** What happens when a tool call fails, a search misses the right passage, or the model stops a lookup too soon?

## Evidence map

| Layer | How this note uses it |
| --- | --- |
| **Paper directly supports** | Figure 3 defines system instructions / working context / FIFO plus recall / archival; Table 2 reports DMR accuracy and ROUGE-L (R); Figure 5 shows DocQA where MemGPT is less dominated by fixed-window truncation / retriever caps; Figure 7 shows Nested KV where fixed-context models collapse at deeper nesting while MemGPT+GPT-4 continues. |
| **Author claims** | Virtual context management can create the illusion of longer context without changing the underlying finite window; function chaining (`request_heartbeat`) enables multi-step retrieval; OS paging and interrupt ideas transfer to LLM agents. |
| **Not established** | Enterprise permissions, retention, audit, and rollback; correctness guarantees for paging decisions; matched open-weight numbers; product runtime SLAs. |
| **Bloss0m engineering judgment** | Implement MemGPT as a **context working-set control plane**. For across-trial verbal reflection, read [Reflexion](/en/paper-reading/27-reflexion-verbal-reinforcement/). For hierarchical memory construction and retrieval, read [xMemory](/en/paper-reading/06-Beyond-RAG-for-Agent/). For durable permissions and rollback, read [Argus](/en/paper-reading/10-argus-agentic-runtime/). |

Later sections keep numbers, author claims, and engineering judgment separate. “Improvement” means the paper’s reported setups only.

## Why the previous approach is insufficient

Section 1 states the gap cleanly. Long chats and long documents hit fixed windows first. Stretching transformer context directly pays quadratic compute and memory, and prior work cited in the paper (Lost in the Middle) shows longer windows still may fail to use middle tokens well.

By contrast, recursive summarization or truncation to “fake” longer history loses precise back-references—the fixed-context DMR baselines literally see lossy summaries of the past five sessions. On documents, stuffing a single top-$K$ list into a reader roughly caps accuracy at the retriever: a missed gold document never enters the window.

A longer window costs more to process. A summary or a single search can miss a crucial detail. MemGPT gives the model a chance to look again when it needs more information.

## Core intuition

Ignore the tables for a moment. A laptop with 8GB of RAM does not load an entire disk into memory to edit a large project. The OS keeps the active pages in RAM, leaves the rest on disk, and faults pages in when needed.

MemGPT ports that division of labor into an LLM stack:

1. **Main context ≈ RAM:** the current prompt tokens in three blocks—read-only system instructions, writable working context, and a FIFO message queue.
2. **External context ≈ disk:** recall storage (full message DB) and archival storage (arbitrary-length text / documents).
3. **Function executor:** parses model outputs into memory reads/writes/searches; `request_heartbeat=true` returns control immediately so the model can chain multi-step queries.
4. **Memory pressure:** when the queue nears a warning threshold (the paper’s example is about 70%), a system warning pushes the model to write out important facts; past the flush threshold, messages are evicted and recursively summarized.

Contrast with [Reflexion](/en/paper-reading/27-reflexion-verbal-reinforcement/): Reflexion changes **how failures become verbal experience across trials**; MemGPT changes **how a finite window keeps serving seemingly unbounded history and documents inside a long interaction**. It is also not [Argus](/en/paper-reading/10-argus-agentic-runtime/)’s durable runtime with authority and rollback—Argus is governance of a control plane; MemGPT is paging of a context window.

> **Huahua's engineering note**
>
> When marketing says “infinite context,” ask whether main context still has a hard cap. MemGPT never deletes the window limit; it turns the limit into a managed working set.

![MemGPT paper Figure 3: a fixed-context LLM processor augmented with hierarchical memory and a function executor / queue manager.](/paperReading/28-memgpt-context-as-memory-paging/paper/figure-3-architecture.webp)

*Figure 3, paper Sections 1–2: prompt tokens split into system instructions, working context, and a FIFO queue; functions move data between main context and archival/recall stores; `request_heartbeat` enables function chaining. Locatable at [Figure 3](https://arxiv.org/html/2310.08560v2#S1.F3); SVG endpoint [memgpt_system_flow_2.svg](https://arxiv.org/html/2310.08560v2/memgpt_system_flow_2.svg). From arXiv HTML / matching assets; page marked CC BY 4.0.*

## A worked example

In the paper’s synthetic Nested KV task, the value returned by one lookup may be the key for the next. Follow the model as it works its way to the final answer.

1. **Input:** The user supplies a UUID key. Storage holds 140 key–value pairs (~8k tokens, matched to the GPT-4 baseline window), and values may themselves be keys (nesting levels 0–4).
2. **Intermediate representation:** MemGPT does not dump the whole table into the prompt. The model issues storage query functions, pages results into main context, and checks whether the returned value is also a key.
3. **Model or system decision:** If it is still a key, set `request_heartbeat=true` and continue until a terminal value is confirmed. That is function chaining, not one-shot retrieval.
4. **Output:** Return the final UUID value.
5. **Likely failure point:** The model stops searching early, function arguments fail validation, or—like the GPT-3.5 fixed-context baseline—it returns the first-level value as the answer. The paper reports fixed-context GPT-3.5 at 0% by one nesting level; GPT-4 / GPT-4 Turbo at 0% by three levels; MemGPT+GPT-4 continues across depths, while MemGPT+GPT-3.5 / Turbo can still drop after about two levels when they fail to issue enough lookups.

Suppose the user says “My boyfriend’s name is James” and the model fails to save the name in working context. Once that message leaves the queue, the model has to search the full conversation if the summary also omits the name.

## Technical mechanism

### Three main-context blocks

| Block | Access | Role |
| --- | --- | --- |
| System instructions | Read-only | Control flow, memory-tier usage, function usage |
| Working context | Writable via functions | Fixed-size unstructured essentials (preferences, persona, key facts) |
| FIFO queue | Written by queue manager | Recent messages, system warnings, function I/O; eviction + summary on overflow |

### Two external stores

- **Recall storage:** full message database; searchable and re-insertable into the FIFO.
- **Archival storage:** arbitrary-length objects / documents; the paper’s default uses PostgreSQL + pgvector with `text-embedding-ada-002`, plus pagination so a single retrieval cannot overflow the window.

### Control flow

Events (user messages, capacity warnings, upload completion, schedules) → parsed into text on main context → LLM completion → function executor validates and runs → results written back. With the heartbeat flag, inference resumes immediately; otherwise the system yields until the next external event.

Operationally: more aggressive warning/flush thresholds force earlier memory writes; looser thresholds behave more like “fill then truncate.” Either way, **window size remains a hard cap**—what changes is who performs replacement inside that cap.

## How to read the evidence

Implementation details (Section 3): unless noted otherwise, `GPT-4 Turbo` = `gpt-4-1106-preview` (128k), `GPT-4` = `gpt-4-0613` (8,192), and `GPT-3.5 Turbo` = `gpt-3.5-turbo-1106` (16,385). MemGPT and baselines run on all three backbones to expose how tool-calling ability affects the system.

### DMR: cross-session consistency

**Question:** After five MSC sessions, for a narrow question that must back-reference prior dialogue, does self-directed paging beat a lossy-summary baseline?

The authors used the same MSC personas for both systems. Baseline models saw summaries of five past sessions. MemGPT could search the full history one page at a time and load relevant passages into its main context. A language model judged correctness. Because responses tended to be longer than the reference answers, the authors also measured how much of each reference the response covered using ROUGE-L recall.

**For each MSC conversation in Table 2, the deep memory retrieval (DMR) test adds a sixth session with a single question about the first five sessions.**

| Model | Accuracy ↑ | ROUGE-L (R) ↑ |
| --- | ---: | ---: |
| GPT-3.5 Turbo | 38.7% | 0.394 |
| GPT-3.5 Turbo + MemGPT | 66.9% | 0.629 |
| GPT-4 | 32.1% | 0.296 |
| GPT-4 + MemGPT | 92.5% | 0.814 |
| GPT-4 Turbo | 35.3% | 0.359 |
| GPT-4 Turbo + MemGPT | **93.4%** | **0.827** |

**Explanation:** The lift comes from “full history is searchable + the model chooses what to load,” not from a longer single prompt. Fixed-context baselines still fail precise back-reference even with summaries.

**Scope.** In DMR, a language model grades generated question–answer pairs. Adding MemGPT to GPT-4 raises accuracy from 32.1% to 92.5%, a difference of 60.4 percentage points. The comparison measures the effect of memory tools in this task and does not establish how well the system handles open-ended conversation.

### Conversation opener: engagement

**Question:** Can a new-session opener spontaneously use accumulated persona knowledge?

**Controls:** Compare against gold personas and the human opener; Table 3 reports SIM-1 / SIM-3 / SIM-H. Per the paper body, these rows are **MemGPT with different base models**, not the Table 2-style ±MemGPT contrast columns.

**Observation (Table 3):** Human SIM-1 / SIM-3 = 0.800; MemGPT+GPT-4 reaches 0.868 / 0.843; MemGPT+GPT-3.5’s SIM-H 0.817 beats the GPT-4 / Turbo variants’ SIM-H. The authors also state that storing information in working context is key for engaging openers.

**Boundary:** Similarity is not a user study; the table does not list paired no-MemGPT numbers, so do not over-claim.

### Document QA: retriever caps vs multi-round fetch

**Question:** When the reader window is limited, can multi-round archival queries beat a single top-$K$ fill?

**Controls:** Shared retriever (`text-embedding-ada-002`) for MemGPT and fixed-context baselines; late-2018 Wikipedia dump in the NaturalQuestions-Open line; 50 sampled questions; MemGPT loads the corpus into archival storage and searches with pagination.

**Observation (Figure 5):** Fixed-context curves are roughly capped by the retriever / how many documents fit; truncating documents to force more of them into the window hurts accuracy. The paper emphasizes that MemGPT is not dominated by that truncation path, and that MemGPT with GPT-4 and GPT-4 Turbo are equivalent on this task.

**Explanation:** Multi-round retrieval makes “effective context” no longer equal to “how many passages fit in one prompt.”

**Boundary:** An LLM graded a sample of just 50 questions. Figure 5 shows the trends, but the text gives no exact percentages for the individual points.

![MemGPT paper Figure 5: Document QA performance for fixed-context baselines versus MemGPT as document count / truncation changes.](/paperReading/28-memgpt-context-as-memory-paging/paper/figure-5-docqa.webp)

*Figure 5, paper Section 3: fixed-context readers are constrained by retrieval and truncation; MemGPT expands effective context via multi-round archival queries. Locatable at [Figure 5](https://arxiv.org/html/2310.08560v2#S3.F5). From arXiv v2 assets / HTML; page marked CC BY 4.0.*

### Nested KV: multi-hop stress test

**Question:** When the answer requires chaining UUID lookups, can function chaining finish the hops instead of stuffing the table into an 8k window?

**Controls:** 140 pairs, nesting levels 0–4, 30 orderings; baselines place (possibly truncated) documents in a fixed window.

**Observation (Figure 7 and prose):** GPT-3.5 hits 0% at one nesting level; GPT-4 / GPT-4 Turbo hit 0% by three levels. MemGPT+GPT-4 is unaffected by nesting depth and keeps querying; MemGPT+Turbo / 3.5 beat their baselines but can still drop after about two levels when they under-query. The prose also notes GPT-4 Turbo is stronger as a raw baseline, yet MemGPT+Turbo underperforms MemGPT+GPT-4.

**Explanation:** This measures control flow plus tool fidelity, not embedding retrieval quality alone.

**Boundary:** Synthetic UUIDs without linguistic ambiguity; success is tightly bound to whether the model keeps issuing correct queries.

![MemGPT paper Figure 7: Nested KV accuracy versus nesting depth; MemGPT+GPT-4 remains viable at deeper levels.](/paperReading/28-memgpt-context-as-memory-paging/paper/figure-7-nested-kv.webp)

*Figure 7, paper Section 3: fixed-context models collapse at deeper nesting; MemGPT+GPT-4 sustains multi-step function queries. Locatable at [Figure 7](https://arxiv.org/html/2310.08560v2#S3.F7). From arXiv v2 assets / HTML; page marked CC BY 4.0.*

## Limitations and threats to validity

Consider these limitations before adopting MemGPT.

1. **Tool-call fidelity is a single point of failure.** MemGPT is markedly weaker on GPT-3.5; early stop on Nested KV is the canonical failure.
2. **Paging policy can drop the wrong facts.** If the model saves the wrong detail when space runs low, that mistake can carry over into later answers.
3. **Primary evidence is dialogue consistency plus sampled/synthetic document tasks.** Not production permission boundaries or side-effect tests.
4. **Not enterprise memory governance.** No ACL, retention, audit, or rollback—read [Argus](/en/paper-reading/10-argus-agentic-runtime/) for that layer.
5. **Keep later benchmarks and product evidence separate.** This paper evaluates DMR, opener, DocQA, and Nested KV; later memory benchmarks and Letta product numbers do not belong to those experiments.
6. **Preprint status.** Cite the mechanism and tables carefully; do not narrate it as a confirmed conference best paper.

## Bloss0m’s engineering assessment: when does this approach fit?

MemGPT is worth considering when a task requires looking up details or following several leads across more text than fits in the window. The base model must call functions reliably, and you should be able to trace what it saves when space runs low.

When not to treat it as a construction blueprint:

- For lessons learned from failed attempts, read [Reflexion](/en/paper-reading/27-reflexion-verbal-reinforcement/).
- For within-trial thought–action interleaving, read [ReAct](/en/paper-reading/24-react-interleaved-reasoning-acting/).
- For how hierarchical memory is built and retrieved top-down, read [xMemory](/en/paper-reading/06-Beyond-RAG-for-Agent/).
- For workflow / long-horizon evaluation substrates, read [ContextWeave](/en/paper-reading/09-contextweave-workflow-benchmark/); for dynamic evidence discovery, read [DocMemo](/en/paper-reading/21-docmemo-dynamic-evidence-discovery/).
- For durable runtime permissions, verification, and rollback, read [Argus](/en/paper-reading/10-argus-agentic-runtime/). Neither a longer prompt nor one more vector store solves that control problem.
- If the base model barely emits stable function calls, or you cannot accept “the model decides what to delete,” do not ship it. Nested KV and the GPT-3.5 slice are the warnings.

> **Huahua's judgment**
>
> When the model gets a fact wrong, check what it saved in working memory and which messages it retrieved before answering. Either step can go wrong.

## Artifacts and reproducibility

Here’s what was available when I checked the links on **2026-08-27**.

- **Paper:** [arXiv abs](https://arxiv.org/abs/2310.08560), [v2 PDF](https://arxiv.org/pdf/2310.08560v2), and [HTML](https://arxiv.org/html/2310.08560v2) were accessible at the time of review. The paper is licensed under CC BY 4.0.
- **Project page:** [research.memgpt.ai](https://research.memgpt.ai) opens and links paper, Discord, GitHub, and Hugging Face.
- **Code:** The printed `github.com/cpacker/MemGPT` currently **301 →** [letta-ai/letta](https://github.com/letta-ai/letta) (Apache-2.0). The repository now tracks Letta. Reproducing the 2023 experiments requires identifying the original version and settings.
- **Data:** The paper claims release of augmented MSC, Nested KV, and ~20M Wikipedia embeddings; the HF org [huggingface.co/MemGPT](https://huggingface.co/MemGPT) opens. Which snapshot mirrors Table 2 still needs a per-card check—do not equate “org page exists” with “Table 2 is one-click reproducible.”
- **Product site:** `memgpt.ai` → [letta.com](https://www.letta.com). Product features and pricing are **not** this paper’s evidence.
- **Smallest useful reproduction:** Run one Nested KV item through query → still-a-key check → heartbeat requery while inspecting the function trace; or one DMR question checking whether recall search loaded the right session span. That validates mechanism direction only—not 93.4%.
- **Safety note:** Self-directed memory writes may retain sensitive user content; production needs retention and access policy the paper does not supply.

## Three things to remember

1. **Technical idea:** MemGPT treats finite context as RAM and uses hierarchical memory plus function-mediated paging/interrupts so the model manages its own working set.
2. **Evidence:** DMR Table 2 shows GPT-4 32.1%→92.5% and Turbo 35.3%→93.4%; Nested KV Figure 7 shows fixed-context collapse at depth while MemGPT+GPT-4 continues multi-hop lookup.
3. **Boundary:** Depends on tool-call fidelity; paging can drop the wrong facts; this is a context control plane—not enterprise memory governance and not the later Letta product scorecard.

## Further reading

MemGPT addresses how to page when the window cannot hold everything. Continue according to the question:

- For observe-reflect-plan memory streams in a multi-agent sandbox, read [Generative Agents](/en/paper-reading/36-generative-agents-interactive-simulacra/).
- For turning failures into verbal lessons across trials, read [Reflexion](/en/paper-reading/27-reflexion-verbal-reinforcement/).
- For thought interleaved with action inside one trial, read [ReAct](/en/paper-reading/24-react-interleaved-reasoning-acting/).
- For hierarchical memory construction, read [xMemory](/en/paper-reading/06-Beyond-RAG-for-Agent/).
- For durable runtime permissions and rollback, read [Argus](/en/paper-reading/10-argus-agentic-runtime/).
- For workflow evaluation or dynamic evidence discovery, read [ContextWeave](/en/paper-reading/09-contextweave-workflow-benchmark/) and [DocMemo](/en/paper-reading/21-docmemo-dynamic-evidence-discovery/).

## Primary sources

- [Packer et al., “MemGPT: Towards LLMs as Operating Systems,” arXiv:2310.08560 v2](https://arxiv.org/abs/2310.08560)
- [arXiv HTML with figure anchors](https://arxiv.org/html/2310.08560v2)
- [Project page](https://research.memgpt.ai)
- [Code lineage endpoint (Apache-2.0; redirects from cpacker/MemGPT as of 2026-08-27)](https://github.com/letta-ai/letta)
