import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(1.645*s.sem())
