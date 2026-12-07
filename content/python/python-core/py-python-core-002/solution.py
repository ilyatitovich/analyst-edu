import pandas as pd
d = pd.read_csv("/data/items.csv")
values = d.price.dropna().tolist()
result = float(sum(x > sum(values)/len(values) for x in values))
