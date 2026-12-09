---
title: Horizon-free schedules
publish: true
date: 2026-10-13
description: Horizon-free schedules could help when training horizon is unknown
  (as alternatives to the constant LR in wsd). How do they behave? How large is
  the regret compared to a tuned schedule for each budget?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> Horizon-free schedules could help when training horizon is unknown (as alternatives to the constant LR in wsd). How do they behave? How large is the regret compared to a tuned schedule for each budget?

**Experiment key:** `a3-river-valley` (`HORIZON_FREE_RUNS`, `HORIZON_FREE_SWEEP_RUNS`, `BUDGET_TUNED_RUNS`, `BUDGET_TUNED_WARMUP_RUNS`, `HORIZON_FREE_COOLDOWN_RUNS`) 

## Results

### Plots

![[cs312/plots/a3-river-valley-horizon-free.webp]]

![[cs312/plots/a3-river-valley-horizon-free-cooldown.webp]]

### Observations and interpretations

#### Inverse square root

- Nicely decreasing loss curve, always above the tuned schedule
- Dependent on the warmup length as curves is given by $\alpha_{\max} \sqrt{\frac{w}{t}}$ → scales LR at fixed peak LR (±0.02 loss)

> [!takeaway]
> Inverse square root is **very stable** horizon-free schedule which underperforms the tuned schedule by a constant loss (0.08)

#### SGDR

- SGDR losses follow the schedule so performance is very dependent on what stage the LR is at the end of training: **performance band of size 0.2** + final loss varying by 0.1 or even 0.15 between different schedules...
- Looks like the **band is tighter with less regular dips** and larger for more frequent dips: small unclear effect
- Even lower enveloppe of the band underperforms the tuned schedules for each horizon

> [!takeaway]
> Loss follows LR schedule so performance is very dependent on when training stops. In expectation loss at the end is higher compared to sqrt schedule (performance band of size 0.2).

#### What if we allow a cooldown for both?

- Inverse square root *matches* best linear tuned schedule (0.01/2 loss) with cooldown of 500 steps 
- SGDR does not match best linear tuned schedule even with cooldown of 500 steps (0.05/7 loss) but cooldown definitely helps a lot!

> [!takeaway]
> Cooldown recovers most performance from horizon-free schedule, even making inverse square root match the tuned schedule with 500 steps.
