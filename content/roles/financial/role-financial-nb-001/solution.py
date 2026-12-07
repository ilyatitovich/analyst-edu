import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.salary.nlargest(10).sum()/d.salary.sum())
