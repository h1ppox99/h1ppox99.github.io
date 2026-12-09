---
title: Extra deep looping
publish: true
date: 2026-11-01
description: How does loss extrapolate as the core is looped many more times?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - How does loss extrapolate as the core is looped many more times? 
> - How to improve a depth 20 looped model?

Related experiments:
- [[cs312/number-of-loops-and-performance|Number of loops and performance]]
- [[cs312/signal-propagation-in-looped-models|Signal propagation in looped models]]

> [!abstract] Experiment design
> - Prelude + 1 core + coda, train a series of inner loop counts, extrapolate to $\geq 18$ applications
> - Own designs for the depth 20 architecture

**Experiment key:** `looping`

## Results

### Loss vs loop count

#### Plots

![[cs312/plots/looping-ladder.webp]]

![[cs312/plots/looping-ladder-scaling.webp]]

#claude-draft
- Loss improves with loop count but **saturates**: $R = 18$ is no better than $R = 6$ for both boundaries → power-law fit on $R \le 6$ is too optimistic
- Norm + injection below identity at every $R$, gap opens with $R$
- Lens loss entering the coda keeps dropping with $R$, model loss barely moves → extra passes take over the coda's work instead of adding new work

#### Takeaway

#claude-draft

> [!takeaway]
> Looping one block more does not buy capacity: fixed parameters cap the loss, extra passes only move work from the coda into the loop.

### Designs for depth 20

#### Predictions

**Reference**: [paper](https://arxiv.org/pdf/2502.05171v2)

- Train using a *random loop count* (sampled from a log-normal Poisson distribution) to enhance performance when scaling up recurrent depth at test time.
- Use truncated back-propagation on the last $k$ iterations of the loop

**Critical things to consider**:
- Every iteration of the recurrence block increases *token correlation*, mixing the sequence until collapse.
#### Plots

![[cs312/plots/looping-ladder-fixed-point.webp]]

![[cs312/plots/looping-ladder-passes.webp]]

#claude-draft
- *Identity boundary*: stream grows linearly, constant write per pass → relative update $\sim 1/t$, late passes ≈ identity map → wasted passes
- *Norm + injection*: stream RMS flat, update shrinks geometrically → converges to a **prompt-dependent fixed point** by pass ~10, lens loss flat after
- Token collapse (predicted) only at init, **not after training** → training undoes the mixing
- Learned injection scale on a normalized prelude: no change; fixed per-pass rotation of the core (no new parameters): no change

#### Takeaway

#claude-draft

> [!takeaway]
> At depth 20 the boundary map decides whether extra passes are wasted (identity, stream keeps growing) or settle (norm + injection, fixed point). Neither adds capacity beyond ~6-10 passes.
