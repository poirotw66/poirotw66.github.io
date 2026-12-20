---
title: "Cursor、Claude Code 和 Codex 裡的 Skills、Subagents、Commands 與 Hooks 怎麼用？"
mobileLead: "重複用到的知識放進 Skill，獨立任務交給子代理。需要手動觸發時用指令，每次都要執行的檢查用 Hook。"
description: "以 Cursor 的程式碼審查流程為例，示範哪些規則要常駐、哪些指引可以按需讀取，以及何時該讓系統自動執行檢查。"
pubDate: 2026-06-24
updatedDate: 2026-06-24
tldr:
  - "需要手動啟動審查時用 Command。Agent 可讀取 Skill 裡的審查標準，把跨模組搜尋交給子代理，再用 Hook 執行必要檢查。"
audience:
  - "追蹤 AI 產品與產業動態的工程師與產品人"
  - "想先了解重點，再決定要不要深入研究的讀者"
category: "Cloud & Platform"
image: "/blog/29-agent-era-skills-subagents-commands-hooks/title_image.webp"
tags: ["AI Agent","Harness Engineering","MCP","Codex","Cursor"]
cluster: "ai-agent"
clusterRole: "support"
clusterOrder: 19
subtitle: "從一次程式碼審查看四種機制怎麼分工"
kind: guide
showToc: true
---
每次請 Agent 審查程式碼，都得重貼一遍團隊規範。遇到跨模組的改動，搜尋結果又占滿對話，最後還得追問「測試跑了嗎？」這三件事可以分開處理。

依[LangChain 的定義](/blog/15-langchain-agent-harness-anatomy/)，**Agent = Model + Harness**。模型負責推理，周邊的提示詞、工具、工作流程和專案知識合稱 Harness。你在 `.cursor/` 或 `.claude/` 裡修改的設定，就會影響 Agent 何時取得資訊、怎麼使用工具。

以下主要用 Cursor 的設定檔示範，最後再對照 Claude Code 和 Codex。各平台的支援程度和檔案路徑會隨版本改變。

> **花花的一句話**
>
> 每次都要重貼的審查規範可以存起來。下次只要輸入 `/review-code`，就能請 Agent 照同一套標準檢查，喵！🐾
>
> **花花的工程提醒**
>
> 想讓 Agent 看任務內容再決定要讀哪份指引，就用 Skill。想由自己決定何時開始審查，就用 Command。

## 怎麼選？

| 需求 | 機制 | 程式碼審查的例子 |
|---|---|---|
| 需要時才讀專案知識 | Skills（技能） | 讀取團隊的審查標準 |
| 分開處理大量搜尋結果 | Subagents（子代理） | 找出哪些模組用到變更的 API，只回報檔名和行號 |
| 手動啟動固定流程 | Commands（斜線指令） | 輸入 `/review-code` |
| 事件發生時自動檢查 | Hooks（鉤子） | 工作結束前跑測試 |

## 1. Skills 讓 Agent 在需要時查閱手冊

部署、寫 PR 和安全審查各有不同的步驟。把所有規則都寫進系統提示詞或 AGENTS.md，會讓每次對話都帶著大量無關資訊。改一項部署規則，也得修改所有任務共用的檔案。

Skill 採用**漸進式揭露**（progressive disclosure）。Agent 先看 `name` 和 `description`，判斷這份指引和當前任務有沒有關係。需要時才讀完整的 `SKILL.md`，再依指示查閱 `reference.md` 或使用 `scripts/` 裡的腳本。[HumanLayer 的 Harness 分析](/blog/21-humanlayer-skill-issue-harness/)也建議用這種方式管理可以重複使用的指引。

### Cursor 的檔案結構

每個 Skill 都有自己的目錄。以下用部署流程示範。

```
.cursor/skills/
└── production-deploy/
    ├── SKILL.md          # 必要：主指令
    ├── reference.md      # 可選：詳細參考
    └── scripts/
        └── smoke-test.sh # 可選：可執行腳本
```

`SKILL.md` 的 frontmatter **只有** `name` 與 `description` 是必要欄位（另有 `disable-model-invocation` 等可選欄位）：

```markdown
---
name: production-deploy
description: >-
  Deploy this project to production following team SOP. Use when the user
  asks to deploy, release, ship, or go live.
---

# Production Deploy SOP

When executing a deploy task, follow these steps strictly:

1. Run `npm run lint` and `npm run test`. Stop immediately on any failure.
2. Verify `.env.production` exists and required secrets are documented.
3. Build with `npm run build` only — do not use ad-hoc bundler flags.
4. After deploy, run the smoke test script in `scripts/smoke-test.sh`.
```

**常見誤解修正：**

| 誤解 | 實際情況 |
|------|----------|
| Skill 用 `triggers: ["deploy"]` 關鍵字陣列觸發 | Cursor Skills **沒有**獨立的 triggers 欄位；觸發靠 `description` 語意 + Agent 判斷 |
| Skill 是單一 `.md` 檔 | 標準格式是 **`skill-name/SKILL.md` 目錄結構** |
| Skill 等於 Slash Command | Skill 可被 Agent **自動選用**；Command 是使用者 **手動 `/` 觸發**（見下文） |

### 存放位置

| 層級 | 路徑 | 作用範圍 |
|------|------|----------|
| 專案 | `.cursor/skills/` | 隨 repo 版本控管，團隊共享 |
| 個人 | `~/.cursor/skills/` | 跨所有專案可用 |

Claude Code 也有類似的 skill 機制（常見於 `~/.claude/skills/` 或 plugin 生態）；Codex 的 skill 支援則依產品版本而異，但「按需載入領域知識」的設計精神相同。

## 2. Subagents 讓搜尋結果留在另一段對話

假設你想知道哪些模組還在使用舊版 API。搜尋可能傳回幾十個檔案的內容，但真正影響決策的只有幾個呼叫位置。把所有輸出都留在主對話，可能讓模型更難找到重要資訊。這種隨著上下文變長而表現變差的現象稱為 context rot。

子代理可以在獨立的上下文裡搜尋、讀檔和整理結果，最後只把結論和檔案位置交回主 Agent。

```
[使用者請求]
      │
      ▼
[主 Agent — 規劃、委派、整合]
      │
      ├──► [Subagent A: explore]  ──► 在隔離 session 中探索 codebase
      ├──► [Subagent B: shell]    ──► 在隔離 session 中跑診斷指令
      └──► [Subagent C: generalPurpose] ──► 撰寫獨立子任務
      │
      ▼
[主 Agent 只收到各子代理的精簡摘要]
      │
      ▼
[最終成果呈現給使用者]
```

在 Cursor 中，Subagents 透過 **Task 工具**啟動，並指定 `subagent_type`（例如 `explore`、`shell`、`generalPurpose`）。主 Agent 撰寫明確的子任務 prompt；子代理在**獨立 context** 中執行；完成後將摘要回傳父 Agent。

獨立的調查可以同時進行，例如一個子代理查資料表結構，另一個查測試覆蓋率。若平台支援，還能讓較強的模型規劃，再讓較輕量的模型讀檔。Claude Code 也支援子代理，只是類型和啟動方式略有不同。

[HumanLayer 實務經驗](/blog/21-humanlayer-skill-issue-harness/)指出，單純替子代理取名「前端工程師」或「後端工程師」幫助有限。委派時要說明查什麼、回報哪些證據。如果只是改幾個檔案，讓同一個 Agent 使用 Multi-file Edit，往往能省下交代和整合工作的時間。

## 3. Commands 讓你手動啟動固定流程

把團隊審查程式碼時要看的項目存成 Markdown 檔。在 Cursor 輸入 `/` 並選擇指令後，檔案內容就會成為這一輪的提示詞，也可以用 `@` 引用專案文件。

以下是 Command 和 Skill 的差別。

| 維度 | Commands | Skills |
|------|----------|--------|
| 觸發者 | **使用者** 手動選 `/command` | **Agent** 依 description 自動判斷是否載入 |
| 檔案格式 | 純 Markdown，通常無 frontmatter | `SKILL.md` + YAML frontmatter |
| 典型用途 | 固定工作流入口（review、commit、寫 PR） | 領域知識與 SOP（deploy、安全規範） |

### 真實設定格式（以 Cursor 為例）

Commands 是 **Markdown 檔**，放在：

| 層級 | 路徑 |
|------|------|
| 專案 | `.cursor/commands/` |
| 個人 | `~/.cursor/commands/` |

**檔名（不含 `.md`）即指令名稱。** 例如 `.cursor/commands/review-code.md` 對應 `/review-code`：

```markdown
# Code Review

Review the selected code as a senior architect. Focus on:

1. Time/space complexity — can it be optimized?
2. Security — SQL injection, XSS, auth bypass risks
3. Clean Code — naming, single responsibility, error handling

Output format:
- **Summary** (one line)
- **Critical issues** (must fix)
- **Suggestions** (nice to have)
```

把 `.cursor/commands/` 納入 Git，新成員取得專案時就能使用同一套指令。若審查標準常改，可以直接在指令裡引用 `@docs/code-style.md`，省去維護兩份文件的麻煩。

Cursor 的指令用 Markdown 撰寫。轉成 Skill 時若仍想由使用者手動啟動，可以加上 `disable-model-invocation: true`。Claude Code 可以透過外掛或 `~/.claude/commands/` 提供指令，Codex CLI 則有自己的介面。移植時得另外核對路徑和格式。

## 4. Hooks 讓系統在指定時機執行檢查

如果每次改檔後都要執行格式化工具，可以把它設成 `afterFileEdit` 事件的 Hook。系統偵測到事件就執行腳本，省去每次提醒 Agent 的步驟。

依照事件類型，Hook 可以記錄操作、攔下危險指令、修改工具輸入，或在檔案寫入後執行後續處理。腳本可透過標準輸入和輸出交換 JSON 資料。

### Cursor 常用的 Hook 事件

Cursor 支援 Agent、Tab（行內補全）和應用程式生命週期三類 Hook。下表列出常見的 Agent 事件。

| 事件 | 觸發時機 | 典型用途 |
|------|----------|----------|
| `sessionStart` / `sessionEnd` | Agent 會話開始 / 結束 | 注入專案索引、清理暫存 |
| `beforeShellExecution` | 執行 shell 指令**前** | 攔截 `rm -rf`、網路請求、危險 migration |
| `afterShellExecution` | shell 指令**後** | 審計輸出、擷取 artifact |
| `preToolUse` / `postToolUse` | 任意 tool 呼叫前 / 後 | 通用攔截、改寫 tool 輸入、注入 context |
| `beforeReadFile` / `afterFileEdit` | 讀檔前 / 寫檔後 | 存取控制、自動 Prettier / ESLint |
| `subagentStart` / `subagentStop` | 子代理啟動 / 完成 | 管控 subagent 類型、鏈式 follow-up |
| `beforeSubmitPrompt` | 使用者送出 prompt 前 | 掃描 PII、secrets、政策違規 |
| `stop` | Agent 宣稱完成時 | 跑 typecheck / test；**失敗才餵 stderr 回 Agent** |

> **命名注意：** Cursor 使用 camelCase 事件名（如 `afterFileEdit`、`sessionStart`），不是 `postEdit` 或 `onSessionStart`。Claude Code 的 hook 事件名稱類似但不完全相同；Cursor 支援載入部分第三方 hook 格式。

### 真實設定格式

`hooks.json` 需包含 `"version": 1`：

```json
{
  "version": 1,
  "hooks": {
    "beforeShellExecution": [
      {
        "command": ".cursor/hooks/approve-network.sh",
        "matcher": "curl|wget|nc ",
        "failClosed": true
      }
    ],
    "afterFileEdit": [
      {
        "command": ".cursor/hooks/format.sh"
      }
    ]
  }
}
```

Hook 腳本從 stdin 讀 JSON，向 stdout 寫 JSON 回應。以 `beforeShellExecution` 為例，腳本可回傳：

```json
{
  "permission": "ask",
  "user_message": "This command may access the network. Please review.",
  "agent_message": "A hook flagged this as a possible network call."
}
```

**關鍵行為：**

- Exit code `0`：成功，採用 stdout JSON
- Exit code `2`：阻擋動作（等同 `permission: "deny"`）
- 其他非零 exit code：預設 **fail-open**（動作繼續）；設 `failClosed: true` 則改為 fail-closed

Hook 分 **command-based**（shell 腳本，確定性）與 **prompt-based**（LLM 評估，適合難以腳本化的政策）。危險操作放行這類需要可審計行為的場景，優先用 command hook。

### 讓 Agent 在測試失敗後繼續修正

[HumanLayer](/blog/21-humanlayer-skill-issue-harness/) 建議讓 `stop` Hook 在 Agent 準備結束工作時執行型別檢查和測試。成功時省略冗長紀錄。失敗時把相關錯誤訊息傳回 Agent，讓它知道該修改什麼。這種讓檢查結果影響下一步的做法叫做 **back-pressure（回壓）**。

## 一次程式碼審查會用到哪些機制？

```
輸入 /review-code（Command）
  ↓
載入團隊審查標準（Skill）
  ↓
分批查找 40 個模組裡受影響的呼叫位置（Subagents）
  ↓
整理審查報告，列出檔名、行號和問題
```

如果使用者接著要求修正，便可讓 `afterFileEdit` 在改檔後執行 Prettier 和 ESLint，再由 `stop` 跑測試。單純審查時沒有改檔，就不會觸發 `afterFileEdit`。

## 與 Rules、AGENTS.md、MCP 的關係

這四者常與其他 Harness 元件混淆，用一張表釐清：

| 機制 | 載入時機 | 主要內容 | 適合放什麼 |
|------|----------|----------|------------|
| **AGENTS.md / Rules** | 每次（或條件性）注入 system prompt | 全域、簡短、普遍適用 | build/test 指令、不可做之事、目錄導覽 |
| **Skills** | Agent 按需載入 | 領域 SOP、流程、範本 | 部署流程、PR 規範、領域 API 用法 |
| **Commands** | 使用者 `/` 觸發 | 完整工作流 prompt | code review、寫 commit message、產 PR |
| **MCP** | 註冊為 tool，描述進 prompt | 外部 API / 服務 | GitHub、Linear、資料庫查詢 |
| **Hooks** | 事件觸發，非 prompt | 腳本 / 政策 | lint、secrets 掃描、危險指令攔截 |

實務原則（呼應 [HumanLayer](/blog/21-humanlayer-skill-issue-harness/) 與 [OpenAI Harness Engineering](/blog/11-harness-engineering/)）：

- AGENTS.md **保持精簡**（<60 行是常見目標）；細節下沉到 Skills
- MCP **不是萬能**：若已有成熟 CLI，在 AGENTS 寫六條範例常比巨型 MCP schema 省 token
- Agent 犯錯 → **改 AGENTS、加 Skill、或加 Hook**，不要只換模型

## 各平台支援速查

| 機制 | Cursor | Claude Code | Codex |
|------|--------|-------------|-------|
| Skills | `.cursor/skills/*/SKILL.md` | `~/.claude/skills/` 等 | 依版本；概念相同 |
| Subagents | Task 工具 + `subagent_type` | 內建 sub-agent | 有限支援 |
| Commands | `.cursor/commands/*.md` | plugin / commands 目錄 | CLI `/commands` |
| Hooks | `.cursor/hooks.json` | `.claude/settings` hooks | 尚無完全對等（OpenCode plugins 類似） |

Cursor 特別支援**載入 Claude Code 格式的第三方 hooks**，降低跨工具遷移成本。Cloud Agent（遠端執行）會讀取 repo 內的 `.cursor/hooks.json`，但不讀 `~/.cursor/` 個人層設定。

## 從哪一項先試？

挑最近一次重複做的工作。若你總在重貼長提示詞，就先存成 `.cursor/commands/your-command.md`。若規範只適用於特定任務，可以建立 `.cursor/skills/your-skill-name/SKILL.md`，在 `description` 寫清楚「做什麼」和「何時用」。

如果真正耗時的是翻找程式碼，就把搜尋交給子代理。若問題是每次都有人漏跑檢查，就選一個事件接上 Hook，再用一次會失敗的測試確認 Agent 收得到錯誤訊息。

> **延伸閱讀：**
> - [HumanLayer：Coding Agent 的 Skill Issue](/blog/21-humanlayer-skill-issue-harness/) — 五種常見的 Agent 設定
> - [LangChain 解剖 Agent Harness](/blog/15-langchain-agent-harness-anatomy/) — Agent = Model + Harness 的元件地圖
> - [Cursor 官方文件：Agent Hooks](https://cursor.com/docs/agent/hooks)
> - [Anthropic 官方文件：Claude Code Hooks](https://docs.anthropic.com/en/docs/claude-code/hooks)
> - [Model Context Protocol（MCP）規範](https://modelcontextprotocol.io/)
