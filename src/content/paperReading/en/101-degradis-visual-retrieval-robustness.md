---
title: "Degradis: Measuring Visual Retrieval on Degraded Pages"
description: "Can a search engine still find the right number on a blurred annual report? Degradis compares image retrieval with text search after OCR."
pubDate: "2026-12-17"
updatedDate: "2026-12-17"
tldr:
  - "Each system searches the same pages under matching types and levels of damage."
  - "Blur dominates losses, especially on financial pages."
  - "OCR comparisons depend on the engine, while single-vector models struggle with value-only differences."
audience:
  - "Retrieval researchers"
  - "Document AI engineers"
tags:
  - "Paper Reading"
  - "Evaluation"
topics:
  - "retrieval-rag"
image: "/paperReading/101-degradis-visual-retrieval-robustness/title_image.webp"
field: "Information Retrieval"
difficulty: "advanced"
paperType: "empirical"
essence:
  - ["Problem", "How does scan damage change visual document rankings?"]
  - ["Method", "Apply corruptions to shared pages and calibrate severity with docTR transcript differences."]
  - ["Evidence", "Section 5 compares visual and OCR pipelines and analyzes answer locations and look-alike pages."]
  - ["Boundary", "Synthetic damage and Latin-script bias limit transfer to real Traditional Chinese documents."]
showToc: true
paper:
  title: "Degradis: A Severity-Controlled Corruption-Robustness Benchmark for Visual Document Retrieval"
  authors:
    - "Utkarsh Lal"
    - "Anusha Hegde"
    - "Arjun Vinayak Chikkankod"
  year: 2026
  venue: "arXiv:2612.20428 v1 (2026-12-13; preprint; peer-review status not established)"
  links:
    pdf: "https://arxiv.org/pdf/2612.20428v1"
    arxiv: "https://arxiv.org/abs/2612.20428v1"
    code: "https://github.com/utkarsh-lal/degradis"
    project: "https://huggingface.co/datasets/utkarsh-lal/degradis"
---

## Does a changed page mean worse retrieval?

Degradis applies blur, rotation, compression and other damage to the same pages, then searches them with the original text queries. The authors describe this benchmark in an arXiv v1 preprint. On the tested systems and datasets, retrieval loss generally tracks how another OCR engine reads the page more closely than how much the pixels change. Rotation is an important exception. The association does not establish that the model internally performs OCR.

## Make damage comparable

A visual retriever encodes page images into vectors and ranks them against a text query. An OCR pipeline transcribes pages before ranking them with BM25 or a dense retriever. Degradis corrupts indexed pages while keeping queries clean. Real scans can combine several types of damage, so this design helps isolate individual effects.

[Section 3](https://arxiv.org/html/2612.20428v1) defines 12 core corruption types in five families: photometric, geometric, compression, blur and physical. Four levels plus the clean baseline yield 49 conditions. ViDoRe V1 contains 6,729 unique pages and 3,943 queries. The financial split adds 2,942 annual-report pages and 2,280 earnings slides. The authors also generate 200 families of eight pages differing only in printed values.

![One page across corruption types and levels](/paperReading/101-degradis-visual-retrieval-robustness/figure-1.webp)
*Figure 1, Section 3. Compare the same region across damage types and notice how legibility differs at the same level. [Original](https://arxiv.org/html/2612.20428v1), CC BY 4.0, Lal et al.*

Levels one to four order damage within a type. The authors calibrate with docTR, an engine absent from the evaluated systems. They compare its clean and corrupted transcripts using character error rate, denoted $\Delta CER$. This measures changes in docTR’s reading, with its clean transcript as reference rather than human ground truth. A 175-page panel covers seven subsets and 13 types including one additional compound type. For all 13 types, the mean error rate either rises or stays the same as severity increases (Figure 3). Individual pages and other engines need not follow the same order.

## From ranking to retained quality

Section 4 uses nDCG@5 to measure the ranking of relevant pages in the top five. Higher is better. Define $R=m_{corr}/m_{clean}$, where $m$ is nDCG@5. In a Bloss0m example, a score falling from 0.8 to 0.6 gives $R=0.75$. Two systems with the same ratio can still have different absolute quality.

The authors weight ViDoRe V1 subsets equally so that subsets with more queries do not dominate. Corrupted images use JPEG. The main V1 baseline uses lossless clean pages, while financial and look-alike pages use JPEG clean baselines. Appendix B checks the lossless alternative. Storage alone changes scores for some models.

## Walk through a look-alike query

![Two look-alike bank statements](/paperReading/101-degradis-visual-retrieval-robustness/figure-2.webp)
*Figure 2, Section 3. The template is shared while printed values differ. [Original](https://arxiv.org/html/2612.20428v1), CC BY 4.0, Lal et al.*

Figure 2 shows fictitious bank statements that share their layout, company and month, but amounts, balances and chart values differ. A query names an interest amount, such as 557.50. The retriever must rank the right page first among eight near-identical pages. Recognizing the bank and layout alone leaves all eight candidates tied, with credit divided among tied pages.

When the value remains clear, BM25 can distinguish pages using the transcribed number. If blur causes an OCR transcription error, that route can fail too. Multi-vector matching has more opportunity to retain local information, although performance depends on training and resolution. Real slides often provide other clues, such as the year or company.

## Blur dominates, especially on financial pages

[Figure 4 and Table 4](https://arxiv.org/html/2612.20428v1) cover ten visual systems on the full grid. Across 4,800 system–subset–condition cells, the correlation between $R$ and $\Delta CER$ is −0.574. After controlling for character error, pages with more similar pixel patterns do not consistently retain more of their retrieval score. Cells share calibration values, so they are not independent measurements. Averaging over the 48 conditions gives a correlation of −0.701. Rotation confuses docTR yet costs only 3.1% of mean relative V1 quality at maximum severity.


Table 5 and Figure 6 show that strongest defocus blur reduces mean nDCG@5 by 44.6% on V1 (95% CI 43.1–46.1%) and 90.3% on the equally weighted financial subsets (88.5–92.0%). Smaller financial slides may be more sensitive to kernels specified in pixels. Synthetic damage does not directly estimate failure rates for phone photographs.

## Where does the damage land?

The authors recombine stored query–page scores to corrupt only the answer page, only distractors, or all pages. In Table 3, H3 finds that targeting the answer page costs 2.569 more nDCG points on average than damaging distractors alone. All ten visual systems agree in direction. Recombination is exact for visual scores; BM25 corpus statistics change with the corpus, making its recombined results descriptive.

Figure 7 and H5 compare table-answered and text-answered annual-report queries. At defocus level three, retention is 0.704 versus 0.866; at motion blur level four it is 0.437 versus 0.577. These groups differ in answer location, so the comparison cannot isolate layout as a cause. Slide answer-location labels failed agreement checks and are indicative only.


## OCR engines and representation granularity

![Retrieval robustness heatmap](/paperReading/101-degradis-visual-retrieval-robustness/figure-11.webp)
*Figure 11, appendix. Darker cells indicate lower retention at maximum corruption severity. [Original](https://arxiv.org/html/2612.20428v1), CC BY 4.0, Lal et al.*

Section 5.4 holds BM25 fixed while swapping Tesseract for Surya. On 49 shared corrupted combinations, mean $R$ rises from 0.772 to 0.944, with Surya ahead on 45. In Figure 8, Surya with BM25 ties or beats visual retention on 10 of 12 types, versus zero for Tesseract. Removing arxivqa reduces the former count to seven. Both Surya pipelines still trail under strong blur. Low clean baselines can magnify ratio fluctuations, making absolute scores important for deployment.

The look-alike test asks for a printed value among eight pages with the same layout, with chance accuracy 0.125. In Section 5.6, clean-page accuracy is 0.125 for DSE, 0.131 for jina single-vector, 0.591 for jina multi-vector and 0.942 for Surya with BM25. One vector summarizes a page, whereas multiple vectors retain patch representations. Exact term matching can match a transcribed value directly. The results support differences in fine-detail discrimination among tested systems.

## Engineering use and limits

H1 did not establish that multi-vector models sharing a backbone are generally more robust. Jina’s two readouts come from one checkpoint and differ in absolute quality, yet their mean retention differs little. H7 predicted a larger mild-blur penalty for look-alike search and was also unsupported. Clean discrimination alone does not establish blur robustness.

Bloss0m recommends sampling real documents, fixing queries and relevance labels, and comparing results by corruption, answer location and text size. If the task retrieves documents, evaluate document-level ranking using the best page score. If citations require the answering page, inspect page-level ranking too. On synthetic documents in Section 5.3, defocus level four gives page retention 0.687 and document retention 0.847 because other pages can compensate.

## Reading the statistics and counterexamples

The authors use paired query bootstrap intervals and Holm correction for families of confirmatory tests. Section 5.1 also clusters uncertainty by corruption condition to account for shared calibration values. Removing the blur family leaves a negative but weaker correlation of −0.423. The trend therefore extends beyond blur, although it cannot predict the exact loss for each corruption.

Table 3 compares the two harder financial subsets (D1 and D2) with the ten ViDoRe V1 subsets. At defocus level four, all ten systems retained less retrieval quality on the harder pages, a mean difference of 0.457 (H4). H5 looks only at the D1 annual reports. The original labels locate 157 answers in tables, 132 in text and just 20 in charts. At defocus level three, retention was 0.704 for table questions and 0.866 for text questions (Figure 7c). The chart sample is too small for an equally strong conclusion. Section 6 notes that calibration primarily covers Latin scripts, so Chinese documents warrant fresh checks of calibration and text-size effects.

## Resources and reproduction

The [repository](https://github.com/utkarsh-lal/degradis) and [dataset](https://huggingface.co/datasets/utkarsh-lal/degradis) were accessible on December 17, 2026, and provide loaders, calibration data and images whose licenses permit redistribution. Appendix D describes source pages that must be acquired separately before regeneration. The [archival DOI](https://doi.org/10.5281/zenodo.24406003) may have access restrictions. Stored fp16 score matrices allow metric recomputation; re-encoding requires models, compute and appropriate licenses. OpenCV and NumPy platform paths can change pixels, so check manifests. The models have not been independently rerun for this reading.

## Finding interest income in an annual report

Suppose a reader wants the interest income of a company in a particular year. Two annual-report pages may share a table layout while differing in year and amount. A visual retriever maps the query and page into comparable representations and ranks them by similarity. An OCR pipeline first transcribes the image, then ranks text. Both paths can rank the wrong page if the distinguishing number becomes hard to read.

Degradis applies different corruption types and levels to the same pages, retaining common queries and relevance labels. Comparing corrupted scores alone can favor a model with a higher starting point. The authors also divide corrupted quality by clean quality to describe how much is retained. Read this ratio alongside the absolute score, especially when the clean baseline is low.

## What calibration measures

Defocus and rotation at level three need not remove the same amount of information for humans or models. The authors use differences between docTR's clean and corrupted transcripts to establish a comparison scale. This provides a basis for comparing damage types while remaining dependent on how that engine reads. Rotation can confuse the engine even when a human can still read the page.

The correlation supports an association between legibility and retrieval loss. It cannot establish that every visual model uses the same internal text recognition mechanism. For Traditional Chinese documents, an additional sample with human ground truth could test characters, vertical text, and tables under different scanning conditions. This is a Bloss0m extension, and the study does not validate those settings.


## Primary source

- [Degradis arXiv v1 full text](https://arxiv.org/html/2612.20428v1), December 13, 2026, preprint. Sections 3–4 describe methods, Section 5 reports results, and Section 6 and Appendix D cover limitations and licensing.
