import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(s[s>=s.quantile(0.9)].mean()/s.mean())
