import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(pd.get_dummies(d["category"], dtype=int).shape[1])
