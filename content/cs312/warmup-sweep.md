---
title: Warmup sweep
publish: true
date: 2026-09-23
description: How sensitive is the warmup as an hyperparameter?
assignment: 1
state: Done
---

## Motivation and setup

> [!question]
> How sensitive is the warmup as an hyperparameter?

> [!abstract] Experiment design
> Sweep warmup lengths : 5 values with 3 x multiplier $(1e-3, 3e-2, 1e-2, 0.03, 0.1)$

**Experiment key:** `warmup-tuning-v1`
**Wandb run:** `pajuky83`

**Expected result:** sharp degradation for shorter warmups and less sharp degradation for longer warmups. Degradation for longer warmups one order of magnitude less than for LR comparisons.

**Reasoning:** warmup affects learning rate, which is sensitive. But only affects LR for a portion of the run, so effect is partial. Shorter warmups really mess up initialization and may cause some instabilities in early stage of training, which is recovered after some time

## Results

![[cs312/plots/warmup-tuning-v1-loss-summary.webp]]

*Caption:* loss trajectories + final loss values for sweep of warmup

**Observations**:

1. *Correct!* Too short warmup is detrimental to performance
2. *Correct!* Too large warmup is within noise level
3. Warmup changes **mainly affect the start of the run**, and then loss curves look alike once learning rate is the same (no crossover etc...)

**Interpretation** :

1.  not much intuition about why, apart that initialization is important? very early gradient updates are large because the model is performing very poorly so scaling down the learning rate for them is important (otherwise the signal to noise ratio is overshot). As the first steps unroll the gradient norm stabilizes so we can start running at peak LR?

Seems to be the case on most plots extracted from wandb. We see that for very small warmups, the gradient norm stays high for much shorter. The norm stays larger longer for larger warmups.

For longer warmups, the model stays longer in large gradient regions as the model is still ramping up. 

![[cs312/plots/pasted-image-20260923171117.webp]]

2. Expected : once the warmup is assumed to be "good", then the only change the warmup is doing is messing up the learning rate for a small portion of the run. The effect is within noise level as expected.
3. The warmup portion has a significant influence on the loss gained during the warmup stage, but then downstream performance acts "agnostic" of this first portion of the run. This is consistent with the idea that warmup is necessary for the model to act at the right pace at the beginning to collect useful signal, otherwise the first iterations are kind of wasted and the **model is behind in terms of learning**. This is clearly seen as the kink of the curve happens for all curves but with some delay. Worse loss curves can be superposed on the best ones by shifting them to the left.

> [!done] Conclusion
> - Warmup is necessary to initialize the model gracefully
> - Warmup acts like a threshold : sufficient warmup is necessary (> 0.3%) but larger warmups (>1%) do not help. 
> - Warmup is not sensitive as an hyperparameter : setting it a bit too high only affects the learning rate in minor fashion for a short percent of the run → no big effect
