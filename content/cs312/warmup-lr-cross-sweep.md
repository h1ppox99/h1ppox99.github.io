---
title: Warmup + LR cross-sweep
publish: true
date: 2026-09-23
description: How does warmup evolves when learning rate changes? How do they co-vary?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How does warmup evolves when learning rate changes? How do they co-vary?

Related experiments:
- [[cs312/warmup-sweep|Warmup sweep]]
- [[cs312/learning-rate-sweep|Learning rate sweep]]

> [!abstract] Experiment design
> - Sweep warmup at different learning rates :
> 	- Sweep learning rate at values $3e-4, 3e-3, 1e-2, 3e-2$ to cover a broad range, we will interpolate using quadratic function from there
> 	- Sweep warmup at $0.3%, 1%, 3%, 10% $ to cover the same range 

**Experiment key:** `warmup-lr-crosstuning-v1`
**Wandb run:**

**Expected result:** warmup time should be longer for larger learning rates 

**Reasoning:** the optimal learning rate at the beginning is defined by the data and the norm of early gradients, so the warmup should adjust the learning rate to this value all the time

## Results

![[cs312/plots/warmup-lr-crosstuning-v1-by-warmup-loss-summary.webp]]

![[cs312/plots/warmup-lr-crosstuning-v1-loss-summary-4.webp]]

![[cs312/plots/warmup-lr-crosstuning-v1-by-lr-loss-summary.webp]]

![[cs312/plots/warmup-lr-crosstuning-v1-lr-scaling.webp]]

*Caption:* 

**Observations**:

1. Optimal LR is independent of warmup
2. At a marginal level, longer warmups allow larger learning rates. The fitted optimum for $0.3\%$ is not trustworthy because the fit is bad. **False** 
3. The correct warmup time is independent of the learning rate, warmup should be chosen before learning rate.

**Interpretation** :
1. Warmup only affects the very first iterations. If done properly, it has no significant effect on the run.
2. False statement (see 25%)
3. Warmup is just used to avoid taking noisy steps at the very first iterations. Once the model is out from this zone and sharpness stabilizes, the influence of warmup is just of a few $\%$ on the learning rate, which is not significative.

> [!done] Conclusion
> - Warmup should be chosen before learning rate at a sufficiently high percentage (>1%).
> - Warmup has no significant effect on the optimal learning rate.
> - Larger warmup flattens the optimal learning rate fit though
