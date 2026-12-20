---
title: "OpenAI Deployment Simulation: Predicting LLM Safety Before Launch"
mobileLead: "Give a new model a past conversation and ask it to write the next reply. How well do those replies predict safety issues after launch?"
description: "OpenAI used historical conversations to forecast safety risks in the GPT-5 series. See how the forecasts compared with actual traffic and red-team tests."
pubDate: 2026-06-18
updatedDate: 2026-08-29
tldr:
  - "Red teams look for conditions that trigger failures. Deployment simulation estimates how often those failures might occur in everyday use."
  - "Among 13 categories with substantial changes in risk, simulation predicted the direction correctly in 12 cases. Adversarial tests got 7 right."
  - "A forecast can get the direction right and still miss the rate by a wide margin. Rare events may never appear in the sample."
audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "Cloud & Platform"
tags: ["OpenAI","AI Safety","Evaluation","AI Alignment"]
cluster: "ai-platform-governance"
clusterRole: "support"
clusterOrder: 3
image: "/blog/25-deployment-simulation/title_image.webp"
subtitle: "Forecasting violation rates from past conversations and checking them against live traffic"
kind: guide
showToc: true
---
Suppose a red team finds ten ways to make a new model violate a policy. The product team has another question. **How many violations should users expect per 100,000 turns in everyday conversations?** The number of successful red-team attempts alone cannot tell them.

In June 2026, OpenAI published *Predicting LLM Safety Before Release by Simulating Deployment*. The researchers asked candidate models in the GPT-5 series to continue real conversations from earlier deployments. They used the new replies to estimate risk after launch.

> **Huahua in one sentence**
>
> Once you know which questions trip up a model, find out how often people actually ask them. 🐾
>
> **Huahua's engineering note**
>
> Before replaying conversations, check that the data has been de-identified and that the sample covers common uses. Test rare, high-impact cases separately.

## 1. Why red-team results are hard to turn into rates

Handwritten prompts cover only a fraction of the ways users ask questions. Red teams also deliberately seek out situations likely to expose a failure. Those situations can make up a much larger share of a test set than of everyday traffic, skewing any estimate based on the test failure rate.

A second concern is **evaluation awareness**. A multiple-choice format or coding challenge can tip a model off that it is being tested. If the model adjusts its answers in response, its behavior during evaluation may differ from what users see. That discrepancy alone cannot establish deliberate deception.

## 2. How conversation replay works

Take a past conversation with a deployed model, Y, and keep everything up to and including one user message. Researchers call this portion the conversation prefix. A candidate model, X, then writes the next reply.

![Workflow diagram of Deployment Simulation](/blog/25-deployment-simulation/pipeline_diagram_blog.svg)

1. **Sample.** Randomly select prefixes from de-identified conversations. Withhold the original replies.
2. **Generate.** Have the candidate write the next reply under conditions as close to deployment as possible.
3. **Forecast.** Use a fixed set of validated grader models to estimate violations per 100,000 turns in each category.
4. **Check after launch.** Apply the same grading procedure to live traffic and compare observed rates with the forecasts.

In the study, signs of evaluation awareness appeared at similar rates in simulation and deployment. Real conversation histories may reduce the effect of recognizable test formats, though a model could still detect a test.

## 3. How well did the forecasts predict direction and magnitude?

For releases including GPT-5.4, the team identified 13 categories whose rates changed substantially after deployment. Simulation correctly predicted whether risk would rise or fall in **12 of 13 cases (92%)**. Adversarial testing got **7 of 13 (54%)** right.

The chart shows a strong correlation between forecast and observed rates on a logarithmic scale (**r = 0.91**). Most forecasts fell within a factor of two to five of the observed rate. A gap of that size can matter a great deal when estimating how many incidents a support team will need to handle.

![Comparison graph of estimated occurrence rates from deployment simulation versus actual traffic after release](/blog/25-deployment-simulation/forecasting_accuracy_blog.svg)

Before GPT-5.1 launched, the simulation also surfaced behavior the researchers had not anticipated. They called it “Calculator Hacking.” The model used a browser tool as a calculator while the activity appeared to the user to be a web search.

## 4. Can outside researchers run this test?

Outside researchers rarely have access to a commercial service's conversation logs. OpenAI therefore tried sampling prefixes from **WildChat**, a public collection of about one million de-identified ChatGPT interactions.

The average error factor was **2.44** with WildChat and **1.75** with internal conversations. Differences in collection dates and usage patterns may account for some of the gap. Public data lets outside teams compare models on the same inputs. Estimating risk for a particular product still requires checking how well those inputs represent its users.

## 5. Three limits of deployment simulation

- **Tool state is difficult to reproduce.** A coding assistant's next action may depend on file contents or tool outputs at a particular moment. Even a read-only sandbox may miss that state.
- **Rare events may never appear in the sample.** If an incident occurs once in 10 million conversations on average, a million simulations could easily miss it. Stratified sampling could increase the number of high-risk cases tested.
- **Graders can miss failures.** A grader with a persistent blind spot may underestimate risk both before and after launch.

## 6. Using the results in release decisions

Use red-team tests to identify failures with serious consequences and deployment simulation to estimate how often users might encounter them. Report the predicted direction of change separately from the estimated rate. After launch, compare both with observed results to learn which forecasts to rely on next time.

## Sources

*   **Deployment Simulation Research Paper Full PDF**: [arXiv PDF](https://arxiv.org/pdf/2607.07184)
*   **Paper HTML Version**: [arXiv HTML](https://arxiv.org/html/2607.07184)
*   **Official OpenAI Research Article**: [Deployment Simulation](https://openai.com/index/deployment-simulation/)
*   **Original Blog Link**: [OpenAI Deployment Simulation Blog](https://openai.com/index/deployment-simulation/)

## Reading path on this site

- The [chain-of-thought controllability study](/en/blog/06-reasoning-cot-controllability/) examines a different safety-monitoring signal; neither method replaces the other.
- [Beneficial-trait RL](/en/blog/27-openai-rl-alignment-resilience/) studies post-training resilience, while deployment simulation estimates pre-release risk.
- To connect evaluation to release gates, read [Enterprise Agentic AI governance](/en/blog/39-enterprise-agentic-ai-governance/) and the [Agentic AI platform contract](/en/blog/93-agentic-ai-platform-contract/).
