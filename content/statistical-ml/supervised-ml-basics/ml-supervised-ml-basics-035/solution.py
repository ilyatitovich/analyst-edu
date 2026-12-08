import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float((s.median()-s.mean())/s.std())
