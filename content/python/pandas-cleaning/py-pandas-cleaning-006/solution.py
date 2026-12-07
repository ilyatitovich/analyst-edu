import pandas as pd
d = pd.read_csv("/data/salary_history.csv")
result = int(d.dropna(subset=["valid_to"]).valid_from.nunique())
