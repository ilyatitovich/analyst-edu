import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(pd.to_datetime(d.hire_date).dt.strftime("%Y-%m").value_counts().max())
