import pandas as pd
d = pd.read_csv("/data/salary_history.csv")
d["valid_from"] = pd.to_datetime(d["valid_from"])
d = d.sort_values(["emp_id", "valid_from"])
prev = d.groupby("emp_id")["salary"].shift()
result = float((d["salary"].ne(prev) & prev.notna()).sum())
