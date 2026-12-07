# Pandas reasoning interview questions

Reason about the grain, index and null semantics before choosing an operation.

**Example.** Two Series represent the same customers in different row orders. Which action best addresses this requirement?

Add the Series indexed by customer ID. Series arithmetic matches index labels rather than physical positions.
