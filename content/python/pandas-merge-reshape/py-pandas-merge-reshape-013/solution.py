import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = float(len(pd.concat([d.iloc[:10], d.iloc[-10:]], ignore_index=True)))
