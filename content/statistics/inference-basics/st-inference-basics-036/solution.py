import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(2*1.96*s.sem())
