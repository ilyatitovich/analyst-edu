import pandas as pd
d = pd.read_csv("/data/employees.csv")
gr = d.groupby("dept_id").salary
result = float((d.salary-gr.transform("mean")).abs().mean())
