---
title: "Why can the amount be wrong when OCR reads every digit correctly?"
mobileLead: "Reading the digits is only half the job. The system also has to match each amount to its label. The receipt API identifies the layout and hospital, then applies format-specific rules to produce a common JSON structure."
description: "Two identical amounts can hide a field assignment error even when OCR reads both correctly. Follow the crop, recognized text and field assignment in a receipt API."
pubDate: 2026-12-12
updatedDate: 2026-12-12
revisionSummary: "Adds five runnable field tests, a reconciliation example and a debugging sequence from crop to JSON."
decisionNumber: 3
tldr:
  - "The same number can appear in a line item and in the amount received."
  - "Keep a common output format while allowing hospital-specific extraction rules."
audience:
  - "Engineers connecting image recognition to databases or APIs"
category: "AI Engineering"
tags: ["Multimodal","Data Engineering","Machine Learning"]
kind: "article"
showToc: true
image: "/projects/ocr-automation/title_image.webp"
imageAlt: "Receipt OCR project illustration"
---

## Two amounts of 500. Which one was paid?

Take a synthetic receipt with a single charge. The first row says “Exam fee 500.” Below the table is “Amount received 500.” A program that knows nothing about the words “amount received” can take the first number and pass this test.

Change the exam fee to 300 and add a materials charge of 200. The amount received stays at 500. The program returns 300. Swap the two charges and it returns 200. Optical character recognition (OCR) could have read every digit correctly throughout.

That is the problem I care about in the [receipt OCR API](/en/projects/ocr-automation/). A downstream system receiving `receivedAmount: 500` cannot tell which line supplied that number. If I could add just one test, I would hold the target value constant and change the neighboring amount most likely to be mistaken for it.

## Take the image out of the test first

Try splitting the charge on [slide 2](/en/slides/ocr/#2). Now imagine the recognized text as a list of label and value pairs. Assume that cropping, recognition, numeric conversion and pairing values with labels all worked. One question remains when the test fails. Which pair did the program select?

This teaching example runs in Python 3. The first function deliberately returns the first amount. The second requires exactly one row labeled "Amount received". The fixture uses English translations of the printed labels. Here `None` means the result needs review. The project uses hospital-specific extraction rules.

```python
def first_amount(rows):
    return rows[0][1]

def paid_amount(rows):
    matches = [value for label, value in rows if label == "Amount received"]
    return matches[0] if len(matches) == 1 else None

cases = [
    ([("Exam fee", 500), ("Amount received", 500)], 500),
    ([("Exam fee", 300), ("Materials", 200), ("Amount received", 500)], 500),
    ([("Amount received", 500)], 500),
    ([("Exam fee", 300), ("Materials", 200)], None),
    ([("Amount received", 500), ("Amount received", 400)], None),
]

for rows, expected in cases:
    print(first_amount(rows), paid_amount(rows), expected)
    assert paid_amount(rows) == expected
```

Each line prints the first amount, the value chosen by label and the expected value. The first case prints `500 500 500`. The second prints `300 500 500`. In the third case the table is gone and only the amount received remains. Both functions happen to pass again.

The last two cases force an API decision. In case four the charges add up to 500, but the receipt has no paid label. In case five two different amounts carry that label. Filling either gap with zero would erase the distinction between a confirmed zero payment and an unreadable field. I would leave the value missing and record whether there were no candidates or too many, so a reviewer knows where to look.

## Put the image back and find the first wrong result

The example skips a tricky step. We’ve already matched each label to its amount. In a photo, the label might sit at the left edge and the amount at the right with a wide gap between them. Flattening the page into a text stream can put a number from another column next to the label.

The [project walkthrough](/en/projects/ocr-automation/#case-explorer) starts with YOLOv7 region detection, image correction, full-text recognition with PaddleOCR and hospital identification by keywords. The amount received comes from a first-stage region. A second detection stage runs when a table is present to extract the line items. Each hospital’s `HospitalPipeline` maps the results into a common structure.

Suppose the API returns 300 and the paper says 500. I would look for the first intermediate result that already contains the error.

| Evidence | Suspect stage | Next check |
| --- | --- | --- |
| The crop contains 300 and cuts off the paid row | Localization | Overlay the box on the original and check coordinates after correction |
| The crop clearly shows 500 but the text reads 300 | Recognition | Replay the same crop and inspect the characters and image quality |
| Both 300 and 500 appear in the text but the label points to 300 | Label and value pairing | Compare row positions and column boundaries |
| Extraction found 500 but the API returned 300 | Output conversion | Compare values immediately before and after writing `receivedAmount` |

[PaddleOCR’s output documentation](https://www.paddleocr.ai/latest/en/version3.x/pipeline_usage/OCR.html) describes recognized text, scores and location information. A high recognition score for “300” tells us about the model’s confidence in those characters. To explain how they became the amount received, we also need the selected region and the rule that chose it.

> **Huahua's engineering note**
>
> Give each candidate amount an ID in the test fixture and assert the expected source alongside the value. Two boxes can both say 500 and still have different IDs.

## What can a balanced total actually prove?

The de-identified National Taiwan University Hospital example on the project page lists 251 for medication, 520 for treatment, 69,006 for materials, 150 for certificates and 14,400 for room charges. Together they total 84,327, matching `receivedAmount`.

Swap the medication and certificate amounts. The sum remains 84,327. The amount received is correct. Two fields are now wrong. A report would understate medication costs by 101 and overstate certificate fees by 101. The errors cancel out in the total.

I would keep two independent checks. Compare each fee label and amount first, then reconcile totals according to the layout’s rules. The second check applies only when those rows account for the entire payment. Missing rows or separately listed adjustments require a decision about what belongs in the sum.

## Keep an old receipt when adding a new layout

The project identifies hospitals through `hospital_key.txt` and maintains separate extraction rules. A hospital can redesign its receipt without changing its name. The system can select the right hospital and still look in the old location. A particularly valuable pair of fixtures has the same hospital name and different positions for the paid row.

With de-identified or synthetic samples, I would run the old layout first, the new one second and then examples from other hospitals with similar labels. Track correctness of the paid amount, accuracy of fee and value pairs, and the number of receipts sent for review separately. That last count reveals whether automation now covers fewer receipts.

If you have only one example, start with the [single-charge, split-charge and no-table cases](/en/slides/ocr/#4). Once changing the fees leaves the paid amount at 500, cover the paid row itself. This time I want the program to say it cannot find the amount.
