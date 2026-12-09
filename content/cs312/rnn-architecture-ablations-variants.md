---
title: RNN architecture ablations+variants
publish: true
date: 2026-10-29
description: Which transformer depth tools matter for the modern 4-layer RNN,
  and through which mechanism? Which matter more for RNNs than for transformers?
assignment: 4
state: Done
---

## Motivation and setup

> [!question]
> Which transformer depth tools matter for the modern 4-layer RNN, and through which mechanism? Which matter more for RNNs than for transformers?

Related experiments: Attention architecture ablations+variants, Vanilla RNNs, Depth stabilization for RNNs

> [!abstract] Experiment design
> - supplied P2(d) sweeps: 8 one-component variants of the modern RNN × 5 LRs (×0.25 to ×4 around 1e-3)
> - probes (final ckpt, 32 val seqs, FP32): saturation, input/output DC fraction, knockout of each recurrent layer (output → its mean), per-position loss, stream token-DC (rank collapse)
> - follow-up runs (5 = budget ×1.25): modern lr 2e-3 rerun (noise), no pre-norm on layer 1 only (lr 2e-3, 4e-3), centered position encoding (lr 2e-3), scaled recurrent output $x + s \odot h$ (lr 4e-3)

**Experiment key:** `a4-rnn-ablations` (supplied `a4-rnn-*` sweeps) + `a4-rnn-ablations-followups` (`a4-rnn-no-prenorm-l1-*`, `a4-rnn-rope-centered-lr0.002`, `a4-rnn-scaled-output-lr0.004`, `a4-rnn-lr0.002-rep`)

## Results

### Plots

![[cs312/plots/a4-rnn-ablations-memory.webp]]

![[cs312/plots/a4-rnn-ablations-rank-collapse.webp]]

### Observations and interpretations

#### Table of observations

Δ vs modern RNN best (3.51 at lr 2e-3)

|                        | Performance +/- | Across LRs?                           | Best LR? | Activation/Gradient diagnostic                                                                        |
| ---------------------- | --------------- | ------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------- |
| No depth residuals     | Worse (+0.06)   | Yes (more at high LR)                 | /2       | No big effect, optimization gap as gradients are cut                                                  |
| No pre-norm            | Catastrophic    | No (ok low LR, divergence at ×4)      | Same     | Layers 1-2 linear (sat 0) → long memory (gain at $t \geq 40$); layers 3-4 latched at ×2               |
| Position encoding      | Worse (+0.05)   | Yes                                   | Same     | Layers 2-4 latched at every LR, already at step 100                                                   |
| Final output norm      | Same            | No (better low LR, worse high LR)     | /2       | Stream grows with LR (more saturated but not latched)                                                 |
| Post-norm              | Same            | No (collapse at large LRs)            | /2       | Layer 1 linear (reads raw embedding); ×2: all layers saturated at step 100, depth gradients $10^{-9}$ |
| Gated depth residuals  | Better (-0.02)  | No (better at low LR, worse at large) | /2       | No latching at any LR, all layers alive                                                               |
| Gated recurrent output | Same            | No (better at low LR, worse at large) | /2       | No latching (except L4 at ×4)                                                                         |
| Gated norm             | Better (-0.01)  | Yes                                   | /2 (tie) | Latches like modern at LR ≥ 2e-3                                                                      |

> [!definition] Latching
 > - *Latched layer*: $h_t$ stuck in one saturated pattern, the same at every token → replacing it by its mean costs nothing → the layer is only a bias
> 	- saturated ≠ latched: a saturated layer can still switch with the input
> 	- removable as a constant, not deletable: downstream layers rely on its offset
> - *Modern RNN already latches*: upper layers die early in training, more with larger LR → effectively a 2-layer RNN
> - *Cascade*: a latched layer writes a constant into the stream → next layer's input is mostly token-independent → constant drive → it latches too
> - *What prevents it*: keeping constants out of the stream (token-dependent gates) or diluting them (growing stream)

![[cs312/plots/a4-rnn-ablations-latching-trace.webp]]

> [!takeaway]
> The stacked tanh RNN loses depth by latching: upper layers fall into a saturated fixed point and become biases. Ablations mostly move the loss by changing how many layers stay alive.

#### No depth residuals

**Intuitions**:
- no averaging operation like in attention → no uniform effect (can just set gate for state to 0)
- no latching: all 4 layers essential (knockout 4-8 each) → with no skip a dead layer kills the signal, so the optimizer never latches
- at high LR the MLP output grows ×10-60 (activation zigzag), harmless forward (next pre-norm rescales it) but divides recurrent-input gradients by 10
- cost of no residual = *optimization* (deeper effective path), grows with LR 

![[cs312/plots/a4-rnn-ablations-panel-no-residual.webp]]

> [!takeaway]
> Residuals matter much less for the RNN: no attention averaging → no rank collapse. The cost is simply optimization efficiency as gradients get cut.

#### No pre-norm

**Intuitions**:
- no norm → layer 1 reads the raw (small) embedding → tanh in its linear regime → no saturation → gradient survives across time → long memory
- *worse at low LR*: slow start, not a fixed cost → small input means a state driven by its own recurrence, starved of tokens → fixing the scale through weights takes time $\propto$ 1/LR → low LR runs out of budget before catching up
- *divergence at higher LR*: sudden non-finite gradient, gradient explosion through unsaturated layers?

![[cs312/plots/a4-rnn-ablations-panel-no-prenorm.webp]]

> [!takeaway]
> Removing pre-norm keeps the bottom layers unsaturated → long memory → best run of the sweep. Costs: a **slow start at every LR** (not recovered at low LR) and divergence one LR step above the best.

#### Position encoding

**Intuitions**:
- recurrence already knows position → rotation adds no information

![[cs312/plots/a4-rnn-ablations-panel-rope.webp]]

> [!takeaway]
> Rotating the recurrent input removes capacity instead of adding position information.

#### Final output norm (adding)

**Intuitions**:
- the loss no longer depends on the stream scale → stream grows with LR
- recurrent write capped by tanh + stream uncapped → its share of the normalized stream shrinks → drowned rather than latched (or simply unused: can't tell apart)
- better at low LR, worse at high LR: freeing the scale is beneficial at lower LR

![[cs312/plots/a4-rnn-ablations-panel-final-norm.webp]]

> [!takeaway]
> No need for final norm because recurrent writes are bounded + stream is small.

#### Post-norm

**Intuitions**:
- only affecting *depth*
- same collapse as attention for larger LRs → large MLPs inputs + norm destroy the residual connection
- issue is more $\tanh$ saturation than vanishing gradients

![[cs312/plots/pasted-image-20261029110048.webp]]

> [!takeaway]
> Post-norm works at moderate LR, then the residual connection is damaged by MLP inputs.

#### Gating

**Intuitions**:
- *Gated residuals / gated output*: the write $g \odot h$ varies with the token even if $h$ drifts to a constant → no constant enters the stream → no latching, all layers alive
	- better at low LR, worse at high LR → best LR shifts down
	- not about shrinking the write: a constant scale still latches
- *Gated norm*: gate on the branch input, the write is still $h$ → latches like modern

![[cs312/plots/a4-rnn-ablations-panel-gating.webp]]

> [!takeaway]
> Token-dependent output gates keep every layer alive by keeping constants out of the stream.

> [!takeaway]
> Gating residuals is most effective, then norms and finally output.

#### RNN vs transformer

- *Matter less for the RNN*: 
	- residuals (no averaging → no rank collapse)
	- post-norm (shallow → depth gradients survive)
	- pre-norm (removing it helps)
	- final norm (stream stays small on its own)
- *Opposite sign*: position information (RoPE helps the transformer, rotation kills RNN layers)
- *Same*: gated residuals help both
- *Diagnostics*: stream token-DC for residuals; output DC + mean-knockout for latching; last-token gradient reach + per-position loss for memory

> [!takeaway]
> Transformer tools keep depth trainable (rank collapse, logit / attention scale). The RNN's bottleneck is tanh latching and saturation; tools matter through how they change the tanh drive and whether constants reach the stream.
