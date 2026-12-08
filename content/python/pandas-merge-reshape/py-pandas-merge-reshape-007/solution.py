import pandas as pd
d = pd.read_csv("/data/items.csv")
wide = d.groupby("category")["price"].agg(["min", "max"]).reset_index()
long = wide.melt(id_vars=["category"], value_vars=["min", "max"], var_name="stat", value_name="value")
result = float(long["value"].mean())
