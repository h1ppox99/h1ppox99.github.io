---
title: Influence of hyperparameters on activation and gradient norms
publish: true
date: 2026-09-28
description: How do specific hyperparameters influence the evolution of
  activation and gradient norms across training and depth?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> 
> How do specific hyperparameters influence the evolution of activation and gradient norms across training and depth?

Related experiments:
- [[cs312/activation-and-gradient-norms|Activation and gradient norms]]

> [!abstract] Experiment design
> 
> **No new runs :** only plotting of logged metrics from specific runs (different LR, different weight decay, different warmup) against the baseline run

## Results

### Batch size

![[cs312/plots/norms-compare-batch-size-trajectory-gradient-layer3.webp]]

![[cs312/plots/norms-compare-batch-size-trajectory-parameter-layer3.webp]]

### Learning rate

![[cs312/plots/norms-compare-lr-trajectory-activation-layer3.webp]]

![[cs312/plots/norms-compare-lr-trajectory-gradient-layer3.webp]]

![[cs312/plots/norms-compare-lr-trajectory-parameter-layer3.webp]]

### Warmup

![[cs312/plots/norms-compare-warmup-trajectory-activation-layer3.webp]]

![[cs312/plots/norms-compare-warmup-trajectory-gradient-layer3.webp]]

![[cs312/plots/norms-compare-warmup-trajectory-parameter-layer3.webp]]

### Weight decay

![[cs312/plots/norms-compare-wd-trajectory-activation-layer3.webp]]

![[cs312/plots/norms-compare-wd-trajectory-gradient-layer3.webp]]

![[cs312/plots/norms-compare-wd-trajectory-parameter-layer3.webp]]

*Caption:* norm trajectories at layer 3 against the baseline, per hyperparameter (activations, gradients, parameters)

**Observations**:

1. *Batch size:* larger batch size leads to ...
	- smaller gradient norms
	- smaller projection weights
2. *Learning rate:* larger LR leads to
	- larger activation norms in residual stream, `mlp` and `attn` norms, especially in early training ($\times 10, 100$)
	- smaller gradients norms
	- larger projection weights (and thus smaller `mlp_norm` gain)
3. *Warmup:* shorter warmup leads to
    - no difference in activations, apart from `mlp_pre_act` growing large (smaller gradients too)
    - `q` and `k` activations are very dependent on warmup (though with no specific trend)
    - no difference in gradients and parameters overall, gradients of output projections and `attn` all converge to same scale independently of warmup
4. *Weight decay:* larger weight decay leads to
	- smaller activation norms in residual stream, `mlp` and `attn` norms ($/ 10, 100$)
	- larger gradient norms (apart for `mlp_norm`)
	- extremely similar parameter norm trends but shifted downwards (apart for `mlp_norm` downward and `attn_norm` unaffected)
	- all these effects propagate smoothly across training and very slowly grow apart from the baseline run

*General observations:*
- Behavior of projections and `mlp_norm` are usually opposite
- Activation norms and associated gradient norms have inverse behavior (links to note in [[cs312/weight-decay-sweep|Weight decay sweep]] on normalized networks)

> [!done] Conclusion
> - Activation norms and gradient norms have inverse behavior [^1]
> - Projections and `mlp_norm` have opposite behavior
> - cf. observations for more detailed behaviors

[^1]: In normalized networks, the gradient update follows an inverse relationship : $\partial L(cW) \approx \frac{1}{c} \partial L(W)$.
