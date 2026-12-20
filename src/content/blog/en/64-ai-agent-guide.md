---
title: "AI Agent Guide: Architecture, Tools, Evaluation, and Production"
mobileLead: "Use a workflow when the steps are predictable. If tool results determine what happens next, let an agent choose the next action and set a stopping rule."
description: "A practical guide to agents versus workflows, single- and multi-agent architecture, tools and MCP, state and memory, evaluation, security, and the path from PoC to production."
pubDate: 2026-07-18
updatedDate: 2026-10-16
tldr:
  - "Agents are valuable when the path cannot be specified in advance; predictable processes should remain deterministic workflows."
  - "Enterprise architecture must cover state, evaluation, observability, permissions, and recovery—not only models and tools."
  - "Prove a complete task loop with one agent, then split by permissions, expertise, or context-isolation needs."
audience:
  - "Engineers, architects, and product owners planning AI agent products"
  - "Teams moving an agent PoC toward an evaluable, governable production system"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Architecture Patterns","Multi-Agent","Evaluation"]
cluster: "ai-agent"
clusterRole: "pillar"
clusterOrder: 0
kind: "guide"
showToc: true
guideVersion: "2026.07"
image: "/blog/64-ai-agent-guide/title_image.webp"
---
“I can’t sign in” could mean a locked account, an expired one-time password, or a disconnected VPN. An AI agent can check the account first and use the result to decide what to ask, what to inspect next, or when to involve a person. If that check times out, the team needs to know which actions already ran and whether it is safe to retry.

This guide starts with the choice between a workflow and an agent, then covers architecture, tools, memory, evaluation, and governance. The reading list links to detailed guides and case studies.

> **Huahua in one sentence**
>
> Before choosing an agent, ask whether you could write down every step before seeing what the tools return.

## 1. What is an AI agent?

A useful agent has at least five parts:

1. **Model and instructions** to interpret goals, constraints, and observations.
2. **Tools** to retrieve data, call APIs, or change external state.
3. **State and memory** to retain task progress, preferences, and evidence.
4. **A control loop** to choose the next step, inspect results, and stop.
5. **Guardrails and evaluation** to limit execution and preserve an auditable record.

The goal is not maximum autonomy. It is to place model flexibility where it helps while bounding risk with explicit engineering controls.

## 2. Agent or deterministic workflow?

If each sign-in error code has a fixed remedy, a workflow can handle it. If the user only says “I can’t get in” and every lookup may change what you need to investigate next, an agent may help.

| Task characteristic | Recommended approach | Why |
| --- | --- | --- |
| Fixed steps, clear rules, high cost of error | Deterministic workflow | Easier to test, audit, and replay |
| Fixed flow with one or two semantic decisions | Model inside a workflow | Keeps control while delegating ambiguity |
| The path changes with data and tool results | Single agent | Requires dynamic planning and tool selection |
| Expertise, permissions, or context must be isolated | Multi-agent system | Creates real boundaries instead of decorative roles |

An agent is justified when inputs vary widely, paths cannot be enumerated, and each step can still be observed or verified. Otherwise it commonly adds latency, cost, and debugging complexity without improving the outcome.

**How much should you delegate?** Internal IT support is a useful starting point when the reference material is stable and answers can be checked. Our case study uses a fixed set of 100 questions on issues such as one-time passwords, account lockouts, and VPN access. For investment suitability, credit, and compliance decisions, I would have the agent gather evidence and leave the final decision to a person. The review process is detailed in the [Agentic AI platform contract](/en/blog/93-agentic-ai-platform-contract/).

## 3. The six layers of an enterprise agent

### 1. Interface and task intake

Convert natural-language requests into structured tasks with identity, tenant, data scope, and success criteria. The intake layer should reject requests that are too ambiguous or unauthorized instead of asking the model to guess.

### 2. Orchestration and control loop

The orchestrator manages plans, tool choice, retries, timeouts, and termination. Production systems need maximum steps, cost ceilings, human approval points, and idempotency for safe replay.

In my [LINE and n8n project](/en/projects/agentic-ai-platform/), one workflow routes requests to 19 subflows. Try changing the last sentence in the [routing demo](/en/slides/line/#2), then compare your choice with [the routing rules](/en/blog/158-agent-workflow-router/). Which request needs a follow-up question before the workflow can choose a tool?

### 3. Tools and MCP

Tool definitions must state preconditions, input schemas, side effects, and error semantics. MCP can standardize how resources and tools are connected, but it does not solve trust, authorization, or version compatibility. Servers still need least privilege, parameter validation, and audit logs.

### 4. State and memory

Short-term state tracks the current task; long-term memory retains information that remains useful across sessions. Do not accumulate an unlimited conversation in the prompt. Separate facts, preferences, task artifacts, and temporary inferences, then assign provenance, update rules, and retention to each.

### 5. Evaluation and observability

Final-answer scoring misses risks in the trajectory. Track task completion, tool and argument selection, evidence quality, steps, latency, cost, human intervention, and recovery. A trace should reconstruct what the model saw, what it selected, and what each tool returned.

### 6. Governance and runtime

Classify read and write tools, and require confirmation or dual authorization for sensitive actions. Secrets must not enter prompts or memory; tenant data must remain isolated; outbound actions need policy checks. Governance belongs in the tool contract, not in a final pre-launch checklist.

## 4. When should one agent become many?

A single agent centralizes state, reduces latency, and is easier to debug. Multiple agents are appropriate when:

- Roles require different data or tool permissions.
- Subtasks need isolated, long contexts.
- Domains have clear input and output contracts.
- Work can run in parallel and the aggregation rule is explicit.

> **Huahua's engineering note**
>
> Prove the complete task loop with one agent first. Split into multiple agents only when permissions, specialization, or context isolation create a concrete boundary.

Role-play is not an architecture boundary. If every agent shares the same tools, data, and prompt, multiple agents mostly add tokens, failure points, and unclear ownership. Start with one agent and split only when traces reveal stable specialization or conflicting permissions.

## 5. How should agents be evaluated?

Evaluation sets should include missing data, tool timeouts, insufficient permissions, conflicting sources, prompt injection, and requests that must be refused—not only happy paths.

| Level | Core question | Representative metrics |
| --- | --- | --- |
| Task | Did it achieve the actual goal? | Success and human-takeover rates |
| Trajectory | Did it use a sensible path? | Tool choice, steps, retry rate |
| Tool | Was the call correct and safe? | Argument accuracy, side-effect errors |
| Answer | Is the conclusion evidenced and clear? | Correctness, citations, refusal quality |
| Operations | Can the system be afforded and maintained? | P95 latency, cost, availability |

Offline evaluation compares versions quickly. Online monitoring captures real distributions and changing dependencies. Human review covers high-risk judgments that resist simple rules. None can replace the others.

> **Huahua's engineering note**
>
> Accuracy belongs to the entire workflow. E·P·J·T stands for Evidence, Policy, Judge (evaluation), and Trace (auditability); a larger model cannot substitute for missing controls.

**Why did the same IT test yield both 96% and 98%?** We classified answers to 100 fixed questions as correct, partially correct, a correct refusal, or incorrect or unsafe. There were **96 fully correct answers, four partially correct answers, and zero incorrect or unsafe answers**. Counting only full credit gives 96%. Awarding half a point for each partial answer brings the weighted score to 98%.

Under the same scoring rules, Naive RAG scored 87%, Hybrid-only scored 83.5%, and the full agentic system scored 98%. See [platform engineering](/en/blog/38-financial-genai-platform-engineering/) and the [case](/en/projects/agentic-rag/). This is not evidence for fully automating high-risk business decisions.

## 6. A minimum path from PoC to production

1. Choose one task with clear success criteria and few tools.
2. Build a deterministic baseline and verify that an agent improves completion.
3. Define schema, permission, side effect, and error contracts for every tool.
4. Preserve replayable traces and create 30–100 representative evaluations.
5. Add step, time, and cost limits plus human approval points.
6. Launch to limited traffic, classify failures, then decide whether memory or multiple agents are justified.

In this case study, the [Agentic AI platform contract](/en/blog/93-agentic-ai-platform-contract/) sets out seven rules for production review. Teams must show how the system collects evidence, enforces policy, evaluates outcomes, and records each step (E·P·J·T). A ten-question demo or a model upgrade alone won’t pass. Neither will a RAG system that generates answers without checking whether the retrieved evidence is sufficient.

Production readiness means the team can explain a failure, intervene, detect authorization breaches and regressions, and keep cost within budget—not merely run a demo.

## 7. Topic reading path

Read in this order (platform trilogy plus first-party case):

1. [Financial GenAI Platform Engineering](/en/blog/38-financial-genai-platform-engineering/) — how the platform runs stably
2. [Enterprise Agentic AI Governance](/en/blog/39-enterprise-agentic-ai-governance/) — control plane and responsibility split
3. [Agentic AI Platform Contract](/en/blog/93-agentic-ai-platform-contract/) — copyable E·P·J·T contract
4. [Agentic RAG: Vector Search Meets Agentic Reasoning](/en/blog/07-agentic-rag/) — this site’s first-party case

Optional deep dives by topic:

5. [How Anthropic Builds Effective Agents: Architecture Patterns and Tactics](/en/blog/04-building-effective-ai-agents/)
6. [MCP: A Standard Interface Between Models and Tools](/en/blog/34-model-context-protocol-mcp/)
7. [Agent Development Kit 2.0: Multi-Agent Workflows](/en/blog/42-agent-development-kit-2-0/)
8. [Enterprise AI Agent Security and Governance](/en/blog/43-enterprise-ai-agent-security/)
9. [DoorDash Ask Assistant: Memory and Evaluation Architecture](/en/blog/51-doordash-ask-assistant-architecture/)
10. [AWS Hoyabit: Production Architecture on AgentCore](/en/blog/56-aws-hoyabit-bedrock-agentcore/)
11. [AWS Super8 ORA: A Multi-Agent Deployment](/en/blog/60-aws-super8-orra-multi-agent/)

Project pages:

- [Agentic RAG enterprise knowledge assistant case study](/en/projects/agentic-rag/)
- [Agentic AI Platform case study](/en/projects/agentic-ai-platform/)

If enterprise knowledge retrieval is the center of the task, continue with the [Enterprise RAG guide](/en/blog/65-enterprise-rag-guide/).

## 8. Limits and trade-offs

Agents do not remove system complexity; they move some process decisions to runtime. Behavior can shift with model versions, tool responses, context, and permissions. Every increase in autonomy therefore requires matching observability, evaluation coverage, and recovery mechanisms.

The durable pattern is simple: **use workflows for what must remain deterministic, agents for what genuinely cannot be hardcoded, and evidence plus boundaries for every important action.**

## 9. Primary sources

- [Anthropic: Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) — the workflow-agent distinction and a start-simple architecture principle.
- [OpenAI: A Practical Guide to Building AI Agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/) — a framework for models, tools, instructions, orchestration, and guardrails.
- [Model Context Protocol: Architecture](https://modelcontextprotocol.io/specification/2025-06-18/architecture) — hosts, clients, servers, capability negotiation, and security boundaries.
- [Anthropic: Trustworthy Agents in Practice](https://www.anthropic.com/research/trustworthy-agents) — product principles for human control, transparency, privacy, and agent risk.
