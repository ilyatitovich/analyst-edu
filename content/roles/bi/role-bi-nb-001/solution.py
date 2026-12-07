import pandas as pd
d = pd.read_csv("/data/scores.csv")
result = float(d.groupby("student_id").subject.nunique().gt(1).sum())
