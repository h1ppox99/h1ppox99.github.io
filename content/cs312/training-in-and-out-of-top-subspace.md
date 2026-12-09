---
title: Training in and out of top subspace
publish: true
date: 2026-10-18
description: Gradient is usually in the span of top eigenvectors of the Hessian.
  Do we observe this in our setting?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> - Gradient is usually in the span of top eigenvectors of the Hessian. Do we observe this in our setting? 
> - Can we train by using only these directions?
> - How would this interact with hyperparameters? How do these directions affect optimizer trajectory?

Related experiments: 
- [[cs312/hessian-during-training|Hessian during training]] 
- [[cs312/edge-of-stability|Edge of stability]]
- [[cs312/sharpness-parametrization|Sharpness parametrization]]

> [!abstract] Experiment design
> - Supplied SGDM run (lr 1 schedule, momentum 0.9, no WD), start at 100M tokens (step 1526), momentum reset, 300 steps:
> 	- full update / update projected on top-$k$ eigenvectors / update with top-$k$ removed
> 	- $k=10$, top-$k$ basis recomputed every 25 steps (starter, 3 runs)
> - Variations (7 runs):
> 	- $k=30$, refresh 100: full, top, removed
> 	- $k=10$, refresh 100: top, removed
> 	- $k=10$, refresh 25, momentum buffer projected at each refresh: top, removed
> - Logged: train/val loss, share of $g$ in top-$k$ ($\|U^\top g\|^2/\|g\|^2$), coefficients $u_j^\top g$, $\lambda_{\max}$ vs $\frac{2(1+\beta)}{\eta}$ and basis overlap at each refresh

**Experiment key:** `a3-inside-the-hessian` (stages `c`: `c-full`, `c-top`, `c-removed`; `c-vary`)

## Results

### Plots

![[cs312/plots/a3-inside-the-hessian-c-subspace.webp]]

![[cs312/plots/a3-inside-the-hessian-c-vary.webp]]

![[cs312/plots/a3-inside-the-hessian-c-hparams.webp]]

### Observations and interpretations

#### Loss trajectories in each case

- Full update and top-10 removed have extremely similar loss trajectories (both train and eval) → *all progress coming from remaining directions*
- Run diverges when using only top-10 directions (loss explodes after 250 steps)
- **Proportion of gradient in top-10 directions**:
	- for full updates, only *10%* of gradient norms is in the top-10 directions → does not necessarily contradict Gur-Ari et al. which mention that gradient is in top-$k$ directions with $k$ classes. Here $k=4096$.
	- for top-10 removed, 1.6–3% of gradient norms is in the top-10 space → in full update most of the gradient along top directions comes from bouncing itself ($u_j^\top g \approx \lambda_j u_j^\top \Delta\theta$ flips sign, lag-1 autocorr $<0$ for $j \leq 7$) → removing these directions stops the bouncing, only minibatch noise left
	- bumps after each refresh in removed = momentum leak (vanish with momentum projection)
	- for top-10 only, proportion decreases during 25 steps periods but is large at every restart (> 25%)
- **Sharpness**:
	- sharpness *explodes* for top-10 run beyond threshold $\frac{2(1 + \beta)}{\eta}$ → removing all other components *removes the self-stabilization effect*
	- sharpness slightly larger for top-10 removed (3.3 vs 3.0) but not with refresh 100 (2.96) → small, not robust

> [!takeaway]
> All training happens outside the top-10 directions; using only them diverges. Projection removes the oscillation-driven drift $-\frac{1}{2}\sigma^2 \nabla S$ (central flow) that keeps sharpness at threshold, *if* $\nabla S$ lies mostly outside top-10 (hypothesis, not measured).

#### Variations with hyperparameters

- $k$
	- share of $g$ in top-$k$ grows slowly (8.9% at $k=10$, 13.6% at $k=30$) → gradient not contained in top subspace for any $k \leq 30$
	- bouncing stops at $k \approx 7$: lag-1 autocorr of $u_j^\top g$ negative for $j \leq 7$, positive beyond
	- top-$k$ removed still performs like full update at $k=30$ (3.579 vs 3.583)
- Momentum:
	- gradient is projected, not momentum → after each refresh 1–18% of $\|v\|^2$ lies outside new subspace and keeps being applied for $\sim \frac{1}{1-\beta} = 10$ steps (leak)
	- projecting momentum removes leak → no divergence, loss flat (3.69) but no improvement
- Refresh:
	- refresh 100 also prevents divergence → each refresh is one momentum leak (12 at refresh 25 vs 3 at refresh 100)
	- basis barely stale at refresh 100 (overlap 0.87–0.94) → staleness is not the reason
	- in diverging run, overlap of consecutive bases falls 0.92 → 0.06 as $\lambda_{\max}$ explodes; with momentum projected it stays 0.92–0.99

> [!takeaway]
> Results robust in $k$ and refresh: progress never comes from top-$k$. Divergence of top-only needs both frequent refresh and unprojected momentum, which leaks motion outside the subspace at every refresh (single runs).
