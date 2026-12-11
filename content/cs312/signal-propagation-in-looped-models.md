---
title: Signal propagation in looped models
publish: true
date: 2026-11-01
description: Which boundary map between passes keeps signal propagating through
  a looped model?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - How do activations, gradients and residual updates evolve per pass compared to d8? 
> - Which boundary map fixes it?

Related experiments:
- [[cs312/number-of-loops-and-performance|Number of loops and performance]]

> [!abstract] Experiment design
> - Activation RMS, gradient RMS, relative residual-update size per pass vs d8
> - Boundary map $B(h) = \text{RMSNorm}(h) + \alpha a$: identity / norm / injection / both
> - Own looping designs (1 block looped 6 times)

## Results

### Signal propagation per pass

> [!prediction]- Prediction (written before the runs)
> - Looping causes to reuse similar parameters, hence the alignment is close to $1$? this does not make much sense. Norm of activations is expected to grow faster than for different parameters blocks. As a consequence norm of gradients across loops should drop faster compared to gradients in d8.
> - The relative update-size across layers should go down for looped architectures as activation norm grows ? Across loops, the relative update size size should go down also for the same reason.  

#### Plots

![[cs312/plots/looping-signals-sharing.webp]]

- **Init**:
	- Activation RMS scales larger for models sharing more parameters, and gradients are smaller. The factor is mild ($2 \times$).
	- Relative update size are harder to analyze as architectures do not have the same number of writes to the residual stream. As a consequence relative writes are larger for models looping only a few times... but indeed looping with one block causes relatives updates to be $2 \times$ smaller (0.25 vs. 0.5).
- **End of training**:
	- *No particular trend* appears. Activation and gradient RMS are close. 
	- For models looping a lot, the *relative write by the coda is large*. Indeed, the looped layer works on refining the representations but does not translate the understanding to next token prediction features. This role is entirely left to the coda, which has to write a lot to the residual stream. The logits lens plot provides evidence for this.

![[cs312/plots/looping-lens.webp]]
#### Takeaway

> [!takeaway]
> At init, correlation between weights in looped models cause mildly larger activation RMS and smaller gradients (2 $\times$). This does not remain during training.

> [!takeaway]
> **Coda** is doing a lot of work in looped models, as it translates refined representations to next token prediction features.

### Boundary maps

> [!prediction]- Prediction (written before the runs)
> Four variants are tested:
> $$
> B(h) = \mathrm{RMSNorm}(h) + \alpha a
> $$
> with and without norm and with and without prelude injection.
>
> 1. RMSNorm helps with relative update size → makes it larger
> 2. Prelude injection helps with forgetting and adds more direct connections from prelude to the coda: kind of like UNet style?
>
> |                      | RMSNorm                                                                                       | No RMSNorm                                                                                                         |
> | -------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
> | Prelude injection    | Breaks identity mapping but adds the prelude to recover some sort of signal propagation → net effect unclear | Prelude injection adds residual connections directly from prelude to later loops. Skip connections kind of?        |
> | No prelude injection | **Catastrophic** → adding Norm inside residual stream causes vanishing gradients              | Baseline: identity mapping helps with signal propagation. At init, gradients are slightly lower when looping a lot |

#### Plots

![[cs312/plots/looping-boundary.webp]]

![[cs312/plots/looping-signals-boundary.webp]]

![[cs312/plots/looping-norm-dynamics.webp]]

- Norm alone is catastrophic (no training) → expected as it destroys the residual stream. Activation RMS grows exponentially during first steps and gradients die.
- **Injection improves performance!**
- Norm helps when there is injection? → injection maintains an identity so gradients do not die. Norm helps in this case by making relative updates larger, which reduces the pressure on the coda in fixing the final output? 
#### Takeaway

> [!takeaway]
> Using norm helps with making larger relative updates, but requires prelude injection to maintain identity mapping and avoid vanishing gradients.

> [!takeaway]
> Prelude injection helps with signal propagation. **Prelude is necessary from an iterative operator standpoint**, the update should be prompt dependent, otherwise loops would converge to a fixed point that is independent of the prompt. More generally, the initialization of the recurrent state and the supplied "data" for each loop (through the prelude) are different questions. Hence using a random init for the recurrent state does not hurt that much.

→ reference is this [paper](https://arxiv.org/pdf/2502.05171v2)
### Other looping designs

> [!prediction]- Prediction (written before the runs)
> - Learning injection (with and without norm)

#### Plots

![[cs312/plots/looping-learned-injection.webp]]

![[cs312/plots/looping-alpha-scales.webp]]

- Learning injections has no effect, even if injections become smaller than 1. Roughly this adds a redundant degree of liberty as the scale of the prelude and the scale of the recurrent updates can change too. 

## Some references

**References**: 

- [Blog post IFM](https://ifm-research.notion.site/Towards-Looped-Models-Done-Right-3ade511912ec8128987dfeb7a5580043)

> [!takeaway]
> Prelude and coda sandwiching looping are good, especially for multi-step reasoning tasks.

	- The sandwich envelope [^1] improves instance-conditioned, multi-step answer derivation. Its largest and most consistent benefits occur on tasks that require quantitative, symbolic, or heterogeneous reasoning over the supplied input → *logical, multi-step reasoning happens in the middle layers*
	- The sandwich envelope does not consistently improve knowledge-intensive or requirement-constrained tasks. Tasks that depend heavily on stored knowledge or strict output and interface requirements show mixed or negative changes

> [!takeaway]
> Input injection is good. It helps a lot for tasks that are context-dependent and specification-constrained (clear prompt).

	- Input injection primarily benefits context-dependent and specification-constrained tasks.
	- *BUT* prelude-state injection can impair quantitative reasoning.

> [!takeaway]
> Additional latent-state structure does not help.

	- Having two loops in parallel with different frequencies (memory updates) does not help performance. 

The recurrent state could be initialized randomly and rely only on prelude injection to get information from embedding, but this does not help performance (but does not degrade it either).

- [Relaxed recursive transformers](https://arxiv.org/pdf/2410.20672)

Allowing to add LoRA adapters to layers looped enables to interpolate between a full transformer variant and a looped variant. Each LoRA adapter is defined as the truncated SVD of the difference between full transformer weights and shared looped weights up to the rank of the LoRA adapter. 

- [Parcae blog post](https://sandyresearch.github.io/parcae/)

The boundary is $h_{t+1} = \bar{A}h_t + \bar{B}e + \bar{\mathcal{R}}(h_t, e)$ and then we need to reparametrize $\bar{A}$ such that $\rho(\bar{A})<1$. This done by writing:
$$
\bar{A} = \exp(\underbrace{\Delta}_{\text{learned vector}} A) \quad \text{with} \quad A := \text{Diag}(-\exp(\underbrace{\log_A}_{\text{learned vector}}))
$$

[^1]: Meaning that the architecture is embedding, prelude, looping, coda and output head. Instead of embedding, looping and output head.
