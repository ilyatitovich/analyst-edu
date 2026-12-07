import pandas as pd
d = pd.read_csv("/data/items.csv")
values = d.price.dropna().tolist()
result = float(sorted(set(values), reverse=True)[1])
