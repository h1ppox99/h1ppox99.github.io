---
title: Weight decay sweep
publish: true
date: 2026-09-23
description: How sensitive is weight decay as an hyperparameter?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How sensitive is weight decay as an hyperparameter?

> [!abstract] Experiment design
> Sweep weight decay values : 5 values with 2x multiplier $(0.025, 0.05, 0.1, 0.2, 0.4)$
 
**Experiment key:** `weight-decay-tuning-v1`
**Wandb run:** `7ws2t0l9`

**Expected result:** drop of performance for larger weight decay, small variations just above noise for smaller weight decay. *WRONG*

**Reasoning:** weight decay controls the amount of regularization applied to the model - but also interacts with the optimizer! I expect the performance to collapse for large weight decays like 0.4 as there will be too much regularization applied to the model and weights will be heavily pushed towards 0. I expect the performance not too vary much for smaller weight decays, I believe some models run without weight decay so this should not affect performance too much at this scale. Variations should be an order of magnitude smaller than the learning rate sweep.*WRONG*

> [!warning] Warning
> - Weight decay is applied with the learning rate as a multiplicative factor! Do not forget that.
> - Choose wider sweep ranges in the future. $2\times$ is not enough.

## Results

![[cs312/plots/weight-decay-tuning-v1-loss-summary.webp]]

*Caption:* loss curves + final loss values for sweep of weight decay

**Observations**:

1. Weight decay is a relatively *insensitive hyperparameter*. The final loss value fluctuations are at **0.01 level**.
2. Large weight decay runs look like larger LR runs, where the loss curve remains higher and then drops at the end of the cooldown phase.
3. Weight decay affects the later part of the run. First parts of the run look alike (no influence on warmup phase) then the curves diverge after 700/800 steps.

**Interpretation** :

1. *Expected!* (some models do not use weight decay).  
2. Overall, the scale of the weight matrices do not matter much for learning but rotation updates to the weights are more important. In practice, the relative angular update is written as :
$$
	\text{relative update} \sim \frac{\eta_t \Vert u_{t, \perp} \Vert}{\Vert W_t \Vert}
$$
where $u_{t,\perp}$ is the component of the Adam update perpendicular to $W_t$. If *stronger decay produces a smaller weight norm, the same absolute optimizer update rotates the weights more*.

3. Weight decay terms sum up together across optimizer steps so their effect is cumulative. The effect is roughly related to $\sum_t \text{decay} \times \eta_t$ so in practice its effect becomes visible after a certain number of steps. Plus the warmup phase does not contribute much to this cumulative effect. 

> [!done] Conclusion
> - Weight decay is a **relatively insensitive** hyperparameter
> - Using weight decay looks preferable to use
> - Runs with larger weight decay behave like runs with larger learning rates

## Additional plots

Drift of weight/gradient/activation norms is very similar across model components and predictable from weight decay values.

> [!important] Metrics when weight decay goes up
> 1. Layer norm parameters and gradients are **larger**  
> 2. Activations and projection matrices norms are **smaller**
> 

| Larger                                    | Smaller                                   |
| ----------------------------------------- | ----------------------------------------- |
| ![[cs312/plots/pasted-image-20260923215300.webp]] | ![[cs312/plots/pasted-image-20260927231230.webp]] |
| ![[cs312/plots/pasted-image-20260927231422.webp]] | ![[cs312/plots/pasted-image-20260927231451.webp]] |

## Notes on weight decay

1. In normalized networks, the gradient update follows an inverse relationship : $\partial L(cW) \approx \frac{1}{c} \partial L(W)$.
2. Weight decay as controlling the time scale of the EMA [@wang2025c] :
$$
w_t=(1-\eta_t\lambda)w_{t-1} +(\eta_t\lambda)\left(-\frac{u_t}{\lambda}\right)
$$
The time scale is $\boxed{\;\frac{1}{\eta_t \lambda}\;}$ for how quickly the parameters forget older updates. Importantly, this implies that weight decay has to be scaled so that the timescale remains similar in terms of steps. 

When transferring a tuned configuration across dataset or batch sizes, the paper proposes preserving the time scale in epochs, not necessarily in steps. For identical learning-rate schedules, this approximately means preserving :
$$
\tau_{\text{epochs}} \approx \frac{B}{\eta \lambda N}
$$
