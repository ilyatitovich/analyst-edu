import pandas as pd
d = pd.read_csv("/data/employees.csv")
summary = d.groupby("dept_id").agg(avg=("salary", "mean"), n=("salary", "count"))
result = float(summary.loc[summary.n >= 5, "avg"].max())
