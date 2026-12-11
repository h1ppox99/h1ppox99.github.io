---
title: Deep Learning Alchemy
publish: true
kind: notes
subtitle: CS 312 · experiment notes
description: "Lab notebooks from Stanford's CS 312: one question per campaign,
  the sweeps that answer it, and what I took away."
cssclasses:
  - cs312-hub
---

*[CS 312, Deep Learning Alchemy, Stanford, fall 2026.](https://deep-learning-alchemy.github.io/)*

Below is a sample from my experiment notes that I built during the [class](https://deep-learning-alchemy.github.io/). The class covers 7 topics, each studied through simple questions and associated experiments:

<ul class="cs312-topics">
<li class="cs312-a1"><span class="cs312-num">1</span><a href="#1--basics-hyperparameter-tuning-and-scaling">Basics: Hyperparameter tuning and scaling</a></li>
<li class="cs312-a2"><span class="cs312-num">2</span><a href="#2--optimization-1-hyperparameter-invariants">Optimization 1: Hyperparameter invariants</a></li>
<li class="cs312-a3"><span class="cs312-num">3</span><a href="#3--optimization-2-loss-landscapes">Optimization 2: Loss landscapes</a></li>
<li class="cs312-a4"><span class="cs312-num">4</span><a href="#4--architecture-1-stability-across-depth-and-time">Architecture 1: Stability across depth and time</a></li>
<li class="cs312-a5"><span class="cs312-num">5</span><a href="#5--architecture-2-extending-model-capacity">Architecture 2: Extending model capacity</a></li>
<li class="cs312-a6"><span class="cs312-num">6</span><a href="#6--generalization-data-efficient-algorithms">Generalization: Data-efficient algorithms</a></li>
<li class="cs312-a7"><span class="cs312-num">7</span><a href="#7--exotic-reinforcement-learning">Exotic: Reinforcement learning</a></li>
</ul>

Each campaign below states its question, the experiment design, the plots, and the takeaways I drew from them, written as I went. Recall that they are notes and not polished findings. Conclusions from these experiments are not definitive and can vary across settings.

<p class="cs312-stats"><span><b>1,583</b> runs</span><span><b>68</b> campaigns</span><span><b>38</b> published so far</span></p>

## 1 · Basics: Hyperparameter tuning and scaling

<div class="cs312-grid cs312-a1">

> [!campaign] [[cs312/batch-size-sweep|Batch size sweep]]
> ![[cs312/plots/batch-size-tuning-v1-loss-summary.webp]]
>
> *How sensitive is the batch size as an hyperparameter?*
>
> **Takeaway.** In our setting batch size below 128 is fine.

> [!campaign] [[cs312/learning-rate-sweep|Learning rate sweep]]
> ![[cs312/plots/lr-tuning-v1-loss-summary.webp]]
>
> *How sensitive is the learning rate as an hyperparameter?*
>
> **Takeaway.** Learning rate is a **sensitive** hyperparameter

> [!campaign] [[cs312/warmup-lr-cross-sweep|Warmup + LR cross-sweep]]
> ![[cs312/plots/warmup-lr-crosstuning-v1-by-warmup-loss-summary.webp]]
>
> *How does warmup evolves when learning rate changes? How do they co-vary?*
>
> **Takeaway.** Optimal LR is independent of warmup.

> [!campaign] [[cs312/warmup-sweep|Warmup sweep]]
> ![[cs312/plots/warmup-tuning-v1-loss-summary.webp]]
>
> *How sensitive is the warmup as an hyperparameter?*
>
> **Takeaway.** Warmup is necessary to initialize the model gracefully

> [!campaign] [[cs312/weight-decay-sweep|Weight decay sweep]]
> ![[cs312/plots/weight-decay-tuning-v1-loss-summary.webp]]
>
> *How sensitive is weight decay as an hyperparameter?*
>
> **Takeaway.** Weight decay is a **relatively insensitive** hyperparameter

> [!campaign] [[cs312/scaling-law-attempt|Scaling law attempt]]
> ![[cs312/plots/scaling-laws-v1-overlay.webp]]
>
> *Can we make predictions across scales for various setups?*
>
> **Takeaway.** Scaling laws are **less reliable for suboptimal recipes**

> [!campaign] [[cs312/bending-scaling-law|Bending scaling law]]
> ![[cs312/plots/chinchilla-scaling-v1-baseline.webp]]
>
> *How can we obtain different slopes for scaling laws? How do scaling laws look like on the data scaling axis?*
>
> **Takeaway.** Scaling data with model size yields steeper scaling laws

> [!campaign] [[cs312/data-scaling-law|Data scaling law]]
> ![[cs312/plots/data-scaling-d6-v1-1.webp]]
>
> *How does loss scales with the amount of data?*
>
> **Takeaway.** Model performance scales well under the baseline setting with more data

> [!campaign] [[cs312/activation-and-gradient-norms|Activation and gradient norms]]
> ![[cs312/plots/profile-activation-train-rms.webp]]
>
> *How do internal statistics evolve across training, across depth in the baseline setting?*
>

> [!campaign] [[cs312/data-repetition-scaling-laws|Data repetition scaling laws]]
> ![[cs312/plots/data-repetition-v1.webp]]
>
> *How does data repetition affect scaling laws?*
>
> **Takeaway.** Mild repetition ($\leq 4$ epochs) is nearly free, and scaling laws stay predictive

> [!campaign] [[cs312/influence-of-hyperparameters-on-activation-and-gradient-norms|Influence of hyperparameters on activation and gradient norms]]
> ![[cs312/plots/norms-compare-batch-size-trajectory-gradient-layer3.webp]]
>
> *How do specific hyperparameters influence the evolution of activation and gradient norms across training and depth?*
>
> **Takeaway.** Activation norms and gradient norms have inverse behavior [^1]

> [!campaign] [[cs312/joint-fit-scaling-law|Joint fit scaling law]]
> ![[cs312/plots/joint-fit-v1.webp]]
>
> *What scaling law do we obtain when scaling both model size and data size jointly? (similar to Chinchilla method 3)*
>
> **Takeaway.** Model size and data scaling laws can be fit jointly.

> [!campaign] [[cs312/noise-levels-vs-size-and-training-length|Noise levels vs. size and training length]]
> ![[cs312/plots/capability-variation-v1-by-capability-1.webp]]
>
> *How does the noise level of a run vary with model size and training length?*
>
> **Takeaway.** Fixed training length, noise grows with smaller models

</div>

<p class="cs312-more">13 more campaign(s) from this assignment still remain to be published.</p>

## 2 · Optimization 1: Hyperparameter invariants

<div class="cs312-grid cs312-a2">

> [!campaign] [[cs312/sgd-adam-and-rmsprop-in-nqm|SGD, Adam and RMSProp in NQM]]
> ![[cs312/plots/a2-p31a-sgd.webp]]
>
> *How does the optimal learning rate evolve with batch size in the NQM setting for SGD, Adam and RMSProp?*
>
> **Takeaway.** Optimal LR scales **linearly** with batch size for SGD and **sublinearly** for Adam and RMSProp (exponent ≈ 0.9)

> [!campaign] [[cs312/influence-of-noise-scale-curvature-in-nqm|Influence of noise scale & curvature in NQM]]
> ![[cs312/plots/a2-p31c-noise.webp]]
>
> *How are results affected by noise scale in the NQM? Especially scaling exponents.*
>
> **Takeaway.** Noise sets the Adam / RMSProp exponent: **square root** scaling once noise dominates $v$, already at $\sigma = 10$

> [!campaign] [[cs312/momentum-and-batch-size-in-nqm|Momentum and batch size in NQM]]
> ![[cs312/plots/a2-p31d-momentum.webp]]
>
> *What does each momentum term (first and second order) do in NQM? What happens at low and large batch sizes?*
>
> **Takeaway.** Small batch size: momentum gives **no gain** for SGD or Adam → it only rescales the effective LR $\eta/(1-\mu)$

</div>

<p class="cs312-more">4 more campaign(s) from this assignment still remain to be published.</p>

## 3 · Optimization 2: Loss landscapes

<div class="cs312-grid cs312-a3">

> [!campaign] [[cs312/mode-connectivity|Mode connectivity]]
> ![[cs312/plots/a3-mode-connectivity-interpolation-2.webp]]
>
> *What causes training runs to fall into the same or different basins?*
>
> **Takeaway.** Branches move to different basins when independent history dominates $\frac{y}{x} > 5$.

> [!campaign] [[cs312/mode-connectivity-hyperparameters|Mode connectivity <> Hyperparameters]]
> ![[cs312/plots/a3-mode-connectivity-lr.webp]]
>
> *What hyperparameters influence results of mode connectivity?*
>
> **Takeaway.** Learning rate has strong effect on mode connectivity, especially by worsening averaging for different basins (>+1 at (0, 500)). Smaller LR brings runs in the same basin. Moderate effect for runs in the same basin (compared to cooldown).

> [!campaign] [[cs312/annealing-and-warmup-during-run|Annealing and warmup during run]]
> ![[cs312/plots/a3-river-valley-dip-regret.webp]]
>
> *What is the effect of annealing the learning rate during a run? How does it affect the final loss?*
>
> **Takeaway.** A dip delays training by its lost LR area but does not hurt more than that either.

> [!campaign] [[cs312/edge-of-stability|Edge of stability]]
> ![[cs312/plots/a3-edge-of-stability-a-full-batch.webp]]
>
> *Do we observe edge of stability phenomena in our runs?*
>
> **Takeaway.** Progressive sharpening in the full batch setting, until EOS at $2/\eta$. Sharpness follows LR changes.

> [!campaign] [[cs312/horizon-free-schedules|Horizon-free schedules]]
> ![[cs312/plots/a3-river-valley-horizon-free.webp]]
>
> *Horizon-free schedules could help when training horizon is unknown (as alternatives to the constant LR in wsd). How do they behave? How large is the regret compared to a tuned schedule for each budget?*
>
> **Takeaway.** Cooldown recovers most performance from horizon-free schedule, even making inverse square root match the tuned schedule with 500 steps.

> [!campaign] [[cs312/hessian-during-training|Hessian during training]]
> ![[cs312/plots/a3-inside-the-hessian-a-curvature.webp]]
>
> *What is the role of the Hessian? How does the sharpness behaves, how does the normalized sharpness behaves?*
>
> **Takeaway.** Sharpness is dominated by the embedding layer at start (small norms into a RMSNorm) and by the head after early training (falling entropy of output distribution: $p$ more peaked)

> [!campaign] [[cs312/sharpness-parametrization|Sharpness parametrization]]
> ![[cs312/plots/a3-inside-the-hessian-b-decay.webp]]
>
> *How dependent of parametrization is the sharpness? Can we arbitrarily change it without affecting the loss?*
>
> **Takeaway.** Rescaling parameters yields exact sharpness reparametrization by the factor $\frac{1}{\alpha^2}$.

</div>

<p class="cs312-more">2 more campaign(s) from this assignment still remain to be published.</p>

## 4 · Architecture 1: Stability across depth and time

<div class="cs312-grid cs312-a4">

> [!campaign] [[cs312/rms-gradients-and-attention-of-baseline|RMS, gradients and attention of baseline]]
> ![[cs312/plots/a4-transformer-depth-d8.webp]]
>
> *How does activation RMS and activation-gradient RMS evolve across depth?*
>
> **Takeaway.** Behavior of activations and gradients RMS during training is reverse. Activations jump from layer 1 to 2 and then slowly increase regularly (slope $\times 1.25$ per layer). LR affects plateau value (larger LR larger plateau).

> [!campaign] [[cs312/rnn-architecture-ablations-variants|RNN architecture ablations+variants]]
> ![[cs312/plots/a4-rnn-ablations-memory.webp]]
>
> *Which transformer depth tools matter for the modern 4-layer RNN, and through which mechanism? Which matter more for RNNs than for transformers?*
>
> **Takeaway.** The stacked tanh RNN loses depth by latching: upper layers fall into a saturated fixed point and become biases. Ablations mostly move the loss by changing how many layers stay alive.

</div>

<p class="cs312-more">6 more campaign(s) from this assignment still remain to be published.</p>

## 5 · Architecture 2: Extending model capacity

<div class="cs312-grid cs312-a5">

> [!campaign] [[cs312/depth-vs-width|Depth vs width]]
> ![[cs312/plots/a5-depth-width-directions.webp]]
>
> *How to scale depth and/or width when increasing budget from the standard recipe?*
>
> **Takeaway.** Depth and width scaling are comparable. Most important is to maintain the optimal ratio $W/D \approx 64$.

> [!campaign] [[cs312/extra-deep-looping|Extra deep looping]]
> ![[cs312/plots/looping-ladder.webp]]
>
> *How does loss extrapolate as the core is looped many more times?*
>
> **Takeaway.** Looping one block more does not buy capacity: fixed parameters cap the loss, extra passes only move work from the coda into the loop.

> [!campaign] [[cs312/fixing-the-softmax-bottleneck|Fixing the softmax bottleneck]]
> ![[cs312/plots/readout-heads-rank.webp]]
>
> *How much do MoS, sigsoftmax and CPLM help as a function of head rank? How much effective rank do they add?*
>
> **Takeaway.** MoS and CPLM roughly double the effective rank of the heads.

> [!campaign] [[cs312/moe-router-improvements|MoE router improvements]]
> ![[cs312/plots/moe-routing-router.webp]]
>
> *Which router interventions matter most for an MoE? (own variants)*
>
> **Takeaway.** Router fixes mostly work by preventing late collapse / un-collapse, not by routing better. Balancing through the selection bias (loss-free) gets balance for free → best default.

> [!campaign] [[cs312/moe-routing|MoE routing]]
> ![[cs312/plots/moe-routing-baselines-1.webp]]
>
> *Does a top-1 MoE with four experts beat dense d8 at fixed active compute? How much of the gain comes from the router learning?*
>
> **Takeaway.** Top-1 MoE gains come from extra expert parameters at fixed compute, not from learned routing.

> [!campaign] [[cs312/number-of-loops-and-performance|Number of loops and performance]]
> ![[cs312/plots/looping-capacity.webp]]
>
> *What do we lose by sharing middle blocks at fixed applications?*
>
> **Takeaway.** Performance degrades with the number of parameters shared.

> [!campaign] [[cs312/signal-propagation-in-looped-models|Signal propagation in looped models]]
> ![[cs312/plots/looping-boundary.webp]]
>
> *Which boundary map between passes keeps signal propagating through a looped model?*
>
> **Takeaway.** Using norm helps with making larger relative updates, but requires prelude injection to maintain identity mapping and avoid vanishing gradients.

> [!campaign] [[cs312/softmax-bottleneck|Softmax bottleneck]]
> ![[cs312/plots/softmax-bottleneck-gradient-energy.webp]]
>
> *How much of the gradient lies outside the head's column space as the head rank shrinks?*
>
> **Takeaway.** Most of gradient norm lies outside the head's column space (> 0.9) because head is misaligned with gradients (best $r$-dim subspace would contain more). This only slowly decreases with rank $r$.

> [!campaign] [[cs312/switching-sharing-during-training|Switching sharing during training]]
> ![[cs312/plots/looping-switching.webp]]
>
> *Is it better to start with sharing and specialize later, or start unique and compress later?*
>
> **Takeaway.** Starting shared and specializing later is almost as good as unique from the start → sharing is a cheap warm start; what the copies learn after untying is spread over many directions.

</div>

## 6 · Generalization: Data-efficient algorithms

<div class="cs312-grid cs312-a6">

> [!campaign] [[cs312/architecture-with-limited-data|Architecture with limited data]]
> ![[cs312/plots/parameter-scaling-loss.webp]]
>
> *Does extra stored capacity (MoE) or saved capacity (looping) change loss at the same active compute?*
>
> **Takeaway.** With fixed unique data, more parameters help with strongly diminishing returns and the floor cannot be read off the fit.

> [!campaign] [[cs312/regularization-with-limited-data|Regularization with limited data]]
> ![[cs312/plots/lr-wd-grid-fit.webp]]
>
> *How much weight decay does a model need once it repeats the same data many times? Does LR × WD still organize the losses?*
>
> **Takeaway.** LR $\times$ WD dictates quality of the run (best $\approx 3e-3$), and predicts overfitting (too small). Trends favor slightly higher LR at fixed product.

> [!campaign] [[cs312/fine-tuning-with-limited-data|Fine-tuning with limited data]]
> ![[cs312/plots/ft-a-best.webp]]
>
> *Which starting point (related DNA, text, nucleotide noise, scratch) gives the lowest loss on the target pool, and does its advantage shrink with more passes?*
>
> **Takeaway.** Related DNA data pretraining helps considerably (-0.04).

</div>

<p class="cs312-more">1 more campaign(s) from this assignment still remain to be published.</p>

## 7 · Exotic: Reinforcement learning

<p class="cs312-section-intro">Assignment 7 leaves language models for reinforcement learning. A small MLP policy controls MuJoCo's Humanoid and is trained with policy gradients.</p>

<div class="cs312-grid cs312-a7">

> [!campaign] [[cs312/pre-training-intuitions-in-rl|Pre-training intuitions in RL]]
> ![[cs312/plots/rl-batch-lr-steps.webp]]
>
> *How does the best LR scale with batch size (in episodes)? Does the gradient noise scale predict where larger batches stop paying off?*
>
> **Takeaway.** Training is in the noisy regime where LR scales **linearly** with BS. Intermediate BS=32 performs best.

</div>

<p class="cs312-more">4 more campaign(s) from this assignment still remain to be published.</p>
