import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.price.mean()-1.96*d.price.sem())
