---
title: Mode connectivity
publish: true
date: 2026-10-09
description: What causes training runs to fall into the same or different basins?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> - What are the different basins and minima of the loss landscape? 
> - How are they connected? 
> - What causes training runs to fall into the same or different basins?

> [!abstract] Experiment design
> - Shared prefix of $x$ updates at constant LR, then fork into 2 branches with different data orders for $y$ more updates, over an $(x, y)$ grid
> - Measure loss barrier along the linear interpolation between branches, the averaged model and the prediction ensemble
> - Finer interpolation curves for a few representative cells

## Results

### Weight averaging

![[cs312/plots/a3-mode-connectivity-barrier-vs-y.webp]]

![[cs312/plots/a3-mode-connectivity-interpolation-2.webp]]
### Weight averaging vs. prediction ensembling

![[cs312/plots/a3-mode-connectivity-avg-vs-ensemble.webp]]

![[cs312/plots/a3-mode-connectivity-grid-1.webp]]

**Observations**:

1. *Barrier*:
	- Barrier is an increasing function of $y$
	- Barrier grows large when $x$ is small ($\frac{y}{x}$ is large > 5)

> [!takeaway]
> Branches move to different basins when independent history dominates $\frac{y}{x} > 5$.

2. *Interpolation curves*:
	- Interpolation is symmetric in all cases → branches are *interchangeable* so symmetric in expectation
	- When $\frac{y}{x}$ is small, interpolation looks like a smooth U-curve

> [!takeaway]
> When $y$ is small models are in the same basin so averaging works well (like Polyak averaging). Gains can go up to 0.08 ($x$ =1000).

3. *Ensembling*:
	- Ensembling becomes stronger compared to weight averaging as $\frac{y}{x}$ increases (>1)
	- Ensembling becomes stronger than loss average as $\frac{y}{x}$ increases, but smaller effect than weight averaging though

*Math primer:* (log-concavity)
$$
-\log\left(\frac{p_1+p_2}{2}\right) \leq -\frac{\log(p_1)+\log(p_2)}{2}
$$

> [!takeaway]
> **Ensembling** gives a smaller loss (around -0.1) than simply averaging the loss. The gain is larger when the two distributions are more different (e.g., $\frac{y}{x}$ is large).

> [!takeaway]
> Averaging and ensembling perform similarly when $\frac{y}{x} \approx 1$, with ensembling dominating when it grows larger than 1. Gains from averaging over ensembling in the small regime gives small improvements only (0.01).
