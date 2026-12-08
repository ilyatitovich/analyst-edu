import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(((s-s.mean())**2).mean()**0.5)
