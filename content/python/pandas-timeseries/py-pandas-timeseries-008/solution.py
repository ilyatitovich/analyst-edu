import pandas as pd
d = pd.read_csv("/data/salary_history.csv", parse_dates=["valid_from"])
idx = pd.DatetimeIndex(d["valid_from"])
result = float((idx.day == idx.days_in_month).sum())
