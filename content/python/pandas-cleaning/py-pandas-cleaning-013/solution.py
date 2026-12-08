import pandas as pd
d = pd.read_csv("/data/employees.csv")
filled = d["salary"].fillna(d.groupby("dept_id")["salary"].transform("median"))
result = float(filled.mean())
