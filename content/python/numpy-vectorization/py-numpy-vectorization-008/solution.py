import pandas as pd
d = pd.read_csv("/data/employees.csv")
import numpy as np
a = d.salary.dropna().to_numpy()
result = float(np.square(a-np.median(a)).mean())
