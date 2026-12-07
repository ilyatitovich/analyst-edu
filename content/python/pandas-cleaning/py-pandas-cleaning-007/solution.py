import pandas as pd
d = pd.read_csv("/data/salary_history.csv")
result = int(d.valid_from.astype("string").str.strip().str.lower().nunique())
