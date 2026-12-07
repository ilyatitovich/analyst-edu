import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float((d.salary > 1.25*d.groupby("dept_id").salary.transform("median")).sum())
