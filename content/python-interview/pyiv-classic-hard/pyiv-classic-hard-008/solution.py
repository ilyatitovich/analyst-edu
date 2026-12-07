import pandas as pd
d = pd.read_csv("/data/products.csv")
gr = d.groupby("category").price
result = float((d.price > (gr.transform("sum")-d.price)/(gr.transform("count")-1).replace(0,float("nan"))).sum())
