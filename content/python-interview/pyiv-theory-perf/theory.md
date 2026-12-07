# Performance tradeoffs interview questions

Measure the bottleneck, reduce the data early, and preserve the original result grain when optimizing.

**Example.** A wide CSV query needs only the account and amount fields. Which action best addresses this requirement?

Pass usecols to read_csv. Unneeded columns never enter the materialized frame.
