# Unit economics

Unit economics asks whether **one more customer (or order, subscription, player)** creates value after the costs that scale with that unit. Name the unit, the revenue, and which costs are variable before you compare channels or cohorts.

## Core stack

| Metric | Question it answers |
| --- | --- |
| Contribution margin | After variable costs, what share of revenue remains? |
| CAC | How much did we spend to acquire one new customer? |
| LTV | How much net value does a customer deliver over a stated lifetime window? |
| LTV:CAC | Does lifetime value cover acquisition cost with enough headroom? |
| Payback period | How many months of contribution recover CAC? |

**Contribution** is incremental: revenue minus variable costs at a clear unit grain (order, account, player). Fully allocated P&L includes shared overhead — useful for company profit, misleading for “should we acquire one more customer?”

**CAC** needs a spend scope (paid media only vs fully loaded growth) and a customer definition (FTD, first paid invoice, activated user). Blended CAC mixes channels; channel CAC needs attribution rules.

**LTV** must state the window (e.g. 12-month LTV) and whether non-payers stay in the denominator. Gross LTV without COGS, refunds, or payment fees overstates economic value. Pair LTV with gross or contribution margin when judging spend.

## LTV:CAC and payback

- **LTV:CAC** = LTV ÷ CAC. Common rule-of-thumb targets (for example ~3×) are heuristics, not laws — capital cost, churn, and growth stage change what “good” means.
- A high LTV:CAC with a long **payback** can still burn cash: you may be profitable on paper while waiting many months to recover CAC.
- **Payback (months)** ≈ CAC ÷ monthly contribution margin per customer. Use the same CAC definition and the same contribution definition as in the LTV build.

## Decision checks

1. Same unit grain on both sides of every ratio.
2. Same time window when comparing cohorts (age-align LTV).
3. Separate mix shifts (more cheap or expensive customers) from true efficiency changes.
4. Do not treat GAAP net income alone as unit economics — start from contribution, then layer acquisition and lifetime.

Related metrics: `contribution_margin`, `acquisition_cost`, `ltv`, `ltv_cac_ratio`, `payback_period`, `arpu`, `arppu`.
