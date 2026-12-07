import pandas as pd
d = pd.read_csv("/data/products.csv")
gr = d.groupby("category").price
result = float(gr.rank(method="dense",ascending=False).le(2).sum())
