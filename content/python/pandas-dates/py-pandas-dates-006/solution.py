import pandas as pd
dt = pd.to_datetime(pd.read_csv("/data/salary_history.csv").valid_from)
result = float(dt.dt.to_period("M").value_counts().max())
