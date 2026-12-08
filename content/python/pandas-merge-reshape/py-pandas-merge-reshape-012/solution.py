import pandas as pd
d = pd.read_csv("/data/employees.csv")
lookup = d.groupby("dept_id")["salary"].median().reset_index().rename(columns={"salary": "benchmark"})
first = lookup["dept_id"].iloc[0]
lookup = lookup.loc[lookup["dept_id"] != first]
m = d.merge(lookup, on="dept_id", how="left")
result = float(m.benchmark.isna().sum())
