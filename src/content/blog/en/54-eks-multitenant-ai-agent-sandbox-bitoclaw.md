---
title: "How Bito Isolates AI Agents on a Shared Amazon EKS Platform"
description: "A look at BitoClaw, Kubernetes tenant isolation, the differences between runc, gVisor, and Kata, and the cost of scaling down to zero."
pubDate: 2026-07-15
updatedDate: 2026-08-06
tldr:
  - "Bito uses KEDA to scale idle workloads to zero. Employees wait about three minutes after waking an agent in Slack. Whether the savings are worthwhile depends on how long users can wait."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Architecture Patterns","AWS","Kubernetes"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 3
kind: "article"
showToc: true
subtitle: "AWS × Bito Salon — Sandboxed Runtimes, Multi-tenant Isolation, and Enterprise AI Agent Platforms"
image: "/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/title_image.webp"
---
Bito employees can wake an AI agent in Slack and start working about three minutes later. The wait lets the platform release idle computing resources. But when many employees share the platform, what keeps one person’s agent from reading someone else’s data?

At this session, AWS solutions architect HC discussed Kubernetes isolation. Bito Group operations manager Michael explained how the team built BitoClaw on Amazon EKS. For background, see [Enterprise Agentic AI Governance](/en/blog/39-enterprise-agentic-ai-governance/) and [Enterprise AI Agent Security](/en/blog/43-enterprise-ai-agent-security/).

> **Huahua in one sentence**
>
> Searching internal documents and running third-party code carry different risks. Find out what an agent can do before choosing how to isolate it.

## 1. What does a shared platform need to manage?

HC opened with the growth in GitHub stars for OpenClaw and Hermes Agent. Teams considering those projects still need to answer four questions.

1. Who can create, enable, or disable an agent?
2. Which tools and data can the agent access? Can someone reconstruct its actions later?
3. How much do idle compute, tokens, and shared infrastructure cost?
4. How will the team detect and contain prompt injection, malware, and data leaks?

HC also discussed the OWASP list of risks for LLM applications. Even if an agent receives a malicious instruction, controls on execution, networking, and data access should limit the damage.

## 2. Four layers of tenant isolation

| Layer | Approach | Benefits and limits |
| --- | --- | --- |
| Cluster | Separate Kubernetes clusters | Limits the impact across tenants at higher operating cost. Separate clusters may still share physical hosts |
| Namespace | Resource quotas and role-based access control (RBAC) | Limits resource usage and permissions. Tenants may still share nodes and kernels |
| Container | Pod and runtime configuration | Isolates processes and file systems. Shared kernels still carry risk |
| API | Gateway, identity, and authorization policies | Limits who can call each API. This alone cannot prevent malicious code execution |

## 3. Choosing between runc, gVisor, and Kata

HC compared three runtimes. The table summarizes their relative costs. Measure startup latency and memory usage on your own workloads.

| Runtime | Isolation | Startup and memory costs | Typical use |
| --- | --- | --- | --- |
| runc | Shares the host kernel | Fast startup and low memory overhead | Trusted internal tools |
| gVisor | Implements kernel functions in user space | Between the other two | Workloads that need less direct access to the host kernel |
| Kata Containers | Lightweight virtual machines | Slower startup and higher memory use | Untrusted third-party code |

A platform can use the Kubernetes Sandbox Controller to manage sandboxes and choose runtimes by workload risk. The diagram illustrates one possible allocation.

```mermaid
flowchart LR
  AgentReq[Agent Workload]
  Ctrl[Sandbox Controller]
  Runc[runc<br/>Trusted Tools]
  Gvisor[gVisor<br/>General Isolation]
  Kata[Kata Containers<br/>Untrusted Code]

  AgentReq --> Ctrl
  Ctrl -->|Low Risk / Low Latency| Runc
  Ctrl -->|Medium Risk| Gvisor
  Ctrl -->|High Risk / Third-party| Kata
```

## 4. Why did Bito build BitoClaw?

Michael explained that routine operations took time away from specialists. Troubleshooting knowledge was scattered across documents, chat groups, and colleagues. Trading, market intelligence, and internal tools ran separately, forcing staff to switch systems to answer a single question.

The exchange also had to consider Taiwan’s Financial Supervisory Commission, anti-money-laundering requirements, and data protection. After assessing the data risks of external SaaS offerings, the team built **BitoClaw** on EKS using OpenClaw and Hermes. It integrated skills for spot trading and market intelligence. Michael described the design considerations, which do not establish regulatory approval.

| Task | BitoClaw’s approach |
| --- | --- |
| Application and deployment | Next.js frontend and Go (chi) backend deployed on EKS through Argo CD |
| Idle cost | HTTP-triggered KEDA scaling lets workloads scale to zero when idle |
| Model access | Pod Identity for Amazon Bedrock reduces reliance on long-lived API keys |
| Network and permissions | NetworkPolicy blocks unauthorized traffic by default. RBAC grants only necessary permissions |
| Auditing and monitoring | Grafana and LLM monitoring tools such as Langfuse help trace model calls and system health |

Michael reported about **20 minutes** for the initial deployment. Employees could subsequently wake an agent in Slack in about **three minutes**. For customer-facing trading services that need fast responses, assess the cost and availability implications of keeping instances warm.

> **Huahua's engineering note**
>
> Measure initial deployment time, wake-up time after inactivity, and response time under normal load separately. Each answers a different question.

## 5. Five questions before launch

1. Does runtime selection account for code origin and task risk?
2. What does each cluster, namespace, Pod, and API restriction protect?
3. Which workloads still need long-lived keys and which can use temporary credentials?
4. Do idle savings justify the wait? Can you trace every call once the agent wakes?
5. What tests and records can security and compliance reviewers use to verify data access?

## Related Resources

| Resource | Description |
| --- | --- |
| [BitoClaw Platform](https://bitoservice.com/) | Official BitoClaw overview: multi-tenant AI workspace, EKS / KEDA elastic scaling, and enterprise isolation |
| [OpenClaw](https://github.com/openclaw/openclaw) | Open-source personal / team AI agent project |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent) | Open-source agent framework by Nous Research |
| [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) | Common security risks for LLM / agent applications |
| [Kubernetes Agent Sandbox](https://github.com/kubernetes-sigs/agent-sandbox) | Kubernetes Sandbox Controller / isolated workload project |
