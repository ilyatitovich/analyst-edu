import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.groupby("dept_id").salary.mean().median())
