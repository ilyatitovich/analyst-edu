import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(d.manager_id.value_counts().median())
