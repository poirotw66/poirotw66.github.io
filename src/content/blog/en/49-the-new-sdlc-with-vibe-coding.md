---
title: "From Vibe Coding to Harness Engineering: How to Review AI-Generated Code"
description: "A guide to Google’s whitepaper The New SDLC With Vibe Coding, using payment retries to explain specifications, tests, permissions, and review."
pubDate: 2026-07-13
updatedDate: 2026-07-13
tldr:
  - "Before an agent writes code, decide which behaviors to test, which tools it can use, and which changes require human review."
audience:
  - "Engineers and product teams interested in AI Engineering, implementation patterns, and technical trade-offs."
  - "Readers who want to know what the product can do and how to use it."
category: "AI Engineering"
tags: ["AI Agent","Harness Engineering","Google","Vibe Coding","Software Engineering"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 22
kind: "article"
showToc: true
image: "/blog/49-the-new-sdlc-with-vibe-coding/title_image.webp"
---
Ask a coding agent to retry a payment after a timeout and it can write the loop in seconds. But what if the bank already collected the money and only the response went missing? Will the retry charge the customer twice?

That example captures what stood out to me in Google's [The New SDLC With Vibe Coding](https://www.kaggle.com/whitepaper-the-new-SDLC-with-vibe-coding). In their 50-page paper from May 2026, Addy Osmani, Shubham Saboo, and Sokratis Kartakis explore how AI changes the software development life cycle (SDLC). When Cursor, GitHub Copilot, or Claude Code can produce a first draft quickly, **specifying behavior and verifying the result** deserve more of the team's time.

> **Huahua in one sentence**
>
> The payment test passed. How many charges appeared on the statement?

## 1. Why faster coding can lead to more rework

A new retry loop might duplicate logic in another module. A test that covers only successful payments will miss the problem. By the time a customer reports a double charge, the team may discover the model never saw the other module and the reviewer missed the overlap.

To catch mistakes earlier, decide which files the agent needs, what it can change, and how to check those changes. Designing that environment is called **harness engineering**.

## 2. When is a harness worth the effort?

The paper describes a spectrum of development practices. These examples illustrate the two ends. Teams can adjust the controls to suit the risks.

| Aspect | Vibe coding | Harness engineering |
| --- | --- | --- |
| Workflow | Describe an idea, run the code, paste errors into chat | Specify behavior and constraints, run in a sandbox, return errors automatically |
| Tests | Try it manually | Write tests before the agent implements the change |
| Scope | Check for unrelated edits by hand | Restrict actions through sandbox and API permissions |
| Typical uses | Hackathons, prototypes, personal experiments | Long-lived services, payments, critical infrastructure |

```mermaid
graph TD
    subgraph Vibe [Vibe Coding Workflow]
        A1[Natural Language Prompt] --> B1((AI Model))
        B1 --> C1[Generate Code]
        C1 -.->|Manually copy to project| D1[Run Tests/Manual Clicks]
        D1 -->|Throws Error| E1[Paste error back to AI]
        E1 --> B1
        D1 -->|Seems to work| F1[Deploy to Production]
    end

    subgraph Harness [Harness Engineering Workflow]
        A2[Write Clear Spec & System Constraints] --> B2[Define Automated Tests TDD]
        B2 --> C2((AI Agent))
        C2 --> D2[Execute in Sandboxed Environment]
        D2 --> E2{Testing & Linter Verification}
        E2 -->|Fail| F2[Send errors to agent]
        F2 --> C2
        E2 -->|Success| G2[Human Developer PR Review]
        G2 -->|Approved| H2[Automated CI/CD Deployment]
    end

    style Vibe fill:#2d131a,stroke:#ff477e,stroke-width:2px
    style Harness fill:#0d2319,stroke:#2ec4b6,stroke-width:2px
```

### When do maintenance costs overtake setup costs?

In the first month, a quick prototype usually takes less effort than setting up rules, sandboxes, and tests. In months two through six, teams may spend more time debugging, removing dead code, and fixing unintended changes.

The cost example puts the crossover in months three to four, with operating and repair costs for vibe coding eventually reaching three to ten times those of a harness. Treat those estimates as illustrative. Track the hours your team spends building and maintaining tests each month and compare them with time spent debugging and reworking changes.

## 3. Agent = Model + Harness

The model proposes changes. The harness supplies context, restricts actions, and reports results. The split of 10% model and 90% harness is a reminder to look beyond model selection. Without a measurement method, those percentages tell us little about model capability.

```mermaid
block-beta
  columns 3
  
  space
  Instructions["1. Instructions & Constraints (.cursorrules / AGENTS.md)"]
  space
  
  MCP["2. Tooling (MCP Server, APIs, DB)"]
  LLM(("LLM"))
  Sandbox["3. Secure Sandbox (Docker, V8 isolation)"]
  
  space
  Observability["4. Observability & Feedback (Linter, Trace Logs)"]
  space

  Instructions --> LLM
  LLM <--> MCP
  LLM --> Sandbox
  Observability --> LLM
```

### Project rules

Document architectural and language constraints in `AGENTS.md` or `.cursorrules`. For example, keep database access out of controllers, enable strict TypeScript checks, and prohibit `any`. Here is one example. Enforce the rules you can automate in continuous integration (CI).

```markdown
# Agent Execution Guardrails & Standards

## Architectural Boundaries
- Strict separation of concerns: Controller -> Service -> Repository.
- DO NOT access DB models directly from HTTP routes.

## Code Style & Safety
- TypeScript strict mode enabled. `any` is strictly prohibited.
- All async calls must include try-catch blocks with explicit logging.
- Memory mutation is forbidden; return immutable states.

## Verification Requirements
- Every new feature MUST include unit tests under `tests/unit/`.
- Run `npm run test` & `npm run lint` before returning output.
```

### Tools and permissions

The Model Context Protocol (MCP) can expose tools such as `read_file` and `run_test`. If those are all the agent needs, allow only those calls at the API gateway and keep shell access disabled. MCP itself does not set permissions for you.

### Sandboxed execution

Compile and test inside a Docker container or WebAssembly sandbox with restricted file and network access. Use a simulated payment service and keep production credentials and accounts out of the test environment.

### Automated feedback

When a test fails, send standard error output, lint findings, and compiler logs back to the agent. “Expected one charge, found two” gives the agent a better starting point than “test failed.”

## 4. Where does development time go?

The chart illustrates how teams might redistribute their time. The actual split depends on project size, existing tests, and the complexity of the requirements.

```mermaid
gantt
    title Traditional SDLC vs AI-Era Harness SDLC Time Allocation Comparison
    dateFormat  X
    axisFormat %d
    
    section Traditional SDLC
    Requirements & System Design          :active, des1, 0, 30
    Coding & Implementation (Writing)   :crit, des2, 30, 70
    Testing & Quality Verification (QA)    :des3, 70, 90
    Deployment & Operations             :des4, 90, 100
    
    section Harness SDLC
    Requirements Design & Spec Definition (Spec) :active, a1, 0, 45
    AI Automated Implementation (AI Coding) :crit, a2, 45, 55
    Test Engineering & Sandbox Verification (TDD)  :a3, 55, 85
    Review & Automated Deployment          :a4, 85, 100
```

1. **Requirements and design.** Specify how to handle a payment that succeeded, failed, or has an unknown status.
2. **Implementation.** Let the agent draft the code and check whether it reuses existing mechanisms.
3. **Verification.** Simulate a lost response and check the account balance after a retry.
4. **Deployment and operations.** Log external API calls through an agent gateway and retain change records so you can trace failures.

## 5. Three skills to practice

- **Selecting context.** Find the payment interface, existing retry logic, and relevant tests. Retrieve API documentation through an MCP server as needed so unrelated material stays out of the way.
- **Expressing requirements as tests.** Write a unit test with assertions that specify expected behavior before asking the agent to implement it. This is one way to apply test-driven development (TDD).
- **Designing interfaces.** Assign responsibility for retries to one service. Other modules should access the result through a defined interface. This makes it easier to check how a local change affects the rest of the system.

## 6. Where to start as a team

```mermaid
flowchart LR
    Step1[1. Document project rules] --> Step2[2. Set merge requirements]
    Step2 --> Step3[3. Establish Secure Docker Sandbox]
    Step3 --> Step4[4. Integrate MCP Monitoring & Tools]
```

1. Document the project layout, dependencies, and restrictions in the repository root. For example, ban `eval` or require a shared wrapper for `fetch`.
2. Set merge requirements in CI. Require tests for behavior changes and check for drops in coverage.
3. Run generated code in isolation and inspect which data it can read or write.
4. Connect the necessary MCP tools and log each call so reviewers can trace changes.

> **Huahua's engineering note**
>
> Pick one bug your team has seen before. Reproduce it in a failing test and verify that the fix makes it pass. The next time someone edits that code, the test will be there to catch a regression.

### Further reading

* [Context Engineering Guide for Claude 5](/en/blog/71-context-engineering-claude-5/)
* [How Multi-Agent Coding Teams Coordinate: TAKT's YAML Workflows](/en/blog/70-takt-agent-coordination-topology/)

## References & Source Whitepaper

- **Google Whitepaper Original**: Addy Osmani, Shubham Saboo, Sokratis Kartakis (May 2026). "The New SDLC With Vibe Coding". [https://www.kaggle.com/whitepaper-the-new-SDLC-with-vibe-coding](https://www.kaggle.com/whitepaper-the-new-SDLC-with-vibe-coding)
- **Author Information**: Addy Osmani (Google Engineering Lead), Shubham Saboo (Head of Developer Relations), Sokratis Kartakis (Google Cloud AI).
- **Google Cloud / Vertex AI Whitepaper Resources**: [Google Cloud AI Architecture Whitepapers](https://cloud.google.com/vertex-ai)
