import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.pivot_table(index="dept_id", values="salary", aggfunc="sum").iloc[:,0].max())
