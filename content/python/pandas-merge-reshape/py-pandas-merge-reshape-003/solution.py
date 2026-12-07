import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.pivot_table(index="category", values="price", aggfunc="sum").iloc[:,0].max())
