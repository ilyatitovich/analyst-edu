import pandas as pd
d = pd.read_csv("/data/products.csv")
gr = d.groupby("category").price
result = float(d.price.dropna().drop_duplicates().nlargest(2).min())
