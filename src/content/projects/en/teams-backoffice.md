---
title: "Teams Backoffice · Knowledge operations"
description: "A look at the console, knowledge portal and background jobs for publishing and reconciling changes separately from the Teams conversation service."
pubDate: 2026-12-12
tldr:
  - "The React console and knowledge portal handle maintenance while Teams Agent owns conversations."
  - "Workers publish and reconcile content against a pinned shared core."
audience:
  - "Engineers designing IT support or knowledge workflows"
tier: main
subtitle: "React · Python · Knowledge Portal"
impact: "Check edits, publication and retrieval as separate steps."
image: "/projects/teams-backoffice/title_image.webp"
---

## Can colleagues find an FAQ as soon as it is edited?

Suppose an application changes from email to a form. The new instructions appear in the editor. Which version will the assistant cite when a colleague asks in Teams? This fictional example explains why publishing and reconciliation belong in the back office.

## Where conversation ends and maintenance begins

[Teams Agent](/en/projects/teams-agent/) handles messages and dialogue. Backoffice owns the React console, operations API, knowledge portal and workers for publishing and reconciling knowledge. The services share core functionality. Pinning the dependency makes it possible to identify the exact code under test.

| Stage | Evidence I would check |
| --- | --- |
| Edit | Can I compare the original text and the intended revision? |
| Publish | Did the job process that particular revision? |
| Reconcile | Do the retrieved content and source match the published version? |

## Test new content with the old question

I would keep “Which address should I email?” alongside “Where is the form?” The first wording may still retrieve the old instructions. The second checks whether the new route is discoverable. Compare the supporting source in both answers. If only one points back to the old instructions, inspect document versions and retrieval separately.

These are acceptance criteria without a production performance claim. The [decision record on knowledge publication](/en/blog/160-teams-knowledge-publishing/) explains the trade-off. The repository is private. The cover illustrates the workflow without showing a real console or user data.
