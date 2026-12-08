import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(s[s>s.median()].mean()-s[s<=s.median()].mean())
