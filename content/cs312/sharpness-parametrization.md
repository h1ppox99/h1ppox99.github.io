---
title: Sharpness parametrization
publish: true
date: 2026-10-18
description: How dependent of parametrization is the sharpness? Can we
  arbitrarily change it without affecting the loss?
assignment: 3
state: Done
---

## Motivation and setup

> [!question]
> How dependent of parametrization is the sharpness? Can we arbitrarily change it without affecting the loss?

Related experiments:
- [[cs312/hessian-during-training|Hessian during training]]

> [!abstract] Experiment design
> - *Static*: rescale final head and norm by a factor 2 and observe the effect on sharpness
> - *Dynamic*: change WD for final head and norm and observe the effect on sharpness

**Experiment key:** `a3-inside-the-hessian` (stages `b-rescale`, `b-train`, `b-measure`)

## Results

### Plots

![[cs312/plots/a3-inside-the-hessian-b-decay.webp]]

| Rescaling                           | Probe loss | $\lambda_{\max}$ | Head block       | Final-norm gain $g$ | Attention block  | $\lambda_{\min}$ |
| ----------------------------------- | ---------- | ---------------- | ---------------- | ------------------- | ---------------- | ---------------- |
| none                                | 2.9474     | 5.97             | 5.64             | –                   | 1.21             | -0.08            |
| $g \times 2$, $W_{head} \times 1/2$ | 2.9474     | 22.9 (3.83x)     | 22.6 (**4.00x**) | 0.075               | 1.21 (1.00x)     | -0.081 (1.01x)   |
| $g \times 1/2$, $W_{head} \times 2$ | 2.9474     | 2.35 (0.39x)     | 1.41 (**0.25x**) | 1.2                 | 1.21 (1.00x)     | -0.08 (1.00x)    |
| all $W_q, W_k \times 1/2$           | 2.9474     | 5.99 (1.00x)     | 5.64 (1.00x)     | –                   | 2.18 (**1.81x**) | -0.17 (2.13x)    |
### Observations and interpretations

#### Rescaling final parameters (static)

- Rescaling by a factor 2 yields exactly the $\frac{1}{\alpha^2}$ factor on the sharpness. 
- Head and norm follows exactly sharpness scaling (norm value confounded by other norms in plot)
- Rescaling all q,k changed attention but not by entire factor because it also contains o,v projections 

> [!takeaway]
> Rescaling parameters yields exact sharpness reparametrization by the factor $\frac{1}{\alpha^2}$.

#### Changing hyperparameters to modify sharpness (dynamic)

- Rescaling weight decay yields strong effect on parameter norms 
- Loss is nearly not affected (change < 0.005) but sharpness change significantly (x 3.5)
- Applying weight decay to final head is more effective than WD on norm (not same change ampitude + different components)

> [!takeaway]
> Rescaling sharpness can also be done during training without affecting loss much (mainly by changing WD to manipulate weight norms)
