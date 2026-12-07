import pandas as pd
d = pd.read_csv("/data/employees.csv")
values = d.salary.dropna().tolist()
result = float(sum(x > sum(values)/len(values) for x in values))
