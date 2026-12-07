import pandas as pd
d = pd.read_csv("/data/scores.csv")
gr = d.groupby("subject").score
result = float((d.score-gr.transform("mean")).abs().mean())
