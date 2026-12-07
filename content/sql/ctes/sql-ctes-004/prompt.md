Define a CTE of **active** subscriptions (`subscriptions.status = 'active'`). Join it to `plans` and, per `plan_code`, return how many active subscriptions exist and their total `mrr`.

Return columns `plan_code`, `active_subscriptions`, and `total_mrr`. Row order does not matter.
