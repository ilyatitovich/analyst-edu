import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = int(d.dropna(subset=["manager_id"]).name.nunique())
