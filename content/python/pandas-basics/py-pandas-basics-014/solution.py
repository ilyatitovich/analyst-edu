import pandas as pd
d = pd.read_csv("/data/employees.csv")
means = d.groupby("dept_id")["salary"].mean()
aligned = d["salary"] + means.reindex(d["dept_id"].values).to_numpy()
result = float(aligned.mean())
