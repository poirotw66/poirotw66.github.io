---
title: "Can Siri AI Read Your Screen? What the iOS 27 Test Reveals About App Intents"
description: "Compare The Verge’s hands-on report with Apple’s documentation to see how Siri finds concert lineups, schedules events, and works with third-party apps."
pubDate: 2026-07-14
updatedDate: 2026-08-29
tldr:
  - "Siri found six briefings in email but sometimes missed a request when the reviewer changed a single verb. Third-party support depends on each app’s integration."
audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "Industry Pulse"
tags: ["AI","AI Agent","Multimodal"]
kind: "article"
showToc: true
image: "/blog/50-siri-ai-ios-27-hands-on/title_image.webp"
---
During a month of testing, The Verge’s David Imel watched Siri AI find six briefings in his email and struggle to interpret a ticket page right in front of him. What made the difference?

In June 2026, Apple announced that **Apple Developer Program members would get first access to Siri AI in iOS 27**. A beta for users with supported devices set to English would follow, with more languages over time. The examples below reflect Imel’s device and test build.

> **Huahua in one sentence**
>
> When you say “this ticket,” Siri has to work out which page you’re looking at and which show you mean.

## What changed for Imel?

Imel compared iOS 27 to Snow Leopard (OS X 10.6) for its emphasis on performance and reliability. He reported faster app launches, more accurate photo searches, and steadier AirDrop transfers. Messages supported inline replies and end-to-end encryption for RCS messages. Text and borders were easier to see in the Liquid Glass interface.

Siri changed one of his habits. When a question came up, he found himself pulling down the screen to type it into Siri before opening a browser.

### When does my favorite band play?

A free four-hour concert listed the bands on its website but left out the running order. With the page open, Imel asked Siri which bands would go on first. He reported that Siri used the page and a web search to find the correct order in seconds, saving him a trip through browser tabs and Instagram posts.

### Add the WWDC briefings to my calendar

During the Worldwide Developers Conference (WWDC), Imel asked Siri to add his briefings to his calendar. It found the details in his email and created six events in Apple Calendar, all at the correct times.

## Where did Siri stumble?

1. **Identifying the page.** Looking at a ticket page, Imel asked for a reminder when sales opened. Siri saved his request as the reminder title. It read the screen only after he explicitly referred to “this page.”
2. **Recognizing verbs.** Asking Siri to “route” him to an address sometimes got no response. Switching to “direct” worked.
3. **Accessing third-party data.** Most successful examples involved Apple apps such as Mail, Keynote, Calendar, and Notes. If a friend sends meeting details in Telegram and Siri lacks permission to read them, the calendar example breaks down.

## How developers can use App Intents

Apple recommends using the App Intents framework to tell Siri what data it can find and which actions it can perform. The interfaces you need depend on your app.

```mermaid
graph TD
    subgraph Data [App Data Layer]
        A[App Data: Playlists/Recipes/Contacts] -->|Encapsulate as| B(Entities)
    end

    subgraph Actions [App Action Layer]
        C[App Features: Play/Save/Delete] -->|Encapsulate as| D(Intents)
    end

    subgraph Apple [Apple Intelligence]
        E[Siri Semantic Layer] <-->|Understand Context| B
        E <-->|Execute Action| D
    end

    style Apple fill:#1e1e24,stroke:#a855f7,stroke-width:2px
```

*   **App Entities** describe app data the system can understand and find, such as photos, recipes, or playlists.
*   **App Intents** describe actions the app can perform, such as play, save, or delete.
* **Spotlight indexing and donations** help Siri find entities and use information about past actions to interpret ambiguous requests.
* **Schemas and transferable types** describe data and actions in formats the system understands and allow apps to exchange content.
* **Onscreen context** links views or user activities to App Entities so Siri can tell which photo you mean by “this photo.”

> **Huahua's engineering note**
>
> APIs can change during the beta. Check SDK availability and rerun tests on devices before release. Cover index updates, denied permissions, ambiguous requests, cross-app transfers, and confirmation for high-risk actions.

## What remains unknown?

Apple provides the interfaces. How much Gmail, Telegram, and other apps will support depends on their developers. Check regional Apple announcements for supported devices, languages, and rollout dates.

To measure reliability, try several phrasings of the same request. Count successes, clarification questions, and incorrect actions. For the calendar example, check all six event times, then deny access to Mail and see whether Siri can explain what information it needs.

## Further Reading and Sources

- Use the [Complete AI Agent Guide](/en/blog/64-ai-agent-guide/) to compare Siri's planning, tools, memory, and evaluation boundaries.
- Then read the [DoorDash Ask Assistant Architecture](/en/blog/51-doordash-ask-assistant-architecture/) to compare an operating-system assistant with deterministic controls in a transactional agent.
- Apple: [Siri AI announcement and availability](https://www.apple.com/newsroom/2026/06/apple-introduces-siri-ai-a-profoundly-more-capable-and-personal-assistant/) and [Apple Intelligence and Siri AI developer documentation](https://developer.apple.com/documentation/appintents/apple-intelligence-and-siri-ai)
- Hands-on: [The Verge — Siri AI is already changing how I use my iPhone](https://www.theverge.com/tech/964714/siri-ai-public-beta-preview-ios-27-hands-on)
