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
> - Sweep jointly warmup and LR over a broad range, interpolate the optimum with a quadratic fit

> [!prediction]- Prediction (written before the runs)
> **Expected result:** warmup time should be longer for larger learning rates 
>
> **Reasoning:** the optimal learning rate at the beginning is defined by the data and the norm of early gradients, so the warmup should adjust the learning rate to this value all the time

## Results

![[cs312/plots/warmup-lr-crosstuning-v1-by-warmup-loss-summary.webp]]

![[cs312/plots/warmup-lr-crosstuning-v1-loss-summary-4.webp]]

![[cs312/plots/warmup-lr-crosstuning-v1-by-lr-loss-summary.webp]]

![[cs312/plots/warmup-lr-crosstuning-v1-lr-scaling.webp]] 

**Observations**:

1. Optimal LR is independent of warmup
2. ~~At a marginal level, longer warmups allow larger learning rates~~ → **false**. The fitted optimum for $0.3\%$ is not trustworthy because the fit is bad.
3. The correct warmup time is independent of the learning rate, warmup should be chosen before learning rate.

**Interpretation** :
1. Warmup only affects the very first iterations. If done properly, it has no significant effect on the run.
2. Observation 2 does not hold (see 25%)
3. Warmup is just used to avoid taking noisy steps at the very first iterations. Once the model is out from this zone and sharpness stabilizes, the influence of warmup is just of a few $\%$ on the learning rate, which is not significative.

> [!done] Conclusion
> - Optimal LR is independent of warmup.
> - Warmup should be chosen before learning rate at a sufficiently high percentage (>1%).
> - It is best to think of warmup as a fixed number of steps (to initialize optimizer buffers cleanly for instance) rather than a percentage of the run.
