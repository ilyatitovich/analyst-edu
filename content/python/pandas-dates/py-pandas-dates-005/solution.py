import pandas as pd
dt = pd.to_datetime(pd.read_csv("/data/salary_history.csv").valid_from)
result = float((dt.dt.dayofweek >= 5).mean())
