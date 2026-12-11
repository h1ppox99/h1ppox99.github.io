---
title: SGD, Adam and RMSProp in NQM
publish: true
date: 2026-10-06
description: How does the optimal learning rate evolve with batch size in the
  NQM setting for SGD, Adam and RMSProp?
assignment: 2
state: In progress
---

## Motivation and setup

> [!question]
> How does the optimal learning rate evolve with batch size in the NQM setting for SGD, Adam and RMSProp?

> [!abstract] Experiment design
> - Sweep LR at several small batch sizes using SGD on NQM (CPU runs) and fit a power law on the estimated optimal LR
> - Predict the optimal LR at larger batch sizes, then verify with a sweep
> - Repeat this for Adam and RMSProp
>
> **Setup** : dataset size is 8192 and weight initialization is $\mathcal{N}(0, 1)$ for $w_{0,1}$ and  $\mathcal{N}(0, .1)$ for $w_{0,2}$

## Results

![[cs312/plots/a2-p31a-sgd.webp]]

![[cs312/plots/a2-p31b-adam.webp]]

![[cs312/plots/a2-p31b-rmsprop.webp]]

![[cs312/plots/a2-p31b-compare.webp]]

**Observations**:

1. General scaling with batch size in the NQM:
	- Very stable curves (look alike for all batch sizes)
	- Loss for optimal LR increases with batch size : optimal batch size is 1
2. SGD:
	- *Linear* scaling (0.99 coeff)
	- Collapse at $\text{LR} \approx 2e-1$ for all batch size → when batch size leads optimal LR to go closer to 1, fitted scaling breaks down (+25% loss) 
	- Final loss is *low*: $3e-4$ and *stable* until breakdown.
3. Adam:
    - *Sublinear* scaling (0.89 coeff)
    - Curves degenerate at larger batch sizes → prediction of optimal LR noisy but loss prediction better (+10% loss)
    - Final loss is mid: $1e-3$ and *increases* with batch size.
4. RMSProp
	- *Sublinear* scaling (0.90 coeff)
	- Curves are well behaved and LR and loss predictions are very good (+1.5% loss) → **similar exponent does not mean similar transfer accuracy!**
	- Final loss is mid: $1e-3$ and *increases* with batch size (like Adam).

**Interpretation** :

1. General:
	- Paper eq. (4), $\eta h \ll 1$: loss $\approx e^{-2\eta h N/B} L_0 + \eta c/(4B)$ → depends only on $\eta/B$
	- Loss is mostly stable as we scale $\alpha$ with $B$ ($\frac{\alpha}{B} = \text{cst}$ and CV rate adapts to fewer steps). The little increase can be due to the term $\frac{1}{2-\alpha h_i}$ getting larger in the steady-state risk!
2. SGD:
	- $\alpha \propto B$ → fewer steps (÷B) and less noise per step (÷B) cancel exactly → linear scaling
	- Collapse once optimal LR becomes too large for the curvature: needs $\alpha h_{max} < 2$, unstable above $2/h_{max} = 2e-1$ in our case!
3. Adam:
	- See [[cs312/influence-of-noise-scale-curvature-in-nqm|Influence of noise scale & curvature in NQM]]. Balance between linear scaling in convergence-dominated setting and square root scaling in noise-dominated setting
	- Loss rises with B: larger B → more of the run is sign-like, which is worse here. Not a convergence issue 
	- Likely $\beta_1$ lag at 32 steps (unverified)
	- Momentum vs batch size: see [[cs312/momentum-and-batch-size-in-nqm|Momentum and batch size in NQM]]
4. RMSProp:
	- Same exponent as Adam, but optimal LR stays on trend (0.095 vs 0.088) → 1.5% gap. Transfer gap = LR miss × basin sharpness, not exponent
	- $\beta_1 = 0$: no averaging in the numerator, step always ≈ LR in size. See [[cs312/momentum-and-batch-size-in-nqm|Momentum and batch size in NQM]]

> [!done] Conclusion 
> - Optimal LR scales **linearly** with batch size for SGD and **sublinearly** for Adam and RMSProp (exponent ≈ 0.9)
> - SGD rule breaks once $\alpha h_{\max}$ approaches 2 → the stability limit, not the noise, caps the LR at large batch size
> - Similar exponents do not mean similar transfer: RMSProp predicts held-out LR and loss much better than Adam (+1.5% vs +10% loss)
