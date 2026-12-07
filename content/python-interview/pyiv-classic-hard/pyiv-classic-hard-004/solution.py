import pandas as pd
d = pd.read_csv("/data/employees.csv")
gr = d.groupby("dept_id").salary
result = float((d.salary > (gr.transform("sum")-d.salary)/(gr.transform("count")-1).replace(0,float("nan"))).sum())
