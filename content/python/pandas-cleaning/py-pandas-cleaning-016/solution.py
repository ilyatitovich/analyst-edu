import pandas as pd
d = pd.read_csv("/data/employees.csv")
s = d["salary"].dropna()
lo, hi = s.quantile(0.05), s.quantile(0.95)
result = float(((s >= lo) & (s <= hi)).sum())
