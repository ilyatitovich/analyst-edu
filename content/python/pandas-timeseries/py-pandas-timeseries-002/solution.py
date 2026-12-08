import pandas as pd
d = pd.read_csv("/data/salary_history.csv")
d["valid_from"] = pd.to_datetime(d["valid_from"])
d = d.sort_values(["emp_id", "valid_from"])
delta = d["salary"] - d.groupby("emp_id")["salary"].shift()
result = float(delta.max())
