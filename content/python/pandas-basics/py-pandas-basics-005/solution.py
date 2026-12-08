import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.category.value_counts().iloc[0])
