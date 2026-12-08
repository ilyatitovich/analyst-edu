import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float((d.salary.rank(method="dense", ascending=False) == 1).sum())
