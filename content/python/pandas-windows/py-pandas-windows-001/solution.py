import pandas as pd
d = pd.read_csv("/data/items.csv")
s = d.sort_values("item_id").price.dropna()
result = float(s.rolling(5).mean().max())
