---
title: Learning rate sweep
publish: true
date: 2026-09-23
description: How sensitive is the learning rate as an hyperparameter?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How sensitive is the learning rate as an hyperparameter?
> 

> [!abstract] Experiment design
> Sweep learning rates : 5 values with 3x multiplier $(3e-4, 1e-3, 3e-3, 1e-2, 3e-2)$

**Experiment key:** `lr-tuning-v1`
**Wandb run:** `f7e6ltng`

**Expected result:** Learning rate is a sensitive hyperparameter → *convex like shape*

**Reasoning:** learning rate is know to be sensitive? no good explanation for now

## Results

![[cs312/plots/lr-tuning-v1-loss-summary.webp]]

*Caption:* loss trajectories + final loss values for sweep of LR

**Observations**:

1. U-shape curve → learning rate is a *sensitive hyperparameter*. 
	- Optimal LR for the base config is around 3e-3. 
	- Changes in final loss are of magnitude $0.03/5$ at $/ \times3$ optimal LR, and order of magnitude $0.07/0.20$ at $/ \times10$ optimal LR.   
2. Two regimes :
	- *Learning rate too low* : the model is under-trained and using larger learning rates produces strictly better trajectories (lower at all steps)
	- *Learning rate too high* : the model is unstable and the trajectory starts to go up again (higher loss than smaller LR) and more importantly the trajectory changes more along the steps (can cross other trajectories at lower LR). 
3. Differences in loss between learning rates diminish at the end of training for larger LR. 

**Interpretation** :

1. The two sides of the curve correspond to different failure modes:
	- **Low learning rate:** stable but under-optimized. The model cannot travel far enough through parameter space within the fixed training budget.
	- **High learning rate:** the weights can travel further but may oscillate across narrow directions of the loss landscape 
	- **Intermediate learning rate:** best tradeoff between progress per step and stability.
This means the optimal value is not an intrinsic property of the architecture alone. It depends on batch size, optimizer, parameterization, schedule, and training duration.
2. 
	- *Learning rate too low:* the model is under-trained and low LR are loosing performance because there is not enough steps $\times$ size of step
	- *Learning rate too high:* the model starts making noisy updates and comes a tradeoff between making progress and being stable. 
3. *Learning rate schedules reveal the performance of the higher learning rates*, following the river-landscape intuition. Lower learning rate at the end of training allows to reveal progress made by larger learning rates.

> [!tip] Tip
> Avoid running the baseline over again to save some compute! At least we know how noisy a single run is (since we ran the same config twice + have the values from the course sweep) :
> $$
> \boxed{\text{noise} = 0.001, 0.001, 0.003, 0.013}
> $$
> The last noise value obtained for run $3e-2$ is kind of surprising. **Noise goes larger with larger learning rates!**

> [!done] Conclusion
> - Learning rate is a **sensitive** hyperparameter
> - Performance of learning rate is dependent on many other factors (number of steps, schedule etc...) 
> - Larger learning rates runs are **noisier**
