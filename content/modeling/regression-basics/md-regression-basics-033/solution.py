import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(s.var(ddof=1)/s.var(ddof=0))
