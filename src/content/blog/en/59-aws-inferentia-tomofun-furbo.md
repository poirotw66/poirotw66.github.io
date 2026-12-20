---
title: "How Furbo Cut BLIP Inference Costs by About 80% with AWS Inferentia2"
description: "Tomofun moved image inference to Inf2, kept GPU routing available, scaled API and inference servers separately, and built Docker images into AMIs."
pubDate: 2026-07-16
updatedDate: 2026-08-06
tldr:
  - "The talk reported savings of 81.6% and the AWS post reported 83%. Both figures apply to a specific inference workload, not Tomofun’s entire cloud bill."
audience:
  - "Enterprise AI / platform engineers and technical leads"
  - "Decision-makers choosing an architecture and weighing governance requirements and risks"
category: "Enterprise AI"
tags: ["Architecture Patterns","AWS","Platform Engineering"]
kind: "article"
showToc: true
subtitle: "AWS × Tomofun — Hardware-Software Co-Optimization from Custom Silicon to 82% Inference Cost Savings"
image: "/blog/59-aws-inferentia-tomofun-furbo/title_image.webp"
---
Furbo pet cameras watch for changes in what dogs are doing throughout the day. According to Ricky from Tomofun, running the BLIP image captioning model alone cost nearly **100,000 US dollars a month**, or about **20%** of the company’s AWS bill.

Tomofun moved this workload from GPUs to Inf2 instances powered by Inferentia2 chips. Ricky reported **81.6%** savings in the talk. An AWS technical post reported **83%**. Both put the reduction at roughly four fifths, though the available details do not explain the difference.

> **Huahua in one sentence**
>
> If one service accounts for 20% of a bill and its cost drops by 80%, the total bill falls by about 16%, assuming all other charges stay the same.

This article draws on a talk by Howard from AWS and Ricky from Tomofun. The architecture, code excerpts, and load tests also draw on [Cost effective deployment of vision-language models for pet behavior detection on AWS Inferentia2](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/) by Tomofun’s Chenghsin Lin (Tibo) and Ray with Howard from AWS. For related work on cost attribution and shared deployment platforms, see [FinOps × Agent Governance](/en/blog/58-ecloudvalley-omifin-maiah-governance/) and [HoyaBit Bedrock AgentCore](/en/blog/56-aws-hoyabit-bedrock-agentcore/).

## How AWS hardware and development tools work together

Howard reviewed more than a decade of work at Annapurna Labs, the AWS team developing chips for networking, virtualization, training, and inference.

```mermaid
flowchart TB
  subgraph Stack[AWS Vertical AI Stack]
    Nitro[Nitro 6<br/>IO / Network / Security Offload]
    Graviton[Graviton 5<br/>ARM CPU]
    Trainium[Trainium 3<br/>Training]
    Inf2[Inferentia 2<br/>Inference]
    Neuron[Neuron SDK<br/>PyTorch / vLLM / HF]
  end
  Nitro --> Graviton
  Nitro --> Trainium
  Nitro --> Inf2
  Neuron --> Trainium
  Neuron --> Inf2
```

### Chips discussed in the session

The dates and figures below reflect the presentation. Results from different models and hardware configurations are not directly comparable.

| Product | Role | Highlights from the talk |
| --- | --- | --- |
| Nitro 6 | Virtualization, networking, and security | Offloads I/O so the CPU can run customer workloads |
| Graviton 5 | Arm CPU | The C9 and M9 families reached general availability in June 2026 |
| Trainium 3 (Trn3) | Training | Uses TSMC’s 3 nm process. The speaker expected a release in the second half of 2026 |
| Third-generation NeuronLink and NeuronSwitch | Interconnects | Let hundreds of Trainium chips work together |
| Inferentia2 | Inference | Announced in 2022. Examples included ByteDance, Airbnb, and Autodesk |

Howard cited a Llama 2 test with 55% lower cost per token and four times the throughput. The Autodesk example projected a 25% cost reduction. These were separate from the Furbo tests.

### Porting models with the Neuron SDK

The Neuron SDK supports PyTorch Lightning, vLLM, and Hugging Face. At the time of the talk, native PyTorch integration was in beta, with general availability expected in the second half of 2026.

Engineers can use the Neuron Kernel Interface (NKI) to control memory access and operator compilation. Neuron Explorer integrates with VS Code to show where chips spend time waiting for synchronization.

## How Tomofun moved Furbo inference to Inf2

### 1. Identify the most expensive model

Furbo Dog Nanny, a subscription service from Taiwan-based Tomofun, uses video and audio to detect behaviors such as eating, drinking, vomiting, and whining. It can also alert owners to possible seizures or fire alarms. The speaker estimated Furbo’s US smart pet camera market share at over 90% and credited the service with helping save more than 10,000 pets.

BLIP originally ran on GPU instances such as G4dn. The team wanted to reduce the cost of monitoring hundreds of thousands of devices around the clock while keeping the code it had already optimized for PyTorch.

### 2. Scale the API and inference servers separately

According to the [AWS Tech Blog](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/), Furbo's pet behavior detection service uses a **two-tier Auto Scaling** design:

```mermaid
flowchart TB
  Cam[Furbo Camera Video Stream]
  CF[Amazon CloudFront]
  ELB[Elastic Load Balancing]
  API[Tier 1 Auto Scaling<br/>Pet-behavior API Servers]
  Inf[Tier 2 Auto Scaling<br/>BLIP Inference on Inf2]
  CW[Amazon CloudWatch<br/>Latency / Throughput / Errors]
  Alert[Real-time Alert Push]

  Cam --> CF --> ELB --> API --> Inf --> Alert
  API --> CW
  Inf --> CW
  CW -->|Scale by request volume| API
  CW -->|Scale by request volume| Inf
```

1. Images travel from the cameras through CloudFront and Elastic Load Balancing (ELB) to the first tier of API servers.
2. The API forwards images to the second tier for inference. Inf2 containers load BLIP components compiled with the Neuron SDK.
3. The API can route requests to either GPU or Inf2 instances. This let the team move traffic gradually without changing the camera interface or downstream alerts.
4. CloudWatch tracks latency, throughput, and errors. After measuring the throughput of each instance type, the team could scale both tiers according to image request volume.

### 3. Compile the three BLIP components separately

For this workload, Neuron compilation required fixed input and output tensor shapes. Tomofun separated the image encoder, text encoder, and text decoder and adapted their interfaces while preserving the pretrained model logic. The following excerpts use the text encoder as an example.

#### Return the primary tensor

A thin wrapper makes `forward` return only the first tensor for tracing and compilation.

```python
class TextEncoder(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, input_ids, attention_mask, encoder_hidden_states, encoder_attention_mask):
        output = self.model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            encoder_hidden_states=encoder_hidden_states,
            encoder_attention_mask=encoder_attention_mask,
            return_dict=False,
        )
        return output[0]
```

#### Restore the expected output format

The `TextEncoderWrapper` below wraps the output in a one-element tuple so the calling code can keep using the same interface.

```python
class TextEncoderWrapper(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = TextEncoder(model)

    @classmethod
    def from_model(cls, model):
        wrapper = cls(model)
        wrapper.model = model
        return wrapper

    def forward(self, input_ids, attention_mask, encoder_hidden_states, encoder_attention_mask, return_dict):
        output = self.model(input_ids, attention_mask, encoder_hidden_states, encoder_attention_mask)
        return (output,)
```

#### Trace the computation and save the compiled model

Prepare test inputs with the expected shapes and data types. Compile `model.text_encoder.model` with `torch_neuronx.trace()`, then save the TorchScript file with `torch.jit.save()`.

```python
inputs = (
    torch.ones((1, 8), dtype=torch.int64),
    torch.ones((1, 8), dtype=torch.int64),
    torch.ones((1, 577, 768), dtype=torch.float32),
    torch.ones((1, 577), dtype=torch.int64),
)
encoder = torch_neuronx.trace(
    model.text_encoder.model,
    inputs,
    compiler_args="--auto-cast-type fp16 --logfile log-neuron-cc.txt",
)
torch.jit.save(encoder, os.path.join(directory, "text_encoder.pt"))
```

Loading the compiled artifact during deployment:

```python
models.text_encoder = TextEncoderWrapper.from_model(
    torch.jit.load(os.path.join(directory, "text_encoder.pt"))
)
```

The speaker estimated that compilation took **two to three hours**. The team also compiled the image encoder and text decoder separately, then connected all three components at deployment.

#### Load-test typical camera requests

The team asked questions about each video stream. Is the dog barking? Playing? Chewing the furniture? The AWS post reported that an inf2.xlarge with one Inferentia2 chip and 32 GB of memory met the throughput and latency requirements.

The configuration in the talk used eight workers and a concurrency setting of eight. Once server threads ran out, adding simultaneous client requests drove latency up quickly. Repeat the test when changing models or image sizes.

The diagram uses the 81.6% reduction from the talk. The [AWS Official Tech Blog](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/) reported 83% savings against On-Demand GPU instances while maintaining performance.

```mermaid
flowchart LR
  BLIP[BLIP PyTorch Model]
  Wrap[Vision / Text Enc / Dec Wrappers]
  Trace[neuronx.trace Static Compilation]
  Inf2[Inferentia 2 Inference]
  Save[81.6% Cost Savings]

  BLIP --> Wrap --> Trace --> Inf2 --> Save
```

### 4. Build the Docker image into the AMI

When traffic spiked, new EC2 instances had to download a **3.6 GB** Docker image. The team included the image in a custom Amazon Machine Image (AMI) so inference could start without a separate download.

The talk cited a nine-minute download, a two-minute reduction in cold start time, and a separate 15% performance improvement. The timing boundaries and baselines were unclear. Dividing two minutes by nine would not verify the reported percentage.

### 5. Where could the team save more?

According to the talk and the [AWS Official Post](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/), CPU utilization was about 80% and NeuronCore utilization about 60%. The speaker estimated that further tuning could save another 10% to 15%. That projection still needs testing.

The team also planned to move more multimodal models, language models with fewer than 10 billion parameters, and audio tasks such as bark detection to Inf2. AWS Deep Learning Containers (DLC) were under consideration to simplify dependency management.

## Related Resources

| Resource | Description |
| --- | --- |
| [AWS ML Blog: Pet behavior detection on Inferentia2](https://aws.amazon.com/tw/blogs/machine-learning/cost-effective-deployment-of-vision-language-models-for-pet-behavior-detection-on-aws-inferentia2/) | Complete two-tier architecture, BLIP Wrapper/compilation code, load testing, and 83% cost reduction data |
| [AWS Neuron Documentation](https://awsdocs-neuron.readthedocs-hosted.com/) | Reference for Inferentia2 development, compilation, and deployment |
| [BLIP Paper (arXiv:2201.12086)](https://arxiv.org/pdf/2201.12086) | Original architecture for Bootstrapping Language-Image Pre-training |
| [Furbo Official Website](https://furbo.com/) | Product and AI features introduction |
| Tomofun Tech Blog | More on AI, backend, and frontend development practices |
| Tomofun Job Openings | Frontend, Backend, App, Firmware Engineers |

## What to measure before migrating

1. What share of the cloud bill goes to your most expensive model? What does it cost per image?
2. How do throughput and latency compare for the same requests on GPUs, Inf2, or Graviton?
3. How much maintenance time do fixed shapes and ahead-of-time compilation add?
4. How long does each scaling step take, from acquiring an instance to downloading the image and loading the model?
5. How much startup time would including the Docker image in the AMI save?
6. Do the Neuron SDK, NKI, and Explorer support the operations and profiling your team needs?

> **Huahua's engineering note**
>
> Start the timer when you request more capacity and stop it when the new instance can process its first image. Measuring only download time can overstate the benefit of including an image in the AMI.
