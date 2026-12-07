import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = int(d.manager_id.isna().sum())
