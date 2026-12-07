import pandas as pd
d = pd.read_csv("/data/products.csv")
result = float((d.price>=2*d.groupby("category").price.transform("median")).sum())
