---
title: Mode connectivity <> Hyperparameters
publish: true
date: 2026-10-12
description: What hyperparameters influence results of mode connectivity?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> - What hyperparameters influence results of mode connectivity? 

Related experiments:
- [[cs312/mode-connectivity|Mode connectivity]]

> [!abstract] Experiment design
> - Reproduce mode connectivity with LR $\times 1/3$ and $\times 3$ on a subset of the grid
> - Same with batch size $\times 1/4$ and $\times 4$
> - Vary the number of WSD decay steps at a fixed fork point

## Results

### Plots 

#### Learning rate

![[cs312/plots/a3-mode-connectivity-lr.webp]]

#### Batch size

![[cs312/plots/a3-mode-connectivity-bs.webp]]
#### Cooldown

![[cs312/plots/a3-mode-connectivity-cooldown-1.webp]]
### Observations and interpretations

#### Learning rate

- Effect of learning rate is uniform in both directions
- Different basins → larger LR cause larger barrier
- Same basins → larger LR cause deeper U-curve. Effect already visible with only $y=25$ at $x=1000$.

> [!takeaway]
> Learning rate has strong effect on mode connectivity, especially by worsening averaging for different basins (>+1 at (0, 500)). Smaller LR brings runs in the same basin. Moderate effect for runs in the same basin (compared to cooldown).

#### Batch size

- Effect of batch size is uniform in both directions like for LR
- Different basins → smaller BS causes larger barrier (*less* compared to LR, nearly no effect at $\frac{y}{x}=5$)
- Same basins → smaller BS cause deeper U-curve. (*more* compared to LR)

> [!takeaway]
> Batch size has little stronger effect than LR for basins and slightly less effect on divergent runs, with smaller batch size having the effect of larger LR.

#### Cooldown

> [!takeaway]
> Cooldown reduces improvement from averaging → the more important knob is the LR at the end which decides whether there is bouncing or not. For divergent runs it **raises** the barrier ($0.14 \to 0.20$).
