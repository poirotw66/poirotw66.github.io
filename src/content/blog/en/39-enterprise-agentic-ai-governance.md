---
title: "Financial-Grade Enterprise Agentic AI Architecture Design: From Demo to Agentic Operating System"
mobileLead: "Map one advisor task first. Identify who authorizes each step, where a person must confirm it and how to trace every tool call afterward."
description: "A fund suitability question illustrates how an enterprise AI control plane coordinates evidence, permissions, evaluation, and audit records."
pubDate: 2026-07-02
updatedDate: 2026-08-29
tldr:
  - "The platform helps advisors check documents and summarize restrictions for human review. The reported 98% weighted accuracy comes from 100 internal IT questions, not investment decisions."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["Enterprise AI","Architecture Patterns","MCP","AI Safety","Governance"]
cluster: "ai-platform-governance"
clusterRole: "pillar"
clusterOrder: 0
kind: guide
showToc: true
subtitle: "Tracing an advisor’s question through evidence checks, authorization, evaluation, and audit"
image: "/blog/39-enterprise-agentic-ai-governance/title_image.webp"
---
“This client has an RR3 risk profile. Can we recommend this high-yield bond fund?”

Imagine a financial advisor asking an assistant that question during a client meeting. Which edition of the fund documents applies? What client records may the advisor access? Which facts can the assistant report immediately, and which decisions need human review?

The [Platform Engineering Chapter](/en/blog/38-financial-genai-platform-engineering/) covers deployment and monitoring for internal IT support. Here I draw on my AI Summit presentation to explore how teams govern tool use, evidence, and responses. **The advisor's question illustrates the proposed architecture. The evaluation results come from internal IT support.**

I use **Agentic Operating System** to describe a shared control plane. It gives teams a common way to check identity, enforce policies, evaluate responses, and preserve audit records. Existing IT systems continue to handle their own business operations.

> **Huahua in one sentence**
>
> Once you find the fund documents, check which version applies and who has the authority to decide. 🐾

## Slides PDF

- [Download PDF: Financial-Grade Enterprise Agentic AI Architecture Design](/blog/39-enterprise-agentic-ai-governance/slides.pdf)

<div
  data-pdf-viewer
  data-src="/blog/39-enterprise-agentic-ai-governance/slides.pdf"
  data-title="Financial-Grade Enterprise Agentic AI Architecture Design"
  data-height="800px"
></div>

> **Huahua's engineering note**
>
> Keep the code that runs a tool separate from the rules that authorize it. A quality score can flag an error, but it cannot authorize an action.

## What belongs in the control plane?

The runtime uses a state machine to track progress and decide whether to continue, retry, stop, or hand work to a person. Six modules define the rules and record what happens at each step.

| Module | Question it answers |
|---|---|
| Agent registry | What does each agent do, and how can we test or replace it? |
| Tool registry | Who can call a tool, and which details must we log? |
| Knowledge layer | Which records may the caller read, cite, and verify? |
| Policy engine | When should the system mask personal data, decline, or request human review? |
| Evaluation | Does an answer meet the criteria? Did a release introduce a regression? |
| Trace store | Can we reconstruct a decision later? |

The same modules support different tasks. What changes is which checks each task requires.

| Scenario | Task Breakdown Pattern |
| ---- | ------------ |
| **Information Summarization** | Multi-source crawling → Understanding → Organizing |
| **Deep Research** | Deconstruct query → Search → Verify if evidence is sufficient → Search again if insufficient → Answer only at the end |
| **Wealth Manager Support** | Check product terms and suitability rules → Policy gatekeeping → Refuse answer or escalate to human → Full trail tracking |

## Why do the slides show 15 or more agents?

The slides divide a request into 15 or more responsibilities with separate inputs, outputs, and failure conditions. A team can implement several as steps within one program. Each step can be tested independently without deploying a separate microservice.

Suppose the system treats the advisor's question as a request for a fund description and simply summarizes the prospectus. Check the intent classifier first. If the classification was right but the terms are outdated, inspect routing and retrieval. If the documents were current but the system bypassed human review, examine the policy rules and execution trace. Recording each step makes it possible to locate the failure.

## Following the advisor's request

### 1. Identify the question

In this design, Realtime GPT handles speech, interprets the request, and plans the next steps. The advisor is asking about suitability for a particular client. The system needs the client's risk profile, the product rating, and the applicable internal rules.

### 2. Find and verify evidence

After checking access, the system retrieves product documents and suitability rules. It can consult the product system or CRM to verify details. The knowledge layer needs to parse documents accurately, keep exceptions with their clauses, and attach source IDs, permissions, and reliability information to each passage.

A promotional summary alone cannot establish which conditions apply. The agentic RAG workflow can rewrite the query and search again. The [Platform Engineering Chapter](/en/blog/38-financial-genai-platform-engineering/) covers retrieval and document processing.

### 3. Decide what the assistant can report

| Check | Action |
|---|---|
| Is the evidence sufficient and consistent? | Search again or ask for details. Decline if the evidence remains inconclusive. |
| Does policy allow the action? | Check roles, privacy rules, and tool risk. Block unauthorized operations. |
| Who can make the final decision? | Have the assistant organize the evidence and refer high-risk decisions about suitability, credit, or complaints to a person. |

The assistant can cite the relevant terms and explain what information is missing. The recommendation itself still requires an authorized reviewer.

### 4. Preserve a record

Link sources, tool calls, policy decisions, and scores to the same request. If someone questions a restriction later, an auditor can see which documents the system used and why it sought human review.

## How we calibrated the grading model

A second model evaluates responses against fixed criteria (LLM-as-a-Judge). We rerun regression tests after changes. The [Platform Chapter](/en/blog/38-financial-genai-platform-engineering/) describes 100 low-risk IT questions covering FAQs, paraphrases, requests requiring refusal, and edge cases. The four possible outcomes were correct, partially correct, correctly declined, and incorrect or unsafe. Human reviewers scored all 100 questions first. We then compared the model's grades with those judgments and calibrated the grader.

| Metric | Result |
| ---- | ---- |
| Weighted Accuracy | **98%** |
| Strict Correctness | **96%** |
| Incorrect or Unsafe Answers | **0** |
| Full Workflow P95 Latency | **6.19 seconds** |

### Which configuration performed best?

| Setup | Accuracy |
| ---- | ------ |
| Simple RAG | 87% |
| Hybrid Search Only | 83.5% |
| Full Agentic RAG | **98%** |

On this question set, hybrid search alone scored below simple RAG. The full workflow, which added evidence checks, refusal, and routing, scored highest. Isolating the contribution of each change would require separate comparisons.

The evaluation draws on our [Agentic RAG Engineering Case](/en/projects/agentic-rag/). For tool integration, the 19 subflows in the [LINE / n8n Agent Platform](/en/projects/agentic-ai-platform/) informed our decision to handle gateway authorization separately from execution failures.

## What the design costs

1. **Coordination.** Before connecting to the six modules, teams must agree on data access, approvals, and logging requirements. That takes time during initial review.
2. **Latency and storage.** Classification, authorization, validation, and sampled grading add work. Trace storage grows with traffic.
3. **Recalibration.** A change in policy, workflow, or model version calls for a fresh sample of human judgments to check whether the grader has drifted.

## What to monitor after launch

For each request, record the user's intent, execution path, cited evidence, tool calls, policy decisions, quality score, latency, and reason for declining. Engineers can investigate failures and auditors can reconstruct decisions. Four groups of metrics help track the service as a whole.

| Category | Examples |
| ---- | ---- |
| **Quality** | Score passing rate, unsafe answers count |
| **Performance** | P50, P95 latency |
| **Governance** | Refusal rate, human escalation rate |
| **Cost** | Token usage, tool calling costs |

To limit delays, cap the number of documents retrieved, set timeouts on tool calls, and pause calls to a service that keeps failing.

## Which checks transfer to another department?

I use **E·P·J·T** to remember four checks for each release. Here is how they apply to the advisor's question.

| Letter | Capability | Correspondence in Wealth Manager Requests |
| ---- | ---- | ---------------- |
| **E** — Evidence | Evidence | Check product terms and suitability rules |
| **P** — Policy | Policy | Sales suitability gatekeeping, unauthorized access checks |
| **J** — Judge | Judge | Pre-release quality scoring |
| **T** — Trace | Trace | Replayable for compliance |

These checks can also guide teams working on know-your-customer (KYC) reviews, compliance, or internal controls. Each department has to specify its own trusted sources, approval authority, and grading criteria. The IT question set cannot do that work for them.

## When can you simplify?

A team of one or two engineers spending a week on an occasional internal task with no personal data may need only a script and a native API. Specify permissions and failure handling first. A small pilot may have little use for all six modules or 15 separate roles.

## FAQ

### Why test IT questions first?

IT support has frequent, relatively low-risk questions and procedures that are easy to verify. This lets us check whether the system retrieves suitable evidence, declines when appropriate, and keeps adequate records.

### Does zero unsafe answers mean we can rely on the system for financial recommendations?

No. The 98% weighted accuracy and zero unsafe answers apply only to the 100 IT questions. Advisory, compliance, and credit teams need representative questions, cases requiring refusal, and tests of their own policies. They should also check whether human reviewers reach consistent decisions on the same cases.

## Next Steps and Related Projects



1. **Foundational Runtime**: [Financial GenAI Platform Engineering](/en/blog/38-financial-genai-platform-engineering/) — Understand the underlying Cloud Native Runtime, MCP tool bus, and Hybrid Search implementation.
2. **Production Review Contract**: [Agentic AI Platform Contract: The Control Plane You Must Wire Before Production](/en/blog/93-agentic-ai-platform-contract/) — Turn the control plane and E·P·J·T into checkable release criteria and seven non-bypass rules.
3. **Featured Platform Project**: [Agentic AI Platform Case](/en/projects/agentic-ai-platform/) — Inspect modular subflows, Tool Registry, and operational boundaries in production.

## Method Sources and Evidence Boundary

The Agentic Operating System, six modules, and E·P·J·T are a Bloss0m responsibility framework for enterprise production review; they are not formal terminology from NIST, MCP, or OpenTelemetry. The evaluation figures in this article still support only this site's low-risk IT/process case. High-risk financial workflows require their own question banks, policy tests, and human review.

- [NIST AI 600-1: Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) — context for risk identification, measurement, and governance
- [Model Context Protocol architecture](https://modelcontextprotocol.io/specification/2025-06-18/architecture) — protocol responsibility boundaries for tool and data connections
- [OpenTelemetry: Generative AI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) — observability references for agent execution and tool calls
- [Agentic RAG case](/en/projects/agentic-rag/) — first-party evidence for the 100-item evaluation and ablation
