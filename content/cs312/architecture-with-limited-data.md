---
title: Architecture with limited data
publish: true
date: 2026-11-16
description: Does extra stored capacity (MoE) or saved capacity (looping) change
  loss at the same active compute?
assignment: 6
state: Done
---

## Motivation and setup

> [!question]
> - Does extra stored capacity (MoE) or saved capacity (looping) change loss at the same active compute?
> - Does scaling parameters keep paying off when unique data is fixed (30k DNA chunks)? 
> - How do selected epochs and compute move with size?
> - Which architecture is most data efficient at a fixed parameter budget?

Related experiments:
- [[cs312/data-repetition-scaling-laws|Data repetition scaling laws]]
- [[cs312/moe-router-improvements|MoE router improvements]]
- [[cs312/number-of-loops-and-performance|Number of loops and performance]]
- [[cs312/depth-vs-width|Depth vs width]]

> [!abstract] Experiment design
> - **Parameter scaling law:** sweep d4–d10 (LR, WD, epochs tuned per size, seed 42) 
> - **MoE:** d8, 4 experts, learned top-1, quantile balancing, 32 epochs, WD 3.2 + sweep 3 LR
> - **Looping:** prelude + shared core $\times 6$ + coda

## Results

### Parameter scaling

> [!prediction]- Prediction (written before the runs)
> - Loss should decrease using a power law
> - DNA setting is noisier than language setting

#### Plots

![[cs312/plots/parameter-scaling-loss.webp]]

- Loss decreases from d4 to d9
- Large noise after d6 → hard to confirm trend + non-monotonic → $L_\infty$ not identified
- d4 → d10 gain is 0.01 level → strongly diminishing returns

![[cs312/plots/parameter-scaling-epochs.webp]]

- Selected epochs alternate between 16 and 32 → no size trend
- d8: 16 and 32 epochs tied within seed noise, 8 and 64 clearly worse → flat optimum decided by noise
- Selected WD also jumps around ($0.8$ to $3.2$)

![[cs312/plots/parameter-scaling-compute.webp]]

- Compute grows $\propto N \times$ epochs, so it only follows size up to a factor 2 set by the epoch choice.
#### Takeaway

> [!takeaway]
> With fixed unique data, more parameters help with strongly diminishing returns and the floor cannot be read off the fit.

> [!takeaway]
> Optimal epoch count sits on a flat basin between 16 and 32 epochs → per-size selection is noise.

### MoE

> [!prediction]- Prediction (written before the runs)
> - Using more capacity with same number of activated parameters should not help as much as in language. There is less factual reckoning in DNA sequences compared to language hence the need for additional MLP storage is less. Using an MoE just limits tokens seen by a given expert.

#### Plots

![[cs312/plots/moe-lr-sweep.webp]]

- Smallest LRs overfits during cooldown
#### Takeaway

> [!takeaway]
> MoEs do not help in the data-constrained regime.

### Looping

#### Plots

![[cs312/plots/loop-lr-sweep.webp]]

#### Takeaway

> [!takeaway]
> Looping can recover nearly full performance of a larger model.

> [!takeaway]
> Looping does not overfit despite smaller LRs, actually those help!
