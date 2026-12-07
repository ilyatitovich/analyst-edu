import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(s.mean()-1.96*s.sem())
