---
title: MoE router improvements
publish: true
date: 2026-11-01
description: Which router interventions matter most for an MoE? (own variants)
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> Which router interventions matter most for an MoE? (own variants)

Related experiments:
- [[cs312/moe-routing|MoE routing]]

> [!abstract] Experiment design
> - Own router variants with predictions, each vs a matched control from [[cs312/moe-routing|MoE routing]]
> - Hinge balancing: $\lambda = 10^{-2}$ only on steps with load CV $> \tau = 0.5$
> - Loss-free bias balancing (Wang et al. 2024): $b_e \leftarrow b_e + u\,(1 - c_e/\bar c)$, $u = 10^{-3}$, selection only
> - Sigmoid gate $2\sigma(s_e)\,E_e(x)$, alone and with loss-free bias
> - Learned top-1 with a second model seed (43) → does the spike reproduce?

**Experiment key:** `moe-routing`

## Results

### Own router variants

#### Plots

![[cs312/plots/moe-routing-router.webp]]

![[cs312/plots/moe-routing-pareto.webp]]

#claude-draft
- **Seed 43 reproduces the spike** → spike is a property of learned softmax routing, not a bad seed
- *Hinge balancing*: penalty active only early in training → load CV sits just under $\tau$, loss among the best → a little balancing early is enough
- *Loss-free bias*: near-perfect balance at **no loss cost** → balancing through selection only does not fight the LM loss
- *Sigmoid gate*: one layer collapses early and stays collapsed, but **no spike** → softmax keeps pushing the runner-up expert until a block of tokens flips, sigmoid gives unselected experts no gradient so collapse is stable (hypothesis, not measured)
- Sigmoid + loss-free bias: balanced, no better than softmax + loss-free bias
- All own variants within noise of each other, all beat learned top-1 → Pareto front = loss-free bias and small $\lambda$

#### Takeaway

#claude-draft

> [!takeaway]
> Router fixes mostly work by preventing late collapse / un-collapse, not by routing better. Balancing through the selection bias (loss-free) gets balance for free → best default.
