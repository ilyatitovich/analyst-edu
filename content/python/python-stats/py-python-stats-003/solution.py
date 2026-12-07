import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.price.std()/d.price.mean())
