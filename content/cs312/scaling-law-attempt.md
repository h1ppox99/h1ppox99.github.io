---
title: Scaling law attempt
publish: true
date: 2026-09-24
description: Can we make predictions across scales for various setups?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> Can we make predictions across scales for various setups?

> [!abstract] Experiment design
> **Goal** : build 4 scaling law plots across the d4 to d9 scale, testing the following variations of the d8 model: 
> 1. baseline model with other hyperparams set to d8 
> 2. constant LR schedule 
> 3. dropout = 0.2, linear LR
> 4. learning rate=0.03, linear LR

**Experiment key:** `scaling-laws-v1` 

**Expected result:** 
- before running d4 to d7 : 
	1. will look reasonably improving (of course because the baseline is good at d8) but this gives no information about future behavior. 
	2. constant LR schedule is expected to be worse than baseline. Constant is expected to scale poorly because the learning rate is too high at d8 and will be even worse at larger scales. Though it will look reasonable at smaller scales.
	3. dropout is not expected to have a major influence at small scale and performance will be just below the baseline. However it will stabilize behavior at larger scales so it is expected to scale slightly better than baseline
	4. larger learning rates are more efficient at lower scales? so we should expect the performance to not scale well compared to the baseline? this will not transfer well to larger scales, but still won't blow up because of the scheduler?
*Predicted ordering :* baseline (stable) < dropout (stable+closing out on larger scales?) < learning rate (stable+worsening) < constant schedule (instable)

- after running : 
	- fit for dropout will be wrong (E=0 → clearly multiple effects at once)
	- fit for baseline will remain correct

**Reasoning:** see above

## Results

![[cs312/plots/scaling-laws-v1-overlay.webp]]

After extra runs 

![[cs312/plots/scaling-laws-v1-overlay-1.webp]]

*Caption:* scaling different recipes and power law fits

**Observations**:

1. Correct ordering after d7 : baseline < lr (indeed worsening) < dropout (indeed improving) < constant schedule (indeed unstable)
2. *Dropout* :
	- fit is necessarily wrong at larger depths (E=0 because concave shape)
	- larger depths runs consistently outperform smaller depths runs, with very similar loss curves
	- dropout 0.2 hurts the model significantly (as if the model had 3 times less parameters)
3. *Constant LR scaling :*
	- scaling law breaks because of noisy fits
4. *Baseline scaling :*
	- loss decreases with number of non-embedding parameters with scaling factor $\approx 0.25$
	- loss curves strictly improve each other when increasing depth, clean scaling law
5. *Larger LR :*
	- despite worse performance compared to baseline, scaling law remains valid and predicts held out d8/9 runs accurately
	- loss curves are no longer properly ordered like baseline, as too large learning rate bends loss curve upward in early stages and down in later stages. (consistent with [[cs312/learning-rate-sweep|Learning rate sweep]])

**Interpretation** :
1. ???
2. Dropout scaling recipe combines effect from scaling with dropout penalty over baseline reducing with scaling.
3. ??? what is the explanation, is there something we can detect on the loss curves or other info?
4. 
5. 

> [!done] Conclusion
> - Scaling laws are less reliable for suboptimal recipes
> - Some scaling laws can't be true (concave shape) because the functional form used is wrong for this recipe (recipe mixes two terms that scale differently like dropout)
> - Smaller LR scale better than larger LR (to mitigate maybe it is just suboptimal LR that scale poorly)

## Additional plots

![[cs312/plots/scaling-laws-v1-baseline-1.webp]]

![[cs312/plots/scaling-laws-v1-dropout0-2-1.webp]]

![[cs312/plots/scaling-laws-v1-constant-1.webp]]

![[cs312/plots/scaling-laws-v1-lr0-03-1.webp]]
