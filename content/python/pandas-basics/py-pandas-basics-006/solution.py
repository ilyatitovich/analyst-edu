import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float((d.price.rank(method="dense", ascending=False) == 1).sum())
