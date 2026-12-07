import pandas as pd
d = pd.read_csv("/data/items.csv")
result = float(d.is_active.astype(str).str.lower().isin(["true","t","1"]).mean())
