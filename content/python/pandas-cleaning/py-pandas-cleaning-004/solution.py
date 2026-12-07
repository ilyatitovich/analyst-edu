import pandas as pd
d = pd.read_csv("/data/employees.csv")
result = int(d.duplicated(["manager_id", "name"]).sum())
