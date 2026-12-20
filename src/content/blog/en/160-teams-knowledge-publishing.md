---
title: "Why is a Teams assistant still citing the old FAQ?"
mobileLead: "Backoffice publishes the FAQ, and Teams Agent retrieves it. To find where an update went missing, compare the edit with the published text and the passage the assistant cited."
description: "An updated FAQ can still yield an old answer. Trace one revision from Teams Backoffice to the source quoted by Teams Agent."
pubDate: 2026-12-12
updatedDate: 2026-12-12
revisionSummary: "Added a worked example. Where did the retired address enter the answer?"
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

In my early [Agentic RAG work](/en/projects/agentic-rag/) I could trace a query back to the retrieved passages. Now I also need to check whether the chat service can retrieve the updated FAQ at all.

## Maintain one service or separate the responsibilities?

Keeping administration and conversation together makes it convenient to change a shared field at both ends. It also couples a console change to tests and delivery for the chat service.

[Teams Agent](/en/projects/teams-agent/) handles questions, clarification and answers. [Teams Backoffice](/en/projects/teams-backoffice/) owns knowledge intake, operations, publication and reconciliation. Backoffice pins a shared core version. That makes differences traceable and adds a compatibility check to upgrades. Repository separation alone cannot establish that a deployment cutover is complete.

## Trace three gaps with a single edit

| Observation | What I would check next |
| --- | --- |
| The editor shows the revision but publication shows old text | Identify the input revision the job received |
| Publication is current but retrieval finds the old passage | Compare the source and version returned to the reader |
| Retrieval finds the revision but the answer gives an email address | Inspect the supplied passages and conversation history |

Ask “Where should I send it?” and “Where is the form?” in fresh conversations, then replay the original exchange. If only the existing conversation fails, I would inspect its history first. The example below uses simulated data to show how I would test the change.

## Where did the retired address enter the answer?

Give the test document a stable ID, FAQ-17. Version 1 says “Apply by email.” Version 2 says “Use the intranet form. The old email address is inactive.” I deliberately kept the word “email” in the revision. A keyword ban would reject a helpful warning. Check the action the assistant recommends and whether the cited passage supports it.

Here is a hand-written trace for one simulated query. The field names are illustrative.

```json
{
  "query": "Q-01",
  "document": "FAQ-17",
  "draft": "v2",
  "published": "v2",
  "searchHits": ["v2:p3", "v1:p1"],
  "context": ["v1:p1"],
  "action": "email"
}
```

The top hit looks right. Only v1 reached the model. Keep both passage IDs and compare the lists after reranking, deduplication and truncation. A map keyed solely by document ID could let the last passage overwrite the current one. Reverse the input order and see whether the surviving revision flips.

> **Huahua's engineering note**
>
> Keep the selected passage ID alongside the generated citation. A correct link can mask an answer built from a discarded revision.

## Hold identity constant across four runs

Use one account that can open the form. Save a conversation that recommended email. Restore a separate copy before each replay so the first answer cannot contaminate the second. These are deliberately constructed outcomes.

| Query | Fresh chat | Prior answer included |
| --- | --- | --- |
| Where should I send it? | Form, cites v2 | Email, cites v2 |
| Where is the form? | Form, cites v2 | Form, cites v2 |

Look at the first row on the right. The assistant cites v2 but still tells the user to send an email. Checking the citation alone would miss that error. Hold the v2 passage constant, remove the previous assistant reply and compare the suggested actions. Record any rewritten query too. History could have altered the search before the model composed its answer.

If every chat fails on the same wording, check whether a search ran at all. For an answer cache hit, repeat the run in a test environment with the cache bypassed. For a real search, identify the target index and check whether old passages remain active. The [Azure AI Search indexing guide](https://learn.microsoft.com/en-us/azure/search/search-howto-reindex) illustrates the distinction between updating and rebuilding an index. It is a conceptual reference here.

## When would I roll back?

Suppose a shared library upgrade moves the revision into a field an older reader silently drops. Have both versions read the same published document. Compare the document ID, revision and access permissions. If either version misses the revision, pause the rollout and save that document for debugging. Treating an empty value as current would conceal the incompatibility.

Can the old mailbox still receive applications? If it has closed, restoring v1 would send users to a dead end. Withdraw the bad instruction and ask the owner to confirm a working channel. Require a usable form and supporting passage in all four cells, then check that an unauthorized account cannot see a restricted link. Try changing the conditions in the [interactive deck](/en/slides/teams/).
