---
title: Fine-tuning with limited data
publish: true
date: 2026-11-17
description: Which starting point (related DNA, text, nucleotide noise, scratch)
  gives the lowest loss on the target pool, and does its advantage shrink with
  more passes?
assignment: 6
state: In progress
---

## Motivation and setup

> [!question]
> - Which starting point (related DNA, text, nucleotide noise, scratch) gives the lowest loss on the target pool, and does its advantage shrink with more passes?
> - How does each initialization scale with target sample count? What is pretraining worth in effective target samples?
> - Which adaptation of the related-DNA model helps: weight decay, decay toward initialization, freezing head or body?

Related experiments:
- [[cs312/architecture-with-limited-data|Architecture with limited data]]
- [[cs312/regularization-with-limited-data|Regularization with limited data]]
- Optimization with limited data

> [!abstract] Experiment design
> - **Full fine-tuning:** each initialization fine-tuned on the target pool at several pass counts, LR tuned per init and pass count, scratch = baseline recipe
> - **Scaling and effective samples:** vary the target sample count, LR tuned per size, fit $L(n)$ per init
> - **Adapting related DNA:** weight decay toward zero vs toward initialization, frozen head, frozen body

## Results

### Full fine-tuning

> [!prediction]- Prediction (written before the runs)
> - Finetuning helps if the additional data is mildly related.
> - It should hurt if the additional data is unrelated as circuits have to be broken and rebuilt → making optimization harder

#### Plots

![[cs312/plots/ft-a-best.webp]]

![[cs312/plots/ft-a-lr-sweep.webp]]

![[cs312/plots/ft-a-best-lr.webp]]

![[cs312/plots/ft-a-curves-16.webp]]

![[cs312/plots/ft-a-from-pretrained.webp]]

- Full ft on related data helps a lot: 0.03 improvement. Even at epoch 1. More epochs do not help. 
	- Related DNA zero-shot already at the scratch floor → fine-tuning only closes a small distribution shift → done within the first fraction of an epoch
- Full ft on text data helps during first epochs but then hurts performance consistently.

- LRs has to be very small (1e-5 DNA/ 1e-4 DCLM) otherwise overfitting after 3/5 (DNA/DCLM) epochs.
#### Takeaway

> [!takeaway]
> Related DNA data pretraining helps considerably (-0.04).

> [!takeaway]
> DCLM text helps at low finetuning step counts but hurts at larger ones.

> [!takeaway]
> Nucleotide noise does not help performance + hurts at low pass counts.

> [!takeaway]
> Larger pass counts require smaller LRs for related DNA ($\times$ 4 epochs → $/ 10$ LR).

### Scaling and effective samples

> [!prediction]- Prediction (written before the runs)
> See above.

#### Plots

![[cs312/plots/ft-b-scaling.webp]]

#### Takeaway

> [!takeaway]
> Scaling fine-tuning pool size yields logarithmic benefits.

> [!takeaway]
> Interactions are well predicted by how related domains are. Benefit of good pretraining (related DNA) shrinks as slope is $2 \times$ flatter.

|             | Slope against scratch |
| ----------- | --------------------- |
| Related DNA | 1/2                   |
| DCLM        | 2/3                   |
| Nucleotide  | 5/3                   |

### Adapting related DNA

#### Plots

![[cs312/plots/ft-c-variants.webp]]

#### Takeaway

> [!takeaway]
> Freezing body hurts (+0.02) while freezing head is fine.

> [!takeaway]
> WD has little influence on performance, both to init or zero are fine (larger WD is ok towards init).
