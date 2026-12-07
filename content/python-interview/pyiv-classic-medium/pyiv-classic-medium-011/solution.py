import pandas as pd
d = pd.read_csv("/data/scores.csv")
gr = d.groupby("subject").score
result = float(d.score.eq(gr.transform("max")).sum())
