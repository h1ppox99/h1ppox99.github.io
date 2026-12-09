---
title: Adam hyperparams + batch size cross-sweep
publish: true
date: 2026-09-24
description: How to adjust Adam hyperparameters when changing the batch size?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How to adjust Adam hyperparameters when changing the batch size?

Related experiments:
- [[cs312/batch-size-sweep|Batch size sweep]]
- Batch size + LR cross-sweep

> [!abstract] Experiment design
> - **Known** : when batch size increases, the LR should be increased, with $\eta^* = 1.11\cdot10^{-3}\, B^{0.32}$ (a bit less than $\sqrt{}$, see Batch size + LR cross-sweep)
> - **New runs** : d8 model, 614M tokens, everything else at defaults
> 	- Batch size $B \in \{16, 32, 64, 128\}$ (256 was poor in [[cs312/batch-size-sweep|Batch size sweep]])
> 	- LR set per batch size from the power law above, rounded to 2 s.f. : $\eta = 2.7\cdot10^{-3}, 3.4\cdot10^{-3}, 4.3\cdot10^{-3}, 5.3\cdot10^{-3}$ for $B = 16, 32, 64, 128$
> 	- $1-\beta_1$ and $1-\beta_2$ scaled together by $0.5\times, 1\times, 2\times$ around the defaults $(0.1, 0.05)$, so $1-\beta_2 = (1-\beta_1)/2$ always : $(\beta_1, \beta_2) \in \{(0.95, 0.975), (0.9, 0.95), (0.8, 0.9)\}$
> 	- Total : *12 runs* (3 betas × 4 batch sizes). Default betas are rerun too, since earlier runs used $\eta = 3\cdot10^{-3}$ for every batch size → no runs reused
> 

**Experiment key:** `batch-betas-crosstuning-v1`

**Expected result:** as batch size increases, the optimal betas should decrease

**Reasoning:** batch size controls the noise of gradients, and betas control the momentum of the optimizer. Higher betas add more regularization to the momentum computations. Higher batch size should allow to decrease the regularization as there is less noise, so that the estimate of momentum are more accurate.

## Results

![[cs312/plots/batch-betas-crosstuning-v1-loss-summary.webp]]

**Observations**:

1. Momentum parameters of AdamW are *not very sensitive hyperparameters* : only 0.01 changes between losses. 
2. Momentum parameters have most influence at extreme batch sizes : more influence on high batch sizes > 128.
3. Higher betas slow early training at every batch size but the gap closes by the end.

**Interpretation** :
1. Expected : having small influence on optimizer behavior + AdamW has strong hyperparameter defaults
2. At high batch size, the tradeoff between noise and momentum is more pronounced, so the influence of betas is more pronounced.
3. A longer averaging window adapts more slowly early on, when the gradient statistics change fast. That explains the early lag.

> [!done] Conclusion
> - Momentum parameters are not very sensitive, apart at extreme batch sizes (OOM 0.01 changes)
> - Higher betas slow down early training
