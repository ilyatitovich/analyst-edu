import pandas as pd
s = pd.read_csv("/data/employees.csv").salary.dropna()
result = float(abs((s>s.median()).mean()-0.5))
