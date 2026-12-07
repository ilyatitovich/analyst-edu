import pandas as pd
d = pd.read_csv("/data/items.csv")
values = d.price.dropna().tolist()
result = float(max(values) - min(values))
