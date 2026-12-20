---
title: "What Is Vibe Coding? How I Divide Work Between an AI IDE and a Coding Agent"
description: "When do I edit code alongside AI, and when do I give an agent a task? Here’s how I decide, from the first prototype to a change I can ship."
pubDate: 2025-02-26
updatedDate: 2026-08-29
tldr:
  - "As AI takes on more implementation work, I spend more time defining the problem and designing the system."
  - "When requirements are unclear, I build a small prototype and write tests for the behavior worth keeping."
audience:
  - "Engineers and creators using AI-assisted development"
  - "Anyone deciding which tasks to delegate to AI and which decisions to make themselves"
category: "AI Engineering"
tags: ["Vibe Coding","Developer Tools","Agentic Coding"]

image: "/blog/01-note-to-self/title_image.webp"
showToc: true
---
## When do I hand work to an agent?

Over the past year, I’ve started asking a question before I write code. Am I still figuring out what the software should do, or can I already tell whether a change is correct?

When I’m exploring a design, I like working in an AI IDE. I can highlight a function, ask about two ways to change it, and try one while the code is in front of me. Once I can describe the expected behavior and how to test it, I’m more comfortable handing a coding agent a task that spans several files. I still review the diff and run the tests.

GitHub Copilot, Cursor, Claude Code, OpenAI Codex, and Google Antigravity offer overlapping ways to work. The important choice for me is how much of the next step I want to delegate.

> **Huahua in one sentence**
>
> Meow! Before you hand over the keyboard, can you tell me what a good result would look like?
>
> **Huahua's engineering note**
>
> Give the agent an example that should pass and one that should fail. Check both before accepting the change.

## What I took from vibe coding

When [Andrej Karpathy introduced “vibe coding” in February 2025](https://x.com/karpathy/status/1886192184808149383), he described a hands-off way to build disposable weekend projects. Run the code, paste errors back into the chat, and ask for another change.

What appealed to me was how quickly I could find out whether an idea worked. For software I’ll have to maintain, I also want a written record of the behavior I chose, tests to protect it, and someone who understands the change well enough to take responsibility for it.

## What does “remember my filters” mean?

Suppose I ask AI to remember the filters on a search page. A first version might keep the filters after I refresh. That sounds fine until I send a colleague a link and they see a different list.

The prototype helped me spot a decision I’d missed. Should the filters belong to the browser, the account, or the link? If the goal is to share a search, I want the link to carry the filters. If the goal is to reopen my own workspace tomorrow, I might choose differently.

That’s where I spend more of my engineering time now. I can get two implementations quickly. I still have to decide which experience the product should offer.

## How I revise the spec

I start with the smallest behavior I can try, then update the spec as I learn.

1. Describe a concrete task, such as sharing a filtered list.
2. Ask AI for a first version and try it in another browser.
3. Compare what the recipient sees with what the sender expected.
4. Decide what should happen if a filter is missing or invalid.
5. Write those decisions into the spec and turn the examples into tests.

This reminds me of the Build → Measure → Learn cycle in Eric Ries’s *The Lean Startup*. AI shortens the build step. Trying the result with someone else is still how I find out whether I’ve solved the right problem.

## What I check before shipping

A quick prototype lets me compare approaches before committing to an architecture. Once other people rely on the software, I want to know which assumptions the tests cover, whether the change affects existing users, and how I’ll roll it back if it fails.

For the search page, I’d open an old link as well as a new one. If a new filter breaks every link people have already shared, a successful demo of the new feature tells me very little.

I expect more people who don’t write code every day to build their own tools. For engineers, that makes it even more useful to explain the choices behind a system in plain language. A question as simple as “What should your colleague see when they open this link?” can change the whole design.

## Original source and further reading

- To compare coding environments, read [AI software development environment selection](/en/blog/89-ai-powered-software-development-environments/).
- When a prototype needs sustained maintenance, continue with [From Vibe Coding to Harness Engineering](/en/blog/49-the-new-sdlc-with-vibe-coding/) and the [Harness Engineering reading map](/en/blog/13-harness-engineering-reading-map/).
- Term origin: [Andrej Karpathy's original post](https://x.com/karpathy/status/1886192184808149383). The review and testing practices above are my own additions.
