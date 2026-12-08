import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(s.std()/s.mean())
