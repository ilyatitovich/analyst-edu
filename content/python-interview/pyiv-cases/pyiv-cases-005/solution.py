import pandas as pd
d = pd.read_csv("/data/products.csv")
result = float(d.category.value_counts(normalize=True).max())
