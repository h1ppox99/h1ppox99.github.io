---
title: Regularization with limited data
publish: true
date: 2026-11-16
description: How much weight decay does a model need once it repeats the same
  data many times? Does LR × WD still organize the losses?
assignment: 6
state: Planned
---

## Motivation and setup

> [!question]
> - How much weight decay does a model need once it repeats the same data many times? Does LR × WD still organize the losses?
> - Can Hyperball replace weight decay tuning in this setting?
> - Does dropout help a single model, and does it act like an ensemble? Do the two compose?

Related experiments:
- Learning rate + weight decay cross sweep
- [[cs312/weight-decay-sweep|Weight decay sweep]]
- [[cs312/architecture-with-limited-data|Architecture with limited data]]

> [!abstract] Experiment design
> - **LR × WD:** supplied LR × WD grid, quadratic fit in $(\log \text{LR}, \log \text{WD})$ + loss vs $\text{LR} \times \text{WD}$
> - **Hyperball:** LR sweep with no weight decay, vs tuned AdamW
> - **Dropout alone:** baseline recipe with attention dropout at a few rates, off at eval
> - **Independent ensembles:** ensembles of up to 5 independent seeds, fit $L(K) = L_\infty + A K^{-\alpha}$
> - **Composition:** ensembles of dropout members at the best rate

## Results

### LR × WD

> [!prediction]- Prediction (written before the runs)
> - LR × WD is a good quantity to track as it is better predictor of training dynamics than either of these alone. *true with LR being better when large at fixed product*
> - Less is best when LR is as small as possible but does not overfit. *true*

#### Plots

![[cs312/plots/lr-wd-grid-fit.webp]]

![[cs312/plots/lr-wd-grid-curves.webp]]

#### Takeaway

> [!takeaway]
> LR $\times$ WD dictates quality of the run (best $\approx 3e-3$), and predicts overfitting (too small). Trends favor slightly higher LR at fixed product.

> [!takeaway]
> Overfitting before 16 epochs happens as soon as LR × WD $\leq$ 1e-3.

### Hyperball

#### Plots

![[cs312/plots/hyperball-lr-sweep.webp]]

- Hyperball always ends up overfitting → *hypothesis*: it starts overfitting at the same ratio of LR to weight norm
	- norm fixed → relative step = LR → turns up once decaying LR crosses the **same LR** for all peak LRs
- Constant LR above that level → **no overfitting** until the end, nearly matches tuned AdamW (+0.003) → Hyperball needs an LR floor, not a decay to zero
#### Takeaway

> [!takeaway]
> Nothing controls regularization once weight-decay is removed apart from the LR, hence Hyperball overfits once LR is too small (during decay phase).

> [!takeaway]
> Tries with more aggressive schedules (constant or sqrt) make Hyperball closer to optimal but do not completely close the gap.

### Dropout alone

#### Plots

![[cs312/plots/attention-dropout-rates.webp]]

- Dropout helps *very moderately* (around 0.003 at best $p=0.15$)
- Small non-zero dropout is detrimental and causes unstable training → very likely due to noise in the final losses (differences are not very significant)
#### Takeaway

> [!takeaway]
> Dropout helps very moderately (limit of noise).

### Independent ensembles

> [!prediction]- Prediction (written before the runs)
> - Scaling coefficient should be around 1 for independent models
> - Usually a very clean and efficient scaling axis

#### Plots

![[cs312/plots/ensemble-bank-scaling.webp]]

![[cs312/plots/ensemble-bank-fits.webp]]

- Coefficient $\alpha$ is close to 1 which is the expected value for independent models. Expected gain in the limit is 0.01. 
- Scaling trend of ensemble with FLOPs looks better than scaling parameters through depth

**Warning**: trend is based on results only up to 5 experts, which is small
#### Takeaway

> [!takeaway]
> Ensembling is a nice scaling axis, with gains in the limit of 0.01 and coefficient $\alpha \approx 1$ (independent).

### Composition

#### Plots

![[cs312/plots/composition-curves.webp]]

- Composing dropout and ensembles is not better than ensembles alone
- It still improves over the single model with and without dropout
#### Takeaway

> [!takeaway]
> Dropout degrades ensemble performance (but helps at $K=1$), combining both is not helpful.

## Extra analysis

### Comparison of schedules across optimizers

> [!important]
> At equilibrium, per-step rotation of scale-invariant weights:
> - AdamW: $\omega = \sqrt{2\eta\lambda\,\frac{1-\beta_1}{1+\beta_1}}$ (Kosson et al. 2024)
> - Hyperball: $\omega = \eta$
>
> $$\boxed{\; \text{AdamW}(\eta(t)) \equiv \text{Hyperball}\Big(\sqrt{2\eta(t)\lambda\,\tfrac{1-\beta_1}{1+\beta_1}}\Big) \;}$$
> 
> Hence linear decay in AdamW is roughly equivalent to a square-root decay in Hyperball.

**Supporting evidence**: 
- looks like Hyperball runs are overfitting because the cooldown period with low LR is too long at effective LR too small (as if we had AdamW with quadratic decay)
