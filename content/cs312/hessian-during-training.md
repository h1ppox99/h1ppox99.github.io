---
title: Hessian during training
publish: true
date: 2026-10-17
description: What is the role of the Hessian? How does the sharpness behaves,
  how does the normalized sharpness behaves?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
>  - What is the role of the Hessian? How does the sharpness behaves, how does the normalized sharpness behaves?
>  - What are the cross-terms in the Hessian? What parameters are correlated and work together? What is the block structure of the Hessian?

> [!info] Technical details
> - Estimating the max eigenvalue? → Lanczos iterations, see CME 302
> - Estimating the trace of an operator? → recall the trace is the sum of eigenvalues so the best estimation is given by the **Hutchinson estimator** (see below)

> [!definition]- Hutchinson estimator
> - Estimating the **trace**:
> $$
> \boxed{\;\text{tr}(A) = \mathbb{E}[z^T A z], \quad z \sim \mathcal{N}(0, I)\;}
> $$
> *Proof*: write $z$ in the basis of eigenvectors of $A$, then $\mathbb{E}[z^T A z] = \sum_i \lambda_i \mathbb{E}[z_i^2] = \sum_i \lambda_i = \text{tr}(A)$
> - Estimating the **diagonal**:
> $$
> \text{diag}(A) = \mathbb{E}[z \odot (A z)], \quad z \sim \mathcal{N}(0, I)
> $$
> *Proof*: stay in the standard basis (the diagonal is basis-dependent, so the eigenbasis argument does not apply), then $\mathbb{E}[z \odot (A z)]_i = \sum_j A_{ij} \mathbb{E}[z_i z_j] = \sum_j A_{ij} \delta_{ij} = A_{ii}$
> - Estimating the **trace on a restricted subspace** $S$ (orthonormal basis $U \in \mathbb{R}^{d \times k}$, projector $P = U U^T$):
> $$
> \boxed{\;\text{tr}(U^T A U) = \text{tr}(P A P) = \mathbb{E}[z^T A z], \quad z = U g, \; g \sim \mathcal{N}(0, I_k)\;}
> $$
> *Proof*: $z^T A z = g^T (U^T A U) g$, then apply the trace estimator to the $k \times k$ matrix $U^T A U$. Equivalently $z = P g$ with $g \sim \mathcal{N}(0, I_d)$.
> *Parameter block* $b$: take $U$ = the coordinates of block $b$, i.e. $z$ is Gaussian on block $b$ and $0$ elsewhere, which gives $\text{tr}(H_{bb}) = \mathbb{E}[z_b^T H_{bb} z_b]$ (one HVP per sample)

> [!abstract] Experiment design
> - Compare sharpness across time and groups: plot max eigenvalue, trace, normalized sharpness (trace / max eigenvalue) across time and groups.

## Results

### Plots

#### Sharpness across time and groups

![[cs312/plots/a3-inside-the-hessian-a-curvature.webp]]

#### Hessian eigenspectrum during training

![[cs312/plots/a3-inside-the-hessian-a-density.webp]]

#### Block structure of the Hessian

![[cs312/plots/a3-inside-the-hessian-a-blocks-1.webp]]
### Observations and interpretations

#### Sharpness across time and groups

> [!prediction]- Prediction (written before the runs)
> 1. Sharpness across time? → progressive sharpening? 
> 2. Sharpness across groups? → sharpness should be related to the effective LR seen by each group? Look back at [[cs312/activation-and-gradient-norms|Activation and gradient norms]]. Pretty much the same for most groups, expect `mlp_pre_act` to be sharper, maybe q, k norms less sharper by not much?

**Results**:
1. Full $\lambda_{\max}$ drops until ~100M tokens ($2000 \to 2$), then **slowly rises** ($\approx 6$ at 614M) → mild progressive sharpening, carried by the head. Per-group sharpness stable for most groups (between $1e-2$ and 1 for raw, between $1e-4$ and $1e-6$ for normalized). Exception? embedding decreases and head increases
2. **Top eigenvalue?** First inside *embedding* and then inside *head* ! Clean transition between 4 and 10M tokens.

**Intuition**:
1. Head curvature is roughly : $J^{\top} (\text{diag}(p) - pp^{\top})J$ so *curvature naturally raises as the model learns to classify and $p$ becomes more peaked.* 
2. Embedding layer behavior: at beginning it is init using $\frac{1}{d}$ contrary to $\frac{1}{\sqrt{d}}$ scaling for other layers so its *initial values are much smaller*. But the final output is independent of the scale of the embedding layer (since initial contribution to residual stream is small because of init + RMSNorm in layer 0). Hence the same inverse scaling applies.
   
> [!important] Sharpness reparametrization
> Sharpness is dependent of the parametrization of the model. *Scale invariant reparametrization*: if $L(\alpha w) = L(w)$, then we obtain that $\alpha \nabla L(\alpha w) = \nabla L(w)$ so $\nabla^2 L(\alpha w) = \frac{\nabla^2 L(w)}{\alpha^2}$. **Larger weights mean lower sharpness.**
> 

> [!takeaway]
> Sharpness is dependent of the parameter norms for scale invariant layers!

> [!takeaway]
> Sharpness is dominated by the embedding layer at start (small norms into a RMSNorm) and by the head after early training (falling entropy of output distribution: $p$ more peaked)

#### Hessian eigenspectrum during training

**Observations**: 
- *Init*: spectrum is symmetric with very large eigenvalues (due to embedding init scaling).
- *During training*: spectrum becomes *positive* and *very close to zero* (more than 99.9% < 0.01). Though some outliers with eigenvalues still between 1 and 10. Sharpness decreases at beginning (due to embedding layer dominating less) and then slowly increases (progressive sharpening).

> best warmup depends on init, beta parameters and peak LR (not training time)

> [!takeaway]
> Spectrum is symmetric at init and then positive with outliers around 1-10 during training. Nearly all spectrum contained in <0.01 (99.9% of eigenvalues)

#### Block structure of the Hessian

- Most entries of the Hessian belong inside each components' own submatrix (> 80% Frobenius norm after starting at 100%) → *mostly due to head dominating Hessian norm and being independent of others*
- Most couplings are with *attention* and then *mlp*
- Curvature is stable across depths (except for early training as embedding dominates). Curvature jumps at L2 at the end of training  

> [!takeaway]
> Most entries of the Hessian belongs inside each components (because of embedding and head). Most couplings are with attention and mlp, with curvature stable across depths.
