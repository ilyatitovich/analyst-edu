import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float((d["price"] / d.groupby("category")["price"].transform("sum")).max())
