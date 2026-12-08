import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(((s>s.quantile(0.75)) & (s>s.median())).sum()/max((s>s.quantile(0.75)).sum(),1))
