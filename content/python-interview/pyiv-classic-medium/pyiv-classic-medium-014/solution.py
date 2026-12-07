import pandas as pd
d = pd.read_csv("/data/scores.csv")
gr = d.groupby("subject").score
result = float(gr.size().max()-gr.size().min())
