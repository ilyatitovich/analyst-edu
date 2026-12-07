import pandas as pd

orders = pd.read_csv("/data/orders.csv")
result = sorted(orders["status"].dropna().unique().tolist())
