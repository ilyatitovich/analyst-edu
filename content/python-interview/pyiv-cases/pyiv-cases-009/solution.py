import pandas as pd
d = pd.read_csv("/data/scores.csv")
result = float(d.groupby("subject").score.mean().max()-d.groupby("subject").score.mean().min())
