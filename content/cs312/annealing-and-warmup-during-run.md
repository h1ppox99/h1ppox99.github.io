---
title: Annealing and warmup during run
publish: true
date: 2026-10-13
description: If the river valley landscape is accurate, then it should be
  possible to anneal the learning rate and warmup it during the run without
  affecting much the final loss. Is this the case? What is the influence of
  decays and warmup on the final loss? based on its intensity, timing etc...
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> 
> If the river valley landscape is accurate, then it should be possible to anneal the learning rate and warmup it during the run without affecting much the final loss. Is this the case? What is the influence of decays and warmup on the final loss? based on its intensity, timing etc...

> [!abstract] Experiment design
> - Run different LR dips during training, varying depth, duration, timing and asymmetry.

**Experiment key:** `a3-river-valley` (`REWARM_RUNS`, `DIP_SWEEP_RUNS`; control = wsd0.2 run of `SCHEDULE_RUNS`)

## Results

### Plots

![[cs312/plots/a3-river-valley-dip-regret.webp]]

![[cs312/plots/a3-river-valley-dip-summary.webp]]

#### Related plot

![[cs312/plots/a3-river-valley-sgdr-floors.webp]]

### Observations and interpretations

> [!takeaway]
> A dip delays training by its lost LR area but does not hurt more than that either.

> [!takeaway]
> **Rule of thumb:** final regret $\approx 1e-5 \times \text{steps at peak LR lost}$

#### Depth

Larger depth means:
- larger gains during cooldown (with diminishing returns) 
- larger loss after rewarm
- larger final loss
If you rewarm after the dip, then the depth of the dip has no long lasting effect on the loss (regret oscillates around ±0.02)

> [!takeaway]
> Larger depth cooldowns attain the bottom of the valley but cost more in terms of total LR area. No long lasting effect on loss if rewarm.

#### Duration

Longer duration means:
- larger gains during cooldown (with diminishing returns) 
- larger loss after rewarm (not diminishing losses)
- larger final loss

> [!takeaway]
> Longer cooldowns also attain the bottom of the valley but cost more in terms of total LR area too.

#### Timing

Earlier dip means:
- larger regret after rewarm
No influence on: 
- final loss or cooldown gains

> [!takeaway]
> The timing of dips don't really matter, the final loss is the same, only loss after rewarm is affected more (because traj was faster).

#### Asymmetry

Asymmetry has no effect on final loss, just better gains are revealed by longer cooldown so it better to have slower cooldown that rewarm.

> [!takeaway]
> Better to have slower cooldown than rewarm to obtain better cooldown gains without affecting final loss.
