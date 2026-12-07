import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.salary.std()/d.salary.mean())
