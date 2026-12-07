import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.groupby("category").price.agg(lambda s: s.max()-s.min()).max())
