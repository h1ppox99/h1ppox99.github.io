---
title: Depth vs width
publish: true
date: 2026-11-01
description: "How should extra compute be spent from d8: depth or width?"
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - How should extra compute be spent from d8: depth or width?
> - Is $W \to \infty$ or $D \to \infty$ preferable? Which fixed ratio $W/D = \rho$ is best, and does it change with budget?

> [!abstract] Experiment design
> - Supplied ratio grid (no new runs): $D \in \{4, \dots, 10\}$, $W = \rho D$, $\rho \in \{16, 32, 64, 128, 256\}$
> - Best available loss vs estimated training FLOPs for every shape
> - Supplied parameter-matched extremes at LR $3e-3$ (no new runs): 1 block width 1280 vs 62 blocks width 192 vs d8 control

**Experiment key:** `a5-depth-width` (reused)

## Results

### Depth only vs width only

#### Predictions

- Scaling depth with fixed width costs not much FLOPs (proportional to depth) but gives lower loss
- Scaling depth can be effective for small increments of compute as we do not reach instability regimes
→ depth gives **exponentially more expressivity** to models per Architectures

- Width scaling cost more FLOPs (for multiplicative factors of width) but performance only improves mildly
- Scaling width is less effective when going away from the optimal depth/width ratio, but maintaining the optimal ratio is crucial 
→ scaling width is not very useful to get more expressivity

Overall:
- scaling depth helps obtain better expressivity but makes training more unstable and complicated to optimize
- scaling width helps make the model more robust and training more stable, but does not help much with expressivity
#### Plots

![[cs312/plots/a5-depth-width-directions.webp]]

#### Takeaway

> [!takeaway]
> Scaling depth is slightly more effective than scaling width when extrapolating ($2 \times \approx 0.02$ gain). There is no significant difference when increasing budget by less than $1.5 \times$ (within noise).

### Infinite width vs infinite depth

#### Predictions

Before lecture:
- Both can express the same class of functions
- For training and optimization reasons, infinite width networks are preferable (NTK-limit, lazy learning), infinite depth networks are more unstable and harder to train
After lecture:
- infinite depth networks are more expressive 
#### Plots

![[cs312/plots/a5-depth-width-direction-gap.webp]]

![[cs312/plots/a5-depth-width-direction-gap-steps.webp]]

![[cs312/plots/a5-depth-width-limits.webp]]

> From a base config, the y-axis gives the loss difference between scaling width at fixed depth and scaling depth at fixed width.
#### Takeaway

- Depth and width scaling behave very similarly (within noise)
- Only at larger starting basis (larger depth and width), it seems that depth scaling is more effective than width scaling (few points though)

> [!takeaway]
> Depth and width scaling are comparable. Most important is to maintain the optimal ratio $W/D \approx 64$.

### Best aspect ratio

#### Predictions

- Best ratio is about $\frac{W}{D}=64$. 
- Basin is more or less flat though (cf. Architectures)
#### Plots

![[cs312/plots/a5-depth-width-isoflops.webp]]

![[cs312/plots/a5-depth-width-isoflops-table.webp]]

#### Takeaway

> [!takeaway]
> Best ratio is at $\frac{W}{D} \approx 50$. Basin is pretty wide, as loss grows as a factor of $\log_2^2(\frac{\frac{W}{D}}{50}) \times 0.01$ .

### Extra wide vs. skinny limit

#### Predictions

- Extra deep network is more expressive
- Extra shallow network cannot build important patterns like induction heads → much higher loss
#### Plot

![[cs312/plots/a5-depth-width-extremes-table-1.webp]]

#### Takeaway

> [!takeaway]
> Extra shallow network underperforms extra deep networks.
