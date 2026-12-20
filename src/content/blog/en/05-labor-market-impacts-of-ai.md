---
title: "The Impact of AI on the Labor Market: A New Measure from 'Theoretical Capability' to 'Observed Exposure'"
description: "Anthropic compares Claude usage across occupations with US unemployment data and the rate at which young workers enter new jobs."

pubDate: 2026-03-17
updatedDate: 2026-11-16
tldr:
  - "Only some tasks that AI could speed up appear frequently in Claude usage data."
  - "Unemployment did not rise significantly in high-exposure occupations, but the rate at which 22–25-year-olds entered those jobs fell."
audience:
  - "Job seekers, employers, and researchers interested in how AI affects hiring and careers"

category: "Industry Pulse"
tags: ["Anthropic","AI","Research"]

image: "/blog/05-labor-market-impacts-of-ai/title_image.webp"
showToc: true
---
Imagine a company that uses AI for routine support requests. It keeps the entire team but hires just two new people this year. The unemployment rate might barely budge. To see whether it’s getting harder to start a career in support, you also need to track who gets hired.

> Original source: [Labor market impacts of AI: A new measure and early evidence](https://www.anthropic.com/research/labor-market-impacts) (Massenkoff & McCrory, 2026) \[English\]

> **Huahua in one sentence**
>
> Meow! Can AI answer emails? Is the company still hiring? Those are two different questions.
>
> **Huahua's engineering note**
>
> Check the denominator when you see an exposure score of 75%. It tells you how much of the work involves AI. It doesn’t mean three out of four workers will lose their jobs.

## Why study AI and jobs again?

Identifying tasks that technology could change is easier than predicting who will lose a job. The past two decades offer a few examples.

- **Offshoring risk**: Studies once estimated that about 1/4 of US jobs were highly "offshorable," but ten years later, employment in most of these occupations still grew steadily.
- **Government employment forecasts**: The Department of Labor's occupational growth forecasts, while generally correct in direction, were practically not much better than "extrapolating past trends."
- **The effects of major shocks are hard to untangle**: The true impact of industrial robots and the "China shock" on the labor market is still debated in academia today.

The researchers want a measure they can update as AI use changes, so they can track different occupations and groups over time.

## The Core of the Study: From "Theoretically Capable" to "Actually Used"

Most labor studies focusing on AI share a key concept: **exposure**. Simply put, it refers to how many tasks in a job can theoretically be handled by AI.

The common approach is:

- First, break jobs down into tasks;
- Assess whether each task can be assisted by AI or fully automated;
- Then aggregate these to determine exposure at the occupational level.

This study continues this line of thought but introduces a critical practical consideration:
**It looks not just at "whether AI is theoretically capable," but also at "whether people are actually using AI to do it."**

Specifically, the study combines three types of data:

- **O\*NET Task Database**: Lists about 800 US occupations and their respective tasks.
- **Anthropic's internal usage data (Anthropic Economic Index)**: What tasks are actually completed using Claude, and in what contexts.
- **Eloundou et al. (2023) task automatability metric β**:
  - β = 1: LLMs alone can double the speed of a task.
  - β = 0.5: Requires additional tooling (e.g., retrieval, image processing).
  - β = 0: Even with LLMs, the task would still take more than half its usual time.

The study finds that this "theoretical capability" is highly correlated with "actual usage":
**97% of tasks observed in actual usage fall within the scope of tasks that can theoretically be accelerated by AI (β = 0.5 or 1).**

## Observed Exposure: A Risk Metric Closer to Reality

To calculate **observed exposure**, the authors select tasks that language models could speed up and that appear frequently in Claude’s usage records. They exclude conversations unrelated to work.

Two factors determine how much each task counts. How much did AI do? A human working with AI receives half the weight of full automation. How much of the workday does the task take? Even a fully automated task contributes little to the occupation’s score if it only takes a few minutes a day.

Looking at the chart results (Original Figure 2):

- ![Illustration of the gap between AI theoretical capability and actual usage across different occupational categories](/blog/05-labor-market-impacts-of-ai/Theoretical%20capability%20and%20observed%20exposure.webp)

- In "Computer and Mathematical Occupations" and "Office and Administrative Support Occupations":
  - The proportion of tasks that can theoretically be handled by LLMs is over 90%;
  - However, **the tasks actually observed to be covered by AI currently stand at only around 30%**.
- That is to say, **there is still a large unrealized gap between AI's "theoretical capability" and "actual penetration."**

## Which Jobs Are Currently Most "Exposed" to AI?

In occupational rankings (Original Figure 3), the group currently observed to have the highest AI exposure largely aligns with our intuition:

- ![Illustration of the top ten occupations with the highest AI exposure](/blog/05-labor-market-impacts-of-ai/Most%20exposed%20occupations.webp)

- **Computer Programmers**: About 75% of tasks covered by AI.
- **Customer Service Representatives**: Widely implemented through APIs and automated workflows.
- **Data Entry Keyers**: Tasks involving reading documents and inputting data are highly automatable (about 67%).

On the other end of the spectrum, **about 30% of workers are in occupations with almost zero AI coverage**, including:

- Cooks
- Motorcycle Mechanics
- Lifeguards
- Bartenders
- Dishwashers
- Fitting Room Attendants

These occupations share two commonalities:

- Tasks heavily rely on physical manipulation or face-to-face interaction;
- Or they appear with extremely low frequency in current AI usage data.

From this, a key point emerges:
**The jobs most deeply affected by AI currently are still knowledge and service jobs primarily focused on "text and information processing," rather than purely physical labor.**

## Who Are the Workers in High-Exposure Occupations?

The authors then link observed exposure with the 2024–2034 occupational employment growth projections released by the US Department of Labor in 2025, as well as demographic characteristics.

### The Relationship Between Employment Growth Projections and Exposure

The researchers compared occupations, giving more weight to those with more workers. **A 10 percentage point difference in observed exposure corresponded to about 0.6 percentage points lower projected employment growth for the more exposed occupation.**

The relationship was less clear when the researchers used only Eloundou’s theoretical measure, β. These are forecasts. They can’t establish that AI has already cost people jobs.

![Scatter plot of the relationship between occupational exposure and 2024–2034 projected employment growth rate](/blog/05-labor-market-impacts-of-ai/%20BLS%20projected%20employment.webp)

### Differences Between High-Exposure and Zero-Exposure Groups (Original Figure 5)

Using Current Population Survey (CPS) data from August–October 2022, the authors compared:

- **Workers in the top quartile of exposure**
- **The 30% of workers with zero AI coverage**

The two groups have distinct demographic differences:

- The high-exposure group:
  - Has a female proportion about 16 percentage points higher.
  - Has a white proportion 11 percentage points higher, and the Asian proportion is nearly doubled.
  - Has an average wage about 47% higher.
  - Has a graduate degree proportion about 4 times that of the zero-exposure group.

This brings up a very important, yet often overlooked, fact:

> **The occupations currently most susceptible to AI impact are often higher-paying, higher-educated, predominantly white-collar jobs, rather than the low-wage workers traditionally considered most vulnerable.**

![Demographic and wage differences between high AI exposure and zero exposure workers](/blog/05-labor-market-impacts-of-ai/%20Differences%20between%20high%20and%20low.webp)

## Which Metrics Reveal the True Impact of AI?

Many existing studies look at:

- Changes in occupational structure (how the proportion of different occupations shifts)
- The number of job openings
- Employment numbers across different age groups or industries

This study chose to **focus on unemployment rates**, for straightforward reasons:

- If someone is unemployed, it means they are actively looking for work but temporarily cannot find any;
- This captures the essence of "economic harm" more closely than merely looking at job openings or total employment;
- Even if a highly exposed occupation sees a decrease in job openings, workers might be absorbed by other related occupations, which may not directly reflect in aggregate employment figures.

The authors' hypothesis is:
**If AI truly brings a "harmful" labor market impact, we should see a noticeable and sustained increase in the unemployment rates of certain highly exposed groups.**

The Current Population Survey is well-suited for this analysis because unemployed respondents report the occupation and industry of their last job, which can be used to track the unemployment status of specific occupational cohorts.

## Early Results: No "Mass Unemployment" Seen Yet, but Youth Hiring Shows Signs of Slowing

The authors then merged observed exposure with CPS unemployment data since 2016 to test several key questions.

### 1. Has the unemployment rate for highly exposed workers risen significantly?

- Define the "treatment group" as workers in the top 25% of occupational exposure, and the "control group" as the 30% of workers completely uncovered by AI.
- Using a difference-in-differences approach to observe:
  - Whether there was a systematic change in the unemployment gap between the two groups before and after the release of ChatGPT (around late 2022).

The findings:

- During COVID, workers with more physical contact and lower AI exposure saw a sharp rise in unemployment (which aligns with intuition).
- Afterward, the unemployment trends of both groups were roughly parallel;
- Post-ChatGPT, the unemployment rate of the high-exposure group **rose slightly, but it was statistically insignificant**.

In plain language:

> **To date, there is no clear evidence that "AI is causing mass unemployment in high-exposure occupations."**

According to the confidence intervals, if:

- The unemployment rate for the high-exposure group rose by about 1 percentage point, this framework could roughly detect it;
- If a "white-collar Great Recession" occurred—such as the high-exposure group's unemployment rate doubling from 3% to 6%—it should clearly reflect on the chart.

But current data shows that such a massive jump has not happened.

![Comparison of long-term unemployment rate trends between high-exposure and zero-exposure occupation workers](/blog/05-labor-market-impacts-of-ai/Trends%20in%20the%20unemployment.webp)

### 2. Is it harder for young people to enter high-exposure occupations?

Previous work by Brynjolfsson et al. (2025) found a 6–16% decline in employment of 22–25-year-olds in high-exposure occupations, seemingly driven by **slower hiring rather than increased firing**.

This study first checks the unemployment rate of youth in high-exposure occupations and finds:

- **The unemployment rate itself is quite stable, with no evident deterioration.**

However, unemployment rates may not capture the whole picture, especially:

- Some young people might exit the labor market entirely or stay in old jobs instead of looking for new jobs while unemployed.

To look more directly at "entry opportunities," the authors used the longitudinal panel structure of the CPS to calculate:

- The proportion of 22–25-year-old young workers **switching jobs or starting new employment in high-exposure vs. zero-exposure occupations** across different months.

Starting in 2024, the graph shows a clear divergence (Original Figure 7):

- The probability of entering a low-exposure occupation remained steady at around 2% per month;
- The probability of entering a high-exposure occupation fell by about 0.5 percentage points;
- Cumulatively, **after ChatGPT, the "inflow rate" of young people into high-exposure occupations declined by roughly 14% (compared to 2022).**

This pattern is consistent with the hiring slowdown Brynjolfsson and colleagues reported. The cause remains uncertain. Some young people may have returned to school or changed industries, and survey responses can miss job changes.

![Changes in job opportunities for 22–25-year-old young workers entering high-exposure and zero-exposure occupations](/blog/05-labor-market-impacts-of-ai/%20New%20job%20starts%20among%20workers%20.webp)

## What can we do with these findings?

Programmers, support staff, and data entry workers use AI in different ways. Across these jobs, unemployment can stay flat even as newcomers find it harder to get in. Here are the questions I’d take away from the study.

### What should policymakers track?

Track the share of young workers entering each occupation every month alongside overall unemployment. If access keeps narrowing, consider transition subsidies, training for recent graduates, and changes to vocational and university courses. Update the usage data regularly and let independent researchers repeat the analysis where possible.

### How might employers redesign jobs?

Return to the support team in the opening example. When AI handles routine replies, who deals with complaints, settles disputes between departments, and takes responsibility for decisions? If new hires used to learn the product by answering simple questions, they now need other opportunities to practice and get feedback.

### What can workers and job seekers try?

List the tasks you do in a typical day. Try AI on one repetitive task and record what time you save and what you have to redo. Early in your career, practice checking sources, clarifying requests, and explaining decisions. Those skills travel well across roles.

The researchers can update this measure as tools and habits change. In the next round of data, I’d look for two things. Is unemployment rising persistently in highly exposed occupations? Is the share of 22–25-year-olds entering those jobs recovering?

Original Link:
**Massenkoff, M. & McCrory, P. (2026). Labor market impacts of AI: A new measure and early evidence.**
URL: [www.anthropic.com](https://www.anthropic.com/research/labor-market-impacts)

## What to read next

- For product-usage evidence about the continuing value of domain expertise, read the [Anthropic agentic coding study](/en/blog/26-anthropic-agentic-coding-expertise/).
- For changes in software work, compare [vibe coding, AI IDEs, and code agents](/en/blog/01-note-to-self/) with [AI software development environment selection](/en/blog/89-ai-powered-software-development-environments/).
