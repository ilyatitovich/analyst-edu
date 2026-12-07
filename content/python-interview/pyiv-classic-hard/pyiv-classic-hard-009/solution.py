import pandas as pd
d = pd.read_csv("/data/scores.csv")
gr = d.groupby("subject").score
result = float(gr.rank(method="dense",ascending=False).le(2).sum())
