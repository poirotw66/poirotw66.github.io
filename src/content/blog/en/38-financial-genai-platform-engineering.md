---
title: "Financial GenAI Platform Engineering: Building Operational Agentic AI with Cloud-Native Architecture"
mobileLead: "Trace one request before launch. The record should show who could access the data, which evidence supported the answer and when to decline."
description: "How an internal IT support system retrieves evidence, checks access, and decides when to decline. A 100-question benchmark compares three retrieval workflows."
pubDate: 2026-07-01
updatedDate: 2026-10-19
tldr:
  - "Financial AI deployment depends on putting access, evidence validation, refusal, and auditability into one observable workflow."
  - "A first-party IT knowledge case illustrates Cloud Native Runtime, MCP, and Agentic RAG; its results do not generalize to high-risk financial decisions."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["Enterprise AI","Architecture Patterns","MCP","Agentic RAG","Cloud Native"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 1
kind: guide
showToc: true
subtitle: "When a field technician needs help, how does the system find the right support team?"
image: "/blog/38-financial-genai-platform-engineering/title_image.webp"
---
A field technician at a client's office sees a connection error and asks by voice, “Who handles this error?” A few seconds later, the assistant reads out an extension number. Can the operations team tell which manual supplied that number, whether it was current, and whether the technician had permission to read it?

This internal IT support case comes from my Cloud Summit presentation. I follow a request through a cloud service to show how it routes work, calls tools, checks evidence, and decides when a person needs to take over. The case covers routine IT questions. It does not evaluate automated trading or loan decisions.

> **Huahua's engineering note**
>
> A proof of concept (PoC) can show whether the model completes a task. Before release, try reconstructing a failed request from the logs. Check how the service stops, recovers, and preserves an audit trail.

For access control across systems and the division of responsibilities, see the next article, [Financial-Grade Enterprise Agentic AI Architecture Design](/en/blog/39-enterprise-agentic-ai-governance/).

## Slide PDF

- [Download PDF: Financial GenAI Platform Engineering](/blog/38-financial-genai-platform-engineering/slides.pdf)

<div
  data-pdf-viewer
  data-src="/blog/38-financial-genai-platform-engineering/slides.pdf"
  data-title="Financial GenAI Platform Engineering"
  data-height="800px"
></div>

> **Huahua in one sentence**
>
> The support team changed last month. Can you tell which version of the directory the agent just used? 🐾

## Three checks before launch

The technician has little time to search manuals. The service needs to find the right procedure in seconds and know what to ask next if the error code is ambiguous. That creates three operational requirements.

| Condition | Challenge | What the platform needs to answer |
| ---- | ---- | -------------- |
| **Integration** | Knowledge bases, permissions, ITSM, M365, and process documents are siloed | Can the Agent call enterprise systems and knowledge sources in a consistent manner? |
| **Real-time Performance** | Voice and field operations cannot tolerate a wait of over ten seconds | How can retrieval, validation, and rewriting in high-quality RAG be completed within acceptable latency? |
| **Compliance** | Auditing asks "why did it answer this way?" | What data was checked, what tools were called, and is it trackable and replayable? |

## Why a successful demo can stall

If every new use case requires its own API integration, maintenance costs quickly add up. Once the integration works, generating an answer immediately after retrieval can still send a technician to the manual for the wrong device. Without a record of the documents and tools used, engineers and auditors may struggle to find where the error occurred.

## Three layers of the cloud runtime

### 1. Check each entry point

A web application, Teams connector, and mobile voice service may use different gateways. Each needs to authenticate the caller, check permissions, and enforce quotas and rate limits.

### 2. Route the request

An **agent orchestrator** runs on Cloud Run or a similar container runtime. It routes requests by intent, coordinates agents, checks retrieved context, and generates replies. It connects to a hybrid search service for evidence and an **MCP tool hub** for internal tools.

### 3. Monitor the service and preserve the evidence

Set service-level objectives (SLOs) and collect traces from the first day. Track four measures.

- **Latency.** Can a technician get an answer quickly enough during a voice interaction?
- **Error rate.** How often do requests fail?
- **Refusals by reason.** Separate missing evidence and denied access from cases where the system incorrectly declined a valid request.
- **Trace completeness.** Can the team reconstruct key decisions and authorization checks after sensitive information has been masked?

## How MCP helps teams share tools

The Model Context Protocol (MCP) gives agents a common interface to internal systems, M365, databases, and IT workflows. Teams can reuse an integration across projects.

The platform still has to check authorization and record the trace ID, caller, tool name, parameter summary, authorization outcome, and errors. Keep unnecessary sensitive data out of the logs.

## How we find the right evidence

IT documentation includes text-heavy PDFs, scanned manuals, tables, and error codes. We use a fast text parser for digital documents and a vision API for scans. Semantic chunking helps keep a procedure and its conditions together.

**Embeddings** match requests to passages with similar meaning even when the wording differs. **BM25** helps with exact system names, procedure codes, and technical terms. We combine the rankings with **reciprocal rank fusion (RRF)**.

## When should the agent search again?

A manual can contain the right error code but describe a different device. In our **agentic RAG** workflow, the agent first selects a source and runs hybrid search. It then checks whether the evidence applies to the question.

- If the evidence is sufficient, traceable, and within the caller's permissions, answer.
- If records are incomplete or disagree, rewrite the query and search again. If uncertainty remains, ask for the missing details or decline.
- If the task carries high risk, hand it to a person.

A trace links the question, sources, tool calls, and decision for later review. See [Agentic RAG: Vector Search Meets Agentic Reasoning](/en/blog/07-agentic-rag/) for the retrieval design.

## How we scored the answers

We used a 100-question RAG benchmark with four possible outcomes.

| Level | Definition |
| ---- | ---- |
| **Correct** | Complete hit, no incorrect information |
| **Partially Correct** | Direction is correct but details are insufficient (counted in weighted accuracy rate) |
| **Correctly Refused** | Clearly refused when evidence is insufficient or it should not answer—this is safe behavior, not a failure |
| **Incorrect or Unsafe** | Inconsistent with correct answers, misquoted, or answered when it shouldn't have—**zero tolerance** |

## Results on internal IT questions

The benchmark included common questions, paraphrases, requests the system should decline, misleading prompts, and edge cases. It covered routine IT work with well-defined procedures.

| Metric | Result |
| ---- | ---- |
| Weighted Accuracy Rate | **98%** |
| Strict Correctness Rate | **96%** (96 completely correct, 4 partially correct) |
| Incorrect or Unsafe Answers | **0 questions** |
| Complete Agentic Workflow Avg Latency | **3.56 seconds** |
| P95 Latency | **6.19 seconds** (including retrieval, validation, rewriting, refusal judgment, and Trace) |

Here is how the three configurations compared on the same questions.

| Setup | Accuracy Rate |
| ---- | ------ |
| Naive RAG | 87% |
| Hybrid Search Only | 83.5% |
| Complete Agentic RAG | **98%** |

Hybrid search alone scored below basic RAG in this comparison. To understand why, keep the questions, scoring rules, index, and software versions fixed. Then measure whether retrieval found the evidence, whether validation caught irrelevant material, and whether the system declined when it should.

The [Agentic RAG Engineering Case](/en/projects/agentic-rag/) documents one failure in v2.2. A missing state check allowed placeholder values from a Swagger filter to reach the generation step. Validating the retrieved context and applying routing rules first corrected that problem.

Common FAQs can take a shorter path, while ambiguous questions and permission checks may need the full workflow. Both paths need traces so the team can catch routing mistakes.

### What the extra checks cost

1. **Time and tokens.** Routing, validation, and retries add model calls. Measure end-to-end latency alongside accuracy and inference costs.
2. **Maintenance.** Hybrid search requires a vector index such as pgvector and a keyword index for BM25. Teams also maintain RRF weights and prompt versions.
3. **Debugging.** Each branch needs defined failure handling. Investigating an error may require matching retrieval logs to tool traces and model calls.

### What this case does not establish

- **Channel interoperability:** Web, Teams, and voice are architectural entry patterns, not proof of one deployment's end-to-end testing across all three.
- **Universal safety:** Zero unsafe outcomes on 100 frozen cases do not replace prompt injection, ACL, tenant-isolation, or revocation tests.
- **Latency transferability:** Mean 3.56 seconds and P95 6.19 seconds describe the measured workflow, not a different model, corpus, or concurrent load.
- **Knowledge publication:** Source citations and traces do not approve draft knowledge. Versioning, effective dates, review, publish, and rollback remain separate governance controls.

These are **proposed acceptance checks derived from the case**, not completed production or penetration tests.

## When is a multistep workflow worth it?

For a static FAQ that requires a keyword lookup in under 500 milliseconds, start with rules or a cache. Extra retrieval and verification steps are easier to justify when a question crosses systems, requires a decision about whether to decline, and needs a record for audit.

This article uses the original internal IT results without an independent rerun. The results offer no basis for automating transactions, underwriting, or compliance reviews. Illegible scans and policies missing from the knowledge base still require human review.

## Frequently Asked Questions

### Can these evaluation results be applied directly to another business domain?

No. The results describe only the internal IT question set reported here. Customer service, compliance, or another knowledge domain needs its own representative sample, answer/refusal boundaries, and evaluation under a consistent scoring protocol.

### Does MCP automatically apply fine-grained permissions to every tool?

No. The [current MCP specification makes HTTP authorization an optional transport-level capability](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). Even when tokens and scopes are enabled, tool services still need to define application permissions and check whether a user may read or write the target data on each operation. A server token is not permission to perform every business action.

## Next Steps and Related Projects



1. **Next in Architecture**: [Financial-Grade Enterprise Agentic AI Architecture Design: From Demo to Agentic Operating System](/en/blog/39-enterprise-agentic-ai-governance/) — See how the control plane distributes responsibilities across 15+ agents and applies E·P·J·T governance.
2. **Pre-release checks**: [Agentic AI Platform Contract: The Control Plane You Must Wire Before Production](/en/blog/93-agentic-ai-platform-contract/) — Review seven rules that must hold before release.
3. **Featured Implementation**: [Agentic RAG Engineering Case](/en/projects/agentic-rag/) — Inspect first-party architecture, Swagger failure remediation, and benchmark records cited here.

## Method Sources and Evidence Boundary

The Cloud Native AI Runtime, three operational requirements, and evaluation design in this article are the author's engineering framework presented at Cloud Summit, not an external standard. The evaluation data come from this site's published low-risk IT/process case and are not a general accuracy claim for financial decisions.

- [Agentic RAG case and evaluation protocol](/en/projects/agentic-rag/) — first-party evidence for the benchmark, ablation, and latency figures
- [Model Context Protocol architecture](https://modelcontextprotocol.io/specification/2025-06-18/architecture) — MCP host/client/server boundaries and capability negotiation
- [NIST AI 600-1: Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) — risk-management and evaluation context for generative AI
- [OpenTelemetry: Generative AI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) — reference fields for observing agents, model calls, and tools
