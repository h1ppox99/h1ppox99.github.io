---
title: Number of loops and performance
publish: true
date: 2026-11-01
description: What do we lose by sharing middle blocks at fixed applications?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> - What do we lose by sharing middle blocks at fixed applications? 
> - What changes at inference with fewer/more passes? Do looped models generalize to loop counts not seen in training?
> - Can tokens exit the loop early?

Related experiments:
- [[cs312/signal-propagation-in-looped-models|Signal propagation in looped models]]
- [[cs312/extra-deep-looping|Extra deep looping]]

> [!abstract] Experiment design
> - Prelude + coda + core of $6/R$ blocks looped $R \in \{1, 2, 3, 6\}$ times, LR tuned per $R$
> - Loss vs stored parameters and compute
> - Checkpoint evals at other pass counts (no new runs)
> - Early exit: token stops when its relative update falls below $\varepsilon$ (no new runs)

**Experiment key:** `looping` and `a5-capacity-v1` (reused, $R = 1$)

## Results

### Sharing patterns

#### Predictions

- **Parameter counts**: looping enables to reduce nearly proportionally (expect for prelude/coda) the number of parameters while maintaining the same number of FLOPs per forward pass.
- Performance is an increasing function of the number of parameters so we expect that the more we share, the worse the performance will be.

#### Plots

![[cs312/plots/looping-capacity.webp]]

- Performance degrades as more parameters are shared. There are diminishing returns of having more stored parameters. 
#### Takeaway

> [!takeaway]
> Performance degrades with the number of parameters shared.

### Fewer or more passes at inference

#### Plots

![[cs312/plots/looping-passes.webp]]

- Left panel: every sharing pattern is **best at its trained pass count**, loss rises on both sides
- More passes hurt **more** when more is shared ($R = 6$ degrades fastest, $R = 2$ slowest) → no free compute at inference
- d8 curves = same d8 checkpoint, no training: fewer blocks = middle blocks dropped, more = six middle blocks cycled again (black) or block 6 repeated (red)
- Cycling d8's unique blocks degrades slowest of all, repeating its last block explodes ???

#claude-draft
- Middle panel, identity loops: extra passes make the stream grow out of the coda's range → loss rises roughly linearly
- **Norm + injection extrapolates flat**: fixed point → extra passes change nothing; fewer passes still hurt
- Right panel: same for the one-block ladder, every $R$ best at its own trained count

#### Takeaway

> [!takeaway]
> Models perform best at the pass count they were trained at. Models which share less parameters degrade slower.

> [!takeaway]
> Proper boundary makes model converge to a fixed point.

### Early exit

#### Plots

![[cs312/plots/looping-exit.webp]]

- Per-token exit on relative update ≈ every token stopping at the same pass → **no gain from adaptive compute**
- $R = 18$ fixed point: ~11 passes on average reach the full-depth loss

#### Takeaway

> [!takeaway]
> Loop converges to a fixed point and val loss converges exponentially with passes → exiting early costs nothing.

> [!takeaway]
> All tokens converge at same speed → no gain from adaptive compute.
