---
name: publish-bilingual-ai-blog
description: Create, audit, repair, normalize, rewrite, localize, or publish Bloss0m AI blog posts as a publication-ready Traditional Chinese and English pair. Use for supplied sources, new drafts, legacy or formatting repairs, bilingual parity, source verification, SEO structure, topic-cluster placement, internal links, Huahua callouts, rendering stability, validation, or an optional topic-specific cover.
---

# Publish Bilingual AI Blog

Create or repair an original, evidence-backed bilingual article pair. Treat sources as research material, not copy to translate. Preserve sound existing content when the request is limited to formatting or metadata.

## Required references

- Read [references/content-standard.md](references/content-standard.md) before drafting or writing files. For new commissioned topics, also use the shared [writing intake](../publish-bilingual-paper-reading/references/writing-intake.md), including inbox leads, readiness and classification stop points.
- Read [references/cover-art.md](references/cover-art.md) only when creating or replacing a cover.
- In a Bloss0m checkout, also read the active `AGENTS.md`, `src/content.config.ts`, `specs/taxonomy.md`, and `docs/guideline/content/huahua-callouts.md` when present. Project instructions override this skill.

## Delegated batches

Before dispatch, the coordinator fixes article numbers, stable slugs, workers, bilingual output files, asset directories, and allowed/forbidden paths in a batch manifest. Workers use assigned identifiers rather than choosing their own next number.

Workers own source verification, bilingual writing, body assets, and the original 1200 × 750 `title_image.webp` only. They do not generate responsive derivatives, run repository-wide checks/builds, install dependencies, or modify shared ledgers. They run `audit-blog-pair.mjs --mode=new <assigned-basename>` and inspect their own links, figures, and bilingual parity. Missing dependencies are reported for coordinator resolution.

Workers report only `filesModified`, `localChecks` (commands and outcomes), `blockers`, and `status`; include concise evidence for limitations, not terminal transcripts. The coordinator reviews deliveries, requests scoped repairs, integrates the accepted files and runs the step 7 publication preflight once with all new basenames. Update a ledger only when explicitly authorized. Build generates responsive covers and runs site checks. Rerun only gates invalidated by subsequent fixes. Step 7's repository-wide commands belong to the coordinator in this mode.

## Workflow

### 1. Select the task mode and scope

- **Create:** produce a new bilingual article pair from supplied sources.
- **Repair:** normalize metadata and article structure without silently changing factual claims.
- **Rewrite:** improve the editorial angle or technical substance; re-verify every materially changed claim.
- **Localize:** create or repair one language from its paired article while preserving information parity.
- **Audit:** report actionable gaps; do not edit unless the user also requests changes.
- Inspect `git status`, existing filenames, and both language files before editing. Preserve unrelated local work.
- In a Bloss0m checkout, run `npm run check:blog-format` before a corpus-wide repair so the scope is measurable.
- Resolve the exact requested post IDs from the filesystem. Never assume that a numeric sequence exists; report missing IDs explicitly.
- Keep changes proportional to the request. Formatting work does not authorize new claims, invented sources, or replacement artwork.

### 2. Acquire and audit sources

- If given a URL, open the actual page. Do not write from a search snippet.
- Record the publisher, author when available, publication and update dates, document type, central claim, supporting evidence, and important limitations.
- Follow referenced primary material when a claim depends on a paper, official release, specification, benchmark, or repository.
- Verify unstable, surprising, security-sensitive, or quantitative claims with primary sources. Clearly label inference and unresolved uncertainty.
- Paraphrase the source. Never reproduce a full article, lengthy passages, or more quoted text than copyright limits allow.
- Stop and explain the gap if the page is inaccessible or does not contain enough evidence for a responsible article. Never fill gaps with invented facts.
- For formatting-only repairs, retain existing claims and links unless clearly broken. Add a verification caveat instead of fabricating a missing citation.

### 3. Choose the editorial angle

- Choose the form that serves the reader: a mechanism explanation, creative observation, tool exploration, engineering guide, case analysis or industry interpretation. Use only an existing truthful website category; do not force enterprise framing.
- Before drafting, name one intended reader, the author's real question, what changed or surprised them, and what the evidence allows that reader to understand or do. Do not invent personal experience or require a business-adoption claim.
- Prefer a focused problem-and-decision angle over a chronological summary.
- Use calm, precise titles. Put the searchable technical subject first; avoid hype such as “震撼”, “最強”, “顛覆”, or “必讀” unless directly quoted and necessary.

### 4. Plan the bilingual pair

- Before creating files, run `npm run --silent blog:next` from the checkout root. It uses the numeric maximum across both locales and reserved public Blog directories. Reserve consecutive numbers for a batch. Keep the same lowercase ASCII basename in both locales and recheck for concurrent changes before handoff. Never overwrite another post or asset directory.
- Read `src/data/blogTaxonomy.mjs` for category, cluster and role values and `src/utils/tag.ts` for tag mappings. Consult `src/utils/topicClusters.ts` for editorial fit. A standalone Blog can omit all cluster fields. Paper Reading paths and four-point essence do not apply.
- For an engineering decision, allocate a distinct positive `decisionNumber` across both locales and the batch. This ADR sequence is independent of Blog numbering. Leave it absent on ordinary posts.
- For repairs, keep the basename and public route stable unless the user explicitly requests a migration.
- Use one slug, date, category, canonical tag slugs, cover, and information structure for both languages.
- Assign a `cluster`, `clusterRole`, and `clusterOrder` when the article belongs to an established topic path. Do not force unrelated posts into a cluster.
- Draft the Traditional Chinese article first. Write for readers in Taiwan using natural Traditional Chinese and retain established technical terms in English where clearer.
- Create the English article as an editorial localization, not a sentence-by-sentence translation. Preserve claims, evidence, links, heading intent, and Huahua callout variants.
- Re-check every number, date, product name, benchmark, and link after localization.
- Use `/blog/.../` for Traditional Chinese internal links and `/en/blog/.../` for English internal links unless current routing proves otherwise.

### 5. Write or repair the article

- Review the visible heading, optional `displayTitle`, `mobileLead` and H2 outline in both languages using the phone opening guidance in `content-standard.md`. Treat question detection and duplicate text warnings as prompts for editorial judgment.
- Follow frontmatter and rendering rules in `content-standard.md`; adapt the prose structure to the question. Preserve source-reported results, illustrative examples and actual independent testing as distinct evidence scopes.
- Require `tldr` and `audience` for both languages. Keep each list concise and aligned in meaning.
- Make the opening self-contained: state the subject, the real engineering question, and the article's conclusion or scope.
- Explain architecture and trade-offs before implementation detail. Include limitations, failure modes, and operational implications.
- Add descriptive inline links at the claims they support, then include a compact sources section when useful. Never cite a search-results page.
- Add verified internal links only when they advance the reader's question. Blog, Paper Reading and Projects routes are all valid; there is no link-count quota. Check existence and locale, and review relevance manually.
- Use a Huahua callout when it adds a distinct interpretation, rather than repeating the TL;DR. Use “花花的判斷” for trends, “花花的工程提醒” for risks, and “花花的一句話” for a core definition. Match the variants in English.
- End with the bounded answer to the opening question, a useful next step or further reading. Do not add another summary merely to fill a template.
- Use only the exact Huahua labels and Markdown structure in `content-standard.md`. Keep ordinary quotations as ordinary blockquotes; never imitate a callout with arbitrary bold text.
- Avoid decorative horizontal rules, emoji headings, raw Obsidian callouts, press-release superlatives, and duplicate Huahua summaries.
- Use local Markdown image syntax for body images. Do not repeat the cover at the start of the body, write raw `<img>` elements, or add inline image styles.
- Keep raw HTML limited to repository-supported embeds such as `data-pdf-viewer` and `data-youtube-facade`.
- Change `updatedDate` when technical substance or reader guidance changes; a purely mechanical whitespace fix does not require a new date.

### Format-only corpus repair

- Preserve claims, headings, links to sources, filenames, and publication dates.
- In this repository, use `npm run normalize:blog-format` only when the user authorized a corpus-wide normalization. Review its diff before continuing.
- Treat formatting as a deterministic migration: normalize callout labels, remove decorative rules, localize English article links, and replace styled raw images with Markdown.
- Do not use the normalizer as a substitute for editorial review or source verification.

### 6. Generate the Huahua cover when requested or missing

- Follow `cover-art.md`: inspect the brand character and at least two representative covers, then choose a topic-specific action and composition.
- Use the built-in `image_gen` tool for every new or replacement cover. Do not substitute SVG/Canvas/programmatic artwork or a geometric template converted to WebP. If the tool is unavailable, report the cover blocker; do not silently downgrade or switch to a paid CLI/API.
- Generate one 16:10 cover with no text, logo, or watermark. Inspect the full image and card crop beside the references before accepting it; format/build success does not establish visual quality.
- Save or convert the approved asset to `public/blog/<slug>/title_image.webp` at 1200 × 750 when the tool returns a local artifact. If the tool can only return a conversation image, return it with the exact target path and do not claim it was written to the repository.
- Add the same `image` path to both language frontmatters only after the local asset exists.

### 7. Validate and hand off

From the repository root, for a new or substantially rewritten pair, pass each exact basename without extension or its full numeric prefix:

```bash
npm run preflight:blog -- <basename> [other-basenames...]
```

- This command checks numbering, pairing, live taxonomy, optional cluster metadata, ADR numbers, summaries, audiences and selected covers. It runs the strict Blog audit, editorial checks, slide build, full site build (including tags, i18n and links), rendered site health, discovery recovery and mobile layout. The site build also runs `npm run check:blog-preflight` on the archive. Browser tests exercise representative routes. Inspect both new pages for editorial quality, localized links, equivalent claims, callouts, image crops and actual mobile openings. Verify external sources separately.
- Use the project's Node engine, locked dependencies (`npm ci` in an uninitialized checkout), and Chrome or `CHROME_PATH`. Resolve failed or unavailable gates and repeat affected checks before a publication push. Report blockers explicitly. Preflight performs no commit or deployment.
- For mechanical repairs and legacy localization use `npm run audit:blog-pair -- --mode=legacy <basename>` and validate changed content with the build. Keep routes and existing artwork. For read-only audits run `npm run audit:blog-pair -- --mode=audit` with optional IDs and `npm run check:blog-preflight`. Do not build or generate assets during read-only review.
- Report the created or modified article paths, missing requested IDs, source set, cover status, and validation results.
- Do not commit, push, or publish unless the user explicitly asks.

## Decision rules

- Prefer primary sources for technical facts. Use secondary reporting only for context or independent interpretation.
- Do not turn a press release into endorsement. Separate vendor claims, measured evidence, and Bloss0m judgment.
- Do not create an English page with reduced substance. Both versions must stand alone.
- Do not generate a cover before the editorial angle is stable.
- Do not place readable article titles inside generated images; the site supplies its own overlays.
- Do not convert a formatting request into an unrequested factual rewrite.
