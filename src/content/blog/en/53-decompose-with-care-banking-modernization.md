---
title: "How Do You Split a Banking Platform Without Interrupting Service?"
description: "An AWS ProServ case study on transfer requirements, incremental traffic migration, and testing API contracts before implementation."
pubDate: 2026-07-15
updatedDate: 2026-08-29
tldr:
  - "The bank ran both systems in parallel, shifted traffic gradually through an API gateway, and coordinated transfer limits in a shared service."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["Enterprise AI","Architecture Patterns","AWS"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 2
kind: "article"
showToc: true
subtitle: "Decompose with Care — Architecture Patterns, Engineering Best Practices, and Hard Lessons from a Banking System Modernization Project"
image: "/blog/53-decompose-with-care-banking-modernization/title_image.webp"
---
A Southeast Asian bank serving **more than 20 million active users** wanted to move its multichannel banking platform to AWS and gradually split the monolith into microservices. The bank required uninterrupted service and accurate transactions throughout the migration. The project team had little control over many upstream and downstream systems, so the old and new platforms had to run in parallel.

In *Decompose with Care*, an AWS ProServ senior consultant with more than 25 years of experience in banking and cloud architecture described four challenges the team encountered.

> **Sources and limitations**
>
> The bank’s size, timeline, rework figures, and acceptance testing results come from the speaker. I could not find an official public recording or transcript to verify the figures independently. The AWS references below cover service decomposition and incremental migration.
>
> **Huahua in one sentence**
>
> If both systems still accept transfers, how do they agree on how much a customer can send today?

For more on financial platforms and governance, see [Financial Industry GenAI Platform Engineering](/en/blog/38-financial-genai-platform-engineering/) and [Enterprise Agentic AI Governance](/en/blog/39-enterprise-agentic-ai-governance/).

## 1. Who defines acceptance criteria for a one-sentence requirement?

According to the speaker, clarifying one sentence in the contract took **three weeks**. Business, frontend, backend, and security teams had conflicting requirements. Core banking APIs and the frontend changed at the same time. Security and enterprise architecture specialists joined late and rejected designs the team had already implemented. One feature drew **more than ten change requests** shortly after launch.

The team changed how it agreed on requirements.

1. Bring business, frontend, backend, operations, security, enterprise architecture, and core banking teams together at the start. Agree on functionality, security, performance, and observability.
2. Write user stories and testable acceptance criteria before detailed design.
3. Use tools such as Amazon Q to compare documents for gaps and contradictions. Assign final approval to someone who has authority to resolve disagreements.

## 2. Does each business concept need its own service?

A transfer involves customers, accounts, limits, and schedules. Each independent service adds deployment, versioning, and integration work. The speaker suggested reconsidering the split if a service needs 1,000 lines of boilerplate to support 100 lines of business logic.

The team started with **five to six microservices** and later spent considerable time on version compatibility and integration tests. The speaker recommended keeping related functions together until their boundaries become clear.

The bounded context concept from domain-driven design (DDD) offers a starting point. Establish a consistent meaning for “customer” within a business area, then check whether different workflows need separate data models.

## 3. Who checks transfer limits while both systems are running?

The team used the Strangler Fig pattern. Requests went through an API gateway. As each new feature became available, the gateway gradually routed the relevant traffic to it while the old system continued handling the remaining requests.

```mermaid
flowchart TD
  Client[Frontend User / Channels]
  GW[API Gateway]
  Legacy[Legacy Monolithic System]
  NewSvc[New Microservices Cluster]
  Sync[Data Consistency Coordination]

  Client --> GW
  GW -->|Existing Traffic| Legacy
  GW -->|Gradual Routing| NewSvc
  NewSvc --> Sync
  Sync <-->|Data Sync| Legacy
```

The team organized the shared entry point as a three-tier facade.

1. **API gateway.** Route each request to the appropriate system.
2. **Edge service or backend for frontend (BFF).** Combine results for specific channels such as mobile apps and online banking.
3. **Cross-cutting service.** Coordinate operations that require both systems. A transfer limit check, for example, must count transactions on both platforms. Centralizing that calculation reduces the risk of different services arriving at different remaining limits.

## 4. Can reviewers keep up with AI-generated code?

Once the team introduced AI coding tools, code review and integration testing became bottlenecks. The team changed its workflow in several ways.

- **Contract first.** Define operations and data formats with OpenAPI, Swagger, or a GraphQL schema. Use that contract to generate mock APIs and tests with AI.
- **Mock first.** Give frontend developers a simulated service so they can catch field and format mismatches before backend development finishes.
- **CI/CD from day one.** Automate tests, security scans, and checks for API drift.
- **Smaller merge requests (MRs).** Guide AI output with prompt templates and project instructions. Keep changes small enough to review thoroughly. Pair programming lets engineers review code as they write it.

For more on incorporating checks into development, see [Harness Engineering / Vibe Coding Guardrails](/en/blog/49-the-new-sdlc-with-vibe-coding/).

## Reported results

The speaker reported **40% to 70% less rework** and a **30% to 50% reduction in user acceptance testing (UAT) time**. The team changed requirements approval, service boundaries, and testing practices together. These figures cannot isolate the effect of any one change.

## Seven questions before migration

1. Are business, security, enterprise architecture, operations, and core banking teams involved in early decisions?
2. Who signs off on acceptance criteria?
3. Does everyone working on a service agree on the definitions of “customer” and “account”?
4. Can the gateway send traffic back to the old system if the new service fails?
5. Who ensures both systems calculate the same remaining transfer limit?
6. Are API contracts, mocks, tests, and security scans in place before large-scale implementation?
7. Can reviewers check every change in an MR? Does the coding agent have clear project instructions?

> **Huahua's engineering note**
>
> Trace a transfer from the mobile app through both systems’ limit checks. If the team cannot explain how to recover from a failure at each step, test that path before shifting more traffic.

## Method Sources

- AWS ProServ session, “Decompose with Care” — original event source for the case narrative and figures; no public recording or transcript located
- [AWS Prescriptive Guidance: Decomposing monoliths into microservices](https://docs.aws.amazon.com/pdfs/prescriptive-guidance/latest/modernization-decomposing-monoliths/modernization-decomposing-monoliths.pdf) — service decomposition, domain boundaries, and migration patterns
- [AWS Prescriptive Guidance: The strangler fig pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/modernization-aspnet-web-services/fig-pattern.html) — incremental replacement, proxying, and rollback context
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) — specification background for contract-first delivery and API-drift checks
