import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.price.quantile(.75)-d.price.quantile(.25))
