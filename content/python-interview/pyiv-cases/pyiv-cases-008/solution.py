import pandas as pd
d = pd.read_csv("/data/scores.csv")
result = float(d.loc[d.score<60,"student_id"].nunique())
