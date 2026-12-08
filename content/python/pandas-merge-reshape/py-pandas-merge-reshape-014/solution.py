import pandas as pd
d = pd.read_csv("/data/employees.csv")
wide = d.groupby("dept_id")["salary"].agg(["min", "max"]).reset_index()
long = wide.melt(id_vars=["dept_id"], value_vars=["min", "max"], var_name="stat", value_name="value")
result = float(long["value"].mean())
