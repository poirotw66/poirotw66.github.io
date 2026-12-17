---
title: 'Dirtflow: Editing Minecraft Worlds with 3D Generative Models'
description: Explore how Dirtflow conditions two-stage generation on Minecraft worlds
  and why missing geometry limits block-state prediction.
tldr:
  - Dirtflow adapts both TRELLIS 1.0 flows to Minecraft block states and preserves
    blocks outside the selection.
  - With world conditioning in both stages, 53 of 96 controlled attempts passed all
    checks; with neither, zero passed.
  - The material stage can remove candidates but cannot restore coordinates omitted
    by the structure stage.
audience:
  - Readers studying 3D generation and spatial editing
  - Engineers designing in-game generation tools
pubDate: '2026-12-17'
updatedDate: '2026-12-17'
tags:
  - Paper Reading
  - 3D Generation
  - Minecraft
topics:
  - generative-media-interaction
  - computer-vision-foundations
image: /paperReading/100-dirtflow-minecraft-world-editing/title_image.webp
field: Computer Vision
difficulty: advanced
paperType: systems
essence:
  - ["Problem", "How can generated structures connect to existing blocks while preserving openings?"]
  - ["Method", "Generate occupied coordinates, then block types and properties, copying the world outside the selection."]
  - ["Evidence", "The controlled connection test in Table 1 highlights the role of structure conditioning."]
  - ["Boundary", "Materials cannot restore omitted coordinates, and repeated edits remain untested."]
showToc: true
paper:
  title: 'Dirtflow: Adapting 3D Generative Models for Minecraft World Editing'
  authors:
    - Ivan Banny
  year: 2026
  venue: arXiv:2612.20237 v1 (2026-12-12; preprint)
  links:
    pdf: https://arxiv.org/pdf/2612.20237v1
    arxiv: https://arxiv.org/abs/2612.20237
---

## Start with a wall

A player selects a region and asks for a wall joining two existing segments while preserving a doorway. A plausible 3D shape can fill the opening or use stairs facing the wrong direction. Minecraft blocks have types and properties that affect connectivity, movement, and appearance.

This reading follows the [arXiv v1](https://arxiv.org/html/2612.20237v1) preprint. The authors adapt TRELLIS 1.0 text-conditioned generation to read a world and directly produce block states. Previous Minecraft work already explored terrain conditioning and completion. The contribution here is transferring pretrained text-to-3D weights to editing full states (Section 2).

## Selection, observation, and output

Section 3.1 defines the world grid W, observation mask O, and editable region E. Known air is an observation; an unobserved cell is not necessarily air. The selection and surroundings fit on a 64³ canvas, preserving block scale for smaller selections. The output contains changed cells inside E, and the procedure copies original states outside E exactly (Equation 1).

For a damaged wall, the model can see surviving blocks inside the selection and replace them. A doorframe outside the selection remains unchanged, yet new blocks can still obstruct the entrance. Preserving source blocks and preserving passage are separate acceptance criteria.

## Choose locations, then block states

![Generated structures and terrain](/paperReading/100-dirtflow-minecraft-world-editing/figure-1.webp)
*Figure 1, Section 4.2. Generated structures and terrain. [Original](https://arxiv.org/html/2612.20237v1), CC BY 4.0, Banny.*

The structure stage uses a VAE fine-tuned on Minecraft and then frozen to compress a 64³ binary occupancy grid into an eight-channel 16³ latent. A new convolutional encoder reads occupancy, block embeddings, and masks, distinguishing replaceable content from protected surroundings. These features join the noisy latent and the previous clean estimate in the TRELLIS Transformer, which cross-attends to frozen CLIP text features. Added input weights start at zero and pretrained flow weights remain trainable (Sections 3.2, A.2–A.3; Figure 2).

After decoding, editable cells with nonnegative occupancy logits become candidates. Repair also retains previously occupied editable cells. The material stage generates eight-dimensional vectors over candidates and observed neighbors, then combines each vector with 256-dimensional network features to predict one of 29,669 legal states. Each class has an independent 128-dimensional key, and a learned offset favors states present in the supplied world (Equation 2). The authors did not ablate these readout components individually.

Predicting air removes a candidate. Coordinates absent from the candidate set cannot be classified, as expressed by the set inclusion in Equation 3. If a roof corner is omitted, knowing that it should be oak cannot restore it.

## Connecting training and sampling

The authors start with 469,571 captioned schematics and retain 412,069 Minecraft examples for each stage after filtering. Captions describe entire schematics, so a crop can omit the named object. Structure training mixes in TRELLIS-500K mesh replay, decreasing from 30% to 5%. Material training uses Minecraft states and adds air cells to teach removal of excess candidates (Section 3.4; Appendix B).

Both stages learn velocity along a linear path between data and Gaussian noise (Equation 4). Sampling reverses this path with 30 Euler steps per stage and text guidance of 5. Material sampling overwrites protected context vectors at each step and finally restores exact states. The demonstration serving pipeline also applies placement rules for gravity and matching door halves. Reported evaluation uses predictions before these corrections (Section 3.5).

## Evidence and interpretation: what world information contributes

![Walls under the same prompt](/paperReading/100-dirtflow-minecraft-world-editing/figure-3.webp)
*Figure 3, Section 4.2. Walls under the same prompt. [Original](https://arxiv.org/html/2612.20237v1), CC BY 4.0, Banny.*

Table 1 uses 12 connection cases, four world variants each and two generations per variant. Passing requires filling at least 80% of marked connection cells, leaving at least 80% of marked air cells empty, and connecting specified blocks through face adjacency. The check excludes the ground. With full conditioning, 94/96 fill connections and 95/96 connect both sides, but only 54/96 preserve enough air; 53/96 pass all checks. Figure 3 shows walls changing height and material with the surroundings under the same prompt and noise.

| World conditioning | All connection checks | Completion | Repair |
| --- | --- | --- | --- |
| Both stages | 53/96 | 43.43% | 60.95% |
| Structure only | 53/96 | 28.46% | 31.40% |
| Materials only | 3/96 | 17.93% | 27.96% |
| Neither | 0/96 | 10.84% | 13.15% |

Completion and repair each use 32 schematics with two generations each. Correctness requires the type and all properties of a missing target block to match; blocks still missing count as incorrect. Equal connection pass counts suggest that structure conditioning dominates this test. With candidate geometry fixed, material conditioning still improves state choices. This comparison disables channels in one trained model; comparing architectures would require retraining.

## Geometry gaps affect other locations

![Material predictions on complete and incomplete geometry](/paperReading/100-dirtflow-minecraft-world-editing/figure-S4.webp)
*Figure S4, Appendix E. Material predictions on complete and incomplete geometry. [Original](https://arxiv.org/html/2612.20237v1), CC BY 4.0, Banny.*

Section 4.3 uses an internal Minecraft evaluation dataset of 16 completion and repair inputs, each generated twice, requiring 16,620 new blocks. In this comparison, structure omits 3,328 coordinates; materials remove another 20 by predicting air. The authors also delete about 20% of target additions from reference geometry, holding noise fixed at shared coordinates and comparing predictions only there. Across 24 completion and 24 repair inputs, random deletion reduces accuracy by 7.35 percentage points and 3.02 percentage points respectively. Concentrated deletion yields 3.74 percentage points and 1.66 percentage points higher accuracy than random deletion. The location of gaps affects material decisions elsewhere.

Correct geometry also does not guarantee correct properties. On a fixed 360-cell roof, requests for north-facing and south-facing oak stairs each produce 120 stairs, with none facing the requested direction (Section 4.2). Functional orientation needs its own validation.

## What longer training buys

Figure 4 compares schedules fitted to each budget at fixed model size. For two seeds, occupancy IoU at 12, 36, and 84 L4 GPU-hours is 0.449/0.455, 0.565/0.572, and 0.641/0.650. The main structure checkpoint reaches 0.722 and final block output reaches 0.724. Visual preferences are less consistent. From 36 to 84 hours, Sol prefers each side 14 times in 48 comparisons, with 20 ties, while Flash prefers 84 hours 26 times. Automated judges are sensitive to presentation order (Section 4.1). Higher IoU does not guarantee better prompt match.

## Three kinds of editing error

Consider repairing a bridge. Select a section of the deck and describe the desired shape. Even if the generated deck reaches the bank, a height difference may prevent crossing. A silhouette alone can hide that problem. If the geometry is correct but the stairs face the wrong way, the full block state needs inspection.

A third failure is possible when the generated deck blocks a waterway inside the selection. Copying the original world outside the selection protects those external states, while leaving the function of the edited space uncertain. Table 1 separates connection, connectivity, and empty-space checks, illustrating why one occupancy score cannot capture all requirements.

This is a Bloss0m engineering example. For repeated repairs, a preview could check paths, reserved space, and block properties before a player accepts the edit. The paper's single-edit results leave this workflow untested.

## Reading the conditioning ablation

Disabling a conditioning channel changes the information available to an already trained model. When the structure stage retains world information and the material stage loses it, the connection test passes as often as with both stages conditioned. This supports the role of structure conditioning in that test. Full block-state accuracy on completion and repair still differs, showing the value of material context.

The comparison leaves open how a model trained from scratch with structure-only conditioning would behave. Its training distribution could differ from the distribution created by disabling a channel at inference. Comparing alternative architectures would require matched data, training budgets, and evaluation cases. The authors also report visual preferences separately from geometric metrics because closer reference shapes need not better match the text request.


## Engineering use and reproduction boundaries

For a local building tool, selection protection and state validation deserve separate implementations. Bloss0m's engineering judgment is to add game-rule and functional tests for passages, doors, or redstone mechanisms. The authors use internal datasets, few training seeds, and single edits. Errors could accumulate across edits. Tasks requiring precise orientation or reliable passage should not rely on model output alone.

### Primary sources and reproduction

The [paper and Appendices A–I](https://arxiv.org/html/2612.20237v1) describe architecture, data processing, metrics, and sampling. The paper links the [Dirtflow project](https://github.com/IvanBanny/dirtflow-v0). Reproducing the numbers requires matching weights, data splits, and evaluation settings. As of December 17, 2026, the public [model card](https://huggingface.co/IvanBanny/dirtflow-v0) describes a 9.3 GB bundle with 340k EMA structure and 400k LIVE material weights; the training corpus is not distributed. Its corrected material inference policy sets normalized editable confidence to zero. The [browser demo](https://huggingface.co/spaces/IvanBanny/dirtflow-v0) is listed on Zero hardware. Device, precision and guidance modes can change outputs even with the same seed. Results here are author-reported; no independent training or evaluation was performed.

For example, consider a roof with a missing corner. First select its coordinates, then predict block states at the selected positions. If the corner is absent from that selection, the material classifier cannot restore it.
