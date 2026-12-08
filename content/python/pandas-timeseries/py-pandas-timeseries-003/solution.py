import pandas as pd
d = pd.read_csv("/data/logins.csv", parse_dates=["login_date"])
weekly = d.set_index("login_date").sort_index().resample("W-MON").size()
result = float(weekly.max())
