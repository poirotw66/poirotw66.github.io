---
title: "How HoyaBit Uses Bedrock AgentCore for Voice Trading and Contract Review"
description: "Two workflows from the AWS and HoyaBit session illustrate how AgentCore isolates sessions, manages memory, connects tools, and tracks permissions."
pubDate: 2026-07-16
updatedDate: 2026-08-29
tldr:
  - "The trading assistant drafts orders and the contract assistant flags risks. People make the final decisions. Both workflows share deployment, access controls, and monitoring."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Architecture Patterns","MCP","AWS"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 6
kind: "article"
showToc: true
wideHeader: true
subtitle: "AWS × HoyaBit — From POC Pain Points to Production Agent Platforms on Bedrock AgentCore"
image: "/blog/56-aws-hoyabit-bedrock-agentcore/title_image.webp"
---
A customer says, “I want to buy one bitcoin.” The assistant fills in the order and waits for the customer to confirm. A lawyer receives a contract. The assistant looks up internal policies and flags potential risks, leaving the final review to the lawyer.

AWS and HoyaBit, a Taiwanese virtual asset exchange, discussed a question these workflows share. When agents from different teams can read sensitive data and use internal tools, who manages access, deployment, and auditing?

> **Huahua in one sentence**
>
> Trace an order backward. Who requested it, which fields did the agent fill in, and who confirmed it? Those records help you judge readiness for production.

Related cases include [Amazon × TapPay Agentic Commerce](/en/blog/55-amazon-tappay-agentic-commerce/), [EKS Multi-tenant AI Agent Sandbox](/en/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/), and [Enterprise Agentic AI Governance](/en/blog/39-enterprise-agentic-ai-governance/).

## 1. What should you test after a proof of concept?

The speakers described the shift from users pasting data into a chat to models connecting with other systems through tools such as MCP servers around 2025. By 2026, teams were experimenting with agents that could handle multiple steps. Moving from a proof of concept (POC) to production raises four questions.

1. **Performance.** How long do users wait for a response?
2. **Scalability.** If 10,000 people sign in at once, can the system handle their concurrent sessions?
3. **Security.** Which tools can read sensitive data, and how do you limit access?
4. **Governance.** How can teams share authentication, authorization, and monitoring?

## 2. How Amazon Bedrock AgentCore divides the work

AWS introduced the runtime, memory service, and tool gateway, along with the governance services that support them.

```mermaid
flowchart TB
  Dev[Developers / Multi-team Agents]
  Runtime[AgentCore Runtime<br/>Firecracker Session Isolation]
  Memory[AgentCore Memory<br/>Short/Long-term Memory]
  Gateway[AgentCore Gateway<br/>Semantic Tool Filtering]
  Gov[Policy / Identity / Observability / Registry]
  Ext[ERP / DB / Lambda / External APIs]

  Dev --> Runtime
  Runtime --> Memory
  Runtime --> Gateway --> Ext
  Runtime --> Gov
  Gateway --> Gov
```

### Runtime isolates sessions

AgentCore Runtime hosts agents and MCP servers that give models access to enterprise resource planning (ERP) systems and databases. Teams can deploy container images from ECR or ZIP files from S3. The platform creates a service endpoint.

AWS documentation describes two options.

- **microVM** uses Firecracker virtual machines to isolate compute, memory, and file systems across sessions. It can scale from zero to thousands of concurrent sessions, with workloads lasting up to eight hours.
- **Instances** supports persistent or resource-intensive work, with sessions lasting up to 14 days.

### Memory preserves state and preferences

Short-term memory tracks the current conversation and work in progress. Long-term memory extracts reusable information in the background, such as a preference for window seats. Teams need to decide what to retain, who can read it, and how users can delete it.

### Gateway helps the model find tools

Gateway connects external APIs and AWS Lambda functions. When hundreds of tools are available, semantic search can select relevant ones before adding their descriptions to the model’s context. That can reduce token usage and confusion between similar tools.

### Shared access controls and monitoring

| Service | Purpose |
| --- | --- |
| Policy | Checks whether an agent can make a specific tool call |
| Identity | Authenticates incoming requests and manages the identities agents use to access external services |
| Observability | Traces memory access, authentication, and gateway activity through CloudWatch or dashboards |
| Registry | Manages agents across teams through the console, SDK, or APIs |
| CLI | Provides templates for repeatable deployments |

## 3. What work does HoyaBit delegate?

### The trading assistant drafts an order and the customer confirms

Trading, deposits, and on-chain transfers each have their own interface. HoyaBit’s voice assistant lets customers describe what they want in the app. In the bitcoin example, the assistant translates speech into order fields and **waits for confirmation before submission**. Customers spend less time looking for the right screen and still have a chance to check the order.

### An internal knowledge platform helps staff find information

Employees can look up regulations, organize information across departments, and analyze systems. The goal is to reduce the time engineers spend looking up documents and answering repeated questions.

The contract review workflow shows where a human reviewer comes in.

```mermaid
flowchart LR
  A[1. RAG Retrieval of Internal Rules] --> B[2. MCP Query of Internal DB]
  B --> C[3. Web Search of External Regulations]
  C --> D[4. Integrated Analysis & Risk Identification]
  D --> E[5. Output Report]
  E --> F[6. Final Legal Review]
```

The assistant uses retrieval-augmented generation (RAG) to find internal policies, queries internal databases through MCP, and searches for external regulations. It summarizes potential risks in a report for legal review.

## 4. What work does the shared platform take over?

| Task | Before | With the AgentCore platform |
| --- | --- | --- |
| Feature development | Developers also managed deployment, tool calls, and logs | Developers focus on business logic and configure permissions in YAML |
| Deployment | Each team set up environments, packaged containers, and maintained CI/CD | The platform runs CI/CD, pushes images to ECR, and creates endpoints |
| Access control | Each team implemented its own checks | Teams share Policy and Identity for tool authorization |
| Monitoring and evaluation | Separate integrations made end-to-end tracing difficult | Teams share logs, metrics, and evaluation tools |

Mars, who leads HoyaBit’s AI team, recommended mapping the workflow before selecting a model. Use code for explicit rules and an agent for interpreting text or synthesizing information. Pilot one part of the process, measure changes in time and cost, then decide which capabilities merit a shared service.

> **Huahua's engineering note**
>
> Suppose a contract review drops from two hours to 30 minutes. Does that half hour include the time lawyers spend rereading the original and correcting the report? Use the same start and end points for both measurements.

## Prelaunch checklist

1. Does peak response time meet the target?
2. Are sessions isolated from one another?
3. Does tool search return the right tools?
4. Can the system verify the caller’s identity and authorize each outgoing action?
5. Can reviewers trace memory access, gateway activity, and tool calls?
6. Do transactions still require human confirmation?
7. Do the savings justify the cost of running a shared platform?

## Sources and limitations

The voice trading, internal knowledge, contract review, and timing examples come from the AWS and HoyaBit session and lack independent verification. AgentCore features and runtime limits reflect AWS documentation at the time of writing and may differ from the version shown at the event.

- [Amazon Bedrock AgentCore documentation](https://docs.aws.amazon.com/bedrock-agentcore/) — official entry point for Runtime, Memory, Gateway, Identity, Policy, and Observability
- [Amazon Bedrock AgentCore FAQs](https://aws.amazon.com/bedrock/agentcore/faqs/) — Runtime types, session isolation, MCP/A2A support, and service capabilities
- [AWS Prescriptive Guidance: Operationalizing agentic AI on AWS](https://docs.aws.amazon.com/pdfs/prescriptive-guidance/latest/strategy-operationalizing-agentic-ai/strategy-operationalizing-agentic-ai.pdf) — operational context for security, observability, and governance from PoC to production
