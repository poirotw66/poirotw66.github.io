---
title: "PDF to Markdown Converter"
description: "Converts PDF into structured Markdown. Features a frontend interface and a FastAPI backend. Employs a hybrid parsing strategy (PyMuPDF + Gemini Vision) and supports RAG and AI parsing preprocessing."
pubDate: 2025-02-01
updatedDate: 2026-10-23
tldr:
  - "Converts PDF into structured Markdown"
  - "Features a frontend interface and a FastAPI backend"
  - "Each page goes through PyMuPDF or Gemini Vision before indexing for retrieval."
  - "FastAPI · PyMuPDF · Gemini Vision · Hybrid Parsing · Document Structuring"
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: main
subtitle: "FastAPI · PyMuPDF · Gemini Vision · Hybrid Parsing · Document Structuring"
repoUrl: "https://github.com/poirotw66/pdf-to-markdown-converter"
metrics:
  - "PyMuPDF + Gemini Vision"
  - "FastAPI · Frontend UI"
  - "Customizable Prompt Templates"
impact: "PDF → structured Markdown for RAG and AI preprocessing"
image: "/projects/pdf-to-markdown/title_image.webp"
---

## Overview

Upload a PDF and compare each original page with the Markdown preview before downloading the file. The FastAPI backend uses the text density of each page to choose between PyMuPDF and Gemini Vision.

## Why Markdown? The Role of Document Structuring

Imagine a PDF page with two tables and a heading between them. If you extract all the text as one long string, it’s hard to tell which table the heading belongs to. I want the conversion to preserve that relationship.

- **Markdown Preserves Structure** — Lightweight representations such as headings, paragraphs, lists, tables, and links strike a balance between token costs and parsing convenience.
- **Context for the model** — Passing a heading and its table together gives GPT or Gemini context for the numbers.
- **High Token Efficiency** — It has fewer tags compared to PDF/XML/HTML, which is beneficial for RAG, summarization, and QA.
- **Structured but Not Complex** — Heading levels, tables, and paragraph semantics are clear, facilitating RAG pipelines, embeddings, and index creation.

After conversion, check that each heading still belongs to the right table before splitting the text into passages for indexing.

## Key Features

- **PDF Upload and Conversion** — Supports multiple prompt templates (slide / table / OCR / custom) for one-click conversion.
- **Real-time Preview** — PDF preview, Markdown rendering (e.g., Marked.js), and side-by-side comparison.
- **One-click Download** — Download the conversion results as a Markdown file.
- **Customizable Prompt Templates** — Built-in `slide`, `table`, `ocr`, or you can directly input a custom prompt.
- **Hybrid Parsing Strategy** — Uses **PyMuPDF** for rapid extraction on pages with high text density; uses **Gemini Vision** for structured extraction on pages with low text density or charts. The system automatically selects the method for each page.

## Project Structure

```
pdf-to-markdown-converter/
├── app/
│   ├── main.py              # FastAPI main program
│   ├── config.py            # Configuration (.env)
│   └── api/
│       └── pdf_convert.py   # PDF conversion API
├── src/utils/
│   ├── pdf_parser.py        # PDF parser (hybrid strategy)
│   ├── pdf_cache.py         # PDF caching mechanism
│   ├── md_exporter.py       # Markdown exporter
│   ├── prompts.py           # Prompt template management
│   ├── logging_config.py    # Logging configuration
│   └── retry.py             # Retry mechanism
├── static/                  # Frontend interface
│   ├── converter.html       # Main page
│   ├── css/style.css
│   └── js/main.js           # Frontend logic
├── requirements.txt
├── ENV_EXAMPLE.md           # Environment variable examples
└── README.md
```

## Technical Architecture

### Parsing Strategy

- **PyMuPDF Fast Path** — Directly extracts text from pages with high text density, offering high speed and low cost.
- **Gemini Vision** — Performs structured extraction via the AI vision model for pages with low text density or containing charts/layouts.
- The system automatically selects the path for each page based on a **text density threshold** (configurable via `PDF_TEXT_DENSITY_THRESHOLD`).

### Main Dependencies

- **Web** — FastAPI, Uvicorn  
- **PDF** — PyMuPDF (fitz), pdf2image, Pillow (requires poppler installed on the system)  
- **AI** — google-generativeai (Gemini Vision)  
- **Configuration** — pydantic-settings, python-dotenv  
- **Logging** — loguru  
- **Frontend** — Native HTML/CSS/JavaScript, Marked.js for rendering Markdown  

### Core Features and Mechanisms

- Intelligent text density detection, automatic caching (optional, supports resuming from breakpoints)
- Retry mechanism and circuit breaker, multi-process image conversion + multi-threading API calls
- Rate limit protection, structured logging

### Environment Variables and Startup

At a minimum, you must configure `GOOGLE_API_KEY` and `GEMINI_MODEL` (e.g., `gemini-2.5-pro`); optionally, you can include the PDF threshold, cache directory, log level, API port, etc. See `ENV_EXAMPLE.md` in the repo for details.

Startup command: `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`. Frontend interface: `http://localhost:8000/`; Conversion API: `POST /api/v1/convert-pdf` (can pass `file` and `prompt_template`).

## Conversion Example

Below is an example of a converted presentation PDF: a screenshot of the original page and the corresponding Markdown output (preserving page numbers, headings, lists, and architectural descriptions).

**Conversion Result Preview**

![PDF to Markdown Example](/projects/pdf-to-markdown/example.webp)

**Output Markdown Snippet** (preserves heading hierarchy, lists, and links)

```markdown
## Page 1

**Method:** gemini_vision

# Step 2 - Spring Modulith Hazelcast Integration

https://github.com/philipz/spring-modular-monolith

1.  **Provide Implementation Reference**
    - Provide the complete implementation guide markdown document for Spring Modulith with Hazelcast generated by Claude/ChatGPT.

2.  **Generate Spec with Spec-workflow**
    - `/spec-streering-setup` generates project `product.md`/`tech.md`/`structure.md`, then analyzes the current Spring Modulith structure.
    - `/spec-create` creates `requirement.md` referring to the implementation document.

## Architecture Diagram Analysis

### BookStore Modulith Internal Structure

This architecture diagram illustrates the internal modules of the BookStore Modulith and their interaction relationships.
- **Main Modules**: Catalog, Orders, Notifications, Inventory
- **Data and Events**: Each module interacts with the central database and event queue.
- **External Integration**: The BookStore Modulith communicates with external "Other Apps" through middleware.
```

## Use Cases

- **RAG Systems** — Convert PDFs to Markdown for embedding and retrieval.
- **AI Analysis** — Provide structured document content for LLMs.
- **Document Processing** — Batch convert PDFs to produce structured content.
- **Knowledge Base Construction** — Convert unstructured documents into indexable Markdown format.

## Deployment

The project can be deployed to [Render](https://render.com) (providing Dockerfile and render.yaml). The free tier has a 15-minute inactivity sleep and a 750-hour monthly limit; you can opt for paid plans to get no-sleep and more resources. Users can input their own Gemini API key on the frontend, or set a fallback key in the Render environment variables. See the deployment instructions in the repo for details.

## Related reading

- [Receipt OCR API](/en/projects/ocr-automation/): Compare receipt normalization when the output needs fixed fields and human-review boundaries.
- [Agentic RAG System](/en/projects/agentic-rag/): Continue with ingestion, retrieval, and answer validation when turning parsed documents into knowledge Q&A.
