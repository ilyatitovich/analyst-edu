import pandas as pd
d = pd.read_csv("/data/items.csv")
import numpy as np
a = d.price.dropna().to_numpy()
result = float(((a-a.mean())/a.std()).max())
