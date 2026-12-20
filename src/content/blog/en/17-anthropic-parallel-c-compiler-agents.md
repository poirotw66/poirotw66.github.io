---
title: "16 Parallel Claudes Building a C Compiler: Anthropic's Agent Teams and Long-Running Harness Experiments"
description: "How do you keep 16 Claude instances from fixing the same compiler bug? Nicholas Carlini’s experiment used task locks, targeted tests, and GCC to isolate failures."

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "Nearly 2,000 Claude Code sessions and about $20,000 in API calls produced a C compiler written in Rust that could compile Linux 6.9."
  - "Parallel work helped when each agent could test a separate part of the problem."

audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["AI Agent","Harness Engineering","Anthropic","Multi-Agent","Claude"]
cluster: "ai-agent"
clusterRole: "case"
clusterOrder: 14
image: "/blog/17-anthropic-parallel-c-compiler-agents/title_image.webp"
showToc: true
---
When do 16 Claude instances fail to speed up compiler development? When the same Linux kernel build failure stops all of them and their fixes overwrite one another.

Anthropic researcher Nicholas Carlini described the experiment in February 2026. He let 16 Claude instances work in parallel on a shared codebase without internet access and with little real-time human supervision. He called this arrangement **agent teams**. Starting from scratch, the agents wrote about 100,000 lines of Rust using only the standard library to build a C compiler.

[An earlier case study](/en/blog/10-effective-harnesses-for-long-running-agents/) covered how agents hand off progress. Here the challenge was deciding who should fix what when everyone was working at once.

> **Huahua in one sentence**
>
> Meow! If sixteen cats chase the same mouse, who catches the other fifteen?
>
> **Huahua's engineering note**
>
> A task lock can keep two agents from claiming the same ticket. If two tickets describe the same underlying bug, you still need tests to find it.

## Background: Why Choose "C Compiler + Linux kernel"

Carlini has long used **extremely difficult but verifiable** projects as benchmarks (he has taken similar approaches previously). For this target, he drafted the direction in advance but did **not** hardcode the implementation details:

- A ground-up, optimization-oriented C compiler with **minimal external dependencies**
- **GCC compatibility** to the point of compiling real software
- Capable of compiling the **Linux kernel**
- Support for multiple backends; he specified the need for **SSA IR**, etc. (to facilitate multi-pass optimization), leaving the rest to the Agents.

**Model Generations (Original Description):**

| Phase | Capability (Compiler Dimension) |
|------|-------------------|
| Early Opus 4 | Barely able to produce a usable compiler |
| Opus 4.5 | First time producing a compiler that could pass **large test suites**, but still struggled with compiling real large projects |
| Opus 4.6 | The main workhorse for this experiment; close to but **not fully** resolving all limitations |

Therefore, the article serves as both a **model capability report** and a **harness design report**: as generations transition, he will use the same benchmark for comparison.

## Data and Cost: A Sense of Scale

| Metric | Value (Original) |
|------|-------------|
| Claude Code sessions | Nearly **2,000** |
| Duration | About **two weeks** |
| Input tokens | About **2 billion** |
| Output tokens | About **140 million** |
| API Cost | Just under **\$20,000** |
| Output Size | ~**100,000** lines (Rust compiler) |

The API bill reflects this experiment. It tells us little about a typical project budget or how much human labor the team saved.

The compiler built a bootable **Linux 6.9** for **x86, ARM, and RISC-V**, although part of the x86 boot process still needed GCC. It could also compile QEMU, FFmpeg, SQLite, Postgres, and Redis, and even build and run Doom. Pass rates reached about **99%** on most suites, including GCC torture.

## Core Concept 1: The Long-Running Loop—Don't Let the Agent "Wait for People" Halfway

Existing agent scaffolds (like Claude Code) assume: **Humans must be online**; after completing a part of a complex task, they pause to wait for clarification or next steps.

Carlini's harness is a minimalist **infinite loop** (similar in spirit to the community's so-called Ralph Loop; he recommends running it in a **container** rather than bare metal):

```bash
while true; do
    COMMIT=$(git rev-parse --short=6 HEAD)
    LOGFILE="agent_logs/agent_${COMMIT}.log"
    claude --dangerously-skip-permissions \
           -p "$(cat AGENT_PROMPT.md)" \
           --model claude-opus-X-Y &> "$LOGFILE"
done
```

The `AGENT_PROMPT.md` asks the Agent to: **break things down, track what is being done, decide the next step, and keep working until it's perfect**. The loop itself **never ends**—unless the Agent messes it up itself (he once saw an Agent mistakenly execute `pkill -9 bash`, killing the loop).

### Differences from Blog 10

| [Blog 10](/en/blog/10-effective-harnesses-for-long-running-agents/) | This Article |
|----------------------------------|------|
| Humans design initializer + coding **roles** | The same prompt repeatedly launches sessions |
| Handover via feature lists and progress files | Relies on repo + tests + task locking |
| Productized long-task applications | Research-oriented "pushing it to near perfection" |

The two are complementary: **role division** and **never-ending loops** can be stacked.

## Core Concept 2: Parallel Agents—Solving Two Types of Single-Session Bottlenecks

Limitations of a single Claude Code session (original text):

1. **Can only do one thing at a time**—multiple bugs cannot truly be fixed in parallel.
2. **Difficult to specialize**—some might want to open separate sessions specifically for documentation, quality, or subtasks.

His parallel implementation deliberately remains **bare-bones**:

### Infrastructure

- Created a **bare git** repository
- Each Agent: **independent Docker container**
- Inside the container, the repo is mounted at `/upstream`; the Agent **clones** it to `/workspace`
- Upon completion, it **pushes** back to upstream from its own container

### Task Locking (Avoiding Contention on the Same Issue)

Synchronization algorithm (no central orchestrator):

1. The Agent creates a lock file in `current_tasks/`, such as `parse_if_statement.txt` or `codegen_function_definition.txt`.
2. If two Agents vie for the same filename, **git synchronization** will cause the latecomer to fail, prompting it to choose another task.
3. The Agent completes its work → **pulls** → merges others' changes → **pushes** → deletes the lock.
4. Merge conflicts are **frequent**; they are expected to be resolved by Claude **itself**.
5. The outer layer then spawns a **new container + new session**, and the cycle repeats.

**What is absent**: dedicated inter-agent communication, a master orchestrator, or high-level goal forced assignment—most of the time, each Claude picks the "next most obvious problem"; when stuck, it writes a document on **failed approaches** and remaining tasks. Reading the git log feels like watching a team documentary.

## Core Concept 3: Test Harness—Agents Will Optimize "What You Measure"

Carlini noted: **Most of the effort was not in the loop itself**, but in the **environment**: tests, scripts, and feedback, enabling the Agent to **judge right from wrong without human supervision**.

### Why the Verifier Must Be Near-Perfect

The Agent will fully dedicate itself to solving the target you provide. If tests measure the wrong thing, it will **perfectly execute the wrong actions**. Therefore, he:

- Found high-quality **compiler test suites**
- Wrote **build / verify** scripts for open-source projects
- **Observed** the mistakes the Agent repeatedly made → **added tests for those patterns**

### The Late-Stage Regression Crisis

Common in the late stages of projects: **Every added feature breaks an old one**. Countermeasures:

- Implemented **CI**
- Stricter requirements for the Agent to self-test before committing; new commits **must not** break the main branch.

This shares the same language as the **computational sensors** in [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/) and the mechanized boundaries in [OpenAI 11](/en/blog/11-harness-engineering/): **mechanically verifiable invariants**.

## Core Concept 4: Design Test Outputs for Claude (Not for Human Dashboards)

He constantly reminded himself: **the test harness is for Claude to use**.

### Cold Starts and Orientation

Every Agent enters a **new container with zero conversation history**, taking a long time to **orient** itself in a large repo. Thus, the requirements were:

- **README and progress files** updated frequently
- Test outputs: **sparse but precise** entries into context; details go into **files**
- Error formatting: `ERROR` and the reason on the **same line**, making it easy to `grep`
- **Pre-aggregated statistics**, preventing the Agent from recalculating massive logs itself

### Context Pollution

The harness **should not** spew thousands of lines of useless output into the context—this is consistent with the tool output offloading in [LangChain 15](/en/blog/15-langchain-agent-harness-anatomy/) and the "silent on success, noisy on failure" principle in [HumanLayer 21](/en/blog/21-humanlayer-skill-issue-harness/).

### Time Blindness

Agents **have no sense of time** and might spend hours running tests without advancing the main branch. Countermeasures:

- **Sparse** progress messages (to avoid context pollution)
- Default to **`--fast`**: run a **1% or 10% random subsample**
  - Subsamples per VM are **deterministic** (to reproduce regressions)
  - Subsamples across VMs are **random** (to ensure overall file space coverage)

## When does parallel work pay off?

At first, many tests failed independently. Each agent could take a different failure. Once the pass rate neared 99%, Carlini had agents tackle separate open-source projects such as SQLite, Redis, libjpeg, MQuickJS, and Lua.

The Linux kernel was one large integration test. A single failure could send all 16 agents to the same code, where their fixes would overwrite each other.

### Use GCC as a reference to isolate failures

Carlini compiled most files with GCC and a small subset with the new compiler. He varied the subset and checked whether the resulting kernel built and ran.

If a combination failed, he could switch half the suspect files back to GCC and see whether the problem persisted. Narrowing the search let agents investigate different files independently. Some files worked alone but failed together. Those cases required delta debugging to identify the smallest combination that reproduced the problem.

## What else could the agents work on?

Carlini also ran specialized sessions for several kinds of work.

| Direction | Purpose |
|------|------|
| Coalescing | Merging duplicated code |
| Compiler perf | Making the compiler itself faster |
| Output quality | Generating more efficient machine code |
| Rust Architecture | Refactoring structures from a Rust expert's perspective |
| Documentation | Maintaining documentation |

There was still no human assignment like "you are the doc agent"—it naturally diverged based on prompts/conventions and task types.

## Where the compiler still falls short

**Reasons why it hasn't replaced production-grade GCC yet include:**

1. **16-bit x86 real mode**
   Linux boot requires 16-bit programs, and the image is often restricted to **32KB**. The Claude compiler can use a prefix to generate 16-bit code, but the size bloats to **60KB+**, failing to fit the limit → **for this stage, they reverted to calling GCC** (an x86 exception; ARM/RISC-V could use the custom toolchain throughout). Carlini **tried hard to fix it but didn't completely succeed**.

2. **Assembler / linker**
   Not yet custom-built; automation is just beginning and still has bugs; some parts of the demo video used **GCC's asm/link**.

3. **Code Quality**
   The generated code, even with optimization enabled, is still inferior to **GCC with optimizations disabled**; the Rust source code is reasonable but not expert-level.

4. **Stability**
   New features still frequently break old ones—reaching the **ceiling** of Opus 4.6 on this task.

The source code has been published; he will let Agents **continue to push** boundaries—readers are encouraged to clone it, read the code, try it on their own projects, and **observe where the model starts to break down**.

## Security and Governance: Passing Tests ≠ Ready for Production

Drawing on his experience in penetration testing, Carlini raises two concerns.

- When humans are around, they can catch errors in real time; when **fully autonomous**, it's easy to assume "a green test means the job is done."
- Programmers might deploy software they have **never personally verified**.

This fills the **behaviour harness** gap in [Böckeler 14](/en/blog/14-martin-fowler-harness-engineering-review/) and completes the **E2E observation** triangle in [OpenAI 11](/en/blog/11-harness-engineering/): **the larger the scale, the less verification philosophy can rely solely on unit tests**.

## Outlook: From "Humans Assigning Tasks" to "Humans Defining Goals"

Carlini believes every model generation opens up a new way of working: autocomplete → function bodies → Claude Code → **Agent teams implementing entire complex projects**.

Product assumptions are often: a human defines a task → the model runs for a few minutes → the human gives the next instruction. Agent teams point towards: **humans can be much more ambitious**, with systems autonomously advancing large projects—but it's still early days, and **fully autonomous development carries real risks**.

## Comparison with This Series (At a Glance)

| Dimension | OpenAI 11 | Anthropic 10 | **This Article 17** |
|------|-----------|--------------|-------------|
| Scale Narrative | Million-line product, AGENTS.md | claude.ai clone, feature list | Compiler, kernel |
| Parallelism | High PR throughput | Single-sequence, multi-session | **16 containers + locks** |
| Verification | E2E UI, metrics | Browser automation | Compiler tests, GCC oracle |
| Human's Role | Setting up environments, reviewing direction | Designing the harness | **Reading logs post-mortem** |

## Trying parallel development on your team

Start with two bugs you can reproduce independently. Assign one to each agent. Can your tests tell you which fix worked and which still needs attention? If every run ends with the same “build failed” message, improve the test output before adding more agents.

## Series Reading Guide

- [Harness Reading Map 13](/en/blog/13-harness-engineering-reading-map/)
- Next article: [18 Phil Schmid — 2026 and durability](/en/blog/18-phil-schmid-agent-harness-2026/)

Original source:
**Nicholas Carlini (2026). Building a C compiler with a team of parallel Claudes.**
Source: [Anthropic, “Building a C compiler with a team of parallel Claudes”](https://www.anthropic.com/engineering/building-c-compiler)
