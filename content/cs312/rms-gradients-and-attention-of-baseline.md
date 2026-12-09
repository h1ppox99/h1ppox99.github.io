---
title: RMS, gradients and attention of baseline
publish: true
date: 2026-10-23
description: How does activation RMS and activation-gradient RMS evolve across depth?
assignment: 4
state: Done
---

## Motivation and setup

> [!question]
> How does activation RMS and activation-gradient RMS evolve across depth?  

> [!abstract] Experiment design
> **No new runs** → probes of supplied default d8 checkpoints (5 LRs, $\times 0.25$ to $\times 4$ around 3e-3)
> - init (seed 42), step 100, final; same 8 val sequences, FP32, eval mode
> - activation RMS and $\|\partial L/\partial x\|_{rms}$ at each sublayer input + final stream
> - attention: first-token mass, self mass, mean lag per head vs query position, vs uniform causal

**Experiment key:** `a4-transformer-depth` (supplied `a4-d8-lr*` checkpoints, no training)

## Results

### Plots

![[cs312/plots/a4-transformer-depth-d8.webp]]

![[cs312/plots/a4-transformer-attention-d8.webp]]

### Observations and interpretations

#### Activation and gradient RMS

**Prediction**:
- activation RMS grows with depth: no post norm so elements added to residual stream make it grow, but not that much as they add positive and negative terms... → RMS grows but not mean? 
- gradients evolve as the inverse of activation RMS across depth? → late layers have small gradients, early layers have large gradients?

**Observations**:

- *Shape of activation RMS*: 
	- *general shape*: activation RMS grows from layer 1 to 2 ($1e-2$ to 1) and then **plateau** (from 1 to 10). **Slightly positive slope** on log scale → $\times 1.25$ per layer
	- *during training?* pretty similar shape at init, step 100 and end of training → *very stable during training*.
		- early training activations can get a bit larger especially for larger LR
		- early layers activations get larger during training and reduce step from layer 1 to 2
		- final activations look very close to init, with slope mildly more important
	- *dependence on LR*: same shape for all LR, but *absolute value of the plateau very dependent of LR* (especially after 100 steps) (up to $1e2$ for $4 \times$ LR). Differences are less at the end of training (less 10 $\times$) 
	
- *Shape of gradient cotangent RMS*: 
    - *general shape*: gradient RMS starts large ($1e-2$) and decays to small values ($1e-5/6$) → inverse of activation RMS across depth. **Slightly negative slope** on log scale → $\times 0.8$ per layer
    - *during training?* pretty similar shape at init and end of training → *very stable during training*. Reverse behavior as activations.
    - *dependence on LR*: same shape for all LR, but absolute value of the plateau very dependent of LR. *Gradient dying for later layers during early training* ($1e-7$)

> [!takeaway]
> Behavior of activations and gradients RMS during training is reverse. Activations jump from layer 1 to 2 and then slowly increase regularly (slope $\times 1.25$ per layer). LR affects plateau value (larger LR larger plateau).

#### Attention patterns

**Prediction**:
- attention sinks on first token

**Observations**:

- *Attention sinks on first token*:
	- more pronounced with depth (monotone increase), not at all in first 3 layers
	- roughly $15\%$ of mass in layer 8, max at $35\%$
- *Self attention*:
	- attention on current token strong ($25\%$) at layer 1 only
- *Distance*:
	- mean distance a bit shorter than uniform
	- mean distance increasing with depth

> [!takeaway]
> Moderate attention sink in later layers, self-attention only at layer 1 and long-range interactions in later layers.
