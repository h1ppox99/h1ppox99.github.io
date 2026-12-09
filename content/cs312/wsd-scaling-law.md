---
title: WSD scaling law
publish: true
date: 2026-09-28
description: How should the percentage of cooldown time scale when using WSD scheduler?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> 
> How should the percentage of cooldown time scale when using WSD scheduler?

> [!abstract] Experiment design
> - d6 at 257M / 614M / 1.23B, linear control reused
> - **New runs :** wsd0.3 vs fixed 1,174-step cooldown → 5 runs

**Experiment key:** `wsd-scaling-v1` and `chinchilla-scaling-v1`, `scaling-laws-v1`, `data-scaling-d6-v1` (reused d6 linear controls)

## Results

![[cs312/plots/wsd-scaling-v1.webp]]

**Observations**:
1. Cooldown as a fraction of steps (30%) scales like linear: 
	- slightly better at small budgets 
	- matches linear at larger ones
2. Fixed number of cooldown steps falls further behind linear as the budget grows. 
3. Both WSD runs plateau during the stable phase, and all their gains come during the cooldown.

**Interpretation** :
1. WSD0.3 roughly has the same profile as the linear scheduler, as mentioned in Schedulers sweep
2. Even at larger data budgets, runs are cooldown-limited (cf. loss curve plot).
3. Same point.

> [!done] Conclusion
> - Linear scheduler scales better than WSD (best scheduler in our setting)
> - WSD0.3 is a good approximation of linear, and scales similarly
> - Overall, WSD scheduler underperforms linear scheduler at all budgets (usually because it is cooldown-limited), see same conclusions in Schedulers sweep.
