import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(s.std()/s.mean())
