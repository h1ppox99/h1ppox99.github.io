---
title: MoE routing
publish: true
date: 2026-11-01
description: Does a top-1 MoE with four experts beat dense d8 at fixed active
  compute? How much of the gain comes from the router learning?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - Does a top-1 MoE with four experts beat dense d8 at fixed active compute? How much of the gain comes from the router learning?
> - Which router interventions improve loss and routing health, alone and composed?

Related experiments:
- [[cs312/moe-router-improvements|MoE router improvements]]

> [!abstract] Experiment design
> - Each MLP → 4 full-size SwiGLU experts, top-1
> - Dense vs random top-1 vs frozen top-1 vs learned top-1 vs full 4-expert mixture + matched-combine control
> - Track FLOPs, not runtime
> - Load balancing (sweep $\lambda$), normalized routing, noisy routing (sweep scale), shared init, quantile balancing
> - Each alone and composed
> - Diagnostics: load imbalance, normalized entropy, mean max probability

## Results

### Simple routing

> [!prediction]- Prediction (written before the runs)
> - Random routing is like having $4 \times$ less steps as each expert has to do all the work (no routing strategy)
> - Full mixture uses a lot of compute and converges to a lower loss, but is less compute efficient

#### Plots

![[cs312/plots/moe-routing-baselines-1.webp]]

- Learned top-1 has a large spike in loss → layer 1 uncollapses late in training, routing tokens to experts that have not been trained yet

$$
\text{Full mixture} > \text{Random top-1} > \text{Learned top-1 (unit weights)} > \text{Dense} > \text{Learned top-1} > \text{Frozen scorer top-1}
$$
#### Takeaway

- Learned top-1 **identical to frozen scorer** until the spike → router learning adds nothing
- Unit weights worse than dense → router needs the combine-weight gradient

> [!takeaway]
> Top-1 MoE gains come from extra expert parameters at fixed compute, not from learned routing.

### Improving router

> [!prediction]- Prediction (written before the runs)
> - *Load balancing* loss should help a lot with performance and preventing router collapse, but hard to find good hyperparameters (too low → collapse, too high → hurts training with useless aux loss) → load imbalance $\approx 0$
> - *Shared initialization* should help with performance as the model starts from a balanced setup. Kind of same intuition as residuals init so that network is close to identity → what metrics? 
> - *Quantile balancing* is optimal for routing and preventing collapse, all experts will be used the same amount. Overall this is a very nice and clean setup + parameter free, but will not give the absolute best performance as exact balancing is maybe an unnecessary constraint. Still this should be a very strong default to use in practice → load imbalance = 0
> - *Normalized routing*: adds a second RMSNorm in front of the router while there is already a RMSNorm before the MoE layer. This allows to rescale the vector before the router (as a counter to the RMSNorm before the MoE layer that is targeted towards MLP units) → large mean largest routing prob
> - *Noisy routing*: implicitly helps preventing collapse (same idea as $\epsilon$-greedy strategy in bandits), in practice the cost paid is pretty large and this is a naive suboptimal technique to use → large entropy 

#### Plots

![[cs312/plots/moe-routing-summary-balance.webp]]

![[cs312/plots/moe-routing-summary-lambda.webp]]

![[cs312/plots/moe-routing-summary-spike.webp]]

![[cs312/plots/moe-routing-summary-table.webp]]

#### Takeaway

- Load balancing is navigating a Pareto frontier tradeoff: larger balancing penalty → better load balancing but worse performance, and vice versa (again worse loss for very small penalties) → optimal penalty at $1e-3$. Basically the smallest penalty that still achieves small load balancing (<0.2) is the one performing best as expected. 
- Shared init does not make the spike from the learned MoE routing go away → performance is not very good (+ 0.03) and imbalance slightly higher even
- Noise causes router scores to increase so that noise stops flipping the router decision → very large load imbalance but performance OK
- Quantile balancing performs like a large load balancing penalty ($1e-2$) but without the hyperparameter tuning. 

> [!takeaway]
> Any balancer that keeps experts busy removes the late un-collapse spike, which is most of the gap to learned top-1. Best is the *smallest push that still balances*: stronger balancing trades loss for evenness.

## Additional plots

![[cs312/plots/moe-routing-router-norms.webp]]

![[cs312/plots/moe-routing-noise-scale.webp]]
