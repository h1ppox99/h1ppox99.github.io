---
title: Joint fit scaling law
publish: true
date: 2026-09-28
description: What scaling law do we obtain when scaling both model size and data
  size jointly? (similar to Chinchilla method 3)
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> 
> What scaling law do we obtain when scaling both model size and data size jointly? (similar to Chinchilla method 3)

> [!abstract] Experiment design 
>- Fit $L = E + AN^{-\alpha} + BD^{-\beta}$ on all default-recipe runs d4–d9 (bs 64, 1 epoch)
>- **New runs :** d9 at 20× params, d4 at 1.23B, d8 at 307M → 3 runs (+12 reused)

**Experiment key:** `joint-fit-cells-v1` and `chinchilla-scaling-v1`, `steps-matched-scaling-v1`, `scaling-laws-v1`, `data-scaling-d6-v1` (reused)

## Results

![[cs312/plots/joint-fit-v1.webp]]

**Observations**:

1. The joint fit is very clean across all 14 runs (rmse 0.007). The data exponent ($\approx 0.40$) is steeper than the model-size exponent ($\approx 0.23$).
2. Fits are very noisy as there is not much data to fit on.
3. IsoFLOP curves extracted from the fit suggest that :
	- compute-optimal tokens/param decreases with compute (28 → 9 from 0.25× to 16× d8)
	- *d8 is compute optimal for our baseline compute budget*.

**Interpretation** :

1. Not much intuition for why the scaling laws exist this way. 
2. Particular exponents are probably very noisy in our setting, but still provide useful insights.
3. Makes sense that the baseline setting chosen by instructors is close to the compute-optimal setting.

> [!done] Conclusion
> -  Model size and data scaling laws can be fit jointly.
> - Baseline run d8 is close to the compute-optimal setting.
