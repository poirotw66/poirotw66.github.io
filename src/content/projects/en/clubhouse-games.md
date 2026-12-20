---
title: "Clubhouse Games"
description: "Built on 22 game specifications and multiple web implementations, Clubhouse Games is expanding into a One-shot / Few-shot AI game development center with public prompts, iterations, failures, and playable results."
pubDate: 2025-03-16
updatedDate: 2026-10-23
tldr:
  - "Uses 22 game specifications and existing web builds as an AI game-development test bed"
  - "The next phase compares prompts, shot count, revisions, elapsed time, and playability"
  - "Publishes successful paths, failure analysis, playable demos, and source code"
  - "Unified game menu · single development service · GitHub Pages"
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: lab
subtitle: "One-shot / Few-shot Game Lab · 22 Game Specs · TypeScript"
repoUrl: "https://github.com/poirotw66/Clubhouse-Games"
metrics:
  - "TypeScript · HTML"
  - "Single Dev Server"
  - "22 Game Specs"
impact: "22 game specifications and multiple playable builds, expanding into an AI game-development lab"
image: "https://raw.githubusercontent.com/poirotw66/Clubhouse-Games/main/title-image.jpg"
---

We collected the rules for games from **Clubhouse Games (51 Worldwide Games)** and built browser versions of several of them. Each game has its own page, accessible from a shared menu.

The project contains specifications for over 20 games ranging from cards and boards to puzzle and sports games. It includes implementations for classic titles such as Blackjack, Othello, and Klondike.

---

## 0. Next phase: One-shot / Few-shot Game Development Center

Clubhouse Games is evolving from a game collection into a public **AI game-development lab**. The goal is to test whether a model can turn a game specification into something playable, testable, and publishable from one or a few instructions.

Each experiment is intended to record:

- **Input conditions**: model, tools, initial prompt, reference assets, and shot count.
- **Development process**: generated scaffolding, interaction logic, asset handling, and revision count.
- **Outcome evaluation**: rule correctness, playability, completeness, elapsed time, and degree of human intervention.
- **Public evidence**: playable demo, source code, successful path, failure analysis, and next improvements.

The goal is not to claim that every game can be completed with one prompt. It is to build a comparable record of models, prompting strategies, and Agent workflows.

---

## 1. Game Overview and Classification Structure

For ease of management, the games are divided into multiple categories. The source code and specification documents are also arranged according to this structure:

- **01 Cards (4 games)**: Blackjack, FreeCell, Klondike, Last Card
- **02 Board (3 games)**: Othello, Checkers, Connect Four
- **03 Tiles and Dice (2 games)**: Dominoes, Yacht Dice
- **04 Sports and Arcade (5 games)**: Toy Tennis / Soccer / Boxing / Baseball, Badminton Smash Training
- **05 Puzzle (3 games)**: Mystery Liquid Sort, Takoyaki, Tetris
- **06 Mini-Games (5 games)**: Carrom, Slot Cars, Color Guessing, Tank Battle, Samurai Reflex Training

*(For detailed specifications, please refer to the specification documents under each category folder in the [GitHub Repository](https://github.com/poirotw66/Clubhouse-Games))*

---

## 2. System Architecture and Overview Menu

The home page (`index.html`) lists the games. Each game has its own folder under `Games/`.

![Game Console](https://raw.githubusercontent.com/poirotw66/Clubhouse-Games/main/title-image.jpg)

- **Overview Menu**: Responsible for displaying the game list and handling entry point redirection.
- **Sub-game Implementations**: Each game is independently developed and bundled, for example, `Games/Blackjack-main/`.
- **Single Development Server**: When developing locally, you only need to start one dev server. The menu and all built games will be served on the same port, eliminating the hassle of managing multiple microservices.

---

## 3. Implemented Game Examples

You can launch these games from the menu.

- **Blackjack** (`Games/Blackjack-main/`)
- **FreeCell** (`Games/FreeCell/`)
- **Last Card** (`Games/Last-Card/`)
- **Klondike** (`Games/Klondike/`)
- **Badminton Smash Training** (`Games/Block-the-smash/`)
- **Samurai Reflex Training** (`Games/Instant-Flash/`)
- **Mystery Liquid Sort** (`Games/Mystery-Liquid-Sort/`)

---

## 4. Local Development and Startup Process

The project adopts frontend technologies such as TypeScript, and each game can be built independently:

1. **Install root directory dependencies**:
   ```bash
   npm install
   ```
2. **Install sub-project dependencies** (if a new game is added):
   ```bash
   cd Games/Blackjack-main && npm install && cd ../..
   ```
3. **Build the specified game** (Blackjack in this example):
   ```bash
   npm run build:game Blackjack-main
   ```
4. **Start the unified development server**:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000` to see the overview menu. Click "Enter Game" to seamlessly switch to the built sub-game.

---

## 5. Deployment to GitHub Pages

The build bundles the menu and all compiled games for GitHub Pages. See `docs/DEPLOYMENT.md` for the CI scripts and the local `build:pages` task.

## Related reading

- [What Is Vibe Coding: How AI IDEs and Code Agents Split the Work](/en/blog/01-note-to-self/): Read about aligning requirements, implementation, and results while working with AI IDEs and coding agents.
- [GameLogicBench: Testing Coding Agents Against Runtime Game Logic](/en/paper-reading/84-gamelogicbench-deterministic-gameplay-evaluation/): Compare stepwise execution and state assertions when designing checks for game logic.
