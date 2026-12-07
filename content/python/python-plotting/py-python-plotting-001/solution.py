import pandas as pd
d = pd.read_csv("/data/items.csv")
import matplotlib.pyplot as plt
series = d.groupby("category").price.median()
ax = series.plot.bar(ylabel="price")
result = float(max(bar.get_height() for bar in ax.patches))
