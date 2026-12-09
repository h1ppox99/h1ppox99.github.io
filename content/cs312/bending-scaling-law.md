---
title: Bending scaling law
publish: true
date: 2026-09-25
description: How can we obtain different slopes for scaling laws? How do scaling
  laws look like on the data scaling axis?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How can we obtain different slopes for scaling laws? How do scaling laws look like on the data scaling axis?

Related experiments:
- [[cs312/scaling-law-attempt|Scaling law attempt]]

> [!abstract] Experiment design
> - **New runs** : fix the data amount at $20 \times$ the number of parameters (non-embedding) like it the case for the baseline d8 model. Run from d4 to d9, with held out prediction before hand for d9
> - **New runs :** after initial runs, we suspect runs for smaller depths are undertrained because of too-high batch size so we adjust the batch size to make the number of steps roughly equal across runs. See batch size for each depth on plot legend.

**Experiment key:** `chinchilla-scaling-v1` and `steps-matched-scaling-v1`

**Expected result:** scaling trend will be steeper when scaling data together with model size

**Reasoning:** less performance on smaller depths and more on larger ones → steeper scaling law

## Results

### Early predictions

![[cs312/plots/chinchilla-scaling-v1-baseline.webp]]

![[cs312/plots/steps-matched-scaling-v1-comparison.webp]]

### Final plots

![[cs312/plots/chinchilla-scaling-v1-baseline-1.webp]]

![[cs312/plots/steps-matched-scaling-v1-comparison-1.webp]]

**Observations**:

1. $20\times$ scaling with fixed batch size :
	- Scaling trend is much steeper compared to fixed token amount, though held-out predictions for d8 are *incorrect*
	- Matching step counts yields significantly better performance for smaller depths
2. $20\times$ scaling with adapted batch size :
	- Scaling trend is still *steeper* than fixed token amount and held out predictions for d8/d9 are *correct*.
	- Scaling trend is much more promising, with irreducible loss around 0.6 as data scales with model size. 

**Interpretation** :
1. 
	- Runs for smaller depth are undertrained because of too large batch size, breaking the scaling law trend.
2. 
	- Scaling data with model size yields much better long term performance and a much steeper scaling law trend.

> [!done] Conclusion
> - Scaling data with model size yields steeper scaling laws 
> - Proper tuning of small depth runs is critical to obtain correct scaling law trends
