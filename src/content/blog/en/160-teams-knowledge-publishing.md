---
title: "Why is a Teams assistant still citing the old FAQ?"
mobileLead: "Give publication to the back office and retrieval to the conversation service. Compare the edited version, published content and actual citation to find the gap."
description: "An updated FAQ can still yield an old answer. Trace one revision from Teams Backoffice to the source quoted by Teams Agent."
pubDate: 2026-12-12
decisionNumber: 4
tldr:
  - "Backoffice publishes and reconciles knowledge. Teams Agent handles the conversation."
  - "Separate repositories still require checks on shared versions and the content each side sees."
audience:
  - "Engineers reviewing implementation trade-offs"
category: "Enterprise AI"
tags: ["Enterprise AI","Governance","Platform Engineering"]
cluster: "ai-platform-governance"
clusterRole: "case"
clusterOrder: 63
kind: "article"
showToc: true
image: "/projects/teams-backoffice/title_image.webp"
imageAlt: "Illustration of a document being published and checked"
---

## Keep the question that produced the old answer

Suppose an application moves from email to a form. An editor updates the FAQ, but “Where should I send it?” still produces the old address in Teams. In this fictional investigation I would keep the original wording. It might expose language the revised document no longer covers.

In my early [Agentic RAG work](/en/projects/agentic-rag/) I could trace a query back to the retrieved passages. Now there is an earlier question. Did the edit reach the knowledge available to the conversation?

## Maintain one service or separate the responsibilities?

Keeping administration and conversation together makes it convenient to change a shared field at both ends. It also couples a console change to tests and delivery for the chat service.

[Teams Agent](/en/projects/teams-agent/) handles questions, clarification and answers. [Teams Backoffice](/en/projects/teams-backoffice/) owns knowledge intake, operations, publication and reconciliation. Backoffice pins a shared core version. That makes differences traceable and adds a compatibility check to upgrades. Repository separation alone cannot establish that a deployment cutover is complete.

## Trace three gaps with a single edit

| Observation | What I would check next |
| --- | --- |
| The editor shows the revision but publication shows old text | Identify the input revision the job received |
| Publication is current but retrieval finds the old passage | Compare the source and version returned to the reader |
| Retrieval finds the revision but the answer gives an email address | Inspect the supplied passages and conversation history |

Ask “Where should I send it?” and “Where is the form?” in fresh conversations, then replay the original exchange. If only the existing conversation fails, I would inspect its history first. This is an acceptance test design without a claim of a real incident or a production measurement.
