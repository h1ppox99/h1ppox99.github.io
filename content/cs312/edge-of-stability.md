---
title: Edge of stability
publish: true
date: 2026-10-13
description: Do we observe edge of stability phenomena in our runs? How does it
  depend on the full-batch vs. mini-batch setting? How does it depend on
  hyperparameters?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> 
> Do we observe edge of stability phenomena in our runs? How does it depend on the full-batch vs. mini-batch setting? How does it depend on hyperparameters?

**Related knowledge**:

> [!definition] Sharpness
> - *Full batch GD*: sharpness is defined as $\lambda_{\max}(H)$ → threshold at $\frac{2}{\eta}$
> - *AdamW*: preconditioned sharpness is defined as $\lambda^{\text{pre}}_{\max}(D^{-\frac{1}{2}}HD^{-\frac{1}{2}})$ where $D = \sqrt{\bar{v}} + \epsilon$ → threshold at $\frac{2(1 + \beta_1)}{(1 - \beta_1)\eta}$

> [!tip]- Intuition: where the AdamW threshold comes from
> - **Key intuition**: unroll $m_t = (1 - \beta_1)\sum_{k \geq 0}\beta_1^k g_{t-k}$
> 		1. *steady gradient*: $(1 - \beta_1)\sum_k \beta_1^k = 1$ → $m = g$, so step $\eta$
> 		2. *flipping gradient* ($g_{t-k} = (-1)^k g$): $(1 - \beta_1)\sum_k (-\beta_1)^k = \frac{1 - \beta_1}{1 + \beta_1}$ → $\boxed{\;\eta_{\text{eff}} = \frac{1 - \beta_1}{1 + \beta_1}\eta \;}$
> 
> - Role of $\beta_2$: only sets how fast $D$ moves (frozen here)
> - Rigorous derivation:
> 	1. Freeze $D$, quadratic loss $\frac{1}{2}x^\top H x$. In $y = D^{\frac{1}{2}}x$, AdamW is momentum GD on $\tilde{H} = D^{-\frac{1}{2}}HD^{-\frac{1}{2}}$
> 	2. Along an eigenvector of $\tilde{H}$ (eigenvalue $\lambda$): $m_t = \beta_1 m_{t-1} + (1 - \beta_1)\lambda y_t$ and $y_{t+1} = y_t - \eta m_t$
> 	3. Eliminate $m$ with $\eta m_{t-1} = y_{t-1} - y_t$: $y_{t+1} = y_t + \beta_1(y_t - y_{t-1}) - \eta(1 - \beta_1)\lambda y_t$
> 	4. Try $y_t = z^t$: $$z^2 - \left(1 + \beta_1 - \eta(1 - \beta_1)\lambda\right)z + \beta_1 = 0$$
> 	5. Stable iff both roots have $|z| < 1$. Product of roots is $\beta_1 < 1$, so a root exits through $z = -1$ (sign flip every step): $\eta\lambda = \frac{2(1 + \beta_1)}{1 - \beta_1}$ ($= 38$ at $\beta_1 = 0.9$)

> [!abstract] Experiment design
> - *(a) Full batch GD*: 32 seqs, $\eta = 0.01$ constant, 1500 updates, $16\times$ embedding init, no weight decay / grad clip, $\lambda_{\max}$ every 25 updates
> 	- LR $\times 0.5$ / $\times 2$ at update 750
> - *(b) Mini batch AdamW*: B=64, lr 3e-3 constant after 93-update warmup, 197M tokens (3000 updates), $\lambda^{\text{pre}}_{\max}$ on 64 held-out seqs
> - *(c) One-factor sweeps* around center B=256, lr 3e-3, $\beta_1$ 0.9, $\beta_2$ 0.95, 93-update warmup, 197M tokens:
> 	- B $\in \{16, 32, 64, 128, 256\}$
> 	- lr $\in \{1e{-3}, 3e{-3}, 6e{-3}, 1e{-2}\}$
> 	- $\beta_1 \in \{0.8, 0.9, 0.95\}$
> 	- $\beta_2 \in \{0.95, 0.98, 0.99, 0.999\}$
> 	- LR $\times 0.5$ / $\times 2$ at update 375
> 	- all log raw + preconditioned + batch sharpness
> - *Controls*: full batch AdamW (32 seqs, lr 3e-3, $\beta_1$ 0.9, 1500 updates, same as (a) otherwise); (b) with $16\times$ embedding init (raw + preconditioned)
> - 3 + 1 + 17 runs

**Experiment key:** `a3-edge-of-stability` (all `RUNS` of `p3_edge_of_stability.py`)

## Results

### Plots

#### Full batch setting

![[cs312/plots/a3-edge-of-stability-a-full-batch.webp]]

![[cs312/plots/a3-edge-of-stability-a-lr-change.webp]]

##### Jitter

![[cs312/plots/a3-edge-of-stability-a-jitter.webp]]

##### AdamW in full batch setting

![[cs312/plots/a3-edge-of-stability-c-full-batch-adam.webp]]
#### Mini batch setting

![[cs312/plots/a3-edge-of-stability-b-minibatch.webp]]

![[cs312/plots/a3-edge-of-stability-c-init.webp]]

![[cs312/plots/a3-edge-of-stability-c-sweeps.webp]]

![[cs312/plots/a3-edge-of-stability-c-summary.webp]]

![[cs312/plots/a3-edge-of-stability-c-lr-change.webp]]
### Observations and interpretations

#### Full batch setting

- Sharpness rises during training until it hits a plateau around $2/\eta$ → **edge of stability**.
- Change of LR during run: 
	- *direct effect on loss* (jumps +1 if LR increased or drops moderately if LR decreased)
	- sharpness follows LR change and stabilizes around new $2/\eta$ threshold

> 3 changes with respect to our baseline:
> - AdamW vs. GD
> - no noise vs. batch noise
> - memorising 33k tokens vs. learning from 197M

> [!takeaway]
> Progressive sharpening in the full batch setting, until EOS at $2/\eta$. Sharpness follows LR changes.

##### Jitter 

- Jitter in the train loss seems to appear as soon as sharpness crosses the $2/\eta$ threshold (1e-5 → 1e-2/3). And the jitter is moderately stronger when the sharpness go beyond this threshold.
- If LR goes down at some point, then sharpness becomes below the threshold and jitter disappears before reappearing.
- Additional observation to the $\frac{1}{\sqrt{B}}$ scaling of jitter observed in Noise levels vs. hyperparameters

> [!takeaway]
> Jitter in train loss appears as soon as sharpness crosses the $2/\eta$ threshold.

##### AdamW in full batch setting

- Converges fast to result and then **explodes** as moment estimates blow up relatively when loss < 0.1 → recovers from explosion and converges again!
- preconditioned sharpness sits exactly at the threshold (38) during run → *edge of stability*.
- sharpness drops each time run diverges and then recovers to threshold

> [!takeaway]
> Edge of stability and progressive sharpening also appear in full batch AdamW.

#### Mini batch setting with AdamW

- *Warmup* is very crucial for init sharpness (see [[cs312/hessian-during-training|Hessian during training]]) but then does not change much for long term sharpness
- Sharpness *decreasing* during run below threshold (38) to 20-ish. No particular jitter on train loss.
- Raw sharpness plots much cleaner than preconditioned sharpness (except for BS runs), usually around 0.03/0.3 of threshold.

**Dependence on batch size:**
- $\eta \lambda^{\text{pre}}$ scales with batch size with a factor $B^{0.72}$ (clean power trend)
- raw sharpness scales with a factor $B^{0.17}$ (mostly because of non-converged BS 256) which makes the ratio be : $\frac{\eta \lambda^{\text{pre}}}{\eta \lambda_{\max}} \propto B^{0.55}$ . This is well explained by the preconditioner form which gives:
$$\frac{\lambda^{\text{pre}}}{\lambda_{\max}} \approx \frac{1}{\sqrt{\bar{g}^2 + \frac{\sigma^2}{B}}} \approx \frac{\sqrt{B}}{\sigma} \quad \text{(noise-dominated)}$$

> [!takeaway]
> Preconditioned sharpness scales with batch size with a factor $B^{0.72}$, mostly explained by the $\sqrt{B}$ factor dominating the preconditioner at low batch sizes.

**Dependence on learning rate:**
- Raw sharpness decreases with LR with a factor $\eta^{-0.72}$ → unclear result mostly due to non-converged runs at BS=256 

> [!takeaway]
> Raw sharpness decreases with cumulative LR. Preconditioned sharpness ratio grows with LR because of this.

**Dependence on momentum:**

- $\beta_1$ 
	- no effect on raw sharpness
	- preconditioned sharpness grows with $\beta_1$ but less than the $\frac{1 + \beta_1}{1 - \beta_1}$ factor in the threshold
- $\beta_2$
	- *No dependency* on $\beta_2$: between $\times 1, 2$ → *preconditionner stable*

> [!takeaway]
> $\beta_1$ has a moderate effect on the preconditioner (not raw sharpness), less than predicted by factor $\frac{1 + \beta_1}{1 - \beta_1}$ in the threshold. $\beta_2$ has no effect on sharpness.

**Changing LR during run**: (BS=256)

- Asymmetric response: 
	- short explosion of sharpness and loss when LR doubled
	- preconditioned sharpness does not move for halved LR → goes down to threshold

> [!takeaway]
> Changing LR during run has asymmetric effect on sharpness and loss.
