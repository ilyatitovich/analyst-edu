import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.pivot_table(index="category", values="price", aggfunc="count").iloc[:,0].min())
