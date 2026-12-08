import pandas as pd
d = pd.read_csv("/data/logins.csv", parse_dates=["login_date"])
daily = d.set_index("login_date").sort_index().resample("D").size()
roll = daily.rolling(7, min_periods=1).mean()
ewm = daily.ewm(span=7, adjust=False).mean()
result = float((roll - ewm).abs().mean())
