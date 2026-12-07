import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.salary.quantile(.75)-d.salary.quantile(.25))
