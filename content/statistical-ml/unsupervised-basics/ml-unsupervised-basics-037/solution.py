import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float((s.quantile(.75)-s.quantile(.25))/s.std())
