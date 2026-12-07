import pandas as pd
d = pd.read_csv("/data/items.csv")
lookup = d.groupby("category").price.median().rename("benchmark")
j = d.join(lookup, on="category", validate="many_to_one")
result = float((j.price-j.benchmark).abs().mean())
