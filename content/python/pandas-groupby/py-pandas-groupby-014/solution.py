import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float((d["salary"] / d.groupby("dept_id")["salary"].transform("sum")).max())
