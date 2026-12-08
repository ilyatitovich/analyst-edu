import pandas as pd
d = pd.read_csv("/data/items.csv")
means = d.groupby("category")["price"].mean()
aligned = d["price"] + means.reindex(d["category"].values).to_numpy()
result = float(aligned.mean())
