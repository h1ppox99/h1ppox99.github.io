---
title: Activation and gradient norms
publish: true
date: 2026-09-28
description: How do internal statistics evolve across training, across depth in
  the baseline setting?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How do internal statistics evolve across training, across depth in the baseline setting?

> [!abstract] Experiment design
> **No new runs** → only plotting of logged metrics from baseline run
> 1. Activations
> 2. Gradients
> 3. Norms

**Experiment key:** none (baseline run `model-d8-lr0.003-tok614M-modal`)

**Expected result:**
- activation norms grow with depth
- no idea for the rest

**Reasoning:**
- activation norms : new vectors are added to the residual stream layer after layer making the residual stream norm grow with depth

## Results

### Across depths (0, 50 and 100% of training)

![[cs312/plots/profile-activation-train-rms.webp]]

![[cs312/plots/profile-gradient-train-rms.webp]]

![[cs312/plots/profile-parameter-train-rms.webp]]

**Observations**:

1. *Activations:*
	- activations in residual stream grow exponentially with depth (linear in log scale) (also for `mlp_norm`)
2. *Gradients:*
	- gradients are stable across depth (roughly $1e-4$)
	- `mlp_pre_act` gradients are one order of magnitude smaller
3. *Parameters:*
	- norms are stable across layers, except for `attn_norm` and `mlp_norm` that grow with depth

*General observations:*
- K and Q norms, gradients and parameters have very similar dependence on depth across training (same looking curves)

**Interpretation** :

> [!done] Conclusion
> See observations.

### Across training

![[cs312/plots/trajectory-activation-train-rms.webp]]

![[cs312/plots/trajectory-gradient-train-rms.webp]]

![[cs312/plots/trajectory-parameter-train-rms.webp]]

**Observations**:

1. *Activations:*
	- activations in the residual stream (and `attention`, `mlp`) grow to 10 during first 1% (exponentially) and then very slowly decay during training (nearly stable)
	- `mlp` and `attn` norms can go towards 0 for the very first layer
2. *Gradients:*
	- gradients are much more noisy during training than activations and parameter norms. 
	- gradients are very high during very first steps and then stabilize to roughly $1e-4$ during training
	- `mlp_pre_act` gradients are very stable around $1e-5$
3. *Parameters:*
	- norms are stable across training
	- `q` and `k` tend to go above 1 while `mlp_norm` goes below 1 
	- `attn_norm` is above 1 for late layers and below 1 for early layers

*General observations:*
- K and Q norms, gradients and parameters have very similar dependence on depth across training (same looking curves)

**Interpretation** :

> [!done] Conclusion
> See observations.
