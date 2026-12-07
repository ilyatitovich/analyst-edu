import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float((d.price < d.price.median()).sum())
