import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(pd.get_dummies(d["dept_id"], dtype=int).shape[1])
