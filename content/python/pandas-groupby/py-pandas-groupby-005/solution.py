import pandas as pd
d = pd.read_csv("/data/items.csv")
summary = d.groupby("category").agg(avg=("price", "mean"), n=("price", "count"))
result = float(summary.loc[summary.n >= 5, "avg"].max())
