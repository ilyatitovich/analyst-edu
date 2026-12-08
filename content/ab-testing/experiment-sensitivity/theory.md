# Experiment sensitivity

Sensitivity is about detecting real effects faster **without** breaking validity. Triggers, CUPED, and metric transforms help; interference and long-term learning can still mislead.

## Triggering and dilution

Analyze units that **could** experience a treatment/control difference. Prefer **conservative** triggers that do not depend on post-treatment behavior the intervention changes. Check **triggered SRM** separately.

A large triggered lift can be small overall: under stable coverage, overall impact ≈ triggered effect × trigger rate. Report both.

## Variance reduction

**CUPED** helps when a pretreatment covariate predicts the outcome and is unaffected by treatment. Cap or binarize extreme outcomes with a **prespecified** rule; dropping whales after peeking biases the estimate.

## Interference and long-term effects

When users, sellers, or shared resources interact, user-level randomization can **leak** effects across arms. Consider cluster or geo assignment and watch ecosystem metrics — larger clusters buy isolation and cost power.

Short-term **OEC** moves can diverge from durable value through novelty, learning, or supply constraints. Use **holdouts** or reverse experiments when long-term risk matters.

Further reading (concepts, not copied text): *Trustworthy Online Controlled Experiments* (Kohavi, Tang & Xu), Chapters 18, 20, 22, and 23.
