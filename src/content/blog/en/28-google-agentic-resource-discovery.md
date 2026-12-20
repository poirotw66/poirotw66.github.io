---
title: "How Google’s Agentic Resource Discovery Specification Helps Agents Find Tools"
description: "A customer support example shows how ARD catalogs and registries work together and where MCP and A2A come in."
pubDate: 2026-06-23
updatedDate: 2026-08-29
tldr:
  - "Providers publish catalogs on their own domains. Agents can read a catalog directly or search a registry, then check the source and permissions before connecting."
audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "Cloud & Platform"
tags: ["MCP","Multi-Agent","Google","AI Agent"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 2
subtitle: "Where ARD, MCP, and A2A fit in the path from a catalog search to a working connection"
image: "/blog/28-google-agentic-resource-discovery/title_image.webp"
kind: article
showToc: true
---
A bank's customer service agent needs help with a regulatory question. Several lookup services are available. Which covers the customer's region? Which one does the compliance team publish? If the service moves, who updates the URL in the support application?

On June 17, 2026, Google announced **Agentic Resource Discovery (ARD)**, a common format for publishing information about tools, skills, and agents so other systems can find them. Junjie Bu and Srinivas Krishnan led the work. The specification is available under Apache 2.0 and open to contributions from other organizations.

> **Huahua in one sentence**
>
> A catalog can point you to a lookup tool. Check who runs it and whether you can use it before sending a request. 🐾
>
> **Huahua's engineering note**
>
> Check discovery, identity, and authorization separately. Even with an internal service, confirm which data the agent may send for this task.

## 1. How providers list tools and users find them

When agents hardcode service URLs, a change of address means updating every client. ARD separates the **catalog** each provider maintains from the **registry** that indexes multiple catalogs.

![ARD Architecture Diagram: The Operational Relationship between Catalog and Registry](/blog/28-google-agentic-resource-discovery/ard-infographics.webp)
*ARD Architecture Diagram: The organization on the left publishes `ai-catalog.json` on its own domain; the Registry crawls and indexes it; the Agent on the right establishes a direct connection with the target service after querying the Registry.*

### Providers maintain catalogs

An organization or individual developer can publish `/.well-known/ai-catalog.json` on a domain they control. The file can describe available tools and agents, when to use them, the protocols they support (such as MCP, A2A, or REST), and public information for checking their identity.

For example, `google.com/.well-known/ai-catalog.json` tells a client where to look for a catalog published under Google's domain. Establishing where a file came from still leaves a separate question. May this service handle a particular customer's data?

### Registries make catalogs searchable

If the support agent does not know which domain to check, it can search a registry. The registry collects catalogs from multiple providers, indexes them, and returns matching services and verification metadata. The agent can narrow the candidates by region and purpose.

## 2. Four steps from publication to connection

1. **Publish.** The compliance team lists its lookup service in a catalog and updates the entry as the service changes.
2. **Discover.** The support agent can fetch the catalog directly if it knows the provider's domain or search a registry to compare options.
3. **Verify.** The client checks signature information to determine whether the service comes from the expected organization.
4. **Connect.** Once authorized, the agent connects directly to the service using the protocol listed in the catalog, such as MCP, A2A, or REST.

## 3. What Google Cloud's Agent Registry manages

Teams that prefer a managed registry can evaluate **Agent Registry** in Google Cloud's Gemini Enterprise Agent Platform. The announcement describes the following features.

| Feature | Description |
| :--- | :--- |
| **Hosted Discovery** | Managed by Google Cloud, eliminating the need to host a Registry yourself |
| **Resource Governance** | Centrally control which Agents can be discovered and who can use them |
| **Globally Unique Namespace** | Prevents name collisions between Agents from different organizations |
| **Egress Policy Enforcement** | Controls which external resources Agents can connect to |
| **Compliance Support** | Supports regulatory requirements through Cryptographic Trust Manifests |

## 4. How different platforms work together

An open specification lets several platforms read the same catalog format. The compliance team can maintain one service description, and both customer support and risk analysis teams can find it with compatible tools. Each team still decides which providers to trust and which data it can share.

![ARD Industry Partners](/blog/28-google-agentic-resource-discovery/ard-logo-wall.webp)
*Google and industry partners involved in ARD.*

### Where MCP and A2A fit

ARD helps a client find a service. Once the client knows where to connect, it might use MCP (Model Context Protocol) to call a tool or A2A (Agent-to-Agent Protocol) to exchange messages and delegate work to another agent.

```
┌─────────────────────────────────────────────┐
│       Application Layer: Task Execution / Business Logic      │
├─────────────────────────────────────────────┤
│       Protocol Layer: MCP (Tool Calling) / A2A (Agent Comm.)  │
├─────────────────────────────────────────────┤
│       Discovery Layer: ARD (Capability Discovery / ID Verify) │  ← Focus of this article
├─────────────────────────────────────────────┤
│       Foundation Layer: DNS / HTTPS / Domain Ownership        │
└─────────────────────────────────────────────┘
```

## 5. What to check in a trial

Start with the specification's catalog schema, registry API, and signature verification sections. Then follow the quickstart to publish an `ai-catalog.json` file. The specification and reference implementations are on GitHub, where developers can raise issues or propose changes through pull requests.

For the support example, I would start with two tests. When the compliance team changes the service URL, can the agent find the new address? If an unapproved service with a similar name appears in the search results, can the system block the request before it sends customer data? The first test checks catalog updates. The second checks authorization.

> **Original Source**:
> This article is an in-depth analysis based on the official announcement on the Google Developers Blog:
> - [Announcing the Agentic Resource Discovery specification](https://developers.googleblog.com/announcing-the-agentic-resource-discovery-specification/) (2026/06/17)
> - Authors: Junjie Bu (Senior Staff Software Engineer) and Srinivas Krishnan (Distinguished Software Engineer)

## What to read next

- [MCP: the standard interface between models and tools](/en/blog/34-model-context-protocol-mcp/) covers the protocol layer used after a capability has been discovered.
- The [complete AI Agent guide](/en/blog/64-ai-agent-guide/) supplies the larger model, tool, state, evaluation, and governance picture.
- To compare a broader cross-vendor infrastructure direction, continue with [Cloudflare's Open Agentic Internet](/en/blog/86-cloudflare-open-agentic-internet/).
