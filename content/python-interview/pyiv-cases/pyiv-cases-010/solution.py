import pandas as pd
d = pd.read_csv("/data/salary_history.csv")
result = float(d.groupby("emp_id").size().gt(1).mean())
