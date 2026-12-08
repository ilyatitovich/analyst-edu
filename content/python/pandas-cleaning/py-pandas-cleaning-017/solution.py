import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = int(d["name"].astype("string").str.contains(r"\d", na=False).sum())
