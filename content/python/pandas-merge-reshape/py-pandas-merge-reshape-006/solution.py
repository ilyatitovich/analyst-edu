import pandas as pd
d = pd.read_csv("/data/employees.csv")
lookup = d.groupby("dept_id").salary.median().rename("benchmark")
j = d.join(lookup, on="dept_id", validate="many_to_one")
result = float((j.salary-j.benchmark).abs().mean())
