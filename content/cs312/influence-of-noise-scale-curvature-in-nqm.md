---
title: Influence of noise scale & curvature in NQM
publish: true
date: 2026-10-07
description: How are results affected by noise scale in the NQM? Especially
  scaling exponents.
assignment: 2
state: In progress
---

## Motivation and setup

> [!question]
> - How are results affected by noise scale in the NQM? Especially scaling exponents.
> - How are results affected by curvature in the NQM? Especially scaling exponents.

Related experiments:
- [[cs312/sgd-adam-and-rmsprop-in-nqm|SGD, Adam and RMSProp in NQM]]

> [!abstract] Experiment design
> - Repeat NQM experiments at several noise scales $\sigma$
> - Repeat NQM experiments with smaller curvature in 1D

## Results

![[cs312/plots/a2-p31c-noise.webp]]

**Observations**:

1. Noise scales:
	- SGD exponent stays *linear*.
	- Adam and RMSProp exponents decrease with noise and converge to *square root scaling* already at $\sigma=10$.
	- Loss errors in held-out prediction *decrease with noise* (expect Adam and RMSProp go up before down)
2. Curvature:
	- Curvature has little effect on scaling coefficient: *lower curvature → higher coefficient*
	- Curvature has unclear effect on loss errors (lower curvature → lower error for SGD and higher error for Adam and RMSProp.

**Interpretation** :

1. Noise scales:
	- SGD: $\sigma$ only scales the steady-state term → changes the constant, not the exponent. Larger $\sigma$ → smaller optimal LR → $\eta h$ small up to larger B → smaller gap
	- Adam/RMSProp: $\sqrt{v} \approx \sqrt{\mu^2 + \frac{\sigma^2}{B}}$ since mini-batch noise scales with $\sqrt{B}$. This gives two regimes:
		1. noise dominates $v$ → $\sqrt{v} \approx \sigma/\sqrt{B}$ → SGD with LR $\eta\sqrt{B}/\sigma$. Effective step size is already scaled with $\sqrt{B}$, so LR needs to be scaled by the remaining $\sqrt{B}$ to match the reduced number of steps.
		2. signal dominates $v$ → $\sqrt{v} \approx \mu$ → SGD with LR $\eta/\mu$. LR needs to be scaled by $B$ to match the reduced number of steps.
	- Gap up then down: noise ≈ signal at $B_\times \sim \sigma^2/(hw)^2$. $\sigma=1$: inside the source range (fit averages both regimes). $\sigma=10$: between 64 and 256 → fit on noise-dominated sources underpredicts the LR (0.056 vs 0.072). $\sigma \geq 100$: noise-dominated everywhere
2. Curvature:
	- Steady-state risk $\approx \eta c/(4B)$, independent of $h$ when $\eta h$ is small. Curvature sets the convergence rate $(1-\eta h)$ and the stability limit $\eta < 2/h$
	- Scalar drops the $h=10$ direction → limit 2 instead of 0.2 → SGD at B=256 has $\eta h = 0.16$ → linear rule holds (gap 26% → 1.5%)
	- Adam exponent closer to 1 (0.94–0.97): more signal-dominated (init var 2) → closer to the sign regime

> [!done] Conclusion 
> - Noise sets the Adam / RMSProp exponent: **square root** scaling once noise dominates $v$, already at $\sigma = 10$
> - SGD stays **linear** at every noise scale: $\sigma$ only changes the steady-state constant, not the exponent
> - Curvature sets the stability limit $\eta < 2/h$ → without the sharp direction the linear SGD rule holds at large batch size (gap 26% → 1.5%)
> - Removing it also pushes the Adam exponent closer to 1 (0.94–0.97) → more signal-dominated
