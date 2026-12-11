---
title: "Why can the amount be wrong when OCR reads every digit correctly?"
mobileLead: "Digits need a field assignment. The receipt API identifies the layout and hospital, then applies format-specific rules to produce a common JSON structure."
description: "Two identical amounts can hide an OCR error. Follow the crop, recognized text and field assignment in a receipt API."
pubDate: 2026-12-12
decisionNumber: 3
tldr:
  - "The same number can appear in a line item and in the amount received."
  - "Keep a common output format while allowing hospital-specific extraction rules."
audience:
  - "Engineers reviewing implementation trade-offs"
category: "AI Engineering"
tags: ["Multimodal","Data Engineering","Machine Learning"]
kind: "article"
showToc: true
image: "/projects/ocr-automation/title_image.webp"
imageAlt: "Receipt OCR project illustration"
---

## Two amounts of 500. Which one was paid?

Imagine a synthetic receipt with one charge. “Exam fee 500” appears in a row and “Amount received 500” sits below the table. A test that checks only the final amount passes even if the program picked the wrong region. Change the first number to 300 and add a second row for 200. The hidden error becomes visible.

That distinction matters in my [receipt OCR API](/en/projects/ocr-automation/). Recognition tells us what appears on the page. The API also needs to say which field each number belongs to.

## What should the formats share?

One set of rules over full-page text struggles when similar labels occupy different positions. A complete pipeline per hospital would duplicate even image processing.

This project shares image processing and recognition. It detects receipt regions first and invokes a second stage when a table is present. Hospital keywords select extraction rules. The amount received comes from a first-stage crop while table items use the second stage. They map to `receivedAmount` and `items` respectively. The [illustrated receipt walkthrough](/en/projects/ocr-automation/#case-explorer) follows those steps.

## Keep examples that can expose a mistake

For a new layout I would test a receipt with a table, one without a table and one whose row amounts differ from the total. Inspect the crop, recognized text and field mapping in that order. If the crop already lost the label, changing a regular expression makes the next receipt harder to diagnose.

Hospital-specific rules require maintenance when layouts change. The number of hospitals describes coverage. Accuracy would require labeled examples per layout and field-level measurements.
