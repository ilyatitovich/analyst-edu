import pandas as pd
import numpy as np
d = pd.read_csv("/data/employees.csv")
a = d.salary.dropna().to_numpy()
result = float(np.square(a-np.median(a)).mean())
