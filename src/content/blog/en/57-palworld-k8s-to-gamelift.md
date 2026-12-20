---
title: "How Palworld Preserved Player Progress When Moving from Kubernetes to GameLift"
description: "How Pocketpair stored saves, prevented simultaneous writes, and diagnosed a server that appeared healthy even though players could not join."
pubDate: 2026-07-16
updatedDate: 2026-08-29
tldr:
  - "Pocketpair kept saves in S3 and restricted writes to one instance during recovery. A running instance alone could not tell the team whether players could join."
audience:
  - "Platform engineers evaluating managed hosting for persistent game servers"
  - "Operations teams responsible for state, lifecycle, IaC, and service health"
category: "Cloud & Platform"
tags: ["Architecture Patterns","AWS","Platform Engineering","Kubernetes"]
kind: "article"
showToc: true
subtitle: "Pocketpair × AWS — Externalize State, Adapter Pattern, and Exactly-One Persistent Worlds on Ephemeral Compute"
image: "/blog/57-palworld-k8s-to-gamelift/title_image.webp"
---
The dashboard was green, but nobody could join the game. Pocketpair encountered this after moving Palworld’s official servers from Kubernetes to Amazon GameLift. The machine was still running. The game process had crashed.

At TGDF 2026, an AWS specialist introduced GameLift and Pocketpair platform engineer **Keigo Yamauchi** described the migration. He said one server could host up to **128 player bases** and roughly **1,000 Pals**. Each world runs around the clock. Replacing a machine has to preserve that progress.

The [official TGDF 2026 site](https://2026.tgdf.tw/) provides event details. World size, deployment times, architecture, and incidents come from Yamauchi’s presentation. Unpublished details could not be independently verified. The service features and scale test below have separate AWS documentation.

> **Huahua in one sentence**
>
> If this server disappears, where will its replacement find the save? If the old server comes back, which machine can still write to it?

## What does GameLift manage?

The speaker compared running your own servers to owning a car and managed hosting to calling a taxi. AWS takes over some maintenance and capacity management. The game team still has to choose resources, protect saves, and handle interruptions.

The [AWS scale test](https://aws.amazon.com/blogs/gametech/amazon-gamelift-achieves-100-million-concurrently-connected-users-per-game/) simulated roughly **100 million concurrent users (CCU)**, adding about 100,000 players per second and launching more than 9,000 compute instances per minute. Those figures describe the test. They tell us neither Palworld’s actual traffic nor the capacity of any single deployment.

### Planning deployments and costs

| Factor | What to check |
| --- | --- |
| Locations | Region and Local Zone coverage changes. Consult the [GameLift Servers service-locations table](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/gamelift-regions.html) |
| Cost | Use measured sessions per instance to estimate compute, operating system, location, and network charges. Compare Graviton (Arm) instances as well |
| Matchmaking | FlexMatch still requires queues, fleets, and locations |
| Latency | Clients can measure round-trip time (RTT) with UDP ping beacons at each hosting location |

An instance can run out of room for new game sessions while CPU utilization is still low. Scaling by session capacity lets GameLift add machines when players need them.

According to [AWS documentation](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/fleets-spot.html), Spot may cost 70% to 90% less than On-Demand, but AWS can reclaim capacity, typically with two minutes’ notice. GameLift avoids instance types at high risk of interruption. Game developers still need a plan to save progress, stop accepting new players, and switch to a backup fleet.

The speaker reported that updates dropped from 40–60 minutes to about eight minutes. The team’s goal at the time was a worldwide rollout in under five minutes.

## How Pocketpair preserves each world

### 1. Store saves in Amazon S3

Each server loads the latest save from S3 at startup, syncs periodically, and uploads a snapshot before a planned shutdown.

```mermaid
flowchart LR
  Boot[Boot] -->|Load latest save from S3| Run[Running]
  Run -->|Periodically sync to S3| Run
  Run -->|Upload snapshot on shutdown| Stop[Shutdown / Replace]
  Stop -->|GameLift brings up new instance| Boot
```

The active save lets players resume the game. Snapshots preserve earlier states for recovery. Exports give developers copies for investigation and debugging.

### 2. Use an adapter for startup and shutdown

GameLift expects servers to announce readiness, report health, and signal when sessions end. Pocketpair built a lightweight adapter to handle that communication. A future platform switch would require fewer changes to the game itself.

### 3. Allow only one writer at a time

The team set fleet capacity to **one** for each world. GameLift replaces an instance if it disappears. During recovery, two instances writing to the same S3 save could corrupt the world. The team added external concurrency controls and made operations idempotent so a repeated request has the same effect as a single one.

The team also schedules a restart every four hours. Here is the sequence from notifying players to reloading the save.

```mermaid
sequenceDiagram
  participant EB as EventBridge Cron
  participant L as Lambda
  participant W as Server Wrapper
  participant S3 as Amazon S3
  participant GL as GameLift

  EB->>L: Trigger every 4 hours
  L->>W: Notify save, inform players, graceful shutdown
  W->>S3: Upload latest save
  W->>GL: Process ends
  GL->>GL: Detect shutdown and start a clean instance
  GL->>S3: New instance loads save
```

### 4. Keep familiar monitoring tools

The team connected GameLift metrics to its existing CloudWatch, Slack alerts, and Grafana setup so operators could investigate problems in familiar tools.

## Three incidents after migration

### Terraform configuration fell behind the deployed image

CI/CD updated the running container image directly while Terraform still recorded the earlier version. Operators saw unexpected changes the next time they ran Terraform. The team pinned each image by immutable digest and wrote that digest back into Terraform configuration during releases.

### A healthy dashboard hid a crashed game

The original check only confirmed that the instance was alive. The team began tracking active game sessions and player counts as well. If a world should be running continuously but a healthy machine has no active session, the system triggers a rebuild.

### The community server list stopped showing latency

The client’s old ICMP target no longer represented the new hosting location. The team switched to regional GameLift UDP ping beacons for round-trip measurements and kept ICMP as a fallback.

The [AWS UDP ping-beacon guide](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/reference-udp-ping-beacons.html) says UDP better represents most game traffic while recommending ICMP fallback when many UDP probes fail. The migration lesson is to move probe targets, protocols, and fallback behavior together—not to claim that GameLift universally blocks ICMP.

> **Huahua's engineering note**
>
> During a recovery drill, reconnect to the same world and check that the bases and Pals are still there. Inspect the write logs to confirm two machines never updated the same save at once.

## Six checks before migration

1. Where can a replacement machine recover progress?
2. Does the adapter handle startup, health reports, and shutdown?
3. What prevents concurrent writes during recovery and retries?
4. Can monitoring detect a dead game on a live machine?
5. Which image digest does the deployment configuration record?
6. Have client probe targets, protocols, and fallback behavior moved with the servers?

To carry these lessons into general platform work, continue with [deployment simulation](/en/blog/25-deployment-simulation/) for failure and recovery exercises. Then compare the [AWS × HoyaBit Bedrock AgentCore case](/en/blog/56-aws-hoyabit-bedrock-agentcore/) to see how a different workload hands infrastructure responsibilities to a managed platform.

## Primary sources

- [Official TGDF 2026 site](https://2026.tgdf.tw/)
- [AWS: GameLift 100 million CCU scale test](https://aws.amazon.com/blogs/gametech/amazon-gamelift-achieves-100-million-concurrently-connected-users-per-game/)
- [AWS Docs: GameLift Servers service locations](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/gamelift-regions.html)
- [AWS Docs: GameLift Spot fleets](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/fleets-spot.html)
- [AWS Docs: GameLift UDP ping beacons](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/reference-udp-ping-beacons.html)
