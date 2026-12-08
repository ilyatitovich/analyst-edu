import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float((s-s.mean()).abs().mean())
