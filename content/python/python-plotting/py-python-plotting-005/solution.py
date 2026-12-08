import pandas as pd
import matplotlib.pyplot as plt
d = pd.read_csv("/data/employees.csv")
series = d.groupby("dept_id").salary.median()
ax = series.plot.bar(ylabel="salary")
result = float(max(bar.get_height() for bar in ax.patches))
