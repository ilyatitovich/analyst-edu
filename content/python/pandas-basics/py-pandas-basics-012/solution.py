import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.dept_id.value_counts().iloc[0])
