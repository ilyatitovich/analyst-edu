# Experiment trust

Surprising wins need extra checks. Trust the assignment, instrumentation, and decision process before you trust the lift.

## Twyman’s law and A/A

**Twyman’s law:** the more unusual the result, the more likely something is wrong — verify before celebrating. **A/A tests** (identical experiences) validate that assignment, variance estimators, and the analysis pipeline do not invent false positives. Null p-values from healthy A/A runs should look roughly uniform.

## SRM, instrumentation, and ramps

Treat an **SRM** as evidence the contrast may be invalid. Debug pipeline stages, time periods, segments, triggers, ramps, and concurrent experiments — do not “rerun until balanced” and ship.

Broken **exposure logging** or unstable join keys can fabricate winners. Missing telemetry is a ship blocker.

Use early **ramps** with automatic guardrail kill switches so harm is contained before full power.

## Multiplicity, memory, and ethics

Keep a prespecified primary metric or a correction hierarchy when many metrics are scanned. Write the hypothesis, design, scorecard, and decision down so teams do not relitigate from memory.

Online experiments still need **beneficence** and **privacy** judgment: minimize sensitive data, escalate dark patterns or high-risk interventions, and do not treat a significant p-value as ethical clearance.

Further reading (concepts, not copied text): *Trustworthy Online Controlled Experiments* (Kohavi, Tang & Xu), Chapters 3, 9, 13, 15, 19, and 21.
