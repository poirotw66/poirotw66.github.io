---
title: "OmniSyntax: What Does a Model See When Perception Becomes Code?"
displayTitle: "OmniSyntax: Perception as Code"
description: "OmniSyntax turns audio into code for models that cannot hear it directly."
pubDate: 2026-12-18
updatedDate: 2026-12-18
tldr:
  - "OmniSyntax reconstructs media as executable programs that a solver reads as text."
  - "A solver without audio input still depends on external audio analysis for its clues."
  - "Code can expose useful details that renders obscure, while reconstruction errors and tool costs remain."
audience:
  - "Multimodal AI and agent developers"
  - "Research and engineering readers evaluating models"
category: "AI Engineering"
tags: ["Multimodal", "AI Agent", "Evaluation"]
kind: "article"
showToc: true
image: "/blog/161-omnisyntax-code-as-perception/title_image.webp"
imageAlt: "Watercolor illustration of Huahua examining a paper strip that becomes a sound wave"
---

Can a model that cannot receive audio answer questions about sound by reading a program that synthesizes it? [OmniSyntax](https://arxiv.org/abs/2612.15424) offers a route through code. The solver reads events and timing information in a reconstructed program. Audio tools still supply the clues, and the experiments do not establish general hearing ability.

## From media to readable programs

Multimodal models often use dedicated encoders to produce representations their language models can consume. OmniSyntax separates two roles. A reconstructor observes the input, writes a program, runs it, and compares the result with the source before revising it. A solver reads the frozen program as text to answer a question or select an action.

An image can be described in Canvas JavaScript or SVG, while a 3D scene can be expressed in Blender Python. Audio uses Python to synthesize music, effects, and speech on a timeline. Each modality still needs suitable execution tools. The authors replay the program in a fresh environment without the source and count failed replays as missing. The [project page](https://banyuanhao.github.io/OmniSyntax-Page/) shows observations, code, and replays for inspection.

### Why separate reconstruction from solving?

The reconstructor sees the source and a fixed reconstruction prompt, but never the downstream question. It writes an initial program, renders a preview, compares it with the source, and revises until it accepts the result or reaches its budget. The frozen program is then run in a fresh sandbox without the source. This checks whether it can independently produce the required output. It does not establish that the content is correct.

The solver receives the question and program text for each modality. For video and audio, for example, the two programs are concatenated into its text context. The solver never sees the media or replay. Delaying the question reduces the opportunity to select details around a known answer and allows different solvers to read the same program. The trade-off is that the reconstructor may omit a detail that later turns out to matter.

### An example of a readable timeline

Imagine a clip with footsteps followed by a closing door. This is an illustrative example, not a measured clip from the paper. Audio code could describe repeated footsteps over an interval and a later impact, while video code could describe the door moving. A solver could compare the timestamps to determine the order. If analysis mislabels the impact, precise timing cannot repair the mistaken identification.

## Where do the audio clues come from?

The audio reconstructor can use speech transcripts, audio captions, tags, pitch and beat analysis, and a log-mel spectrogram. It writes events at explicit times. Speech can be synthesized with text-to-speech tools, while other sounds use signal processing and synthesis.

The solver receives code alone. The reconstruction pipeline has already analyzed the sound. A missed sentence or incorrect sound label can therefore become a very explicit error in the program.

The paper uses digital signal processing for music and effects, and preset synthesized voices for speech. Feedback includes spectral distance, loudness-envelope correlation, and comparisons of onset timing. The authors allow at most four audio reconstruction calls. These measurements help assess acoustic structure while leaving semantic fidelity uncertain.

> **Huahua's engineering note**
>
> Executability establishes that a program can produce an output meeting its execution requirements. Fidelity still needs comparison with the source signal.

## Why do 62% and 68% both appear?

The paper abstract reports 62% for GPT-6-Astra on an audiovisual question-answering subtask, close to native multimodal Gemini 4 Argon at 64%. The results table gives 62% when GPT-6-Astra performs both reconstruction and solving. With Claude Opus 5.5 reconstructing and GPT-6-Astra solving, the score is 68%. The same solver scores 50% from video code alone. These results use 50 JointAVBench questions, and both reconstructor and input conditions matter. See the [results table](https://banyuanhao.github.io/OmniSyntax-Page/#results).

An audio ablation further illustrates the role of tools. With the solver fixed, accuracy on 100 non-speech audio clips is 60% from the question alone and 70% with code reconstructed from spectrograms and metrics. Adding tags, notes, and signal features raises it to 79%. The corresponding audiovisual scores are 38%, 42%, and 50%. The conditions provide different information, so the gains cannot be attributed solely to code syntax. The [project page](https://banyuanhao.github.io/OmniSyntax-Page/) includes the ablation table.

The final ablation stage adds transcripts and audio captions. Non-speech accuracy drops from 79% to 75%, while audiovisual-question accuracy rises from 50% to 52%. More analysis therefore did not help every task. This audiovisual ablation supplies only audio code, without video. It should be kept separate from the 62% and 68% results that combine audio and video.

## How does OmniRead compare modalities?

OmniRead combines five existing tasks. One locates events in video, another answers audiovisual questions, and a third composes answers across images and tables. The remaining tasks cover spatial reasoning with images and 3D scans, and simulated control with images and robot state. Their metrics include localization, answer matching, and task success. The aggregate score is an unweighted mean of the five components scaled to 0–100. It is not the accuracy across all individual questions.

Three models serve as both reconstructors and solvers, yielding nine pairings. This separates the ability to read programs from the ability to write useful ones. With GPT-6-Astra fixed as the solver, the aggregate score changes substantially with the reconstructor.

| Reconstructor | OmniRead score with GPT-6-Astra as solver |
| --- | --- |
| Claude Opus 5.5 | 46.9 |
| GPT-6-Astra | 52.6 |
| Gemini 4 Argon | 40.3 |

These values come from [Table 3](https://arxiv.org/abs/2612.15424v1). The aggregate alone cannot isolate the contribution of reconstruction fidelity, program length, or model-call failures.

## What code can expose beyond a replay

A robot scene program can explicitly state object positions, sizes, and poses. From a rendered image, a solver must infer those values from a projection. Across 24 simulated manipulation tasks, the authors report 9 successes with original images, 13 with reconstructed programs, and 18 with ground-truth simulator scene code. Reconstruction quality can limit control even when the representation format is held constant.

The authors also fix GPT-6-Astra as the solver and compare original media, source code, and replays generated from that same code. For image and table questions, scores are 73%, 76%, and 75%, respectively. For image and 3D they are 27%, 31%, and 28%. On audiovisual questions with audio withheld, they are 52%, 50%, and 46%. Beating a replay does not always mean beating the original input. Long video programs can also exceed the context limit.

The two inputs expose different clues. Explicit coordinates may help reasoning while hiding uncertainty in the reconstruction. The authors tested only three agents and counted model-call errors as failures. These results do not establish performance for other models, real robots, or long-running deployments.

## How should you evaluate this approach?

OmniSyntax shows how a solver can use perception information transcribed by other tools to handle inputs it cannot receive directly. Code makes timing, geometry, and event relationships readable and provides a way to replay the reconstruction.

Deployment also requires accounting for reconstruction and execution. The paper sets different revision limits across modalities. Video and 3D scenes need rendering environments, while audio needs analysis and synthesis tools. For real-time control, measure the delay from observation to action. For offline question answering, assess whether reusing frozen programs saves work. These are questions to test in a deployment, where costs and latency may differ from the study.

For a new task, hold the solver fixed and compare original inputs, code, and rendered replays. Remove analysis tools in turn to identify which clues affect the answer. Record reconstruction time, failures, and error cases alongside accuracy. This helps separate the effects of the representation from the information supplied by tools.

## References

- [OmniSyntax paper, arXiv v1](https://arxiv.org/abs/2612.15424v1)
- [OmniSyntax project page and reconstruction examples](https://banyuanhao.github.io/OmniSyntax-Page/)
