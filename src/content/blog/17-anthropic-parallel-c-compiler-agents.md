---
title: "16 個平行 Claude 建 C 編譯器：Anthropic 的 Agent Teams 與長程 Harness 實驗"
description: "讓 16 個 Claude 一起寫 C 編譯器，怎麼避免大家同時修同一個錯？從 Anthropic 的實驗看任務鎖、測試回饋和 GCC 如何幫忙定位問題。"

pubDate: 2026-05-29
updatedDate: 2026-05-29
reviewedDate: 2026-12-12
tldr:
  - "近 2,000 次 Claude Code 工作階段、約兩萬美元 API 費用，換來一套用 Rust 寫成、能編譯 Linux 6.9 的 C 編譯器。"
  - "平行開發能不能加快進度，取決於能否拆出彼此獨立、各自能驗證的工作。"

audience:
  - "企業 AI／平台工程師與技術主管"
  - "需要選擇系統架構、制定管理規範並評估風險的決策者"
category: "Enterprise AI"
tags: ["AI Agent","Harness Engineering","Anthropic","Multi-Agent","Claude"]
cluster: "ai-agent"
clusterRole: "case"
clusterOrder: 14
image: "/blog/17-anthropic-parallel-c-compiler-agents/title_image.webp"
showToc: true
---
讓 16 個 Claude 一起修編譯器，哪種情況下反而快不起來？當大家都被同一個 Linux 核心編譯錯誤擋住，分頭動手卻互相蓋掉對方的修改時。

Anthropic 研究員 Nicholas Carlini 在 2026 年 2 月分享了這次實驗。他讓 16 個 Claude 在沒有網路的環境中各自工作，共用同一份程式碼，幾乎不需要人隨時下指令。這種分工方式就是他所稱的 **Agent Teams**。團隊從零開始，用 Rust 和標準函式庫寫出約十萬行的 C 編譯器。

[上一篇長任務案例](/blog/10-effective-harnesses-for-long-running-agents/)討論如何交接進度，這次多了一個問題：同時有這麼多 Agent 工作，怎麼讓每個都知道自己該修哪裡？

> **花花的一句話**
>
> 喵～十六隻貓一起追同一隻老鼠，其他十五隻老鼠呢？
>
> **花花的工程提醒**
>
> 任務鎖能避免兩個 Agent 接下同一張工單。若兩張工單背後是同一個錯誤，還是得靠測試把問題找出來。

## 背景：為什麼選「C 編譯器 + Linux kernel」

Carlini 長期用 **極難但可驗證** 的專案當標尺（先前也有類似做法）。這次的目標他事先草擬了方向，但**不**寫死實作細節：

- 從零、優化導向的 C 編譯器，**盡量無外部依賴**
- 與 **GCC 相容** 到能編譯真實軟體
- 能編譯 **Linux kernel**
- 支援多 backend；他指定了要有 **SSA IR** 等（方便多輪優化 pass），其餘交給 Agent

**模型代際（原文敘述）：**

| 階段 | 能力（編譯器維度） |
|------|-------------------|
| 早期 Opus 4 | 幾乎做不出可用編譯器 |
| Opus 4.5 | 首次能產出可通過**大型測試套件**的編譯器，仍難編譯真實大專案 |
| Opus 4.6 | 本次實驗主力；接近但**未完全**解決所有限制 |

因此文章同時是 **模型能力報告** 與 **harness 設計報告**：換代時他會用同一 benchmark 對照。

## 數據與成本：規模感

| 指標 | 數值（原文） |
|------|-------------|
| Claude Code sessions | 近 **2,000** |
| 曆時 | 約 **兩週** |
| Input tokens | 約 **20 億** |
| Output tokens | 約 **1.4 億** |
| API 費用 | 略低於 **\$20,000** |
| 產出規模 | ~**100,000** 行（Rust 編譯器） |

這筆費用只反映本次實驗的 API 用量，不能據此推算一般專案的預算，也不能直接換算成省下的人力成本。

編譯器可以建置能在 **x86、ARM 和 RISC-V** 上啟動的 **Linux 6.9**，但 x86 開機的部分步驟仍需要 GCC。它也能編譯 QEMU、FFmpeg、SQLite、Postgres、Redis，甚至可以編譯並執行 Doom。包括 GCC torture 在內，多數測試套件的通過率達到約 **99%**。

## 核心概念 1：長程迴圈——別讓 Agent 在中途「等人」

現有 agent scaffold（如 Claude Code）預設：**人要在線**，複雜任務做一段就停，等澄清或下一步指示。

Carlini 的 harness 是極簡 **無限迴圈**（與社群所謂 Ralph Loop 精神相近；他建議在**容器**裡跑，不要直接在實機上裸跑）：

```bash
while true; do
    COMMIT=$(git rev-parse --short=6 HEAD)
    LOGFILE="agent_logs/agent_${COMMIT}.log"
    claude --dangerously-skip-permissions \
           -p "$(cat AGENT_PROMPT.md)" \
           --model claude-opus-X-Y &> "$LOGFILE"
done
```

`AGENT_PROMPT.md` 要求 Agent：**拆小塊、追蹤在做什麼、決定下一步、持續做到完美**。迴圈本身**不會結束**——除非 Agent 自己搞砸（他曾見 Agent 誤執行 `pkill -9 bash` 把迴圈殺掉）。

### 與 blog 10 的差異

| [Blog 10](/blog/10-effective-harnesses-for-long-running-agents/) | 本篇 |
|----------------------------------|------|
| 人設計 initializer + coding **角色** | 同一 prompt 反覆啟動 session |
| feature list、progress 檔交接 | 依賴 repo + 測試 + 鎖任務 |
| 產品化長任務應用 | 研究型「推到幾乎完美」 |

兩者互補：**角色分工**與**永不停止的迴圈**可以疊加。

## 核心概念 2：平行 Agent——解兩類單 session 瓶頸

單一 Claude Code session 的局限（原文）：

1. **一次只能做一件事**——多個 bug 無法真正並行修。
2. **難以專業化**——有人希望另開 session 專做文件、品質、子任務。

Carlini 只用 Docker 和 Git 就能讓多個 Agent 分工。

### 基礎設施

- 建立 **bare git** repository
- 每個 Agent：**獨立 Docker 容器**
- 容器內 repo 掛在 `/upstream`；Agent **clone** 到 `/workspace`
- 完成後從自己的容器 **push** 回 upstream

### 鎖任務（避免搶同一問題）

同步演算法（無中央調度器）：

1. Agent 在 `current_tasks/` 建立鎖檔，例如 `parse_if_statement.txt`、`codegen_function_definition.txt`。
2. 若兩個 Agent 搶同一檔名，**git 同步**會讓後到的失敗，進而選別的任務。
3. Agent 完成工作 → **pull** → merge 他人變更 → **push** → 刪鎖。
4. Merge conflict **頻繁**；預期由 Claude **自己解**。
5. 外層程式啟動新容器，開一輪新對話繼續工作。

**沒有**：專用 Agent 間通訊、總 orchestrator、高層目標強制分配——多數時候每個 Claude 挑「下一個最明顯的問題」；卡住時會寫 **failed approaches** 與剩餘任務文件。讀 git log 像看團隊紀錄片。

## 核心概念 3：測試 harness——Agent 會優化「你量到的東西」

Carlini 說：**大部分精力不在迴圈本身**，而在 **環境**：測試、腳本、回饋，讓 Agent **無人監督也能判斷對錯**。

### 為什麼 verifier 必須近乎完美

Agent 會全力解決你給的目標。若測試量錯東西，它會**完美地做錯誤的事**。因此他：

- 找高品質**編譯器測試套件**
- 為開源專案寫 **build / verify** 腳本
- **觀察** Agent 反覆犯的錯 → **為該模式加測試**

### 新功能讓舊功能失效時怎麼辦？

專案後期常見：**每加功能就破舊功能**。他的做法：

- 加入持續整合（CI）檢查
- 更嚴格要求 Agent 在 commit 前自測，避免新提交的變更讓主分支的測試失敗

這與 [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) 的 **computational sensors**、[OpenAI 11](/blog/11-harness-engineering/) 的機械化邊界是同一語言：**可機械驗證的不變量**。

## 核心概念 4：為 Claude 設計測試輸出（不是為人類儀表板）

他反覆提醒自己：**測試 harness 是給 Claude 用的**。

### 冷啟動與定向

每個 Agent 都從新容器開始，看不到之前的對話。為了讓它快速了解專案現況，Carlini 做了幾項安排。

- **README、progress** 頻繁更新
- 測試輸出：**少而精**進 context；細節進**檔案**
- 錯誤格式：`ERROR` 與原因**同一行**，方便 `grep`
- **預先彙總統計**，避免 Agent 重讀大量日誌來計算通過率

### Context 污染

不必把幾千行成功紀錄都塞進對話——這與 [LangChain 15](/blog/15-langchain-agent-harness-anatomy/) 的 tool output offloading、[HumanLayer 21](/blog/21-humanlayer-skill-issue-harness/)「成功靜默、失敗才吵」一致。

### 時間盲（time blindness）

Agent **沒有時間感**，可能花數小時跑測試卻不推進主線。對策：

- **稀疏**進度訊息（避免污染 context）
- 預設 **`--fast`**：跑 **1% 或 10% 隨機子樣**
  - 每個 VM 子樣**確定性**（可重現 regression）
  - 跨 VM **隨機**（整體仍覆蓋檔案空間）

## 核心概念 5：平行何時有用——從「獨立失敗測試」到 Linux kernel

起初有很多互不相干的測試失敗，每個 Agent 各挑一個修就好。等到通過率接近 99%，Carlini 改讓不同 Agent 分頭試著編譯 SQLite、Redis、libjpeg、MQuickJS 和 Lua 等小型開源專案。

Linux 核心卻是一次大型整合測試。只要卡在同一個問題，16 個 Agent 就可能各自修同一段程式，還互相覆寫結果。

### 用 GCC 當對照，縮小出錯範圍

Carlini 讓 GCC 編譯大部分檔案，只挑一小部分交給 Claude 寫的編譯器。每次改變這批檔案的組合，再檢查建置和執行結果。

如果某個組合失敗，就先把其中一半改回 GCC 編譯，看看問題是否還在。反覆縮小範圍後，各個 Agent 就能分頭追查不同的檔案。有些檔案單獨測都沒事，一起用才出錯，這時還要找出能重現問題的最小組合（delta debugging）。

## 除了修錯，Agent 還能怎麼分工？

Carlini 也安排了幾類專門工作。

| 方向 | 目的 |
|------|------|
| Coalescing | 合併重複程式碼 |
| Compiler perf | 編譯器本身變快 |
| Output quality | 生成更有效率機器碼 |
| Rust 架構 | 以 Rust 專家視角重構結構 |
| Documentation | 維護文件 |

仍無人類指派「你是 doc agent」——靠 prompt／慣例與任務類型自然分流。

## 數據／觀察：能力邊界（原文誠實清單）

**尚未取代生產級 GCC 的原因包括：**

1. **16-bit x86 real mode**
   Linux boot 需要 16-bit 程式，且映像常限 **32KB**。Claude 編譯器可用 prefix 產 16-bit 碼，但體積膨脹到 **60KB+**，無法塞進限制 → **該階段改呼叫 GCC**（x86 特例；ARM／RISC-V 可全程自有工具鏈）。Carlini **努力修過未完全成功**。

2. **Assembler / linker**
   尚未自有；自動化剛起步、仍有 bug；展示影片部分用 **GCC 的 asm/link**。

3. **程式碼品質**
   生成碼即使開優化，仍遜於 **GCC 關閉優化**；Rust 原始碼合理但非專家級。

4. **穩定性**
   新功能仍常破壞舊功能——已觸及 Opus 4.6 在此任務上的**天花板**。

原始碼已公開；他會讓 Agent **繼續推**限制——讀者被鼓勵 clone 下來、讀 code、在自己專案上試，**觀察模型從哪裡開始崩**。

## 安全與治理：測試通過 ≠ 可以上線

結語帶 **滲透測試** 視角的不安：

- 人類在旁時可即時抓錯；**全自主**時容易「測試綠燈就以為做完」。
- 程式員可能部署**自己從未親自驗過**的軟體。

這補上 [Böckeler 14](/blog/14-martin-fowler-harness-engineering-review/) **behaviour harness** 缺口與 [OpenAI 11](/blog/11-harness-engineering/) **E2E 觀測** 三角：**規模越大，驗證哲學越不能只靠單元測試**。

## 展望：從「人下任務」到「人定目標」

Carlini 認為每一代模型都開啟新工作方式：補全 → 函式體 → Claude Code → **Agent teams 實作整個複雜專案**。

產品假設常是：人定義任務 → 模型跑幾分鐘 → 人再下指令。Agent teams 指向：**人可以更野心勃勃**，系統自主推進大專案——但仍早期，**全自主開發有真實風險**。

## 與本系列對照（一表）

| 維度 | OpenAI 11 | Anthropic 10 | **本篇 17** |
|------|-----------|--------------|-------------|
| 規模敘事 | 百萬行產品、AGENTS.md | claude.ai clone、feature list | 編譯器、kernel |
| 並行 | 高 PR 吞吐 | 單序列多 session | **16 容器 + 鎖** |
| 驗證 | E2E UI、指標 | 瀏覽器自動化 | 編譯器測試、GCC oracle |
| 人的角色 | 建環境、審方向 | 設計 harness | **事後讀 log** |

## 如果你也想試平行開發

先挑兩個能單獨重現的錯誤，分給兩個 Agent。檢查測試能否分別指出哪一個修好了、哪一個還沒好。要是每次都只能看到同一行「建置失敗」，先改善測試輸出，比再多開幾個 Agent 有用。

## 系列導讀

- [Harness 閱讀地圖 13](/blog/13-harness-engineering-reading-map/)
- 下一篇：[18 Phil Schmid — 2026 與 durability](/blog/18-phil-schmid-agent-harness-2026/)

原文出處：
**Nicholas Carlini（2026）. Building a C compiler with a team of parallel Claudes.**
來源：[Anthropic：Building a C compiler with a team of parallel Claudes](https://www.anthropic.com/engineering/building-c-compiler)
