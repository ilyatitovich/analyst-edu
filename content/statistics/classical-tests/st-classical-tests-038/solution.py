import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(float((s>s.mean()).sum()))
