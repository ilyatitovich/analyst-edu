# Experiment design

Pick a primary metric, randomize units, size the test for power, and avoid peeking. Sample ratio mismatch (SRM) is a randomization health check before you trust lifts.

## Decisions before exposure

- Choose a **randomization unit** that matches interference risk (user, account, device, cluster) and analyze at that unit.
- Keep assignment **sticky** so the same unit stays in one arm.
- Define **eligibility** and any **trigger** with pretreatment information only.
- Prespecify one **primary** decision metric (or a multiplicity plan) plus **guardrails**.
- Power for the **smallest commercially worthwhile effect** (MDE), not for a one-cent curiosity.

## Practical significance and ramps

**Statistical significance** means the interval excludes a null of no difference under your model. **Practical significance** asks whether the lift is large enough to justify rollout cost and risk. Detectable but tiny effects often should not ship.

For risky changes, **ramp**: start at small exposure with kill-switch guardrails, then run a powered measurement window that covers weekly cycles and novelty, then ramp to ship. Optional long-term holdouts come later.

If stakeholders will peek daily, choose a **valid sequential design** before monitoring begins.

Further reading (concepts, not copied text): *Trustworthy Online Controlled Experiments* (Kohavi, Tang & Xu), Chapters 1–2 and 15.
