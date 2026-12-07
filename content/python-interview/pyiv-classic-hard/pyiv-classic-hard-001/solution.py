import pandas as pd
d = pd.read_csv("/data/employees.csv")
gr = d.groupby("dept_id").salary
result = float(gr.rank(method="dense",ascending=False).le(2).sum())
