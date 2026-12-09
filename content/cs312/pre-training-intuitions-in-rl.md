---
title: Pre-training intuitions in RL
publish: true
date: 2026-11-26
description: How does the best LR scale with batch size (in episodes)? Does the
  gradient noise scale predict where larger batches stop paying off?
assignment: 7
state: Done
---

## Motivation and setup

> [!question]
> - How does the best LR scale with batch size (in episodes)? Does the gradient noise scale predict where larger batches stop paying off?
> - Is performance a function of $\eta \lambda$, as in pre-training? How does $1/(\eta \lambda)$ compare with the number of updates?
> - Where does extra width stop helping? Does depth help? How does the KL-adapted LR scale with width and depth?
> - Does decaying the LR help final and mean-over-training returns when the landscape itself moves?
> - Does an EMA of weights help? Are there barriers between policies, and do they depend on when runs were forked?

Related experiments:
- Batch size + LR cross-sweep
- Learning rate + weight decay cross sweep
- [[cs312/depth-vs-width|Depth vs width]]
- Schedulers sweep
- Scheduler sweep <> EMA
- [[cs312/mode-connectivity|Mode connectivity]]

> [!abstract] Experiment design
> - **Batch size and LR:** $B \in \{8, 32, 128\}$ episodes $\times$ $\eta \in \{10^{-5}, 3 \cdot 10^{-5}, 10^{-4}\}$, noise scale every 10 batches, compare at fixed env steps and fixed updates → *27 runs*
> - **Is ηλ the right quantity:** $\eta \in \{10^{-5}, 3 \cdot 10^{-5}, 10^{-4}\} \times \lambda \in \{0, 0.01, 0.03, 0.1, 0.3\}$, track param norm → *45 runs*
> - **Width and depth:** `fair()` (zero-init blocks, target KL 0.02), width $\in \{16, 64, 256, 1024, 2048\}$ at depth 1, depth $\in \{2, 4, 8\}$ at width 64, width 1024 with scaled value net, untuned depth 1 / 4 → *33 runs (12 GPU)*
> - **LR schedules:** constant, linear, cosine, cosine + 5% warmup, WSD (20% decay) $\times$ peak $\eta \in \{3 \cdot 10^{-5}, 10^{-4}\}$ → *30 runs*
> - **Weight averaging and basins:** EMA 0.9, 3 independent seeds, parent forked at 1M / 2.5M steps with 2 data seeds each, `interpolate` + uniform average of forks → *11 runs*

**Experiment key:** 
- `batch-lr`
- `lr-wd`
- `width-depth`
- `schedules`
- `averaging`

## Results

### Batch size and LR

#### Plots

![[cs312/plots/rl-batch-lr-steps.webp]]

- **Best LR grows with batch size** (as in pre-training) 
- BS 32 is best at a fixed env-step budget 
	- BS 8 is too noisy
	- BS 128 takes too few updates

![[cs312/plots/rl-batch-lr-scaling.webp]]

- Best LR ≈ **linear** in batch size (noisy regime, below critical batch size)

![[cs312/plots/rl-batch-lr-updates.webp]]

- Curves overlap at a fixed env-step budget 
	- characteristic of the **noisy regime** (performance is only a function of environment steps)
	- (middle batch slightly ahead by the end)

- Larger batches ahead at a fixed number of updates → each update is worth more with more episodes

![[cs312/plots/rl-batch-lr-noise-scale.webp]]

- **Noise scale** ≈ same for every batch size, far above all of them (1,000)
	- predicts gains past the largest batch
	- BUT gains not observed 
		- run is not BS/LR limited? but instead the trust region is limiting step size

- (technical detail) Per-batch ratio is biased low at small batches (negative $|G|^2$ estimates dropped) → pool $\mathrm{tr}\,\Sigma$ and $|G|^2$ before dividing

#### Takeaway

> [!takeaway]
> Training is in the noisy regime where LR scales **linearly** with BS. Intermediate BS=32 performs best.

### Is ηλ the right quantity

#### Plots

![[cs312/plots/rl-lr-wd-product.webp]]

- **No dependence on $\eta \lambda$** 
- **Performance of each decay:**
	- mild decay helps a little (best perf at $\lambda \approx 0.03$ and $\eta \approx 3 \cdot 10^{-5}$))
	- strongest decay hurts at every LR
	- smallest LR is flat in $\lambda$

![[cs312/plots/rl-lr-wd-param-norm.webp]]

- Only strongest decay reaches $1/(\eta \lambda)$ within the run → **equilibrium is not reached** for other decays

#### Takeaway

> [!takeaway]
> $\eta \lambda$ is not the right quantity because runs do not reach the equilibrium stage. Only the strongest decay reaches the equilibrium stage, but it hurts performance.

### Width and depth

#### Plots

![[cs312/plots/rl-width-depth-progress.webp]]

- **Width sweep:**
	- more width helps up to 1024 then falls back
	- more seed spread at the top
- Adjusting value net width?
	- does not help, within seed noise
- **Depth sweep:**
	- depth 2 ≈ depth 1
	- deeper is worse 
	- fair tuning helps very moderately (not a tuning issue)

![[cs312/plots/rl-width-depth-settled-lr.webp]]

- **LR scaling:**
	- width: best LR decreases with width as $\text{width}^{-0.63}$
	- depth: best LR decreases with depth as $\text{depth}^{-0.72}$

![[cs312/plots/rl-width-depth-untuned.webp]]

- **Effect of tuning:**
	- untuned depth 4 runs at a much *larger KL per update and clip fraction* (fixed LR is too big for the deeper net)

#### Takeaway

> [!takeaway]
> **Scaling width helps** (until 1024) and LR needs to be scaled down. Scaling depth does not help (mildly at depth 2).

### LR schedules

#### Plots

![[cs312/plots/rl-schedules.webp]]

- **Decay does not help**:
	- No schedule beats constant, on final or mean-over-training progress 
- **Different schedules make no difference**:
	- schedules all fall within noise

![[cs312/plots/rl-schedules-curves.webp]]

- **No cooldown jump**: WSD keeps the same slope after its decay starts, unlike the loss drop in pre-training
- **Decay stalls learning**: warmup + cosine flattens once its LR has decayed, while constant keeps climbing

#### Takeaway

> [!takeaway]
> Landscape moves too much for decaying LR to help. Decay only costs optimization progress.

### Weight averaging and basins

#### Plots

![[cs312/plots/rl-averaging-ema.webp]]

- **EMA**:
	- very close to raw weights through training
	- slightly smoother at the end → little gain 

![[cs312/plots/rl-averaging-interpolation.webp]]

- **Interpolation**:
	- distinct basins for independent seeds (hurts performance a lot)
	-  forks during training: 
		- no barrier
		- average is as good as its members

#### Takeaway

> [!takeaway]
> Interpolation hurts a lot for different seeds as they fall in different basins. It does not help either when forking later in the run.

## Notes

- Why is 0.01/0.03 KL per batch (multiple optimizer steps) considered healthy?
	- usual values for trust-regions in TRPO and PPO (trust-regions are needed for the surrogate objective to be valid)
	- these values line up with clipping at 0.2 [^1] → healthy runs would have moderate clipping percentiles (20-40%) 

[^1]: **Second order approximation**: with $r = \log w = \log \frac{\pi_{\text{new}}}{\pi_{\text{old}}}$ on $\pi_{\text{old}}$'s samples, $\mathbb{E}[e^r] = 1$ → $\mathbb{E}[r] + \tfrac12 \mathbb{E}[r^2] \approx 0$ $$\mathrm{KL}(\pi_{\text{old}} \,\|\, \pi_{\text{new}}) = -\mathbb{E}[r] \approx \tfrac12 \mathbb{E}[r^2] \quad\Rightarrow\quad \mathrm{RMS}(r) \approx \sqrt{2\,\mathrm{KL}}$$
	- KL $= 0.02$ → $\mathrm{RMS}(r) \approx 0.2$ → typical sample sits at the clip edge ($\log 1.2 = 0.18$, $\log 0.8 = -0.22$)
	- **Gaussian assumption**: $r \sim \mathcal{N}(m, v)$ → small mean shift makes $r$ ≈ linear in the action noise, summed over 17 action dims
		- $\mathrm{KL} = -\mathbb{E}[r]$ → $m = -\mathrm{KL}$
		- $\mathbb{E}[e^r] = e^{m + v/2} = 1$ → $v = 2\,\mathrm{KL}$ (exact for a Gaussian, same as the Taylor step)
		- clip fraction $= P(r < \log 0.8) + P(r > \log 1.2) = \Phi\!\left(\frac{\log 0.8 + \mathrm{KL}}{\sqrt{2\,\mathrm{KL}}}\right) + 1 - \Phi\!\left(\frac{\log 1.2 + \mathrm{KL}}{\sqrt{2\,\mathrm{KL}}}\right)$
		- → $15\%$ / $31\%$ / $41\%$ at KL $0.01$ / $0.02$ / $0.03$, $65\%$ at $0.1$ (grey curve)

	- ![[cs312/plots/kl-clip.webp]]
