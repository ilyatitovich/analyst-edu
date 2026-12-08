import pandas as pd
d = pd.read_csv("/data/employees.csv")
s = d.sort_values("emp_id").salary.dropna()
result = float(s.rolling(3, min_periods=1).mean().max())
