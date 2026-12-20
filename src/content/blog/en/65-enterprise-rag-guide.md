---
title: "Enterprise RAG Guide: Retrieval Architecture, Evaluation, and Production Delivery"
mobileLead: "Use a fixed set of questions to locate the failure. Missing documents, stale versions and unsupported answers each need a different fix."
description: "A practical framework for enterprise RAG data pipelines, hybrid search, reranking, GraphRAG, agentic RAG, evaluation, access governance, failure diagnosis, and operations."
pubDate: 2026-07-18
updatedDate: 2026-12-02
revisionSummary: "Fixed section numbering, moved the Target case to the retrieval section, and connected the launch checklist to the enterprise assistant’s 100-question evaluation."
revisionAnchors:
  - 4-query-understanding-and-retrieval
  - 11-next-step--the-enterprise-assistants-100-question-evaluation
tldr:
  - "An enterprise RAG system needs to show which document version it cited, whether it was in force, and whether the person asking could read it."
  - "Retrieval, evidence, faithfulness, permissions, latency, and cost require separate evaluation."
  - "Start with a measurable hybrid RAG baseline and add graphs or agents only for proven structural or multi-hop needs."
audience:
  - "Engineering and data teams building enterprise knowledge assistants, search, or support systems"
  - "Technical leaders evaluating RAG quality, permissions, governance, and production cost"
category: "Enterprise AI"
tags: ["RAG","Enterprise AI","Agentic RAG","Architecture Patterns","Evaluation"]
cluster: "enterprise-rag"
clusterRole: "pillar"
clusterOrder: 0
kind: "guide"
showToc: true
guideVersion: "2026.07"
image: "/blog/65-enterprise-rag-guide/title_image.webp"
---
Enterprise RAG is not about letting a model see more documents. It must deliver traceable evidence to the right identity at the right time and measure whether that evidence improves the answer. A basic chunk–embed–vector-search pipeline quickly runs into permissions, versions, tables, multi-hop questions, and failures that are impossible to diagnose.

We’ll follow an employee’s account lockout question from indexing to passage selection and see where to look when the answer goes wrong.

> **Huahua in one sentence**
>
> Even if the top result says “Unlock your account,” you still need to know which kind of account it covers.

> **Huahua's engineering note**
>
> Start with a simple, measurable hybrid RAG baseline. Add GraphRAG or agentic RAG only after multi-hop, structural, or dynamic exploration needs are proven.

## 1. How is enterprise RAG different?

Enterprise settings add at least five requirements:

- **Permission consistency:** results must honor user, group, tenant, and source-system access.
- **Version and freshness:** obsolete, duplicate, or withdrawn documents must stop affecting answers.
- **Traceability:** answers identify the exact passage, version, and ingestion time used.
- **Evaluation:** teams can distinguish missing retrieval, bad ranking, context failure, and generation error.
- **Operations:** latency, cost, update frequency, and service levels are explicit trade-offs.

Enterprise RAG therefore sits at the intersection of search, data engineering, LLM applications, security, and platform operations.

## 2. Trace one question through a changing knowledge base

Here is an **illustrative scenario**, not a production benchmark:

> An employee uses a company-managed laptop, has a confirmed account lockout, and is enrolled in self-service recovery. They ask, "What is my first step?"

Search may return a current SOP, a superseded policy, and instructions for a different local-network account. All three are semantically related. The answer, however, depends on **account type, employee eligibility, device conditions, event date, and policy effective date**.

RAG must establish identity and time conditions, retrieve only authorized sources, validate the controlling policy, and ask a clarification question when necessary. Treating a similar passage as an executable instruction is the dangerous shortcut this guide seeks to avoid.

## 3. The complete RAG pipeline<span id="2-the-complete-rag-pipeline"></span>

### 1. Sources and ingestion

Create a source inventory with ownership, sensitivity, update method, usable fields, and deletion behavior. Preserve source URL, document ID, version, timestamp, and ACL at ingestion. Governance is difficult to reconstruct after those fields are lost.

### 2. Parsing and chunking

Chunking should follow document structure and use. Titles, sections, tables, code, and page locations belong in metadata. Fixed token windows are only a baseline: chunks that are too small lose context, while oversized chunks reduce precision and waste tokens.

### 3. Indexing

Enterprise search usually keeps lexical and vector indexes. Lexical retrieval handles product codes, exact strings, and proper nouns; vector retrieval handles semantic similarity across different wording. Add a knowledge graph only when structural relations or multi-hop questions justify it.

### 4. Query understanding and retrieval

Resolve language, abbreviations, time range, and required filters before searching. Hybrid search should fuse results with a measurable method, not simply add retrievers. Query rewriting must preserve the original intent rather than turn the request into a different question.

Use [Target’s retail product search case](/en/blog/127-target-retail-product-search/) to compare what lexical retrieval, vector retrieval, and candidate fusion contribute. The case measures product search. Use your own question set to evaluate the quality of generated answers.

### 5. Reranking and context assembly

A reranker addresses relevant documents in the wrong order. Context assembly deduplicates passages, covers distinct subquestions, respects the token budget, and preserves citations. A larger top-k can reduce quality by burying the strongest evidence in noise.

### 6. Generation and answer policy

The prompt should require answers from permitted evidence, preserve citations, and state when evidence is missing or contradictory. High-risk domains may need rule-based checks or human approval after generation.

### 7. Feedback and evaluation

Within privacy constraints, retain retrieved candidates, reranking scores, final context, citations, and feedback. Without this trace, changing a model, index, or prompt cannot be tied to a specific improvement.

## 4. Choosing a RAG architecture<span id="3-choosing-a-rag-architecture"></span>

| Architecture | Best fit | Primary cost |
| --- | --- | --- |
| Vector RAG | Semantic questions over relatively uniform content | Can miss exact terms and filters |
| Hybrid RAG | Most enterprise document and search use cases | Requires fusion, filtering, and reranking |
| GraphRAG | Dense relationships, multi-hop reasoning, global summaries | Higher graph construction and update cost |
| Agentic RAG | Dynamic source selection, decomposition, iterative verification | Higher latency, cost, and path variability |
| Multimodal RAG | Evidence lives in figures, layout, or images | More complex parsing, indexing, and evaluation |

The default should be hybrid retrieval with a reranker. Add graph, agent, or multimodal capabilities only when evaluation proves that relationships, cross-source planning, or visual evidence are the bottleneck.

## 5. Knowledge change and index release are separate concerns<span id="4-knowledge-change-and-index-release-are-separate-concerns"></span>

The common "document → chunk → embedding → index" diagram omits a vital boundary: **successfully indexed does not mean reviewed and approved**, especially for policies with effective dates and exceptions.

| Layer | Required object | Acceptance question |
| --- | --- | --- |
| Source | Document ID, version, ACL, owner, effective date | Is the source valid and accessible? |
| Knowledge draft | Evidence spans, extracted facts, conditions, conflicts, citations | Were exceptions and constraints retained? |
| Review | Change list, unresolved conflicts, reviewer, decision time | May AI-generated content be released? |
| Release | Knowledge version, index pointer, published batch, rollback target | Is the agent reading a published snapshot? |

A practical option is `build → validate → publish`: create a candidate index, run access-control, effective-date, and frozen regression tests, then switch the production query pointer. Keep the previous Release active if validation fails.

This is a **governance architecture recommendation**, not a claim that every RAG product includes knowledge compilation or approvals. Compare the synthetic policy-change exercise in [LLM Wiki knowledge change validation](/en/blog/143-llm-wiki-knowledge-change-validation/).

## 6. What should RAG evaluation measure?<span id="4-what-should-rag-evaluation-measure"></span>

Do not reduce quality to whether an answer “looks good.” Evaluate five layers:

1. **Retrieval:** Recall@k, MRR, nDCG, and whether required evidence enters the candidate set.
2. **Context:** relevance, completeness, duplication, and token-budget efficiency.
3. **Answer:** correctness, faithfulness, completeness, citation coverage, and refusal quality.
4. **Security:** ACL leakage, cross-tenant access, sensitive content, and prompt-injection resistance.
5. **Operations:** P50/P95 latency, query cost, index freshness, and error rate.

Sample evaluation cases from real work. Include direct lookup, multi-hop, time-sensitive, table, same-name entity, unanswerable, and unauthorized questions. LLM judges can assist subjective scoring, but humans must calibrate samples and high-risk cases.

### A score needs a denominator, rubric, and scope

Even with 100 questions, a **98% weighted score** does not mean **98 fully correct answers**. Report strict passes and partial credit separately. Full-workflow P95 latency and the average for a fast FAQ route are also different measurement scopes.

Treat **hard gates** (cross-tenant access, authorization breaches, unsafe high-impact actions) separately from **quality thresholds** (recall, faithfulness, latency, cost, freshness). Freeze questions and source versions when comparing retrievers or models, or the apparent improvement may come from a changed test rather than a better system.

## 7. Access control and knowledge governance<span id="5-access-control-and-knowledge-governance"></span>

Apply ACLs during retrieval instead of fetching everything and asking the model to ignore forbidden content. Indexes must synchronize deletions and permission changes. Cache keys must include tenant and authorization scope. Citation pages must authorize again so a safe answer cannot link to an exposed source.

Every chunk should retain source, version, owner, ingestion time, expiry, language, structural location, and allowed principals. Highly sensitive collections may require separate indexes, encryption keys, or service boundaries.

## 8. Diagnosing common failures<span id="6-diagnosing-common-failures"></span>

| Symptom | Inspect first | Common direction |
| --- | --- | --- |
| A known document is absent | Ingestion, parsing, filters, freshness | Repair the data pipeline before the prompt |
| Relevant content is found but the answer is wrong | Reranking, context, generation trace | Improve reranking, deduplication, or policy |
| Proper nouns are frequently missed | Lexical hits and query normalization | Add hybrid retrieval, dictionaries, exact filters |
| Multi-hop answers are incomplete | Subquestion and source coverage | Decomposition, graph, or agentic RAG |
| The answer confuses a corporate account with a local network account and gives the wrong recovery steps | Check for passages about both systems in the same context | Check which documents apply and retain only relevant passages. See [Agentic RAG](/en/blog/07-agentic-rag/) |
| Citations use an obsolete version | Version metadata and deletion sync | Add validity windows and authoritative-source rules |
| Latency or cost is excessive | Stage timing and token use | Cache, reduce candidates, parallelize, route models |

Find the failing layer before changing its component. A larger model often hides a data or retrieval defect while raising cost.

## 9. A path from PoC to production<span id="7-a-path-from-poc-to-production"></span>

1. Select one knowledge domain and 50–200 representative questions.
2. Establish lexical, vector, and hybrid baselines; measure retrieval and answers separately.
3. Connect source versions and ACLs; test deletion, changes, and tenant isolation.
4. Add reranking, citations, and abstention when evidence is insufficient.
5. Classify errors through traces and upgrade architecture only for proven bottlenecks.
6. Set launch gates for quality, P95 latency, cost per query, and index freshness.

## 10. Limits and trade-offs<span id="9-limits-and-trade-offs"></span>

RAG cannot turn low-quality, contradictory, or ungoverned knowledge into reliable truth, nor guarantee that a model reasons correctly from good evidence. More complex architectures cover more cases but increase update, evaluation, and operational cost.

The sustainable approach is to **establish data, permissions, baselines, and evaluation first, then use observed failures to justify GraphRAG, agentic RAG, or a larger model.**

## 11. Next step — the enterprise assistant’s 100-question evaluation<span id="8-topic-reading-path"></span>

When you’re setting launch criteria for your own knowledge domain, read the [Agentic RAG enterprise knowledge assistant case study](/en/projects/agentic-rag/#14-evaluation-and-convergence-from-usable-to-freezable). Its evaluation section shows how the team froze its question set, distinguished fully and partially correct answers, and analyzed errors. Use the method to decide which question types and thresholds fit your own system.

The v22 quality evaluation used 100 fixed questions covering internal IT and processes. It recorded 96 fully correct answers and four partially correct answers, giving a 98% weighted score. A later run of the rule-first direct workflow averaged about 2.6 seconds. Read each result in the context of its version, scoring rules, and test path.

To see what the timing test covers, try the [FAQ routing exercise](/en/slides/rag/#3). Pick the questions you would send straight to a rule, then check [the measured trade-off](/en/blog/157-rag-rule-first-routing/). Pay particular attention to the question where changing a single verb changes the route.

## 12. Method sources<span id="10-method-sources"></span>

- [Dense Passage Retrieval (Karpukhin et al.)](https://arxiv.org/abs/2004.04906): the dual-encoder baseline for dense retrieval.
- [Retrieval-Augmented Generation (Lewis et al.)](https://arxiv.org/abs/2005.11401): the original architecture combining retrieval and generation.
- [Self-RAG (Asai et al.)](https://arxiv.org/abs/2310.11511): reflection tokens for retrieval decisions and evidence critique.
- [Microsoft GraphRAG](https://github.com/microsoft/graphrag): Microsoft's official graph-structured implementation for global questions and community summaries.
