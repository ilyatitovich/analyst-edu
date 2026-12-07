import pandas as pd
d = pd.read_csv("/data/employees.csv")
import numpy as np
a = d.salary.dropna().to_numpy()
result = float(np.count_nonzero((a>=np.quantile(a,.25)) & (a<=np.quantile(a,.75))))
