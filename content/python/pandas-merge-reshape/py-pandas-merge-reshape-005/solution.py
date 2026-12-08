import pandas as pd
d = pd.read_csv("/data/items.csv")
lookup = d.groupby("category")["price"].median().reset_index().rename(columns={"price": "benchmark"})
first = lookup["category"].iloc[0]
lookup = lookup.loc[lookup["category"] != first]
m = d.merge(lookup, on="category", how="left")
result = float(m.benchmark.isna().sum())
