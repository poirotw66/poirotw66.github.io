---
title: "YOLO: Real-Time Object Detection in One Pass"
description: "How did the original YOLO detect objects in a single pass? The 2016 paper reports 63.4% mAP at 45 FPS on VOC 2007. Its error analysis shows where that speed came at a cost."
pubDate: 2026-08-28
updatedDate: 2026-10-30
tldr:
  - "YOLO predicts bounding boxes and class probabilities in one pass over the image, skipping the separate region proposal stage in R-CNN."
  - "On PASCAL VOC with S=7, B=2, C=20, the output is a 7×7×30 tensor at 448×448 input. VOC 2007 (Table 1): YOLO 63.4% mAP at 45 FPS; Fast YOLO 52.7% mAP at 155 FPS. Compare Fast R-CNN 70.0% mAP at 0.5 FPS and Faster R-CNN VGG-16 73.2% mAP at 7 FPS."
  - "Failure modes (Figure 4): YOLO is dominated by localization errors (19.0%) and makes fewer background false positives than Fast R-CNN (4.75% vs 13.6%). VOC 2012 test YOLO is 57.9% mAP; later YOLOv2/v3/v8 and COCO 2017 leaderboards are outside this PDF."
audience:
  - "CV practitioners who finished AlexNet and ResNet and need to separate classification backbones from unified detection."
  - "Technical leads deciding whether VOC-era mAP/FPS transfers to modern one-stage products or video streaming."
tags: ["Paper Reading", "Computer Vision", "Object Detection", "YOLO", "Deep Learning"]
image: "/paperReading/38-yolo-you-only-look-once/title_image.webp"
field: "CV"
difficulty: "intermediate"
showToc: true
topics:
  - computer-vision-foundations
paper:
  title: "You Only Look Once: Unified, Real-Time Object Detection"
  authors:
    - "Joseph Redmon"
    - "Santosh Divvala"
    - "Ross Girshick"
    - "Ali Farhadi"
  year: 2016
  venue: "CVPR 2016 (arXiv 1506.02640 v5)"
  links:
    pdf: "https://arxiv.org/pdf/1506.02640v5"
    arxiv: "https://arxiv.org/abs/1506.02640"
    doi: "https://doi.org/10.1109/CVPR.2016.91"
    project: "https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html"
series:
  id: "yolo-you-only-look-once"
  title: "Original YOLO deep reading"
  part: 1
  totalParts: 1
---

Pair this with the [three-pass approach](/en/blog/08-efficient-paper-reading-three-pass/). In this site's CV foundations sequence, YOLO follows [AlexNet part 1](/en/paper-reading/01-alexnet-paper-reading-part-1/), [part 2](/en/paper-reading/02-alexnet-paper-reading-part-2/), and [ResNet](/en/paper-reading/37-resnet-deep-residual-learning/). AlexNet shows that large CNNs can train; ResNet makes deeper classification backbones optimizable; YOLO performs object detection in one full-image pass, regressing boxes and classes together while treating throughput (FPS) as primary evidence.

## The paper in 90 seconds

- **Problem:** Early detectors such as R-CNN handled region proposals and classification separately, making it difficult to optimize both stages together. Section 3 reports that R-CNN took over 40 seconds per image. Even Fast R-CNN processed only 0.5 frames per second in Table 1.
- **Core insight:** Recast detection as **single regression**: one CNN maps the full image directly to spatially separated bounding boxes and class probabilities. The same detection loss trains the whole network end to end (Sections 1–2, Figures 1–2).
- **Key evidence:** Four models in Table 1 trained on VOC 2007 and 2012 and ran on the VOC 2007 test set. YOLO reached **63.4% mAP at 45 FPS** on a Titan X without batching. Fast YOLO reached **52.7% mAP at 155 FPS**, Fast R-CNN **70.0% mAP at 0.5 FPS**, and Faster R-CNN with VGG-16 **73.2% mAP at 7 FPS**. Figure 4 examines the top N detections per class, where N is the number of actual objects in that class. Localization errors accounted for **19.0%** of YOLO’s detections in this sample. Background false positives accounted for **4.75%**, compared with **13.6%** for Fast R-CNN.
- **Main limitation:** Each grid cell predicts two boxes with one shared set of class probabilities. This makes crowded scenes difficult. The model detects 20 VOC classes, cannot segment individual objects, and achieved **57.9% mAP** on the VOC 2012 test set.

**Before deploying a detector, test accuracy and speed together on your own video and hardware.** The 63.4% mAP and 45 FPS figures describe the original YOLO under the conditions above.

> **Huahua in one sentence**
>
> ResNet teaches how to make classification backbones trainable; YOLO asks whether you can drop region proposals entirely and regress boxes from one full-image pass—but the VOC table is historical evidence, not a spec sheet for the later YOLO family.

## Version and reading scope

This note reads [Redmon et al., CVPR 2016](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html) against [arXiv:1506.02640 v5](https://arxiv.org/abs/1506.02640) (revised 2016-05-09). The PDF is marked with the [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/); the CVPR camera-ready is additionally under IEEE terms. Author order follows the PDF: **Joseph Redmon, Santosh Divvala, Ross Girshick, and Ali Farhadi** (University of Washington, Allen Institute for AI, Facebook AI Research).

The reading focuses on Section 2 unified detection and network design, Sections 2.2-2.4 training/inference/limits, Section 3 comparisons to two-stage detectors, and Section 4.1-4.4 experiments (Tables 1-3, Figures 4-5), plus the original Darknet implementation boundaries. Later YOLO versions, COCO 2017 results, and ResNet classification results fall outside this comparison.

## The central question

Does a detector need to propose regions before it can identify the objects in a scene? Redmon and colleagues tried predicting boxes and class probabilities in a single pass over the image. They reported accuracy (mAP) and speed (FPS) side by side to show the tradeoff.

**What happens to throughput and localization errors when the detector skips region proposals?**

## Evidence map

| Layer | How this article uses it |
| --- | --- |
| **Paper directly supports** | Figures 1-3 define the single-pass pipeline, S×S grid, and 24 conv + 2 fc stack; Equations (1)(3) with S=7, B=2, C=20 to 7×7×30; Table 1 VOC 2007 mAP/FPS; Figure 4 error breakdown; Table 2 Fast R-CNN+YOLO 75.0% mAP; Table 3 VOC 2012 YOLO 57.9% mAP. |
| **Author claims** | Unified architecture is extremely fast; full-image context reduces background mistakes; representations generalize to artwork (Figure 5); YOLO can rescore Fast R-CNN to complement errors. |
| **Not established** | Beating every contemporary mAP leader; small or densely grouped objects; a real-time SLA on arbitrary data; later YOLO family or COCO numbers. |
| **Bloss0m engineering judgment** | Measure speed and localization error on your own images, especially scenes with many small objects. |

## Why the previous approach is insufficient

Sections 1, 3, and 4 compare earlier detectors. DPM uses sliding windows and separates feature extraction from classification. R-CNN uses Selective Search to propose about 2,000 boxes, extracts CNN features, classifies them with an SVM, refines the boxes, and applies NMS. The stages train separately, and inference takes over 40 seconds per image. Fast R-CNN speeds up classification, but Selective Search still takes about 2 seconds per image, limiting throughput to 0.5 FPS. Faster R-CNN uses a neural network for proposals. Its VGG-16 version reaches 7 FPS and 73.2% mAP on VOC 2007 (Table 1).

[ResNet](/en/paper-reading/37-resnet-deep-residual-learning/) fixes **ImageNet classification** depth; its COCO table is a Faster R-CNN **backbone swap**, not one-stage regression. The AlexNet pair teaches a **large CNN classification system**; it does not address multi-box detection with latency as a first-class metric.

> **Huahua's engineering note**
>
> YOLO ran faster, while Fast R-CNN located objects more accurately. On the VOC 2012 test set, YOLO achieved 57.9% mAP and Fast R-CNN achieved 68.4%. Combining their predictions raised mAP to **70.7%** (Table 3).

## Core intuition

Ignore the 24-layer laundry list for a moment. A street scene with people, dogs, and cars: **two-stage methods** ask "where might objects be?" then classify patches; **YOLO** resizes to **448×448**, runs one CNN, and outputs a **7×7 grid** where each cell owns objects whose **center** falls inside it, predicting **two boxes** (coordinates and confidence) plus **20 conditional class probabilities**, packed as **7×7×30** (Figure 2, Section 2).

At inference, each cell predicts two boxes, giving **98 candidates** (7×7×2) across the image. YOLO multiplies each class probability by the box confidence, filters out low scores, and uses non-maximum suppression (NMS) to remove duplicates. Section 2.3 reports that NMS improved mAP by **2–3%**.

Both models below trained on VOC 2007 and 2012. Table 1 compares their speed and accuracy on the VOC 2007 test set.

- **Faster R-CNN** proposes regions with an RPN and then classifies them. The VGG-16 version reaches 73.2% mAP at 7 FPS.
- **The original YOLO** predicts locations and classes in a single network. It reaches 63.4% mAP at 45 FPS.
- **Later YOLO product lines:** anchors, FPN, COCO training, and more—**numbers outside the 2016 PDF**.

## A worked example

Figure 1 shows how YOLO locates a person, a dog, and a horse in one image.

1. **Input:** RGB image resized to **448×448×3** (Figure 1 step 1).
2. **Network output.** In the PASCAL VOC setup, after 24 convolutional layers and two fully connected layers, the network produces a **7×7×30** tensor. Each cell holds two sets of $(x,y,w,h,\text{conf})$ and one shared set of 20 class probabilities $\Pr(\text{class}\mid\text{object})$ (Section 2, Figures 2 and 3).
3. **Model or system decision:** compute Equation (1) class scores $\Pr(\text{class}_i)\times \text{IOU}$ per box; threshold low scores; run NMS (Section 2.3).
4. **Output:** a handful of boxes and labels on the image (Figure 1 step 3, with Person, Dog, and Horse labels in the illustration; these are example predictions, not test-set accuracy).
5. **Likely failure point:** objects straddling cell boundaries or **small/dense groups**—only two boxes and one class vector per cell (Section 2.4); localization hurts IOU on small boxes, so Figure 4 shows **localization at 19.0%** as YOLO's dominant error.

## Technical mechanism

### Grid, boxes, and classes (Section 2)

- Split the image into an **S×S** grid; the cell containing an object's **center** is responsible for detecting it.
- Each cell predicts **B** boxes with $(x,y,w,h,\text{confidence})$; confidence $=\Pr(\text{Object})\times \text{IOU}_{\text{pred}}^{\text{truth}}$.
- Each cell has **C** conditional class probabilities. On VOC: **S=7, B=2, C=20** to **7×7×30**.

### Loss and training (Equation 3, Section 2.2)

Multi-part sum-squared error: coordinates ($\lambda_{\text{coord}}=5$), object confidence, no-object confidence ($\lambda_{\text{noobj}}=0.5$), and classes. Training assigns each object to the box predictor with **highest IOU**. Train on VOC 2007+2012 for about **135 epochs**; batch 64, momentum 0.9, weight decay 0.0005; learning rate $10^{-3}\to10^{-2}$ for 75 epochs then decay. Pretrain the first 20 conv layers on ImageNet at 224 input, then raise to 448 for detection.

### Architecture (Figure 3, Section 2.1)

**24 conv + 2 fc** (GoogLeNet-inspired, using 1×1 reduction plus 3×3 conv instead of inception modules). **Fast YOLO** uses **9 conv** layers with the same training/testing recipe.

![YOLO paper Figure 1: resize, single CNN forward pass, then thresholding and NMS.](/paperReading/38-yolo-you-only-look-once/paper/figure-1-detection-pipeline.webp)

*Figure 1, Section 1: unified detection pipeline. See [arXiv PDF Figure 1](https://arxiv.org/pdf/1506.02640v5#page=1). Cropped from the CVPR 2016 camera-ready PDF; copyright remains with the authors/IEEE. This note preserves attribution for scholarly commentary and cites [arXiv reuse terms](https://info.arxiv.org/help/license/index.html).*

![YOLO paper Figure 2: each grid cell predicts B boxes and C classes, encoded as an S×S×(B·5+C) tensor.](/paperReading/38-yolo-you-only-look-once/paper/figure-2-grid-model.webp)

*Figure 2, Section 2: detection as regression. See [arXiv PDF Figure 2](https://arxiv.org/pdf/1506.02640v5#page=2). Crop and license note match Figure 1.*

![YOLO paper Figure 3: 24 convolutional layers plus 2 fully connected layers output 7×7×30.](/paperReading/38-yolo-you-only-look-once/paper/figure-3-architecture.webp)

*Figure 3, Section 2.1: detection network at 448 input. See [arXiv PDF Figure 3](https://arxiv.org/pdf/1506.02640v5#page=3). Crop and license note match Figure 1; the tall architecture strip is cramped in narrow layouts—use the PDF for layer-by-layer detail.*

## How to read the evidence

### Table 1: mAP and FPS together (Section 4.1)

The authors trained YOLO and Fast YOLO on VOC 2007 and 2012 and evaluated them on the test split of the VOC 2007 dataset. Fast YOLO reached **52.7% mAP at 155 FPS**, and YOLO reached **63.4% mAP at 45 FPS**. Both exceeded 30 FPS. The authors report that Fast YOLO roughly doubled the mAP of earlier real-time detectors. Faster R-CNN with VGG-16 scored 73.2% mAP, 9.8 percentage points higher than YOLO, at just 7 FPS. Fast R-CNN reached 70.0% mAP at 0.5 FPS.

### Figure 4: complementary error profiles (Section 4.2)

**Question:** Why can YOLO boost Fast R-CNN despite lower standalone mAP? **Method:** Hoiem et al. error taxonomy (correct/localization/background, and others). Take the top N predictions per class, where N is its ground-truth object count, then average over 20 classes. The percentages below use those top-N predictions as the denominator, not all errors. **Observation:** YOLO **localization 19.0%** versus Fast R-CNN **8.6%**; YOLO **background 4.75%** versus Fast R-CNN **13.6%** (about 3×). **Boundary:** explains Table 2's **+3.2 mAP** rescoring, not unconditional single-model dominance.

![YOLO paper Figure 4 with Tables 1-2 (same-page crop): VOC 2007 mAP/FPS comparison and Fast R-CNN vs YOLO error pies.](/paperReading/38-yolo-you-only-look-once/paper/figure-4-error-analysis.webp)

*Figure 4 with Tables 1-2, Sections 4.1-4.3. See [arXiv PDF page 6](https://arxiv.org/pdf/1506.02640v5#page=6). This crop bundles tables and pie charts; numbers follow the PDF. Crop and license note match Figure 1.*

### Tables 2-3: ensembles and VOC 2012 (Sections 4.3-4.4)

**Table 2:** best Fast R-CNN **71.8%**; add YOLO rescoring to **75.0% (+3.2)**; ensembling Fast R-CNN variants alone adds only **+0.3 to +0.6**. **Table 3:** on VOC **2012 test** public leaderboard YOLO is **57.9% mAP** (only real-time row); **Fast R-CNN+YOLO is 70.7%**. The authors summarize roughly **8–10 percentage-point** gaps to R-CNN or Feature Edit for bottle, sheep, and tv (Section 4.4); the actual gap depends on the class and comparison row. YOLO does better on categories such as cat and train—**per-class slices** resist a single win/loss sentence.

## Design choices and diagnostics

- **Grid size.** The original YOLO divides an image into 49 cells (S=7). Both boxes in a cell share one set of class probabilities, so the detector struggles to distinguish small objects whose centers fall in the same cell (Section 2.4).
- **Loss weights.** YOLO gives greater weight to coordinate errors and less to confidence errors for boxes without objects, so background boxes do not dominate training (Section 2.2).
- **Box dimensions.** YOLO takes the square root of width and height before computing the loss. The same error in pixels therefore costs more for a small box than for a large one (Section 2.2).
- **Non-maximum suppression (NMS).** The authors report that removing duplicate boxes improves the original YOLO’s mAP by 2–3% (Section 2.3).
- **YOLO VGG-16** (Table 1): **66.4% mAP at 21 FPS**—more accurate but the paper focuses on faster models afterward.

## Limitations and threats to validity

1. **Two boxes and one class vector per cell:** struggles with bird flocks and dense small objects (Section 2.4).
2. **Localization dominates errors:** Figure 4; do not blame VOC mAP gaps on classification alone.
3. **Data and classes:** VOC's 20 natural-image classes are not open-vocabulary or COCO-80.
4. **Hardware era:** 45 FPS on Titan X; remeasure on your device and resolution.
5. **Do not mix in later results:** YOLOv2 anchors, YOLOv3 COCO, YOLOv8, RT-DETR, and others are later methods.
6. **Keep ResNet separate:** ResNet teaches classification residuals; this paper teaches the detection pipeline—COCO +6 mAP transfer tables do not reverse into YOLO single-pass evidence.

## Bloss0m’s engineering assessment: when does this approach fit?

**When to borrow this paper:** your product puts **end-to-end latency** and **detection quality** on the same decision table and can accept single-pass full-image decoding. Measure **one forward pass plus NMS** before debating mAP.

**When not to copy it wholesale:**

- If accuracy matters more than speed, Table 1 shows that Faster R-CNN with VGG-16 outperformed the original YOLO on VOC 2007 mAP.
- For small or crowded objects, check the limitations in Section 2.4 and the results for individual VOC 2012 classes in Table 3.
- The **63.4% mAP** result applies to the original YOLO on VOC 2007. Measure again if you switch to COCO or YOLOv8.
- You confuse the **Ultralytics repo** with the **2016 paper**—the latter is the historical starting point, not a deployment contract.

> **Huahua's judgment**
>
> How many frames per second can the detector handle on your camera and GPU? Count missed objects while you measure speed.

## Artifacts and reproducibility

As of 2026-10-30, the paper and Darknet source code were publicly available. I could not confirm access to the original pretrained weights.

- **Paper:** [arXiv abs](https://arxiv.org/abs/1506.02640) and [PDF](https://arxiv.org/pdf/1506.02640v5) are readable; [CVF open-access HTML](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html) opens.
- **Code/models:** the paper uses Darknet (Section 2.2), and [pjreddie/darknet](https://github.com/pjreddie/darknet) remains publicly readable. The historical `pjreddie.com/yolo/` URL currently displays the author homepage, so it does not establish access to original pretrained weights. Reproduction still requires the original configuration, weights, and VOC split; modern PyTorch implementations are downstream ports, not original training logs.
- **Data:** PASCAL VOC 2007/2012 are obtainable; ImageNet pretraining uses a different split.

For a quick check, run inference on a subset of VOC images. Decode the **7×7×30** output and measure frame rate, localization errors, and background false positives. Testing a subset cannot reproduce the full VOC 2007 result of 63.4% mAP.

## Three things to remember

1. **Technical idea:** YOLO predicts boxes and classes across an S×S grid in one CNN pass, skipping the separate proposal stage.
2. **Evidence:** VOC 2007 Table 1—YOLO **63.4% mAP at 45 FPS**; Fast YOLO **52.7% at 155 FPS**; Figure 4 shows more localization errors and fewer background errors; Fast R-CNN+YOLO **75.0%** comes from complementary mistakes.
3. **Boundary:** VOC 2012 is **57.9%**, with coarse-grid and small-object limits; these are not YOLOv3/v8 or COCO results. The sequence from AlexNet to ResNet to YOLO moves from trainable classification to residual depth and unified real-time detection.

## Further reading

If you have not read the entry points, return to [AlexNet part 1](/en/paper-reading/01-alexnet-paper-reading-part-1/), [part 2](/en/paper-reading/02-alexnet-paper-reading-part-2/), and [ResNet](/en/paper-reading/37-resnet-deep-residual-learning/). For reading method, see the [three-pass approach](/en/blog/08-efficient-paper-reading-three-pass/). This note covers **original YOLO** only; [the original Transformer](/en/paper-reading/39-attention-is-all-you-need/) is the next note in the broader foundations sequence. Later YOLO versions and COCO-era detection methods are intentionally out of scope.

## Primary sources

- [Redmon et al., "You Only Look Once: Unified, Real-Time Object Detection," CVPR 2016 / arXiv:1506.02640 v5](https://arxiv.org/abs/1506.02640)
- [CVF open-access camera-ready](https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html)
- [DOI 10.1109/CVPR.2016.91](https://doi.org/10.1109/CVPR.2016.91)
- [YOLO project page (historical)](http://pjreddie.com/yolo/)
