---
title: "ResNet: How Identity Shortcuts Make Deeper Networks Easier to Train"
description: "Why can adding layers raise training error? He et al. show how residual learning helps, then test how far depth improves classification on ImageNet and CIFAR-10."
pubDate: 2026-08-28
updatedDate: 2026-10-30
tldr:
  - "An identity shortcut passes the input x directly to the output. The stacked layers learn only the correction F(x)=H(x)−x. When dimensions match, adding x to F(x) requires no extra learned parameters."
  - "On ImageNet validation with 10-crop testing (Tables 2–3), plain-34 top-1 error is 28.54% versus plain-18 27.94% (degradation), while ResNet-34 is 25.03% and beats ResNet-18 at 27.88%. ResNet-152 single-model top-5 is 4.49% (Table 4); a six-model ensemble reaches 3.57% top-5 on test (Table 5)."
  - "CIFAR-10 (Table 6 / Figure 6) shows depth can help again—ResNet-110 has a best test error of 6.43% (6.61±0.16% over five runs)—but the 1202-layer model tests at 7.93% (overfitting). The separate COCO experiment compares two backbones in Faster R-CNN."
audience:
  - "CV practitioners who finished the AlexNet pair and need to separate deeper from more trainable."
  - "Technical leads deciding whether ResNet classification evidence transfers to detection, segmentation, or the ViT era."
tags: ["Paper Reading", "Computer Vision", "Deep Learning", "ImageNet", "ResNet"]
image: "/paperReading/37-resnet-deep-residual-learning/title_image.webp"
field: "CV"
difficulty: "intermediate"
showToc: true
topics:
  - computer-vision-foundations
paper:
  title: "Deep Residual Learning for Image Recognition"
  authors:
    - "Kaiming He"
    - "Xiangyu Zhang"
    - "Shaoqing Ren"
    - "Jian Sun"
  year: 2016
  venue: "CVPR 2016 (arXiv 1512.03385 v1)"
  links:
    pdf: "https://arxiv.org/pdf/1512.03385v1"
    arxiv: "https://arxiv.org/abs/1512.03385"
    doi: "https://doi.org/10.1109/CVPR.2016.90"
    code: "https://github.com/KaimingHe/deep-residual-networks"
    project: "https://openaccess.thecvf.com/content_cvpr_2016/html/He_Deep_Residual_Learning_CVPR_2016_paper.html"
series:
  id: "resnet-deep-residual-learning"
  title: "ResNet deep reading"
  part: 1
  totalParts: 1
---

Pair this with the [three-pass approach](/en/blog/08-efficient-paper-reading-three-pass/). In this site's sequence of foundational CV methods, this note follows [AlexNet part 1](/en/paper-reading/01-alexnet-paper-reading-part-1/) and [part 2](/en/paper-reading/02-alexnet-paper-reading-part-2/). AlexNet shows that a large CNN can be trained effectively on ImageNet; ResNet asks why deeper plain nets get worse and how identity shortcuts rewrite the optimization problem.

## The paper in 90 seconds

- **Problem:** After batch normalization and good initialization made tens of layers trainable, stacking more plain conv layers still triggers **degradation**—deeper models show **higher training error** (Figure 1, Figure 4 left), which is not ordinary overfitting.
- **Core insight:** Recast the target mapping. Instead of asking stacked nonlinear layers to fit $\mathcal{H}(\mathbf{x})$ directly, let them fit $\mathcal{F}(\mathbf{x}):=\mathcal{H}(\mathbf{x})-\mathbf{x}$ and output $\mathbf{y}=\mathcal{F}(\mathbf{x})+\mathbf{x}$ through identity shortcuts (Equation 1). The shortcut preserves the input, so the solver only has to learn a correction.
- **Key evidence:** On ImageNet, plain-34 top-1 error is **28.54%** versus plain-18 **27.94%**, while ResNet-34 is **25.03%** and beats ResNet-18 **27.88%** (Table 2, 10-crop validation; parameter matching applies to plain and residual models at the same depth). On CIFAR-10, plain-110 training error exceeds 60% and is omitted from Figure 6 left, while test error falls as ResNets get deeper, reaching **6.43%** (Table 6, Figure 6). ResNet-152 single-model top-5 validation error is **4.49%**; a six-model ensemble reaches **3.57%** top-5 on test (Tables 4–5).
- **Main limitation:** The main experiments cover **ImageNet 2012 classification** and **the effect of depth on CIFAR-10**. The PASCAL and COCO experiments compare backbones in Faster R-CNN (Tables 7–8).

Core engineering takeaway: **ResNet's most useful contribution is making deeper networks easier to optimize through identity shortcuts and residual mappings. The ILSVRC 2015 ensemble result of 3.57% and the COCO mAP results are not specifications for today's detection or Transformer systems.**

> **Huahua in one sentence**
>
> AlexNet asks whether a large CNN can run on ImageNet; ResNet asks whether the solver can learn a small correction to the input when depth increases, instead of relearning the whole mapping from scratch.

## Version and reading scope

This note reads [He et al., CVPR 2016](https://openaccess.thecvf.com/content_cvpr_2016/html/He_Deep_Residual_Learning_CVPR_2016_paper.html) against [arXiv:1512.03385 v1](https://arxiv.org/abs/1512.03385) (first posted 2015-12-10). The PDF is marked with the [arXiv.org perpetual non-exclusive license](http://arxiv.org/licenses/nonexclusive-distrib/1.0/); the CVPR camera-ready is additionally under IEEE terms. Author order follows the v1 PDF: **Kaiming He, Xiangyu Zhang, Shaoqing Ren, and Jian Sun** at **Microsoft Research**.

The reading focuses on Section 3's residual formulation and architectures, Section 3.4 training, Section 4.1 ImageNet classification (Tables 1–5, Figures 3–5), Section 4.2 CIFAR-10 (Table 6, Figures 6–7), Section 4.3 detection transfer (Tables 7–8), and the limitations of the original implementation.



## The central question

Once you can train an AlexNet-scale CNN, should you keep stacking plain layers for more representational depth, or give each block an identity reference? He et al. answer: insert **parameter-free identity shortcuts** into a VGG-style plain backbone so each block learns $\mathcal{F}(\mathbf{x})+\mathbf{x}$ instead of an unreferenced $\mathcal{H}(\mathbf{x})$.

**Does residual learning ease degradation? How far does depth help on each dataset? Which results measure classification, and which measure transfer to detection?**

## Evidence map

| Layer | How this article uses it |
| --- | --- |
| **Paper directly supports** | Figures 1 / 6 left: deeper plain nets raise training and test error; Figures 4 right / 6 middle: deeper ResNets lower error. Figure 2 defines the block; Figure 3 contrasts VGG-19, plain-34, and ResNet-34. Table 2 compares matched plain vs ResNet; Tables 3–4 depth variants; Table 6 CIFAR depth scan; Figure 7 smaller residual branch responses. |
| **Author claims** | Residual learning eases degradation; very deep ResNets optimize and gain from depth; identity shortcuts are enough and cheap; the principle generalizes to detection/segmentation in competition narratives. |
| **Not established** | “Deeper is always better” on every task; 1202 layers beat 110 on CIFAR test; the best modern optimizer/regularization recipe; whether bottlenecks suit modern architectures or the detection scores hold for other detectors. |
| **Bloss0m engineering judgment** | Place this paper after the AlexNet pair in the sequence of foundational CV methods. COCO mAP and ILSVRC 2015 ensemble scores should not be mixed into later YOLO or ViT notes. |

Later sections keep numbers, author claims, and engineering judgment apart. “SOTA” means the row in the paper's tables at writing time, not a 2026 leaderboard.

## Why the previous approach is insufficient

Section 1 sets the stage. AlexNet ([part 1](/en/paper-reading/01-alexnet-paper-reading-part-1/)) and later VGG / GoogLeNet showed **depth helps**; vanishing gradients were eased by normalized initialization and **batch normalization**, letting networks with tens of layers start converging.

Stacking further still exposed **degradation**: accuracy saturates then collapses, and **training error rises with depth** (Figure 1's 20 vs 56 plain layers on CIFAR-10; Figure 4 left's 18 vs 34 plain layers on ImageNet). The issue is not memorizing the training set—it is that **solvers struggle to find solutions no worse than a shallower net**, even though a deeper model could in principle implement “extra identity layers + copy shallow weights.”

The AlexNet pair teaches **capacity, ReLU, augmentation, and regularization for an eight-layer-scale system**; it does not fix the **optimization floor of 30+ plain layers**. ResNet changes the parameterization of the block mapping; it does not replace the classification loss or SGD with a different training objective (Sections 3.1–3.2).

> **Huahua's engineering note**
>
> Do not merge “AlexNet won ImageNet” with “ResNet made 152 layers trainable.” The first is a 2012 system result; the second is a 2015 diagnosis of **depth itself** and a rewrite of the optimization problem.

## Core intuition

Ignore the ImageNet leaderboard for a moment. You append 16 layers after an 18-layer trunk. If the new layers should ideally do nothing, the simplest map is **identity**. Plain nonlinear stacks struggle to learn identity; the solver instead raises training error.

ResNet says the new layers should output only a **correction** $\mathcal{F}(\mathbf{x})$ relative to input $\mathbf{x}$, with $\mathbf{x}$ carried by a shortcut. If the optimum is near identity, driving $\mathcal{F}$ toward zero is easier than teaching conv layers identity from scratch. Figure 7 shows residual branch response standard deviations smaller than plain nets, supporting “corrections are usually small.”

Later accounts often blur these three approaches. Here’s how the next step differs in each one.

- **Plain deep CNN** (VGG style): each block must re-encode all of $\mathcal{H}(\mathbf{x})$ with no reference shortcut.
- **ResNet (this paper):** block output is $\sigma(\mathcal{F}(\mathbf{x})+\mathbf{x})$; matched-dimension shortcuts add **no learned parameters, with only a negligible element-wise addition** (Section 3.2).
- **Later methods** (ViT, ConvNeXt, and one-stage detectors): change tokenization, stage design, or task heads; Table 5's 3.57% does not belong to those systems.

## A worked example

Follow an **ImageNet feature map** through the two-layer residual block in Figure 2.

1. **Input:** feature map $\mathbf{x}$ with the same channels and spatial size as the previous block output (for example 28×28 with 128 channels in conv3_x).
2. **Intermediate representation:** main path computes $\mathcal{F}(\mathbf{x})=W_2\,\mathrm{ReLU}(W_1\mathbf{x})$ (two 3×3 convs, Figure 2); the shortcut passes $\mathbf{x}$ unchanged.
3. **Model or system decision:** element-wise sum yields $\mathbf{y}=\mathcal{F}(\mathbf{x})+\mathbf{x}$, then ReLU. When dimensions change (dotted shortcuts in Figure 3), use zero-padding (option A) or a 1×1 projection $W_s\mathbf{x}$ (option B, Equation 2); Table 3 shows A/B/C all far above plain nets, so identity is already enough.
4. **Output:** $\mathbf{y}$ feeds the next residual block; the full network ends with global average pooling plus a 1000-way fc layer (Section 3.3).
5. **Likely failure point:** blind depth on **small data**—the 1202-layer CIFAR ResNet reaches training error below 0.1% but test error **7.93%**, worse than the 110-layer **6.43%** (Table 6, Figure 6 right); the authors attribute this to overfitting, not optimization failure. Another failure mode is reading the wrong evidence domain: treating COCO +6.0 mAP as a guarantee for your classification head design.

## Technical mechanism

### Residual block

Equation (1):

$$
\mathbf{y}=\mathcal{F}(\mathbf{x},\{W_i\})+\mathbf{x}.
$$

When dimensions mismatch, use the projection shortcut in Equation (2). A single-layer $\mathcal{F}$ collapses to a linear additive form; the authors report no advantage (Section 3.2).

### Network family (Table 1, Figures 3 and 5)

- **Plain baseline:** VGG philosophy—3×3 convs, constant channels per resolution, double channels when halving spatial size; 34-layer plain is about **3.6×10⁹ FLOPs**, only 18% of VGG-19.
- **ResNet-18/34:** each **basic block** contains two 3×3 convolutions.
- **ResNet-50/101/152:** three-layer **bottlenecks** (1×1 down → 3×3 → 1×1 up, Figure 5). The 152-layer model is about **11.3×10⁹ FLOPs**, still below VGG-16/19.

### Training and evaluation (Section 3.4)

ImageNet: random scale with shorter side in $[256,480]$, 224 crops, color augmentation, BN after each conv, no dropout. SGD batch **256**, learning rate **0.1** (divide by 10 on plateau), up to **60×10⁴** iterations, weight decay **0.0001**, momentum **0.9**. Testing uses **10-crop**; best numbers average multi-scale fully convolutional scores.

CIFAR-10 (Section 4.2): 6n+2 layer stacks, batch 128 on two GPUs; learning rate 0.1 with divides at 32k and 48k, training ends at 64k iterations. The 110-layer model warms up at **0.01** until training error drops below 80%, then returns to 0.1.

![ResNet paper Figure 2: residual block—main path learns F(x) with two weight layers and ReLU; identity shortcut adds F(x)+x before the final ReLU.](/paperReading/37-resnet-deep-residual-learning/paper/figure-2-residual-block.webp)

*Figure 2, Section 3.2: the building block matching Equation (1). Locatable at [arXiv PDF Figure 2](https://arxiv.org/pdf/1512.03385v1#page=2). Cropped from the CVPR 2016 camera-ready PDF; copyright remains with the authors/IEEE. This note preserves attribution for scholarly commentary and cites [arXiv reuse terms](https://info.arxiv.org/help/license/index.html).*

## How to read the evidence

### Figures 1 and 4: degradation and its reversal

**Question:** Does a deeper plain net optimize better? **Controls:** CIFAR-10 20 vs 56 layers (Figure 1); ImageNet 18 vs 34 plain layers (Figure 4 left). **Observation:** deeper curves show higher training and validation error. **Boundary:** this is an optimization diagnostic, not the final ImageNet leaderboard.

Matched-depth ResNets reverse the picture (Figure 4 right): ResNet-34 training error falls below ResNet-18 and far below plain-34. **Table 2** quantifies: plain-34 top-1 **28.54%** versus ResNet-34 **25.03%** (a **3.51 percentage-point** gap), while plain-34 is **0.60** points worse than plain-18.

![ResNet paper Figure 1: CIFAR-10 training and test error for 20-layer versus 56-layer plain nets—deeper is worse.](/paperReading/37-resnet-deep-residual-learning/paper/figure-1-cifar-degradation.webp)

*Figure 1, Introduction: left training error, right test error. See [arXiv PDF Figure 1](https://arxiv.org/pdf/1512.03385v1#page=1). Crop and license note match Figure 2.*

![ResNet paper Figure 4: ILSVRC 2012 training and validation error for 18- and 34-layer plain nets (left) versus ResNets (right).](/paperReading/37-resnet-deep-residual-learning/paper/figure-4-imagenet-training.webp)

*Figure 4, Section 4.1: thin curves training, bold curves validation center crops. See [arXiv PDF Figure 4](https://arxiv.org/pdf/1512.03385v1#page=5). Crop and license note match Figure 2.*

### Tables 3–4: depth variants and single-model classification

On ImageNet validation with ten crops per image (Table 3), top-1 error falls from **22.85%** for ResNet-50 to **21.75%** for ResNet-101 and **21.43%** for ResNet-152. Top-5 errors are **6.71%, 6.05%, and 5.71%**, respectively. Under Table 4’s separate single-model evaluation, ResNet-152 achieves **19.38%** top-1 and **4.49%** top-5 error.

**Boundary:** these are **ILSVRC 2012 validation** classification errors under 10-crop and multi-scale protocols—not COCO detection mAP, not ViT numbers on JFT.

### Table 5: ensemble and competition narrative

A six-model ensemble of different depths reaches **3.57%** top-5 error on test (Table 5), the ILSVRC **2015 classification** winning entry. Table 4 reports validation errors for individual models. A single ResNet-152 achieved 4.49% top-5 error there.

### Table 6 / Figures 6–7: CIFAR depth scan and mechanism diagnostics

**Question:** Is the phenomenon ImageNet-specific? **Observation:** plain 110-layer CIFAR error exceeds 60% (Figure 6 left, not plotted); ResNet-20 through 110 moves from **8.75%** down to **6.43%** (Table 6; the 110-layer result is the best of five runs, with mean **6.61±0.16%**). The **1202-layer** model trains (training error below 0.1%) but tests at **7.93%**, worse than 110 layers—an **overfitting** boundary case.

Figure 7: ResNet layer response standard deviations are smaller than plain nets, and deeper ResNets perturb signals less per layer. This supports the residual motivation; it is not an extra accuracy claim.

![ResNet paper Figure 6: CIFAR-10 plain nets (left), ResNet depth scan (middle), and 110 vs 1202 layers (right).](/paperReading/37-resnet-deep-residual-learning/paper/figure-6-cifar-training.webp)

*Figure 6, Section 4.2: dashed training, solid test. See [arXiv PDF Figure 6](https://arxiv.org/pdf/1512.03385v1#page=8). Crop and license note match Figure 2.*

### Tables 7–8: detection transfer (secondary, not the headline)

On the validation split of the COCO dataset, replacing VGG-16 with ResNet-101 as the Faster R-CNN backbone raises mAP@[.5,.95] from **21.2%** to **27.2%**, a difference of 6.0 percentage points, or about 28% relative to VGG-16 (Section 4.3, Table 8). These numbers measure object detection separately from the ImageNet classification experiments.

**Bloss0m judgment:** Use Tables 2–4 to assess the effect of depth on classification. Tables 7–8 address a separate question about how well the features transfer to detection.

## Ablations and design choices

- **Identity vs projection** (Table 3 A/B/C): all three shortcut types substantially outperform plain nets; B slightly beats A, C slightly beats B but adds thirteen projection shortcuts and complexity. The paper mainly adopts **option B** and stresses identity for bottlenecks (otherwise FLOPs roughly double).
- **Matched-parameter fairness** (Table 2): compared ResNets and plain nets share **parameter counts** (option A zero-padding), ruling out “just wider” explanations.
- **Non-bottleneck depth** (Figure 5 footnote): deeper non-bottleneck ResNets still gain on CIFAR, but bottlenecks are more economical.

## Limitations and threats to validity

1. **Era and data:** ImageNet 2012 and CIFAR-10 are not modern data distributions or self-supervised pretraining.
2. **Evaluation protocol:** 10-crop, multi-scale, ensemble, and competition test numbers must not be merged.
3. **Extreme depth is not automatically better:** the 1202-layer CIFAR counterexample; the paper deliberately skips maxout/dropout-style heavy regularization (Section 4.2).
4. **Detection/segmentation:** The 3.57% classification error tells us little about detection mAP. Evaluate the full detection pipeline separately.
5. **Keep evidence scopes separate:** YOLO, ViT, Swin, ConvNeXt, and ResNet-RS numbers and design choices are outside this PDF's tables.
6. **Versus Highway nets** (Section 2): Highway uses **gated, parameterized** shortcuts that can close; ResNet identity shortcuts **never close** and always pass $\mathbf{x}$ while learning residuals.

## Bloss0m’s engineering assessment: when does this approach fit?

**When to borrow this paper:** you are deepening a vision backbone and see **training loss worsen with depth** (degradation). Check for missing skip/residual paths before blindly adding regularization or shaving depth. Default to **identity shortcuts when dimensions match**; use 1×1 projection only for channel/stride changes.

**When not to copy it wholesale:**

- For **one-stage detection or ViT classification**, measure your own pipeline.
- Your dataset is tiny (CIFAR-scale) but you chase **thousand-layer** stacks—read the 1202-layer counterexample first.
- You embed **ILSVRC 2015 ensemble 3.57%** in a product SLA.
- You need **minimum latency**—a 152-layer bottleneck is not free; measure FLOPs on your hardware.

> **Huahua's judgment**
>
> From AlexNet, keep separating architecture, training, and evidence boundaries; from ResNet, add one more rule—**prove the optimization problem changed before assuming deeper is better.**

## Artifacts and reproducibility

As of **2026-10-30**, the original sources and implementation have these access boundaries:

- **Paper:** [arXiv abs](https://arxiv.org/abs/1512.03385) and [PDF](https://arxiv.org/pdf/1512.03385v1) are readable; [CVF open-access HTML](https://openaccess.thecvf.com/content_cvpr_2016/html/He_Deep_Residual_Learning_CVPR_2016_paper.html) opens. Licensing follows arXiv and IEEE terms.
- **Code:** [KaimingHe/deep-residual-networks](https://github.com/KaimingHe/deep-residual-networks) publishes Caffe model definitions and weight-download links. The README explicitly says these are converted models for testing/fine-tuning, not models trained unchanged in that Caffe version; retraining requires matching augmentation and BN statistics. Modern implementations (torchvision `resnet*`, and others) are **downstream ports**, not identical to the original training run.
- **Data:** ImageNet 2012 requires a license; ILSVRC test labels are not public. CIFAR-10 is public but uses different hyperparameters than ImageNet.

A minimal useful reproduction: load ResNet-34 in torchvision or equivalent and compare **training curves** of plain versus residual stacks on a **small image classification** task—validate the mechanism, not 3.57%.

## Three things to remember

1. **Technical idea:** identity shortcuts rewrite layer outputs as $\mathcal{F}(\mathbf{x})+\mathbf{x}$ so each block only has to learn a correction to the input.
2. **Evidence:** plain-34 is worse than plain-18 (28.54% vs 27.94% top-1) while ResNet-34 is 25.03% and beats ResNet-18; CIFAR and Figure 7 support the mechanism story; ResNet-152 single-model top-5 is 4.49%, with ensemble test 3.57% kept separate.
3. **Boundary:** this is **2015–16 ImageNet classification plus CIFAR depth diagnostics**; The COCO results show how well features transfer to Faster R-CNN. AlexNet teaches that large CNNs can train; ResNet teaches how to rewrite the problem when depth increases.

## Further reading

If you have not read the starting point for these foundational CV methods, return to [AlexNet part 1](/en/paper-reading/01-alexnet-paper-reading-part-1/) and [part 2](/en/paper-reading/02-alexnet-paper-reading-part-2/); for the reading method, see the [three-pass approach](/en/blog/08-efficient-paper-reading-three-pass/). The next paper, [original YOLO](/en/paper-reading/38-yolo-you-only-look-once/), covers unified real-time detection. Transformer-based methods address different questions and remain outside this note's scope.

## Primary sources

- [He et al., “Deep Residual Learning for Image Recognition,” CVPR 2016 / arXiv:1512.03385 v1](https://arxiv.org/abs/1512.03385)
- [CVF open-access camera-ready](https://openaccess.thecvf.com/content_cvpr_2016/html/He_Deep_Residual_Learning_CVPR_2016_paper.html)
- [DOI 10.1109/CVPR.2016.90](https://doi.org/10.1109/CVPR.2016.90)
- [KaimingHe/deep-residual-networks (Caffe)](https://github.com/KaimingHe/deep-residual-networks)
