---
title: Hierarchical Ring Attention
description: A standalone CUDA implementation of Ring Attention, optimized via MPI and NCCL for bandwidth-limited, hierarchical clusters.
tags:
type: note
status: draft
created: 2026-06-19
date: 2026-06-19
publish: true
kind: post
permalink: posts/ring-attention
---

*Final project for CME 213 at Stanford (spring 2026), with Édouard Rabasse. 
Original report: [Ring Attention: Sequence Parallelism on Multi-GPU Clusters](https://h1ppox99.github.io/Projects-reports/Ring_Attention_Stanford_HPCC.pdf). 
Code: [h1ppox99/ring-attention](https://github.com/h1ppox99/ring-attention).*

> [!abstract] TL;DR
> Expanding the context window of large language models is essential for unlocking long-horizon agentic capabilities. However, the memory footprint of key-value states and attention activations scales linearly with sequence length, quickly exceeding the physical memory limits of a single GPU. We reproduce Ring Attention [5], which lifts this ceiling through sequence parallelism. Sharding and rotating the key/value state across a ring of $P$ GPUs allows the maximum context length to scale linearly with the GPU count. We present a standalone CUDA implementation of Ring Attention, optimized via MPI and NCCL for bandwidth-limited, hierarchical clusters. Guided by a companion communication model, we investigate zigzag token assignment for causal load balancing and a hierarchical 2D ring topology that minimizes slow inter-node communication.

![[Efforts/Projects/Ring attention/Blog assets/ring-flat.svg|480]]
*Figure 1: Ring Attention: GPUs hold K/V shards and rotate them around the ring.*

# 1. Introduction

**Problem description.** Many parallelism strategies have been developed to scale model training and inference to thousands of GPUs, including data, tensor, pipeline or expert parallelism [6]. These techniques reduce heavily the memory requirements per GPU with regards to weights and activations, but memory requirements are also linear in the input sequence length. These sequence lengths have grown up to millions of tokens for the most powerful models as they are built to tackle long-horizon agentic tasks. Therefore, context parallelism resolves this issue by splitting input along sequence dimension. This does not affect MLP or LayerNorm computations but poses problem for computing attention blocks [7]. Indeed every token needs to access the key/value pairs of all the other tokens in the sequence (or preceding tokens if causal). Ring Attention [5] solves this issue by performing optimized communications. Using Ring Attention allows to linearly scale the maximum input length with the number of processors available.

Formally the problem sits at the trade-off between **maximizing the sequence length** being processed on a given computing cluster, and **maximizing the speed of calculations**. For simplicity purposes, this report focuses on standard multi-head attention.[^gqa]

**Ring Attention.** Formally, let $Q, K, V \in \mathbb{R}^{S \times HD}$ denote the query, key, and value matrices, where $S$ is the sequence length, $H$ is the number of heads, and $D$ is the head dimension. Attention maps these inputs to an output matrix $O \in \mathbb{R}^{S \times HD}$ via:

$$
A = \operatorname{softmax}\left(\frac{QK^\top}{\sqrt{D}} + M\right), \qquad O = AV,
$$

where $M \in \mathbb{R}^{S \times S}$ is the attention mask. 

Across $P$ distributed devices, a global All-Gather would reconstruct full K/V matrices but demand an unsustainable $O(S)$ memory footprint per GPU. Ring Attention [5] instead shards $Q, K, V$ evenly into size $\frac{S}{P}$ fragments. The K/V shards are asynchronously rotated along a circular network ring over $P - 1$ steps, updating the running online-softmax statistics $(m, \ell)$ and output $O$ at each hop and keeping memory bounded at $O(S/P)$. Figure 1 illustrates this logic.

# 2. Approach

## 2.1 Parallelization strategy (CUDA + MPI)

**Ring communications.** Each MPI rank drives one GPU and owns the queries plus the K/V shard for its $S/P$ tokens. The only data crossing the wire is one fp16 K/V shard per step, sent point-to-point to the next rank. Communication and compute are **overlapped**[^overlap] so the two run concurrently and a step costs $\max(T_\text{cmp}, T_\text{comm})$ rather than their sum. Communications are not identical across the cluster though: intra-node communications move shards device-to-device with `ncclSend` / `ncclRecv` over PCIe, but inter-node communications fall back to NCCL's TCP transport which is much slower.

**Attention kernel.** Each step is one flash-style online-softmax pass. The one subtlety is the causal mask: because K/V arrive rotated (ring) and permuted (zigzag), a rank cannot read token ordering off the shard index, so we evaluate the mask from global token positions. This single hook lets one kernel serve every layout of Section 2.3 unchanged.

## 2.2 Performance model

We model a single attention layer[^layer] sharded over $P$ GPUs grouped into $\lceil P/g \rceil$ nodes of $g$ GPUs. Each rank owns $S/P$ tokens of $Q, K, V$ and the ring completes the attention in $P - 1$ rotation steps. We split each step into a compute and a communication term and, since the two run on independent streams, charge their maximum: $T_\text{step} \approx \max(T_\text{cmp}, T_\text{comm})$.

**Overlap.** Communication is fully hidden when $T_\text{comm} \le T_\text{cmp}$. Solving for the tokens per GPU (derivation in the report) gives[^constants]

$$
\frac{S}{P} \gtrsim  \beta'\sigma F^\sigma_\text{eff} \; \boxed{ \;\approx 3.9 \times 10^5 \text{ tokens/GPU} \;},
$$

where $\beta'$ is the inter-node inverse bandwidth, $\sigma$ the number of bytes per element and $F^\sigma_\text{eff}$ the effective attention compute rate.

## 2.3 Algorithmic variants explored

**Sequence partitions.** We implemented and evaluated three distinct sequence layouts to dispatch work and tokens more evenly across ranks in the causal setting. Figure 2 illustrates the different layouts.

![[Efforts/Projects/Ring attention/Blog assets/layouts.png]]
*Figure 2: Comparison of different layouts for sequence partition and work balancing.*

- **Contiguous** [5]: rank $p$ owns the block $\left[\frac{p}{P}S, \frac{p+1}{P}S\right)$. Under causal masking this is maximally imbalanced because a rank only scores keys at or before its own queries, so early ranks sit idle for most of the rotation.
- **Striped** [2]: the sequence is split token-per-token assigned round-robin such that rank $p$ takes every token with index $i \equiv p \pmod P$. Each rank then holds a uniform spread of tokens across the whole sequence, balancing the causal work. This prefilling allows to preserve contiguity.
- **Zigzag** [6]: round-robin still biases later ranks toward later tokens. Zigzag instead assigns the chunks in a mirrored order $(0, 1, \dots, P-1, P-1, \dots, 1, 0)$, so each rank gets an early chunk paired with its late reflection. This makes the causal balance exact and keeps chunks contiguous, simplifying the block-causal boundary check in our kernel.

> [!tip] Speed-up
> The zigzag layout represents a theoretical speed-up of $\boxed{2 - \frac{1}{P}}$ against the contiguous layout in the causal setting.[^proof-zigzag]

**Communication topology.** The standard flat ring schedule treats all network connections uniformly, which degrades performance on clusters characterized by severe bandwidth asymmetry. 

To mitigate this hardware bottleneck, we designed a custom **Hierarchical 2D Ring Schedule**. We arrange the $P$ processors into a grid of $N$ nodes by $g$ local GPUs. Key-value shards are rotated through fast intra-node rings using peer-to-peer `ncclSend`/`ncclRecv` streams and simultaneously rotated between every nodes across the slow ethernet uplink. Animated figures illustrate this communication pattern.

![[Efforts/Projects/Ring attention/Blog assets/ring-hierarchical.svg|480]]
*Hierarchical 2D ring: shards rotate on the fast intra-node rings while a copy crosses the slow inter-node link.*

> [!tip] Speed-up
> The theoretical speed-up obtained by our custom schedule is equal to $\boxed{\; \frac{P-1}{P-g} \; }$. For instance, the speed-up equals 1.75 on a setup with 2 nodes with 4 GPUs each.[^proof-2d]

# 3. Results and analysis

## 3.1 Bottleneck analysis

![[Efforts/Projects/Ring attention/Blog assets/comm-vs-compute.png]]
*Figure 3: Communication vs. compute time as sequence length grows.*

Sweeping $S$ at fixed rank count tests the model's crossover prediction. 

**Intra-node.** Within a single node communication is always hidden and the *kernel* is the limiter. The kernel runs at 18% MFU.

**Inter-node.** The process is communication-bound at small tokens counts per GPU and then compute-bound on larger sequences. The crossing sits at $S/P \approx 2.8 \times 10^4$ tokens/GPU. The crossover's structure matches the model developed in Section 2.2, but its location is an order of magnitude below the prediction. 

## 3.3 Scalability

Strong and weak scaling are plotted at Figure 4 for different sequence lengths. As expected, longer sequence lengths (meaning more work) induce better scaling performance.

![[Efforts/Projects/Ring attention/Blog assets/strong-scaling.png]]
![[Efforts/Projects/Ring attention/Blog assets/weak-scaling.png]]
*Figure 4: Speedup and parallel efficiency vs rank count. (a) Strong scaling. (b) Weak scaling.*

Overall, the scaling performance is heavily limited by the communications required by the algorithm. More noticeably, the intra-node communications necessary for 5+ ranks significantly hurt scaling performance.

Apart from pure performance, one crucial scalability advantage of the algorithm regards the ability to serve increasing sequence lengths as the number of processors increases. To this regard, the scaling is optimal and purely linear, as illustrated on Figure 5. Therefore adding more processors is mainly motivated by increasing maximum sequence length rather than obtaining better performance.

![[Efforts/Projects/Ring attention/Blog assets/max-seqlen.png|560]]
*Figure 5: Maximum sequence length scaling with number of processors.*

## 3.4 Effect of algorithmic variants

**Sequence partitions.** Figure 6 reports the per-step speedup over the contiguous baseline at cp=4 (single node compute-bound), sweeping the zig-zag granularity $n$ ($2n$ sub-chunks per rank). 

![[Efforts/Projects/Ring attention/Blog assets/partition-speedup.png|600]]
*Figure 6: Per-step speedup of each partition layout over the contiguous baseline.*

Zigzag reaches $\approx 1.5\times$, just short of the $2 - 1/P = 1.75$ ceiling. The gap is the per-tile launch and staging overhead the work-count model omits. It corroborates Section 3.2 since the same non-GEMM cost that collapses $F^\sigma_\text{eff}$ from 23 to $\approx 2$ TFLOP/s caps the realizable balance gain making the kernel is overhead-limited. Finer $n$ only helps once the shard is large enough to amortize its extra per-chunk cost. 

**Communication topology.** Results are provided in Figure 7. We observe that the custom hierarchical layout we introduced consistently outperforms the standard ring layout across different sequence lengths. In addition, the magnitude of the speed-up across nodes and processors settings are consistent with the theoretical formula obtained in Section 2.3, as reported in Table 1.

![[Efforts/Projects/Ring attention/Blog assets/ring2d-vs-1d.png|600]]
*Figure 7: Strong scaling comparison of the 2D ring variant over the flat ring baseline.*

|  cp |   N |   G | Theory | Speed up<br>S=40320 | Speed up<br>S=120960 | Speed up<br>S=201600 |
| --: | --: | --: | -----: | ------------------: | -------------------: | -------------------: |
|   8 |   2 |   4 |   1.75 |                1.46 |                 1.27 |                 1.17 |
|  12 |   3 |   4 |   1.38 |                1.32 |                 1.23 |                 1.15 |
|  16 |   4 |   4 |   1.25 |                1.23 |                 1.19 |                 1.20 |

*Table 1: Theoretical and measured speed-ups between 2D ring and flat ring (causal+zigzag, D=128, H=8).*

# 4. Discussion, limitations, and future work

**Discussion.** This work introduced a custom CUDA implementation of Ring Attention for sequence parallelism. The main results include a detailed comparative study of token layouts to allow better work repartition across different ranks, as well as a custom hierarchical grid topology tailoring the algorithm to the specific constraints of the class computing cluster. While improving the kernel and token layout lead to significant improvements of the compute time, introducing the custom 2D ring clearly gave the largest payoff by reducing the communication bottleneck.

**Limitations.** Because the hardware is lacking GPUDirect, falling back to TCP over a 1 GbE link caps multi-node efficiency. Ideally we would upgrade intra-node communications to faster components, like NVLink, to get past this physical bottleneck.

**Future work.** As mentioned earlier, the code base also includes an implementation of grouped-query attention, for which we decided not to provide an extensive analysis for the sake of conciseness. More generally, it is clear that modern attention implementations, such as Multi-Head Latent Attention (MLA) [4] are highly relevant to this setting where the memory footprint of the key/value pairs is critical.

# References

1. Joshua Ainslie, James Lee-Thorp, Michiel de Jong, Yury Zemlyanskiy, Federico Lebrón, and Sumit Sanghai. [GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245), 2023.
2. William Brandon, Aniruddha Nrusimha, Kevin Qian, Zachary Ankner, Tian Jin, Zhiye Song, and Jonathan Ragan-Kelley. Striped attention: Faster ring attention for causal transformers, 2023.
3. Tri Dao, Daniel Y. Fu, Stefano Ermon, Atri Rudra, and Christopher Ré. [FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135), 2022.
4. DeepSeek-AI et al. [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434), 2024.
5. Hao Liu, Matei Zaharia, and Pieter Abbeel. Ring Attention with Blockwise Transformers for Near-Infinite Context.
6. Nouamane Tazi, Ferdinand Mom, Haojun Zhao, Phuc Nguyen, Mohamed Mekkouri, Leandro von Werra, and Thomas Wolf. The Ultra-Scale Playbook: Training LLMs on GPU Clusters. Hugging Face Press, 2025.
7. Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Lukasz Kaiser, and Illia Polosukhin. [Attention Is All You Need](https://arxiv.org/abs/1706.03762), 2017.
8. Phil Wang. [lucidrains/ring-attention-pytorch](https://github.com/lucidrains/ring-attention-pytorch).
9. Zilin Zhu. [zhuzilin/ring-flash-attention](https://github.com/zhuzilin/ring-flash-attention).

[^gqa]: The codebase also handles Grouped-Query Attention [1].

[^overlap]: Each step posts a non-blocking send/recv on a copy stream and at once launches the attention kernel on a compute stream against the previously received, double-buffered shard.

[^layer]: Batch $B = 1$, $H$ heads of dimension $D$, FP16 transit so $\sigma = 2$ bytes/element.

[^constants]: Measured constants on the gpu-turing partition: intra-node inverse bandwidth $\beta = 1.6 \times 10^{-10}$ s/B (6.2 GB/s), inter-node inverse bandwidth $\beta' = 8.5 \times 10^{-9}$ s/B (117 MB/s), and effective attention rate $F^\sigma_\text{eff} \approx 23$ TFLOP/s at $D = 128$. Communication constants come from a host-buffer MPI ping-pong with an $\alpha + \beta n$ least-squares fit.

[^proof-zigzag]: In the causal setting, the total amount of work is proportional to $S(S-1)/2 := W$. The contiguous layout would assign $\sum_{t = \frac{P-1}{P}S}^{S} t \approx W\left[1 - \left(\frac{P-1}{P}\right)^2\right] \approx W\left(\frac{2}{P} - \frac{1}{P^2}\right)$ units of work to the last rank, which is the bottleneck. On the contrary, the zigzag layout assigns $W/P$ units of work to every rank, which yields a theoretical speed-up over the naïve layout of $2 - \frac{1}{P}$. Obviously this speed-up is observed in practice only when the entire process is compute-bound.

[^proof-2d]: In the flat ring schedule, each step is bounded by the time $T$ of one key/value shard transfer across the inter-node links, which gives a total time of $(P-1)T$. In the hierarchical schedule, the total runtime is built as $\frac{P}{g} - 1$ rounds with $g$ shards sent across the inter-node links at each step. This gives a total time of $(P-g)T$. The theoretical speed-up obtained by our custom schedule is therefore equal to $\frac{P-1}{P-g}$. Rigorously, the total runtime also includes the runtime of the last intra-node ring rotation, which is an order of magnitude smaller because of the fast intra-node communications.
