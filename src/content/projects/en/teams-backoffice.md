---
title: "Teams Backoffice · Knowledge operations"
description: "A look at the console, knowledge portal and background jobs for publishing and reconciling changes separately from the Teams conversation service."
pubDate: 2026-12-12
updatedDate: 2026-12-12
tldr:
  - "The React console and knowledge portal handle maintenance while Teams Agent owns conversations."
  - "Background jobs publish and verify revisions. The back office uses a fixed version of the shared library so tests can be repeated."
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

These questions test a specific update. They can’t measure overall performance in production. The [decision record on knowledge publication](/en/blog/160-teams-knowledge-publishing/) explains the trade-off. The repository is private. The cover illustrates the workflow without showing a real console or user data.

## Which step can be retried after a timeout?

Suppose a request to publish FAQ-17 v2 times out and a colleague saves draft v3. Retrying by document name could accidentally publish unfinished work. Pin the original input and simulate three interruptions.

| Interruption | Read before recovery | Acceptance condition |
| --- | --- | --- |
| Before writing | Requested revision and digest | Retry still uses v2 |
| Written, acknowledgment lost | Destination revision and digest | Record completion only if both match |
| Published, chat still sees v1 | Source and passage used by the reader | Preserve publication evidence and investigate synchronization |

The table describes a recovery drill. Some steps may still require manual intervention. Hand over document and job IDs, expected and observed revisions and the next owner. If readback finds a newer approved revision, pause the old job for comparison so a retry cannot overwrite a colleague’s correction.
