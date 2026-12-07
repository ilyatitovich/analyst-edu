import pandas as pd
d = pd.read_csv("/data/products.csv")
gr = d.groupby("category").price
result = float(gr.size().max()-gr.size().min())
