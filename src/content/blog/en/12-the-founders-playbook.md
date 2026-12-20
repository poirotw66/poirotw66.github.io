---
title: "Starting a company in 2026: How do you decide what to build when AI speeds up development?"
description: "A practical reading of Anthropic’s founder’s playbook for small teams deciding how to test demand, measure retention, and divide the work."

pubDate: 2026-05-25
updatedDate: 2026-05-25
tldr:
  - "Ask customers how they handled the problem last time before deciding what to build first."
  - "After launch, track who comes back, pays, or recommends the product to friends."
audience:
  - "Founders and small product teams testing a new idea"

category: "Startup"
tags: ["AI","AI Agent","Claude"]

image: "/blog/12-the-founders-playbook/title_image.webp"
showToc: true
---
Imagine spending an evening building a meeting summarizer. Your friends love it, but nobody opens it again the following week. Would automatic translation and a nicer export bring them back?

After reading [Anthropic’s introduction to The Founder’s Playbook](https://claude.com/blog/the-founders-playbook), I kept coming back to one question. **If you could ship a feature tomorrow, how would you find out today whether anyone needs it?**

> **Huahua in one sentence**
>
> Meow! Ask your friends what kept them at work late after their last meeting.
>
> **Huahua's engineering note**
>
> Write down what would change your mind before you start building. AI might give you three versions overnight, but you still have to decide which one to keep.

## PDF reading notes

I put together `2026_AI_Startup_Blueprint-v1` for offline reading using Anthropic’s article and other public material. See the article above for the original exercises and prompts.

- [Download Compiled PDF](/blog/12-the-founders-playbook/2026_AI_Startup_Blueprint-v1.pdf)

<div
  data-pdf-viewer
  data-src="/blog/12-the-founders-playbook/2026_AI_Startup_Blueprint-v1.pdf"
  data-title="2026 AI Startup Blueprint (Compiled Version)"
  data-height="800px"
></div>

## Podcast Audio Version

If you prefer listening, below is a YouTube guided tour highlighting the key points of this article (approx. 30 minutes). You can listen while cross-referencing with the compiled PDF and the main text.

<div
  data-youtube-facade
  data-mode="audio"
  data-video-id="ItWMxiIFx6o"
  data-title="The New Rules of Startups in 2026 — Podcast Guide"
  data-poster="/blog/12-the-founders-playbook/title_image.webp"
  data-play-label="Play Podcast"
></div>

- [Listen on YouTube](https://youtu.be/ItWMxiIFx6o)

## 1. Which tasks should you give AI?

Founders once had to consider raising money and hiring engineers before they could show customers a working version. Today, a founder who knows the customer’s workflow can prototype with AI even without an engineering background. The idea of a ten-person unicorn is appealing, but someone still has to decide what to build, how to test it, and who is responsible.

Here’s how I’d divide the work with Claude.

- **Claude Chat** works well for a quick discussion. Before a meeting, ask it to point out gaps in your pitch.
- **Claude Cowork** can help compare dozens of customer interviews and identify recurring complaints.
- **Claude Code** can edit the project, run tests, debug, and refactor.

## 2. How did customers solve the problem last time?

AI can quickly build a feature nobody needs. To check for problem-solution fit, start with three questions.

1. **Who has the problem?** When did it last happen? How often does it happen, and how long does it take to resolve?
2. **Which step causes the most trouble?** Customers may already have meeting summaries. They might spend hours afterward tracking down who agreed to do what.
3. **What justifies another round of development?** Which incidents from customer interviews support your interpretation? What would you look for in a trial?

Ask Claude to challenge your assumptions, then take those questions back to customers.

```markdown
Prompt Example:
"Please act as a skeptic and raise the 10 sharpest challenges against my startup idea,
focusing specifically on market demand, competitive advantage, and execution risks."
```

## 3. What should the first version prove?

If assigning follow-up work is the problem, your minimum viable product (MVP) could simply turn meeting notes into a list of tasks and owners. Find out whether people use it to assign work before adding more features.

### Decide what to measure before launch

- **Activation**. Which first action shows someone used the core feature? Sharing a task list with a colleague might count.
- **Retention**. Set targets for days 1, 7, and 30. Compare the share of returning users across customer groups.
- **Business goals**. How many people should still be using the product or paying for it on days 7 and 30?

Likes, registrations, and sign-ins tell you little about willingness to pay. Try two more checks for product-market fit (PMF).

1. **The Sean Ellis test**. Ask users how disappointed they would be if they could no longer use the product. A “very disappointed” response from over 40% is a promising sign.
2. **Step back**. When the founder stops sending personal reminders, do users return on their own? Do they recommend the product to others?

### Record technical trade-offs in CLAUDE.md

Quick prototypes can accumulate technical debt. Put your architectural principles, acceptable trade-offs, and coding conventions in `CLAUDE.md` so Claude can refer to them in future sessions.

```markdown
# Architectural Principles
- Prioritize simplicity over perfection
- Use PostgreSQL as the primary database
- API design follows RESTful principles

# Technical Debt Trade-offs
- Acceptable: Using third-party services to accelerate development
- Unacceptable: Sacrificing data security

# Coding Style
- TypeScript strict mode
- Functional programming preferred over object-oriented
- Test coverage > 80%
```

## 4. What still has to wait for the founder?

Once people start using the product, check whether the team can serve more customers consistently.

1. **Where do customers come from?** Calculate customer acquisition cost (CAC) by channel. The playbook suggests checking whether lifetime value (LTV) reaches at least 3 times CAC.
2. **Can the system handle demand?** Check expected production loads, security and compliance requirements, and who gets alerted when something fails.
3. **Does work stop when the founder steps away?** Look at support triage, routine reports, and sprint planning. Which tasks could teammates or tools take over?

Claude Cowork can help you review the routine.

```markdown
Prompt Example:
"Analyze my daily workflow and identify which tasks can be fully automated.
Focus on: customer support, report generation, meeting scheduling, and data analysis."
```

## 5. What changes when you start selling to enterprises?

As the founder spends more time with prospective customers, the team needs to make decisions independently. Before signing a multiyear contract, prepare for three kinds of work.

- **Sales**. Define your ideal customer profile (ICP), then adapt your pitch and sales guide to each segment.
- **External communications**. Prepare analyst briefings, IPO roadshow scripts, technical white papers, or service-level agreements (SLAs) as needed.
- **Support**. Use Claude Cowork to help document ticket routing, escalation, and SLA tracking. Assign responsibility for following up with customers.

Try handling a ticket without involving the founder. Does everyone know whom to contact and where to find the commitments made to that customer? An IPO or acquisition will also bring scrutiny of financial controls, compliance, and risk management.

## 6. What can competitors copy?

A competitor could quickly build another task list. It takes longer to learn which exceptions matter to customers. Did a speaker suggest an idea, report someone else’s commitment, or agree to take on the work?

Turn these cases, domain terms, and business rules into tests. Run them after each change to catch recurring mistakes.

```
Users interact → Generate data → Optimize model →
Improve experience → Attract more users → Generate more data
```

For a legal technology product, a team could build test cases from court decisions it has permission to use, lawyers’ workflows, and common mistakes. Check the reasoning and compliance requirements. As customers report problems, update the knowledge base and tests.

## Before opening Claude Code again

Spend an hour writing down three things. What went wrong for the customer last time? Which action would show that the first version helped? Which technical trade-offs belong in `CLAUDE.md`? If you can’t answer the first question yet, use that hour to arrange a customer interview.

## Further Reading

- [What Is Vibe Coding: How AI IDEs and Code Agents Split the Work](/en/blog/01-note-to-self/)
- [Agentic RAG: Vector Search Meets Agentic Reasoning](/en/blog/07-agentic-rag/)
- [The founder's playbook: Building an AI-native startup (Anthropic Official)](https://claude.com/blog/the-founders-playbook)
