import pandas as pd
dt = pd.to_datetime(pd.read_csv("/data/events.csv")["event_at"], utc=True)
result = float(dt.dt.floor("D").nunique())
