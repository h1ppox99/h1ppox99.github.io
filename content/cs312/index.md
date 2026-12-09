---
title: Deep Learning Alchemy
publish: true
kind: notes
subtitle: CS 312 · experiment notes
description: "Experiment notes from Stanford's CS 312:."
cssclasses:
  - cs312-hub
---

*[CS 312, Deep Learning Alchemy, Stanford, fall 2026.](https://deep-learning-alchemy.github.io/)*

Below are my experiment notes that I built during the [class](https://deep-learning-alchemy.github.io/). The class covers 7 topics, each studied through simple questions and associated experiments:

<ul class="cs312-topics">
<li class="cs312-a1"><span class="cs312-num">1</span><a href="#1--basics-hyperparameter-tuning-and-scaling">Basics: Hyperparameter tuning and scaling</a></li>
<li class="cs312-a2"><span class="cs312-num">2</span>Optimization 1: Hyperparameter invariants</li>
<li class="cs312-a3"><span class="cs312-num">3</span><a href="#3--optimization-2-loss-landscapes">Optimization 2: Loss landscapes</a></li>
<li class="cs312-a4"><span class="cs312-num">4</span><a href="#4--architecture-1-stability-across-depth-and-time">Architecture 1: Stability across depth and time</a></li>
<li class="cs312-a5"><span class="cs312-num">5</span><a href="#5--architecture-2-extending-model-capacity">Architecture 2: Extending model capacity</a></li>
<li class="cs312-a6"><span class="cs312-num">6</span>Generalization: Data-efficient algorithms</li>
<li class="cs312-a7"><span class="cs312-num">7</span><a href="#7--exotic-reinforcement-learning">Exotic: Reinforcement learning</a></li>
</ul>

Each campaign below states its question, the experiment design, the plots, and the takeaways I drew from them, written as I went. Recall that they are notes and not polished findings. Conclusions from these experiments are not definitive and can vary across settings.

<p class="cs312-stats"><span><b>7</b> assignments</span><span><b>68</b> campaigns</span><span><b>35</b> published so far</span></p>

## 1 · Basics: Hyperparameter tuning and scaling

<div class="cs312-grid cs312-a1">

> [!campaign] [[cs312/batch-size-sweep|Batch size sweep]]
> ![[cs312/plots/batch-size-tuning-v1-loss-summary.webp]]
>
> *How sensitive is the learning rate as an hyperparameter?*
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
> **Takeaway.** Warmup should be chosen before learning rate at a sufficiently high percentage (>1%).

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

> [!campaign] [[cs312/adam-hyperparams-batch-size-cross-sweep|Adam hyperparams + batch size cross-sweep]]
> ![[cs312/plots/batch-betas-crosstuning-v1-loss-summary.webp]]
>
> *How to adjust Adam hyperparameters when changing the batch size?*
>
> **Takeaway.** Momentum parameters are not very sensitive, apart at extreme batch sizes (OOM 0.01 changes)

> [!campaign] [[cs312/scaling-law-attempt|Scaling law attempt]]
> ![[cs312/plots/scaling-laws-v1-overlay.webp]]
>
> *Can we make predictions across scales for various setups?*
>
> **Takeaway.** Scaling laws are less reliable for suboptimal recipes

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
> *How does data repetition affect scaling laws? What amount of repetition starts hurting performance?*
>
> **Takeaway.** Mild repetition ($\leq 4$ epochs) is nearly free, and scaling laws stay predictive

> [!campaign] [[cs312/gradient-clipping|Gradient clipping]]
> ![[cs312/plots/gradient-clipping-v1.webp]]
>
> *How does gradient clipping influence performance and warmup behavior?*
>
> **Takeaway.** Gradient clipping is an *insensitive* knob on d8: at 1.0 it only acts during warmup, and even a tight clip at 0.1 does not change the result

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

> [!campaign] [[cs312/wsd-scaling-law|WSD scaling law]]
> ![[cs312/plots/wsd-scaling-v1.webp]]
>
> *How should the percentage of cooldown time scale when using WSD scheduler?*
>
> **Takeaway.** Linear scheduler scales better than WSD (best scheduler in our setting)

</div>

<p class="cs312-more">11 more campaign(s) from this assignment are still being written up.</p>

## 3 · Optimization 2: Loss landscapes

<div class="cs312-grid cs312-a3">

> [!campaign] [[cs312/mode-connectivity|Mode connectivity]]
> ![[cs312/plots/a3-mode-connectivity-interpolation-2.webp]]
>
> *What are the different basins and minima of the loss landscape? How are they connected? What causes training runs to fall into the same or different basins?*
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
> *If the river valley landscape is accurate, then it should be possible to anneal the learning rate and warmup it during the run without affecting much the final loss. Is this the case? What is the influence of decays and warmup on the final loss? based on its intensity, timing etc...*
>
> **Takeaway.** A dip delays training by its lost LR area but does not hurt more than that either.

> [!campaign] [[cs312/edge-of-stability|Edge of stability]]
> ![[cs312/plots/a3-edge-of-stability-a-full-batch.webp]]
>
> *Do we observe edge of stability phenomena in our runs? How does it depend on the full-batch vs. mini-batch setting? How does it depend on hyperparameters?*
>
> **Takeaway.** Progressive sharpening in the full batch setting, until EOS at $2/\eta$. Sharpness follows LR changes.

> [!campaign] [[cs312/horizon-free-schedules|Horizon-free schedules]]
> ![[cs312/plots/a3-river-valley-horizon-free.webp]]
>
> *Horizon-free schedules could help when training horizon is unknown (as alternatives to the constant LR in wsd). How do they behave? How large is the regret compared to a tuned schedule for each budget?*
>
> **Takeaway.** Inverse square root is **very stable** horizon-free schedule which underperforms the tuned schedule by a constant loss (0.08)

> [!campaign] [[cs312/hessian-during-training|Hessian during training]]
> ![[cs312/plots/a3-inside-the-hessian-a-curvature.webp]]
>
> *What is the role of the Hessian? How does the sharpness behaves, how does the normalized sharpness behaves?*
>
> **Takeaway.** Sharpness is dependent of the parameter norms for scale invariant layers!

> [!campaign] [[cs312/sharpness-parametrization|Sharpness parametrization]]
> ![[cs312/plots/a3-inside-the-hessian-b-decay.webp]]
>
> *How dependent of parametrization is the sharpness? Can we arbitrarily change it without affecting the loss?*
>
> **Takeaway.** Rescaling parameters yields exact sharpness reparametrization by the factor $\frac{1}{\alpha^2}$.

> [!campaign] [[cs312/training-in-and-out-of-top-subspace|Training in and out of top subspace]]
> ![[cs312/plots/a3-inside-the-hessian-c-subspace.webp]]
>
> *Gradient is usually in the span of top eigenvectors of the Hessian. Do we observe this in our setting?*
>
> **Takeaway.** All training happens outside the top-10 directions; using only them diverges. Projection removes the oscillation-driven drift $-\frac{1}{2}\sigma^2 \nabla S$ (central flow) that keeps sharpness at threshold, *if* $\nabla S$ lies mostly outside top-10 (hypothesis, not measured).

</div>

<p class="cs312-more">1 more campaign(s) from this assignment are still being written up.</p>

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

<p class="cs312-more">6 more campaign(s) from this assignment are still being written up.</p>

## 5 · Architecture 2: Extending model capacity

<div class="cs312-grid cs312-a5">

> [!campaign] [[cs312/depth-vs-width|Depth vs width]]
> ![[cs312/plots/a5-depth-width-directions.webp]]
>
> *How should extra compute be spent from d8: depth or width?*
>
> **Takeaway.** Scaling depth is slightly more effective than scaling width when extrapolating ($2 \times \approx 0.02$ gain). There is no significant difference when increasing budget by less than $1.5 \times$ (within noise).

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
> ![[cs312/plots/looping-signals-sharing.webp]]
>
> *How do activations, gradients and residual updates evolve per pass compared to d8?*
>
> **Takeaway.** At init, correlation between weights in looped models cause mildly larger activation RMS and smaller gradients (2 $\times$). This does not remain during training.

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

## 7 · Exotic: Reinforcement learning

<div class="cs312-grid cs312-a7">

> [!campaign] [[cs312/pre-training-intuitions-in-rl|Pre-training intuitions in RL]]
> ![[cs312/plots/rl-batch-lr-steps.webp]]
>
> *How does the best LR scale with batch size (in episodes)? Does the gradient noise scale predict where larger batches stop paying off?*
>
> **Takeaway.** Training is in the noisy regime where LR scales **linearly** with BS. Intermediate BS=32 performs best.

</div>

<p class="cs312-more">4 more campaign(s) from this assignment are still being written up.</p>

## Coming next

<ul class="cs312-upcoming">
<li class="cs312-a2"><span><span class="cs312-num">2</span> Optimization 1: Hyperparameter invariants</span><span>7 campaigns</span></li>
<li class="cs312-a6"><span><span class="cs312-num">6</span> Generalization: Data-efficient algorithms</span><span>4 campaigns</span></li>
</ul>
