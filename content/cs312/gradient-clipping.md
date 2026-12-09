---
title: Gradient clipping
publish: true
date: 2026-09-28
description: How does gradient clipping influence performance and warmup behavior?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> 
> How does gradient clipping influence performance and warmup behavior?

> [!abstract] Experiment design
> **New run :** baseline with gradient clipping at $0.1$ (vs $1.0$ default) → 1 run. No-clip only at warmup 0, see No warmup runs

**Experiment key:** `gradient-clipping-v1`

## Results

![[cs312/plots/gradient-clipping-v1.webp]]

**Observations**:

1. Gradient clipping has no significant effect on final eval loss (+0.002, within noise)
2. The clip at 1.0 is only active for the first ~30 steps. After ~500 steps the pre-clip gradient norm settles at ≈ 0.12, so a clip at 0.1 is active on almost every step, but it only rescales the gradient by ~20%.
3. Gradient clipping deletes gradient norm spikes (step $\sim 2800$)
4. Clipping at 0.1 is slightly *better* early on and slightly worse afterwards. 
5. Weight norms are identical to the baseline.

**Interpretation** :
1. After warmup, the clip factor $0.1/|g|$ is nearly constant (≈ 0.8–1), so clipping is almost a constant rescale that Adam removes.
2. Only step-to-step variation in the factor matters → affects early training and spikes.

> [!done] Conclusion
> - Gradient clipping is an *insensitive* knob on d8: at 1.0 it only acts during warmup, and even a tight clip at 0.1 does not change the result
> - Constant rescales are removed by Adam
