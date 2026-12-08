import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(pd.crosstab(d["dept_id"], d["salary"] >= d["salary"].median()).to_numpy().max())
