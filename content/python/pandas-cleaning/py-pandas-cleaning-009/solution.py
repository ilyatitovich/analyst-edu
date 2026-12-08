import pandas as pd
d = pd.read_csv("/data/items.csv")
filled = d["price"].fillna(d.groupby("category")["price"].transform("median"))
result = float(filled.mean())
