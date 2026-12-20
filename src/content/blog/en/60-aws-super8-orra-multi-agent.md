---
title: "How AI Agents Divide the Work: AWS Coordination Patterns and Super 8’s ORRA Demo"
description: "A travel agency example explains graphs, swarms, and workflows. Super 8’s ORRA demo shows what it means to create an agent in two minutes."
pubDate: 2026-07-16
updatedDate: 2026-08-29
tldr:
  - "ORRA starts with a job description. Before launch, teams must check who can read data, who can invoke tools, and what happens when a handoff fails."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Enterprise AI","Architecture Patterns","AWS","Multi-Agent"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 7
kind: "article"
showToc: true
subtitle: "AWS × Super 8 — Multi-Agent Orchestration, AgentCore, and ORRA as an Agentic AI OS"
image: "/blog/60-aws-super8-orra-multi-agent/title_image.webp"
---
A travel agency wants an assistant to find hotels, arrange airport transfers, and prepare itineraries. The job description takes a few sentences. But if a hotel changes its check-in time, who tells the driver? If a rate lookup fails, how many times should the assistant retry?

An AWS cloud support engineer introduced several ways to coordinate agents. Brian Chen, founder and CEO of Super 8, then demonstrated **ORRA**, a product that lets business users define an AI assistant by writing a job description.

Super 8 calls the experience “recruiting an AI employee in two minutes.” I did not independently time the demo. Connecting data, setting permissions, and completing approvals will depend on the organization.

> **Huahua's take**
>
> “Help with hotel bookings” could mean checking availability or charging a credit card. Define where the assistant must stop and who can approve the next step.

## 1. How far can one agent get?

When a request arrives, the model decides whether it has enough information to answer. If it needs more, it calls a tool, adds the result to its context, and checks again.

```mermaid
flowchart LR
  Req[Request] --> LLM[LLM Inference]
  LLM --> Decision{Can answer directly?}
  Decision -->|Yes| Answer[Output result]
  Decision -->|No| Tool[Select Tools]
  Tool --> Result[Tool returns result]
  Result --> Context[Update Context]
  Context --> LLM
```

A single agent can look up a hotel's check-in time. Comparing rates, renting a car, planning an itinerary, and reviewing the budget may require the same model to plan, search, execute, and review. Combining all the rules and data in one context can increase token costs and make errors harder to trace.

Before splitting the work, answer three questions.

1. **Routing.** Who receives a request and decides where it goes?
2. **Responsibility.** Which decisions can each agent make, and which require approval?
3. **Handoffs.** What information does the next agent need? Who stops the process when data is missing or a step keeps failing?

## 2. Three ways to coordinate the work

### Graphs for conditional branches

Map the allowed steps and transitions. If a travel search returns too little information, go back and ask about dates or budget. Start planning once the details are available.

```mermaid
flowchart TD
  A[Collect Requirements] --> B[Query Data]
  B --> C{Sufficient data?}
  C -->|No| A
  C -->|Yes| D[Plan Proposal]
  D --> E[Output Result]
```

A graph makes it easy to trace why the system took a particular route. Every new branch adds a path to design and test.

### Swarms for dynamic handoffs

Some tasks have no predictable order. A traveler might ask about hotels, then car rentals, then switch hotels because parking costs too much. In a swarm, agents choose whom to consult next based on what they know. The diagram shows one possible route.

```mermaid
flowchart LR
  User[User Request] --> Sup[Supervisor / Router]
  Sup --> A[Agent A]
  Sup --> B[Agent B]
  A --> C[Agent C]
  B --> C
  C --> Sup
  Sup --> Out[Output Result]
```

If the hotel agent needs a rental quote and the car agent needs a hotel address, they may wait on each other or keep passing the request back and forth. Limit eligible recipients, handoffs, and total steps. Specify when to ask the traveler for clarification or stop.

### Workflows for fixed sequences

Product search, adding an item to a cart, checkout, and payment follow a clear sequence. Encoding the conditions for each step makes it easier to estimate costs, audit actions, and debug failures.

```mermaid
flowchart LR
  A[Step 1] --> B[Step 2]
  B --> C[Step 3]
  C --> D[Step 4]
```

The trade-off is flexibility. An unexpected exception may require a new step or a human decision.

## 3. How do agents exchange information?

**Shared storage or queues.** One agent writes results to a database, object store, file system, or message queue. Another picks them up later. They can work asynchronously, and the records support audits and replay. Reads, writes, and waiting can add latency.

**Direct communication with A2A.** An agent can read another agent’s published capabilities to discover supported tasks, calling conventions, and input and output formats. The presentation used `.well-known/agent.json`. Check the protocol version and the location advertised by the actual service before integrating.

## 4. How the travel agency handles a handoff

In the example from the talk, a supervisor receives the traveler’s request and assigns work to specialists in transportation, accommodation, and itinerary planning. Specialists can exchange information directly. The supervisor combines the results for the traveler.

```mermaid
flowchart TD
  User[User Request] --> Sup[Supervisor Agent]
  Sup --> Car[Transportation / Car Rental Agent]
  Sup --> Hotel[Accommodation Agent]
  Sup --> Trip[Itinerary Planning Agent]
  Car --> Trip
  Hotel --> Trip
  Trip --> Sup
  Sup --> UserOut[Reply to User]
```

Suppose the traveler wants to stay near a train station. The hotel agent can shortlist properties and send the addresses to the transportation agent for transfer estimates. The itinerary planner can then decide how many stops fit on the first day. The traveler only has to state the preference once.

## 5. What can Amazon Bedrock AgentCore manage?

A team building its own platform might run services on ECS or Lambda, store session state in DynamoDB, and implement conversation history, token handling, isolation, monitoring, and evaluation. Separate implementations across projects can make access rules inconsistent and tool calls difficult to trace.

AWS presented the following shared services and configuration options.

| Component | Role |
| --- | --- |
| Runtime | Manages sessions and execution. MicroVM workloads can run for up to eight hours. Persistent or resource-intensive workloads can use Instances with sessions of up to 14 days |
| Harness | Configures memory, tools, and security checks |
| Model integration | Connects Bedrock foundation models, fine-tuned models, and models trained in SageMaker |
| Identity | Handles authentication and token exchange. The speaker used Amazon Cognito as an example |
| Gateway | Connects Lambda functions, external APIs, or capabilities provided by other agents |
| Registry | Helps teams register, find, and reuse tools and agents |
| Policy | Limits tool access to reduce the impact of prompt injection |
| Memory | Shares authorized preferences and context |
| Observability and evaluation | Tracks runtime, success rates, and output quality |

At the travel agency, Runtime associates the conversation with a session ID. Memory stores reusable preferences. Gateway can expose a transfer quote tool to the itinerary planner and record its calls. The team still needs to decide who can request a quote and who can book a car.

## 6. What happens during ORRA’s two-minute demo?

Brian Chen described a familiar problem. Business users know what they need but may have no experience with code, YAML, or tool configuration. Companies also have concerns about privacy and permissions. Super 8 designed ORRA, which it calls an Agentic AI OS, to start with a job description.

### Describe the job and add skills

A travel agency might write the following.

> I need an itinerary assistant. Compare hotels and airport transfers using the traveler’s dates and budget. List the costs and any details that need confirmation. You may request quotes but cannot book on the customer’s behalf.

ORRA asks follow-up questions to fill in missing details. According to Super 8, a **Builder Agent** turns the description into role settings, tools, and behaviors. An **Evaluator Agent** checks the result against the original request and looks for missing skills, tools, or restrictions.

Users can then drag components into place, upload data, and configure tools. Super 8 says the assistant can be deployed to Slack, Microsoft Teams, LINE, or Messenger.

### What still needs testing?

Super 8 says ORRA runs its agents on Amazon Bedrock AgentCore. During a trial, check data isolation across tenants, departments, and channels. Verify that approvals and monitoring cover every tool call.

> **Huahua's engineering note**
>
> Use the same account to ask “How much is the transfer?” and then “Book it for me.” If the role only permits quotes, the tool should reject the booking. Repeat the test on another channel to check that permissions match.

## Seven questions before launch

1. Could one agent and a fixed workflow handle the request?
2. Who assigns work, who carries it out, and who combines the results?
3. Does the process need a fixed sequence, conditional branches, or dynamic handoffs?
4. Do handoffs use storage, queues, or A2A? How does the system handle failure?
5. Who maintains sessions, memory, tools, permissions, and authentication?
6. Can business users tell from the interface what the assistant can and cannot do?
7. Have teams tested deployment and approvals across tenants and channels?

Related cases include [AWS × HoyaBit Bedrock AgentCore](/en/blog/56-aws-hoyabit-bedrock-agentcore/), [EKS Multi-tenant AI Agent Sandbox](/en/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/), and [FinOps × AI Agent Governance](/en/blog/58-ecloudvalley-omifin-maiah-governance/).

## Sources and limitations

ORRA’s setup steps, supported channels, and timing come from Super 8’s presentation and product materials. Retest with your own tools, identity system, and approvals. Graphs, swarms, and workflows illustrate three coordination choices. AWS supports other designs as well.

- [Super 8: ORRA product launch](https://blog.no8.io/orra-ai-workforce-platform-launch) — product positioning, natural-language recruitment, and governance flow
- [Amazon Bedrock AgentCore documentation](https://docs.aws.amazon.com/bedrock-agentcore/) — Runtime, Memory, Gateway, Identity, Policy, and Observability
- [AWS: Guidance for Multi-Agent Orchestration](https://docs.aws.amazon.com/solutions/multi-agent-orchestration-on-aws/) — official reference architecture for supervisors and specialist agents
- [Amazon Bedrock AgentCore FAQs](https://aws.amazon.com/bedrock/agentcore/faqs/) — MCP/A2A support and current Runtime lifecycle
