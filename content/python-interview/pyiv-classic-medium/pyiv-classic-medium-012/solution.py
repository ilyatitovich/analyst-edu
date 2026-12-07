import pandas as pd
d = pd.read_csv("/data/scores.csv")
gr = d.groupby("subject").score
result = float(d.score.dropna().drop_duplicates().nlargest(2).min())
