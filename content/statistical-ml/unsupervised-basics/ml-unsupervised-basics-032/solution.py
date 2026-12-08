import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float((s.quantile(.75)-s.quantile(.25))/s.std())
