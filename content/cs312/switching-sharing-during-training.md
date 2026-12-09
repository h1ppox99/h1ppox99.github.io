---
title: Switching sharing during training
publish: true
date: 2026-11-01
description: Is it better to start with sharing and specialize later, or start
  unique and compress later?
assignment: 5
state: Done
---

## Motivation and setup

> [!question]
> Is it better to start with sharing and specialize later, or start unique and compress later?

Related experiments:
- [[cs312/number-of-loops-and-performance|Number of loops and performance]]

> [!abstract] Experiment design
> - Switch after update 4,688 of 9,375, optimizer reset: loop → unique (copy shared block), unique → loop (parameter-wise mean)
> - Controls: Adam reset with original sharing, random weights in second phase
> - Presets `loop-to-unique`, `unique-to-loop`, `loop-reset`, `unique-reset` in `sweeps.py`

**Experiment key:** `looping`

## Results

### Loop to unique

#### Plots

![[cs312/plots/looping-switching.webp]]

![[cs312/plots/looping-lora-interp.webp]]

#claude-draft
- Untying halfway recovers about two thirds of the gap to d8, small bump at the switch
- Adam reset alone costs nothing: loop-reset = loop, unique-reset = d8
- Per-pass specialization is **not low-rank**: mean block + rank-$k$ differences only beats the tied model at rank ~128 (half the parameters again)

#### Takeaway

#claude-draft

> [!takeaway]
> Starting shared and specializing later is almost as good as unique from the start → sharing is a cheap warm start; what the copies learn after untying is spread over many directions.

### Unique to loop

#### Plots

![[cs312/plots/looping-merge.webp]]

![[cs312/plots/looping-switching-head-start.webp]]

#claude-draft
- Parameter mean destroys the function (loss jumps to ~5), even aligned / function-matched merges stay far off → trained unique blocks are **not interchangeable**
- After the switch, unique → loop sits on the loop-from-scratch curve but ends ~1700 updates behind it → **worse than looping from the start**
- Random restart much worse → merged weights still carry some knowledge

#### Takeaway

#claude-draft

> [!takeaway]
> Compressing a trained unique model into one shared block throws away most of what it learned: the blocks specialize into incompatible functions, so merging is worse than sharing from the start.
