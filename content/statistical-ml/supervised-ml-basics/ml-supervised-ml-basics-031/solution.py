import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(((s-s.median()).abs()<=0.5*(s.quantile(.75)-s.quantile(.25))).mean())
