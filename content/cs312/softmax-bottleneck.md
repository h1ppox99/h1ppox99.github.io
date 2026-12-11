---
title: Softmax bottleneck
publish: true
date: 2026-11-01
description: How much of the gradient lies outside the head's column space as
  the head rank shrinks?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - How much of the gradient lies outside the head's column space as the head rank shrinks?
> - When does a model struggle with SpamLang? Does width rescue larger vocabularies?

Related experiments:
- [[cs312/fixing-the-softmax-bottleneck|Fixing the softmax bottleneck]]

> [!abstract] Experiment design
> - Low-rank head $W_r = A_r B_r$ on d8 across ranks, vs full head
> - Gradient energy $E_r$ outside head subspace vs random-subspace reference $1 - \text{rank}(W_r)/4096$
> - **New runs:** small 1-layer SpamLang model, sweep vocabulary size and width

## Results

### Gradient energy

> [!prediction]- Prediction (written before the runs)
> - Most of gradient energy is outside the head's column space because of the rank constraint
> - This decreases as rank grows: at what speed?

#### Plots

![[cs312/plots/softmax-bottleneck-gradient-energy.webp]]

#### Takeaway

> [!takeaway]
> Most of gradient norm lies outside the head's column space (> 0.9) because head is misaligned with gradients (best $r$-dim subspace would contain more). This only slowly decreases with rank $r$.

### SpamLang

> [!prediction]- Prediction (written before the runs)
> - Smaller output head rank → worse performance on SpamLang
> - Larger vocabulary → task becomes harder to learn (+confound of higher $\log(V)$ chance) → requires more steps (to see more draws?) + larger head rank

#### Plots

![[cs312/plots/spamlang-curves.webp]]

#### Takeaway

> [!takeaway]
> Memorization improves as width increases, with diminishing returns. Larger vocabulary sizes require larger ranks (and more draws per symbol) to achieve memorization.

> [!takeaway]
> Best LR goes down with width (and mildly with large V).
