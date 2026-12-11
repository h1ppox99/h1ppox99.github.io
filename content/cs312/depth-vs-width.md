---
title: Depth vs width
publish: true
date: 2026-11-01
description: How to scale depth and/or width when increasing budget from the
  standard recipe?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - How to scale depth and/or width when increasing budget from the standard recipe?
> - What is preferable between the infinite width or infinite depth regime? 
> - Which aspect ratio $W/D = \rho$ is best, and does it change with budget?

> [!abstract] Experiment design
> - Sweep depth × width-to-depth ratio
> - Infinite limit comparisons: 1 very wide block vs 62 narrow blocks vs d8 control

## Results

### Depth only vs width only

> [!prediction]- Prediction (written before the runs)
> - Scaling depth with fixed width costs not much FLOPs (proportional to depth) but gives lower loss
> - Scaling depth can be effective for small increments of compute as we do not reach instability regimes
> → depth gives **exponentially more expressivity** to models per Architectures
>
> - Width scaling cost more FLOPs (for multiplicative factors of width) but performance only improves mildly
> - Scaling width is less effective when going away from the optimal depth/width ratio, but maintaining the optimal ratio is crucial 
> → scaling width is not very useful to get more expressivity
>
> Overall:
> - scaling depth helps obtain better expressivity but makes training more unstable and complicated to optimize
> - scaling width helps make the model more robust and training more stable, but does not help much with expressivity

#### Plots

![[cs312/plots/a5-depth-width-directions.webp]]

#### Takeaway

> [!takeaway]
> Scaling depth is slightly more effective than scaling width when extrapolating ($2 \times \approx 0.02$ gain). There is no significant difference when increasing budget by less than $1.5 \times$ (within noise).

### Infinite width vs infinite depth

> [!prediction]- Prediction (written before the runs)
> Before lecture:
> - Both can express the same class of functions
> - For training and optimization reasons, infinite width networks are preferable (NTK-limit, lazy learning), infinite depth networks are more unstable and harder to train
> After lecture:
> - infinite depth networks are more expressive 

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

> [!prediction]- Prediction (written before the runs)
> - Best ratio is about $\frac{W}{D}=64$. 
> - Basin is more or less flat though (cf. Architectures)

#### Plots

![[cs312/plots/a5-depth-width-isoflops.webp]]

![[cs312/plots/a5-depth-width-isoflops-table.webp]]

#### Takeaway

> [!takeaway]
> Best ratio is at $\frac{W}{D} \approx 50$. Basin is pretty wide, as loss grows as a factor of $\log_2^2(\frac{\frac{W}{D}}{50}) \times 0.01$ .

### Extra wide vs. skinny limit

> [!prediction]- Prediction (written before the runs)
> - Extra deep network is more expressive
> - Extra shallow network cannot build important patterns like induction heads → much higher loss

#### Plot

![[cs312/plots/a5-depth-width-extremes-table-1.webp]]

#### Takeaway

> [!takeaway]
> Extra shallow network underperforms extra deep networks.
