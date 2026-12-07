import pandas as pd
d = pd.read_csv("/data/employees.csv")
values = d.salary.dropna().tolist()
result = float(sorted(set(values), reverse=True)[1])
