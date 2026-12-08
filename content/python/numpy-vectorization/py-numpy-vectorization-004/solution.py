import pandas as pd
import numpy as np
d = pd.read_csv("/data/items.csv")
a = d.price.dropna().to_numpy()
result = float(np.square(a-np.median(a)).mean())
