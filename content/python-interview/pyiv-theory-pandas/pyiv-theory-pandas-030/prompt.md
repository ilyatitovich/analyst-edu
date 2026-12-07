You need the exact earliest record per customer, including its missing fields. The proposed solution is: “Sort by event time and use drop_duplicates on customer ID.” Why does it work here?
