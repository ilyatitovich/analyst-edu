import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(s.var(ddof=1)/s.var(ddof=0))
