import pandas as pd
d = pd.read_csv("/data/employees.csv")
import matplotlib.pyplot as plt
series = d.groupby("dept_id").salary.median()
ax = series.plot.bar(ylabel="salary")
result = float(max(bar.get_height() for bar in ax.patches))
