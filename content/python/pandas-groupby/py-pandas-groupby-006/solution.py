import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(pd.crosstab(d["category"], d["price"] >= d["price"].median()).to_numpy().max())
