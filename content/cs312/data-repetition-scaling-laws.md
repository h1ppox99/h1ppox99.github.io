---
title: Data repetition scaling laws
publish: true
date: 2026-09-28
description: How does data repetition affect scaling laws? What amount of
  repetition starts hurting performance?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> 
> How does data repetition affect scaling laws? What amount of repetition starts hurting performance?

> [!abstract] Experiment design
> - 614M total tokens : 4 epochs d4–d8, 16 epochs d4–d9 → 11 runs
> - d6, 38.4M-token pool × 4 / 32 epochs → 2 runs

**Experiment key:** `data-repetition-v1` and `data-repetition-d6-v1`, `scaling-laws-v1` (reused 1-epoch control)

## Results

![[cs312/plots/data-repetition-v1.webp]]

![[cs312/plots/data-repetition-d6-v1.webp]]

**Observations**:

1. *Model scaling :*
	- data repetition at $4 \times$ only hurts performance mildly (0.04 loss at d8)
	- scaling law at $4 \times$ predicts held out runs accurately : irreducible noise is larger and decay similar compared to baseline setting
	- scaling law reverts at at $16 \times$ as generalization gap grows and eval loss curve goes up (after 4/5 epochs at $d>7$)
	- larger models overfit the repeated data earlier: val loss rises in the second half of training, and the train/val gap grows with depth
2. *Data scaling :*
	- data scaling breaks when using repeated data (improvements up to $10$ epochs)
3. *Overall :*
	- generalisation gap *grows with depth and more repetitions*

**Interpretation** :

1. 
   - At $4\times$, each token is only seen 4 times, so repeated data is still almost as good as fresh data. Matches what I remember from literature.
   - At $16\times$, the unique pool (38.4 M tokens) is only about $1\times$ the parameter count at $d8$. The model has enough capacity to memorise it, and larger models memorise it faster, which is why the loss gets worse with size.
   - The power-law form $L = E + AN^{-\alpha}$ assumes fresh data and has no term for overfitting, so it cannot capture the turnaround.
2. 
   - Extra passes over the same pool add no new information. 
3. 
   - Overfitting is driven by capacity relative to unique data (params / unique tokens), not by the total number of tokens.

> [!done] Conclusion
> - Mild repetition ($\leq 4$ epochs) is nearly free, and scaling laws stay predictive
> - Heavy repetition ($16\times$) breaks scaling on both axes: bigger models and more tokens both end up worse, and a fit on small models badly underestimates the loss of larger ones
