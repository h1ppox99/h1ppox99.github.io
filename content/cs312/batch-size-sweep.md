---
title: Batch size sweep
publish: true
date: 2026-09-23
description: How sensitive is the learning rate as an hyperparameter?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How sensitive is the learning rate as an hyperparameter?

> [!abstract] Experiment design
> Sweep warmup lengths : 5 values with 2x multiplier $(16, 32, 64, 128, 256)$

**Experiment key:** `batch-size-tuning-v1`
**Wandb run:** `kbaz29c7`

**Expected result:** U-shaped curve. Batch size is a sensitive hyperparameter. 

**Reasoning:** batch size directly controls the level of noise in the batch gradient updates. Larger batch size mean less noisy gradients and smaller batch size means more noisy gradients. An optimal batch size maintains a good balance between noise and signal in the gradient updates. Too small batch sizes will lead to unstable training at fixed LR, while too large batch sizes will lead to slow convergence as fewer steps are taken for the same compute.

**Question:** no idea what is worse between too small batch size or too large batch size. Since too low LR is worse, I guess too large batch size (which makes fixed LR to low) should be worse

## Results

![[cs312/plots/batch-size-tuning-v1-loss-summary.webp]]

*Caption:* loss curves + final loss values for sweep of batch size

**Observations**:

1. Lower batch sizes are better than larger batch sizes. Within the range of 16/32/64, the results are quite similar (within 0.01), but for larger batch sizes the performance drops much more significantly. 
2. Batch size has a **large effect on the warmup phase**, where *models with larger batch size consistently start with a more higher loss* (gap follows the same geometric relationship than batch sizes). They tend to catch up later kind of....

**Interpretation** :

1. There is two regimes identifiable. Until batch size 128, it looks like final losses are within range of LR noise. Indeed changing the batch size affects the optimal LR.
For larger batch sizes >256, the learning becomes noise limited?

2. Complicated to analyse. It is the same thing for different LR.

> [!done] Conclusion
> - In our setting batch size below 128 is fine.
> - Batch size is a sensitive hyperparameter, very likely because it is intertwined with the learning rate.
