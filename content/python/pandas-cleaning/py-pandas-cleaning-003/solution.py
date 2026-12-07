import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = int(d.name.astype("string").str.strip().str.lower().nunique())
