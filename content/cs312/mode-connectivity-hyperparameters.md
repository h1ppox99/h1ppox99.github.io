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
> What hyperparameters influence results of mode connectivity? 

Related experiments:
- [[cs312/mode-connectivity|Mode connectivity]]

> [!abstract] Experiment design
> 
> - Reproduce mode connectivity with different LR ($\times 1/3, 3$) for specific points of the grid: $(0, 500), (50, 250), (100, 500), (1000, 500), (1000, 25), (250, 50)$
> - Reproduce mode connectivity with different batch size ($\times 1/4, 4$) for same points of the reduced grid
> - Explore learning rate schedulers for fixed $x=50, y=500$ and varying number of steps in wsd schedule ($25, 50, 100, 200$). 

**Experiment key:** `a3-mode-connectivity` (`--lr-mult 1/3`, `--lr-mult 3`, `--batch-mult 1/4`, `--batch-mult 4`, stages `cooldown-keep`, `cooldown`, `cooldown-measure`)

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
> Cooldown reduces improvement from averaging → the more important knob is the LR at the end which decides whether there is bouncing or not. It has no effect on divergent runs.
