---
title: Optimizing a decision whose consequences you can only query
description: Exact cutting planes for two-stage linear programs whose downstream cost is hidden, from my research internship at MIT.
tags:
type: note
status: draft
created: 2026-11-22
date: 2026-11-22
publish: true
featured: true
permalink: posts/black-box-two-stage-optimization
---

*Research internship at MIT (summer 2025), supervised by Prof. Alexandre Jacquillat. 
Original report: [Solving Two-Stage Black-Box Linear Optimization with a Zero-order Oracle](https://h1ppox99.github.io/Projects-reports/MIT_project_report.pdf).*

![[Efforts/Projects/Black-box two-stage optimization/Blog assets/critical-regions.png]]

*The downstream cost is affine on each colored region. The method finds these slopes from a few well-chosen queries.*

# Decisions with hidden consequences

In a robotic warehouse [^1], orders arrive by batch every 3 minutes and optimizing the processing of these orders comes with a ton of technical challenges. In a nutshell, a core question asks: how to assign shelves to orders and route robots to carry them to workstations where people would build the orders?

![[Efforts/Projects/Black-box two-stage optimization/Blog assets/two-decisions.png|719]]

The goal is therefore to solve a two-stage optimization problem. The first stage is to assign shelves to orders, and the second stage is to route the robots. The challenge is that the scale of the problem combined with the time constraint makes it impractical to model the entire process as one gigantic problem and solve it directly. Each task itself is hard to solve to optimality within the time-limit so the decisions have to be made **sequentially**. 

Yet, it is clear that it is beneficial to add some information about the downstream task when making the first-stage decision. For instance, a shelf assignment that looks cheap on paper can create traffic jams once robots start moving. Early heuristics handle this by adding congestion penalties to the assignment problem, with weights tuned by hand over a few experiments.

This work attempts to replace that hand-tuning with something more principled. The question becomes:

> **how do you optimize a first decision when the cost of its consequences is hidden and has to be discovered?**

# Formulation

The downstream process is modeled as a linear program whose cost vector $q$ is unknown [^2]:

$$
\min_{x \in \mathcal{X}} \; c^\top x + Q(x), \qquad Q(x) = \min_{y \ge 0,\; Wy = h - Tx} q^\top y
$$

- $x$ is the first-stage decision, with known constraints and cost.
- $y$ is the second-stage decision, with known coupled constraints but **unknown** cost $q$.

In practice, the actual routing and result of the routing process can be observed for a given first stage decision. Hence we assume access to an **oracle** which takes $x$ and returns an optimal $y^*(x)$ and its cost $Q(x)$. [^3]

# Solution

## Short review of cutting planes

Before anything, it can be useful to review the cutting plane method for two-stage linear programs. The idea is to replace the unknown recourse function $Q$ with a piecewise linear approximation from below, which is iteratively refined by adding cutting planes.

![[Efforts/Projects/Black-box two-stage optimization/Blog assets/cutting-planes.png|505]]

If a subroutine is given to compute a cut at a given point $x$, the cutting-plane method can be summarized as:

```julia
while not converged:
    solve master problem to get candidate x
    call subroutine to get cut at x
    add cut to master problem
```

The usual way to compute a cut is to solve the second-stage linear program for a given $x$ and use the dual solution to construct a valid cut. This is called *Benders decomposition*. However, in our setting, the cost vector $q$ is hidden and we cannot access the dual solution.

## Solution ideas

The solution to this problem is to build a cutting plane routine using only the information given by the oracle. It builds on three ideas:

1. The recourse function $Q$ is **convex** and **piecewise linear**

This is already the case in the standard case of two-stage linear programs. Each piece is a polyhedral region of first-stage decisions on which the same set of downstream variables stays optimal, and will be referred to as **critical region**. On the figures, each color represents a critical region.

2. For a given $x$, the critical region containing $x$ can be recovered directly from the support of the oracle's answer.

If the oracle returns $y^*(x)$, its support $J$ is the set of second-stage variables that are positive at the optimum. This defines the critical region in which the same support stays optimal, namely $\{ x \in \mathcal{X} \mid \exists\, y_J \ge 0,\; W_J y_J = h - Tx \}$. 

3. A valid cut can be constructed at a given point by calling the oracle at neighbouring points.

Since $Q$ is affine on the critical region, its values at $d+1$ points of that region ($d = \dim\mathcal{X}$) determine it exactly, and that affine function is the cut.
![[Efforts/Projects/Black-box two-stage optimization/Blog assets/recourse-function.png]]
*The recourse function $Q$ over a 2D first-stage decision. Each facet sits above one region.*

## Additional refinement

We can reduce the number of oracle calls by leveraging the fact that the second stage is linear in $y$. Indeed if a plan is a linear combination of plans for which the oracle was already called, its cost is the same combination:

$$
y = \sum_k \lambda_k y_k \;\Rightarrow\; q^\top y = \sum_k \lambda_k \, q^\top y_k
$$
Hence for a given region, we can check what directions are already spanned by previous queries and only query new directions. This reduces significantly the total number of queries that are required until convergence, giving a bound of  [^4] :

$$
\# \text{queries} \leq \# \text{Benders iterations} + \text{dim} \; \text{second-stage}
$$


More intuitively, each oracle answer tells you that $q$ lies on a hyperplane $\{q : q^\top y^*(x) = Q(x)\}$. The algorithm never needs all of $q$ but only its value on the directions used by the cuts. A finite number of hyperplanes suffices to pin those down.

## Final algorithm

The algorithm ends up looking like:

```julia
LB = -∞, UB = +∞
while LB < UB:
    solve master problem → x, θ # theta is the current approximation of Q(x)
    LB = c'x + θ
    call oracle at x → y*(x), Q(x)
    UB = min(UB, c'x + Q(x))
    if Q(x) > θ:
        get critical region of x from support of y*(x)
        query new directions in this region
        add cut to master problem
```

# Results

All experiments hide $q$ from the algorithm and use it only afterwards, to check the answer and to verify every cut against the true cost function.

**General results.**
- 10 facilities with 1,000 customers is solved in under 5 seconds.
- 50 facilities with 200 customers is solved in under a minute.
- The first stage is the main bottleneck. With 100 facilities and 200 customers, the certified gap is 1.5% after a minute. With 200 facilities and 500 customers, the lower bound has barely moved.

**Information reuse using the refinement.** On synthetic facility problems, reuse reduces oracle calls by 38–39% on average, and every run reached the exact optimum. I also adapted a public benchmark, OR-Library's `cap41` warehouse-location instance. The method found the optimum with 473 oracle calls instead of 981 without reuse.

**Scaling.** In practice, careful implementation of incremental QR factorization is necessary to obtain acceleration from the refinement without suffering from floating point errors. In addition, many common tricks are implemented to accelerate the convergence of the decomposition method and limit the number of master solves.


![[Efforts/Projects/Black-box two-stage optimization/Blog assets/convergence.png]]
*Gap over time between the best solution found and the cutting-plane lower bound.*

# Conclusion

As a result, we obtained an exact algorithm for two-stage linear programs with hidden downstream costs. However, direct applications of this method are limited since the downstream process is rarely linear.

A more important issue is that the setting with exact oracles is unrealistic. In practice, the oracle would be a simulation or the warehouse itself, not a linear program. Extending the certificates to an inexact oracle is one main open question.



[^1]: If you are curious, you can see an image in the original report linked [here](https://h1ppox99.github.io/Projects-reports/MIT_project_report.pdf).

[^2]: A more classic description of the problem would be: $\min_{Ax = b,\; Wy+Tx=h,\; x,y \geq 0} \; c^\top x + q^\top y$

[^3]: Please note that is not stochastic programming since there is no prior distributions over $q$, neither robust optimization since the cost vector  $q$ is fixed and the objective focuses only on this particular cost.

[^4]: In practice the second term in the bound can be improved to $m - \operatorname{rank}(W) + \dim(\operatorname{Im}W \cap V)$, where $V$ spans the possible right-hand sides. Yet, this is a minor improvement since the number of Benders cuts can be exponential and is usually the term dominating.
