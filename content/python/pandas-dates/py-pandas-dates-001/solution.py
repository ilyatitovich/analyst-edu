import pandas as pd
dt = pd.to_datetime(pd.read_csv("/data/employees.csv").hire_date)
result = float((dt.dt.dayofweek >= 5).mean())
