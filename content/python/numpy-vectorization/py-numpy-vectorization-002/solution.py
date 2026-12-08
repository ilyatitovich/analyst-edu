import pandas as pd
import numpy as np
d = pd.read_csv("/data/items.csv")
a = d.price.dropna().to_numpy()
result = float(((a-a.mean())/a.std()).max())
