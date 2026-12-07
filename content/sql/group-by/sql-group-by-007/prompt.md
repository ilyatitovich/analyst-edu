Compute the total `mrr` of **active** subscriptions for each plan, labelled by the plan's `plan_code`.

Join `subscriptions` to `plans` on `plan_id`. Return columns `plan_code` and `total_mrr`. Row order does not matter.
