---
title: Fixing the softmax bottleneck
publish: true
date: 2026-11-01
description: How much do MoS, sigsoftmax and CPLM help as a function of head
  rank? How much effective rank do they add?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> How much do MoS, sigsoftmax and CPLM help as a function of head rank? How much effective rank do they add?

Related experiments:
- [[cs312/softmax-bottleneck|Softmax bottleneck]]

> [!abstract] Experiment design
> - MoS (4 softmaxes), sigsoftmax, CPLM (copy pointer) with full and rank-$r$ vocabulary heads
> - Loss and gain over plain softmax vs rank

**Experiment key:** `readout-heads` and `a5-capacity-v1` (reused, full softmax head)

## Results

### Variants

#### Predictions

- **MoS**: increases the rank by a multiplicative factor in terms of number of softmaxes (provided a proper mixture is learned!)
→ not much effect? depends on how balanced the mixture is?
- **Sigsoftmax**: adds a non-linearity
→ literally no effect? the added-non-linearity is nearly impossible for the model to leverage (it does not give more degrees of freedom)
- **CPLM**: adds a copy pointer to the vocabulary head + sink/gating mechanism
→ helps to form induction heads (e.g. copy pointer) and behaves like a mixture of probabilities 
→ help around as much as the MoS (because induction heads exist in any case)
#### Plots

![[cs312/plots/readout-heads-rank.webp]]

#### Takeaway

> [!takeaway]
> MoS and CPLM roughly double the effective rank of the heads.

> [!takeaway]
> Benefit from using advanced designs hits for lower rank heads, with MoS and CPLM being the most effective. CPLM gain remains even in the full rank case (-0.02).

> [!takeaway]
> Sigsoftmax does not give any more effective rank.
