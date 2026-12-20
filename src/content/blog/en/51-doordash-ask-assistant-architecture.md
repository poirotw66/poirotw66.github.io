---
title: "How Ask DoorDash Remembers Preferences and What a 24% Conversion Lift Means"
description: "How DoorDash uses three kinds of memory, MCP tools, and automated conversations to test a shopping assistant that leaves checkout controls to code."
pubDate: 2026-07-14
updatedDate: 2026-08-29
tldr:
  - "DoorDash reported a 24% lift in grocery checkout conversion during a seven-day memory experiment. The absolute change depends on the baseline rate."
audience:
  - "Engineers and product teams interested in AI Engineering, implementation patterns, and technical trade-offs."
  - "Readers who want to know what the product can do and how to use it."
category: "AI Engineering"
tags: ["AI Agent","MCP","Machine Learning","Platform Engineering","Enterprise AI"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 5
kind: "article"
showToc: true
image: "/blog/51-doordash-ask-assistant-architecture/title_image.webp"
---
You order ramen, then say, “Add a soft-boiled egg.” A shopping assistant has to remember the ramen to know where the egg belongs. When you say “Check out,” the system has to decide whether it can proceed with a transaction.

**Ask DoorDash** helps customers find restaurants and plan meals, with a goal of building a cart in under two minutes. In a seven-day production test of its memory system, DoorDash reported a **24% increase in grocery checkout conversion**, a 17% increase in average basket size, and 7% fewer conversation turns. For open-ended restaurant searches, the company also reported a 15% lift in conversion.

> **Huahua in one sentence**
>
> If 25 out of 100 shoppers originally checked out, a 24% lift would bring that to 31. That baseline is illustrative.

## 1. Who handles the conversation and who updates the cart?

![DoorDash Assistant Runtime Architecture](/blog/51-doordash-ask-assistant-architecture/doordash_runtime.webp)

*Assistant runtime architecture (DoorDash Engineering Blog)*

The assistant runtime receives customer requests, assigns work to specialized agents, and tracks session state. Agents use shared Model Context Protocol (MCP) tools for catalog searches, recommendations, cart changes, checkout, and order history.

For example, the model can call `add_item_to_cart()`. As long as the tool interface stays the same, the backend team can change the cart service without rewriting the system prompt.

## 2. What do the three kinds of memory store?

![DoorDash Memory Architecture](/blog/51-doordash-ask-assistant-architecture/doordash_memory.webp)

*How DoorDash creates, stores, and uses memories (DoorDash Engineering Blog)*

1. **Long-term memory.** Offline analysis of past purchases identifies preferred cuisines and dietary patterns such as vegan or gluten-free shopping.
2. **Session memory.** The current conversation tells the assistant that the egg goes with the ramen.
3. **Agentic memory.** The assistant records information a customer explicitly provides. “I’m allergic to peanuts” can guide later recommendations and cart checks, though storing the information cannot guarantee an allergen-free meal.

For each request, the system uses semantic vector search across all three stores, ranks the matches, and adds relevant details to the prompt. Leaving out unrelated records reduces token usage.

## 3. What happens when a customer says “Check out”?

The model translates the request into a structured instruction. Application code applies transaction rules and runs confirmation steps before allowing payment. This reduces the risk of a misunderstood instruction triggering a charge.

DoorDash also saves versions of carts and recommendations. If the model changes the wrong item, a customer can return to an earlier cart. Restoring a cart is distinct from reversing a completed payment.

## 4. How does DoorDash run over 2,000 evaluations a day?

One model plays a customer with specific food preferences and conversational habits. The other acts as the shopping assistant. They exchange several messages in an isolated environment where tools replay recorded API responses. Engineers can repeat scenarios without placing real orders.

DoorDash reports over 2,000 automated evaluations per day. A regression run fell from six hours to 20 minutes. In one model migration, latency dropped by 35% and the quality score rose by eight points.

> **Huahua's engineering note**
>
> Domain teams build specialized agents while the platform team maintains the shared runtime, tools, memory, and evaluation infrastructure. To see how well that split works for you, track regression time, incorrect actions, and checkout conversion separately.

## Further Reading

- Start with the [Complete AI Agent Guide](/en/blog/64-ai-agent-guide/) for a shared framework across tools, memory, and evaluation.
- Compare it with [Amazon × TapPay Agentic Commerce](/en/blog/55-amazon-tappay-agentic-commerce/) to examine confirmation flows and control boundaries for high-risk actions.
- To turn runtime, permissions, and observability into platform capabilities, continue with [Enterprise Agents on Bedrock AgentCore](/en/blog/56-aws-hoyabit-bedrock-agentcore/).

*Reference: [InfoQ - How DoorDash Built an AI Shopping Assistant That Doesn’t Rely on the LLM Alone](https://www.infoq.com/news/2026/07/doordash-ai-ask-assistant/)*
