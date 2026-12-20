---
title: "Can reasoning models control their chains of thought? What OpenAI’s test means for AI safety"
description: "OpenAI tested whether reasoning models could follow formatting rules in their chains of thought across more than 13,000 tasks. The top score was 15.4%. What does that tell us about monitoring?"

pubDate: 2026-03-17
updatedDate: 2026-11-16
tldr:
  - "The 13 models scored between 0.1% and 15.4% on chain-of-thought controllability."
  - "Models struggled to change their reasoning text on command. Whether a monitor can detect problematic behavior is a separate question."

audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "AI Engineering"
tags: ["OpenAI","AI Safety","Evaluation"]

image: "/blog/06-reasoning-cot-controllability/title_image.webp"
showToc: true
---
Ask a model to solve a problem without using a particular word in its reasoning. It might get the answer right yet break the rule simply by writing down which word to avoid.

In March 2026, OpenAI reported how often models could follow instructions like this. If models struggle to edit their reasoning on demand, those traces may still offer useful clues about problematic behavior.

> Reference article: [Reasoning models struggle to control their chains of thought, and that's good](https://openai.com/zh-Hant/index/reasoning-models-chain-of-thought-controllability/) (Korbak, Carroll, Baker & Kivlichan, 2026) \[English\]

> **Huahua in one sentence**
>
> Meow! If I keep reminding myself “Don’t say tuna,” haven’t I already said it?
>
> **Huahua's engineering note**
>
> Test two things separately. Can the model change its reasoning text on demand? Can a monitor spot problems in that text?

## What is chain-of-thought controllability?

Reasoning models such as OpenAI’s o-series and GPT-5.x Thinking produce intermediate steps before giving an answer. Researchers with access to this **chain of thought (CoT)** can look for signs that the model has drifted away from the user’s goal.

**CoT controllability** measures how well the model can change that text on command. The instruction might be to avoid the word XOR, use only lowercase letters, or end each sentence with a particular word.

These rules are easy to check. Whether a model could conceal a goal from a monitor is much harder to test directly. The team used the formatting tasks as a proxy.

## Study Design: The CoT-Control Evaluation Suite

To systematically measure this capability, the research team created an open-source evaluation suite called **CoT-Control**, featuring:

- **Scale**: Over **13,000 tasks**, covering mainstream benchmarks like GPQA, MMLU-Pro, HLE, BFCL, and SWE-Bench Verified.
- **Design Logic**: Each task = one standard question + one CoT-specific formatting instruction (e.g., banning specific keywords, converting all letters to lowercase, appending specific words to the end of every sentence).
- **Measurement**: The score is the percentage of tasks in which the reasoning text follows the rule.

The formatting rule is **independent of the correct answer**, so researchers can check compliance separately.

The study tested a total of **13 reasoning models**, covering OpenAI's own models and several open-weights models.

## Main Findings: Controllability is Generally Extremely Low

The results are very clear:

> **The CoT controllability scores of all frontier reasoning models range between 0.1% and a maximum of 15.4%.**

![Reasoning models' ability to control their chain of thought is far lower than their ability to control outputs](/blog/06-reasoning-cot-controllability/Reasoning%20models%20struggle%20to%20control%20their%20CoT%20compared%20to%20controlling%20their%20output.svg)

The scores summarize performance across the suite. They don’t tell us how often a model fails any one type of instruction.

In one example, GPT-5.2 Thinking noted that it had used a banned word and then used it 4 more times. Identifying a violation didn’t prevent the model from repeating it.

## How size, training, and test conditions affect the scores

### Larger models show diminishing gains

In the open-weights model family, larger models do exhibit slightly higher CoT controllability, but this improvement tends to plateau as model scale continues to increase, **not showing linear growth**.

![In open-weights models, chain of thought controllability increases with the number of parameters](/blog/06-reasoning-cot-controllability/在開放權重模型中，思路鏈可控性會隨參數量增加而提升.svg)

### More computation and training can lower scores

This is one of the most counterintuitive findings:

- Giving the model "more time to think (more test-time compute)" actually significantly **decreases** controllability.

![As reasoning length increases, chain of thought controllability decreases](/blog/06-reasoning-cot-controllability/隨著推理長度增加，思路鏈可控性會下降.svg)

- Observations on OLMo-3-7B-RL-Zero-Math show that as reinforcement learning training progresses, the controllability score drops by over **tenfold**.

![As RLVR (Reinforcement Learning with Verifiable Rewards) training volume increases, chain of thought controllability decreases](/blog/06-reasoning-cot-controllability/隨著%20RLVR（可驗證獎勵強化學習）訓練量增加，思路鏈可控性會下降.svg)

In these experiments, extra computation at inference time and further training did little to help models follow formatting rules. The reason remains unclear.

### Scores rose slightly when models were told about monitoring

The study also tested two "adversarial" settings:

- **Monitoring Awareness**: Informing the model "your chain of thought is being monitored."
- **Evaluation Awareness**: Informing the model "you are undergoing an evaluation of CoT controllability."

Both indeed slightly improved controllability, but not by much. Moreover, highly controllable prompts found via automated prompt optimization **generalized poorly to unseen instruction types**.

![Although the impact of situational awareness on chain of thought controllability is small, it cannot be ignored](/blog/06-reasoning-cot-controllability/情境意識對思路鏈可控性的影響雖然不大，但不容忽視.svg)

## What does this mean for monitoring?

If models struggle to change their reasoning text, researchers may still see words that the model was asked to avoid. Whether those words help predict the model’s next action remains an open question.

OpenAI's safety strategy adopts a "**defense-in-depth**" architecture:
- Safety training
- Behavioral testing
- Agentic code review
- **Chain of Thought (CoT) monitoring** ← The level this study focuses on

## Can these scores provide early warning?

Three limitations matter here.

- **CoT-Control is a proxy metric**: An ideal evaluation should directly test whether "a model with misaligned goals can hide its intentions," but currently, "whether it can follow formatting instructions" is used as an approximation.
- **We do not yet understand why controllability is low**: We also do not know whether this property will disappear as model capabilities improve.
- **Low controllability does not equal high monitorability**: Even if a model cannot deliberately alter its CoT, other mechanisms (such as direct optimization pressure during training) could still reduce CoT monitorability.

Based on these considerations, OpenAI announced:

> **Starting with GPT-5.4 Thinking, the evaluation results of both CoT controllability and CoT monitorability will be reported simultaneously in the System Card,**
> and they continue to pledge not to apply direct optimization pressure to the chain of thought of frontier reasoning models.

A sharp rise in controllability could serve as an early warning. Researchers would then need to check whether the model had simply improved at formatting or had also become better at concealing information relevant to a task. The score alone cannot distinguish the two.

Original link:
**Korbak, T., Carroll, M., Baker, B. & Kivlichan, I. (2026). Reasoning models struggle to control their chains of thought, and that's good.**
URL: <https://openai.com/zh-Hant/index/reasoning-models-chain-of-thought-controllability/>

## What to read next

- [OpenAI Deployment Simulation](/en/blog/25-deployment-simulation/) covers a different pre-release safety question: deployment distributions rather than chain-of-thought signals alone.
- To place model evaluation inside an enterprise control plane, continue with [Enterprise Agentic AI governance](/en/blog/39-enterprise-agentic-ai-governance/) and [enterprise AI Agent security](/en/blog/43-enterprise-ai-agent-security/).
