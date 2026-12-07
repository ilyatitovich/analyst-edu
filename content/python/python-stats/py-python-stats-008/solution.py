import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.salary.mean()-1.96*d.salary.sem())
