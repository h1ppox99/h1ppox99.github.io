---
title: Momentum and batch size in NQM
publish: true
date: 2026-10-07
description: What does each momentum term (first and second order) do in NQM?
  What happens at low and large batch sizes?
assignment: 2
state: In progress
---

## Motivation and setup

> [!question]
> - What does each momentum term (first and second order) do in NQM? What happens at low and large batch sizes?

Related experiments:
- [[cs312/sgd-adam-and-rmsprop-in-nqm|SGD, Adam and RMSProp in NQM]]

> [!abstract] Experiment design
> - Sweep momentum parameter $\mu$ for SGD and similarly sweep $\beta_1$ for Adam (with $\beta_2$ fixed at 0.95). Do both at low batch size (16) and large batch size (256). Compare curves and losses.

## Results

![[cs312/plots/a2-p31d-momentum.webp]]

**Observations**:

*Benefit of momentum vs. batch size:*
- for SGD, momentum is not beneficial at small batch size and detrimental at large batch size → very large oscillations in the loss
- for Adam, momentum is not beneficial at small batch size (and hurts for large $\beta_1 > 0.9$) and *beneficial* at large batch size for $\beta_1 < 0.9$ → clean learning curves with no oscillations

**Interpretation** :

-  small BS → noise-dominated, large BS → near-deterministic (convergence-dominated)
- SGD, small B: momentum ≈ SGD with effective LR $\eta/(1-\mu)$ → tuning LR removes any gain (tuned $\eta/(1-\mu) \approx 0.0093$ for all $\mu$)
- SGD, large B: $\mu=0.9$ is *underdamped* in both directions ($\mu > (1-\sqrt{\eta h})^2$) → oscillates
- Large BS : tradeoff for momentum as higher momentum reduces noise but hurts as number of steps is reduced → optimal momentum

- Why maximum $\beta_1$ in Adam? → need $\beta_1 < \sqrt{\beta_2}$ (≈ 0.975), else $m$ remembers a large gradient $\sqrt{v}$ has forgotten → $m/\sqrt{v}$ blows up. 
- Adam worse than SGD overall: noise is isotropic ($C=I$), so $v$ measures noise, not curvature (paper uses $C=H$)

> [!done] Conclusion 
> - Small batch size: momentum gives **no gain** for SGD or Adam → it only rescales the effective LR $\eta/(1-\mu)$
> - Large batch size: SGD momentum **hurts** (underdamped oscillations) while Adam momentum **helps** for $\beta_1 < 0.9$
> - **Intuition** for the upper limit on $\beta_1$: $m$ must not outlive $\sqrt{v}$ ($\beta_1 < \sqrt{\beta_2}$) → not tested here
