---
title: "What Is PixelRAG: Retrieval Over Webpage Screenshots"
mobileLead: "When text extraction separates charts from labels, keeping the screenshot lets both retrieval and reading use the page layout."
description: "PixelRAG retrieves screenshots to keep charts, labels, and table columns together. Follow the process from Chromium to the vision model and see what the benchmarks measured."
pubDate: 2026-06-16
updatedDate: 2026-10-19
tldr:
  - "PixelRAG indexes sections of webpage screenshots so a vision model can read the parts relevant to a question."
  - "Screenshots keep charts and labels together, but tiny text and incomplete page captures can still lead to errors."
  - "The paper reports a best-case accuracy gain of 18.1%. Compare visual, text, and hybrid retrieval on your own questions."
audience:
  - "Engineers and PMs tracking AI product and industry signals"
  - "Readers who want a quick overview before deciding what to explore further"
category: "Cloud & Platform"
tags: ["AI Agent","RAG","Multimodal","Knowledge Graph"]
image: "/blog/23-pixelrag/title_image.webp"
subtitle: "From Chromium screenshots and GPU image processing to pixelbrowse in Claude Code"
cluster: "enterprise-rag"
clusterRole: "support"
clusterOrder: 2
kind: guide
showToc: true
---
Extract every number from a financial table and you can still lose the answer to a simple question. Which quarter does each figure belong to? A typical text-based retrieval-augmented generation (RAG) system extracts text from a webpage or PDF, splits it into passages, and indexes their embeddings. If a number gets separated from its column heading, even a relevant passage can lead to a wrong answer.

Parsers such as PDFPlumber and Unstructured, along with OCR tools, can help extract content. Multi-column layouts, flowcharts, and plots often require extra work. **PixelRAG**, developed by researchers at UC Berkeley and partner institutions, preserves the rendered page. It splits screenshots into smaller images, uses a fine-tuned vision-language model (VLM) to retrieve relevant ones, and passes them to a reader that can answer questions about the images.

Across the text, visual, and agent tasks evaluated in the paper, the largest reported accuracy improvement over a text baseline was **18.1%**. That best-case result cannot predict the gain for your company's PDFs.

> **Huahua in one sentence**
>
> To tell which quarter a number belongs to, keep the column heading in sight. 🐾
>
> **Huahua's engineering note**
>
> If a model often mixes up columns, inspect the extracted text. Then try screenshot retrieval on the same question to see whether preserving the layout helps.

## 1. From page capture to an answer

![PixelRAG Pixel-Native RAG operational pipeline compared to traditional text RAG](/blog/23-pixelrag/pipeline.webp)

1. **Render.** The [render_url](https://github.com/StarTrail-org/PixelRAG/blob/main/render/src/pixelrag_render/render.py#L19) function in [render.py](https://github.com/StarTrail-org/PixelRAG/blob/main/render/src/pixelrag_render/render.py) opens the page in a headless browser and captures it.
2. **Chunk.** The [chunk_article](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py#L63) function in [chunk.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py) splits tall screenshots into smaller images.
3. **Embed.** A dual-tower model in [embed.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/embed.py) encodes the images as dense vectors.
4. **Index.** The code in [api.py](https://github.com/StarTrail-org/PixelRAG/blob/main/serve/src/pixelrag_serve/api.py) builds a FAISS vector index.
5. **Retrieve and read.** The [search](https://github.com/StarTrail-org/PixelRAG/blob/main/serve/src/pixelrag_serve/api.py#L398) function retrieves relevant images for a multimodal model to read and answer the question.

```
                    ┌─────────────────────────┐
                    │  Web / PDF Source File  │
                    └────────┬────────────────┘
                             │
            [Render]         ▼
        [chromium] ──► Browser high-performance rendering screenshot (875x8192)
                             │
            [Chunk]          ▼
   [chunk_article] ──► Vertically sliced into 1024px height image tiles
                             │
            [Embed]          ▼
    [_init_direct_gpu] ──► GPU-accelerated preprocessing + Qwen3-VL-Embedding
                             │
            [Index]          ▼
        [api.py]   ──► Build FAISS IVF index database
                             │
            [Serve]          ▼
        [search]   ──► Receive text/image Query to retrieve Top-K image chunks
                             │
            [Read]           ▼
        [vLLM / VLM]──► Vision model directly reads images to generate answers
```

## 2. How Chromium reached 109 tiles per second

At the scale of millions of pages, network waits, image transfers between processes, and disk writes can all slow down capture. The team modified Chromium and published both [chromium-screenshot-patches.diff](https://github.com/StarTrail-org/PixelRAG/blob/main/chromium-screenshot-patches.diff) and [screenshot-throughput-optimization.md](https://github.com/StarTrail-org/PixelRAG/blob/main/docs/screenshot-throughput-optimization.md).

On a 128-core AMD EPYC 7763 machine with 48 Chrome workers capturing Wikipedia pages in batches, the team recorded **109 tiles per second** including JPEG writes, about **5.5 times** the initial 20 tiles per second. The table uses the authors' reported changes and rounded throughput figures.

| No. | Optimization Method | Throughput | Change from previous step | Key Principle |
|---|-------------|-----------|---|-------------|
| 0 | Baseline (Playwright, polling wait 30ms) | 20 t/s | — | Node.js IPC bridge layer overhead |
| 1 | Direct CDP websocket communication | 23 t/s | +14% | Bypasses the Playwright wrapper |
| 2 | `fonts.ready` event-driven | 28 t/s | +22% | Waits for fonts and images instead of polling |
| 3 | Custom `rawFilePath` patch | 33 t/s | +18% | Avoids sending Base64 data over WebSocket |
| 4 | Multi-browser processes (48 workers) | 79 t/s | +140% | Spreads work across CPU cores |
| 5 | Phased coordination and semaphore control | 96 t/s | +22% | Reducing screenshot hardware contention under high concurrency |
| 6 | Work-stealing queue | 98 t/s | +2% | Improves load distribution |
| 7 | `.jpg` in Chromium ThreadPool | 95 t/s | −3% | JPEG encoding including disk-write cost |
| 8 | 500-article steady-state batch | **109 t/s** | +15% | Spreads startup and shutdown costs across more pages |

### 2.1 Writing files directly with `rawFilePath`

A typical Chrome DevTools Protocol (CDP) capture encodes the image as Base64 and sends it over WebSocket to Node.js or Python for decoding and storage.

PixelRAG adds a `rawFilePath` parameter to Chromium's `Page.captureScreenshot`. Chromium can use its internal `ThreadPool` to write raw BGRA pixels directly to a shared-memory filesystem (`/dev/shm`). Only the completion signal needs to travel back to Python.

### 2.2 Encoding JPEGs in Chromium

When `rawFilePath` ends in `.jpg`, Chromium runs its built-in JPEG encoder on a background thread. This reduces the amount of data written and saves Python from compressing each image in turn.

### 2.3 Capturing a region with `directClip`

For long pages, `directClip` uses `CopyFromSurface` to copy a rectangle from the rendered page without repeatedly scrolling or resizing the viewport.

Under heavy load, a capture may show `about:blank` or a partially rendered page. The team calls `ForceRedraw` before copying so the compositor can submit the latest frame. All reported pixel verification tests passed (100%), though other pages may load in a different order.

## 3. Splitting long images and speeding up preprocessing

Sending an entire 875 × 8192 pixel screenshot to the embedding model can consume a large number of visual tokens and considerable GPU memory.

### 3.1 Split every 1,024 pixels

The [chunk_article](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py#L63) function in [chunk.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/chunk.py) divides the screenshot into sections 1,024 pixels tall. If fewer than 28 pixels remain at the bottom, it adds them to the previous section to avoid a strip too thin for the model to process reliably.

The code comments report that embedding one section takes about one-eighth as many visual tokens as embedding the full tile in this configuration. Total query cost also depends on how many images the system processes.

### 3.2 Move image preprocessing to the GPU

Cropping, resizing, and normalizing large collections of images can keep the CPU busy. In [embed.py](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/embed.py), [_init_direct_gpu](https://github.com/StarTrail-org/PixelRAG/blob/main/embed/src/pixelrag_embed/embed.py#L569) moves work from the Transformers `Processor` to tensors on a CUDA device. For a batch of 64 images, the project reports about 12 seconds of preprocessing on CPU and 0.2 seconds on GPU. This comparison covers preprocessing alone.

## 4. Fine-tuning a dual-tower embedding model with LoRA

The team fine-tuned `Qwen/Qwen3-VL-Embedding-2B` to match text questions with the right screenshots. The training code is in [train_contrastors.py](https://github.com/StarTrail-org/PixelRAG/blob/main/train/train_contrastors.py).

### 4.1 Start with text pairs

For the first 50 steps (`--text-warmup-steps 50`), the model trains only on text questions paired with relevant passages. The goal is to preserve its ability to understand complex questions once screenshots enter the training data.

### 4.2 Find hard negatives

Pages on the same website may share navigation bars, backgrounds, and sidebars. Only a few numbers in a table might differ. If randomly selected negative examples all look different, the model can tell them apart by layout alone.

The team selected two visually similar but irrelevant screenshots per question to encourage the model to examine details. In the authors' training comparison, the QA score rose from **0.715 to 0.785**. Other datasets and base models may yield different gains.

### 4.3 Reduce memory requirements with GradCache

Larger batches provide more examples to compare. But with thousands of tokens per image, processing an entire batch at once can exhaust GPU memory.

The GradCache implementation in [train_contrastors.py](https://github.com/StarTrail-org/PixelRAG/blob/main/train/train_contrastors.py) can process a batch of 64 examples in groups of four while computing the contrastive loss across the full batch. This lets a single H100 handle larger batches.

## 5. Reading webpages with `pixelbrowse` in Claude Code

PixelRAG also offers the `pixelbrowse` skill for Claude Code, documented in [SKILL.md](https://github.com/StarTrail-org/PixelRAG/blob/main/plugin/skills/pixelbrowse/SKILL.md). On a single-page application built with React or Vue, the initial HTML might contain little beyond `<script>` tags that load JavaScript. Even a fully populated DOM can contain layers of markup that lead to a single `<canvas>` element with no text describing the chart drawn inside it.

Claude can run `pixelshot` locally to capture the page after it renders.

```bash
pixelshot https://news.ycombinator.com --output /tmp/pixelbrowse --tile-height 1568 --wait-network-idle
```
Claude can then read an image such as `/tmp/pixelbrowse/xxx.png.tiles/tile_0000.jpg`.

### Two capture settings to check<span id="-core-tips-for-agent-image-reading"></span>

- **`--tile-height 1568`**. Models such as Claude 3.5 Sonnet may resize an image when either side exceeds 1,568 pixels. Scaling an 8,192-pixel-tall screenshot down that far can blur the text. Limiting tile height helps, though small labels and dense charts may still be hard to read.
- **`--wait-network-idle`**. A page may still show loading placeholders when `DOMContentLoaded` fires. Waiting for 500 milliseconds of network inactivity gives the page more time to populate. Pages that poll or keep requests open may never become idle, so check the capture for missing content.

## 6. What do the measurements tell us?

| Reported measurement | Reasonable interpretation | Not a valid universal claim |
| --- | --- | --- |
| Up to 18.1% across selected benchmarks | Screenshots can help particular layouts and tasks | Every text QA task gains 18.1% |
| 109 tiles/s for Wikipedia batch capture | A highly parallel renderer can be optimized | Every enterprise page or scanned PDF achieves that rate |
| Batch-size-64 preprocessing: 12s → 0.2s | A GPU can speed up preprocessing | End-to-end RAG gets 60× faster |
| Screenshot-based retrieval | Some tables and visual layout remain visible | ACLs, updates, citations, and visual misreads are solved automatically |

Benchmark **text-parsing RAG, visual RAG, and hybrid approaches** on the same questions. Measure recall, answer faithfulness, 95th-percentile latency, image-index storage, user access restrictions, and source-update lag. Screenshots can also capture logged-in content, personal data, overlays, or changing ads, so capture-time authorization and privacy matter.

Sources: [PixelRAG paper](https://arxiv.org/abs/2606.28344), [official repository](https://github.com/StarTrail-org/PixelRAG), and [screenshot throughput measurements](https://github.com/StarTrail-org/PixelRAG/blob/main/docs/screenshot-throughput-optimization.md). These are **author-reported figures, not benchmarks rerun for this article**.

## Reading path

1. Return to the [Enterprise RAG guide](/en/blog/65-enterprise-rag-guide/) to place visual retrieval inside the wider retrieval, reranking, access-control, and evaluation pipeline.
2. Read [Open Knowledge Format](/en/blog/24-open-knowledge-format/) to compare preserving rendered pages with packaging knowledge into a portable representation.
3. Then use [GraphRAG](/en/blog/35-graph-rag-llm/) to compare pixel similarity with explicit relationship traversal.
