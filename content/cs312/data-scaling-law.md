---
title: Data scaling law
publish: true
date: 2026-09-27
description: How does loss scales with the amount of data?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How does loss scales with the amount of data?

> [!abstract] Experiment design
> - **Previous runs :** two d6 runs at $20 \times$ and $48 \times$ (from the fixed data amount scaling)
> - **New runs :** run d6 with additional token counts $96/192 \times$  and plot scaling with respect to data size. 

**Experiment key:** `data-scaling-d6-v1` and `chinchilla-scaling-v1`, `scaling-laws-v1` (reused d6 runs)

**Expected result:** performance increases with more data (Chinchilla argues for a $D^{-0.5}$ scaling asymptote) 

**Reasoning:** literature sources

## Results

![[cs312/plots/data-scaling-d6-v1-1.webp]]

**Observations**:

1. Data scaling shows a very clean power law with predicts held out run $192 \times$ tokens accurately.
2. Scaling factor is around $-0.5$ as predicted by Chinchilla.
3. Irreducible loss is around 2.79, so lower than the baseline run.

**Interpretation** :

 

> [!done] Conclusion
> - Model performance scales well under the baseline setting with more data
> - Scaling factor is around $-0.5$
