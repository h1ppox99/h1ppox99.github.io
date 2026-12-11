---
title: Noise levels vs. size and training length
publish: true
date: 2026-09-28
description: How does the noise level of a run vary with model size and training length?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How does the noise level of a run vary with model size and training length?

Related experiments:
- Noise levels vs. hyperparameters
- Different sources of noise

> [!abstract] Experiment design
> - 3 seeds for each of the following settings:
> 	- Model size : d6 for 614M tokens (vs. current noise for d8)
> 	- Training length : d6 for 1.23B tokens (vs. noise measured for d6)

> [!prediction]- Prediction (written before the runs)
> **Expected result:** 
> - for a fixed model, longer training leads to :
> 	1. smaller irreducible noise (loss landscape is smoother, or just loss values are lower)
> 	2. higher trajectory noise
> → hard to predict
> - for a fixed training length, larger models leads to :
> 	1. higher irreducible noise (loss landscape is rougher)
> 	2. same trajectory noise (same hyperparameters configuration, same training length)
> → higher noise
>
> **Reasoning:** following intuition from Noise levels vs. hyperparameters, irreducible noise level is due to loss landscape, dictated by model size and training length. Exploring same hyperparameters configuration so trajectory noise is expected to be similar? 

## Results

![[cs312/plots/capability-variation-v1-by-capability-1.webp]]

**Observations**:

1. At fixed training length, noise is lower for larger models ($2 \times$ difference between $d6$ and $d8$)
2. At fixed model size, training longer leads to increased noise ($2 \times$ difference for $d6$ at $2 \times$ training length)

**Interpretation** :

1. Is there a question of number of steps? Be careful about that?
2. Model lands in a lower loss region, where probably irreducible noise is smaller. But more importantly, training for longer implies using larger learning rate because of the different linear schedule, which amplifies noise of type 2 (trajectory noise) as seen in Noise levels vs. hyperparameters. This is likely the driving factor. 

> [!done] Conclusion
> - Fixed training length, noise grows with smaller models
> - Fixed model size, noise grows with longer training length
