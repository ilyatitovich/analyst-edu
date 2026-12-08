import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(((s>s.median()) & (s>s.quantile(0.75))).sum()/max((s>s.median()).sum(),1))
