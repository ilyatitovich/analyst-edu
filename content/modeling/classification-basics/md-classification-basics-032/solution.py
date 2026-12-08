import pandas as pd
s = pd.read_csv("/data/items.csv").price.dropna()
result = float(abs((s>s.median()).mean()-0.5))
