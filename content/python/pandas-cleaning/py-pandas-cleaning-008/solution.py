import pandas as pd
d = pd.read_csv("/data/salary_history.csv")
result = int(d.duplicated(["valid_to", "valid_from"]).sum())
