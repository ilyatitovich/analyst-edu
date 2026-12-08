import pandas as pd
d = pd.read_csv("/data/items.csv")
s = d["price"].dropna()
bins = pd.qcut(s, 4, labels=False, duplicates="drop")
result = float((bins == bins.max()).sum())
