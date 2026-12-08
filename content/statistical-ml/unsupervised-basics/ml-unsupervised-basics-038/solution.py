import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(((s-s.mean())**2).mean()**0.5)
