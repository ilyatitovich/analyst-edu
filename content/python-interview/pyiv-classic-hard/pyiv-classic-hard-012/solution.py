import pandas as pd
d = pd.read_csv("/data/scores.csv")
gr = d.groupby("subject").score
result = float((d.score > (gr.transform("sum")-d.score)/(gr.transform("count")-1).replace(0,float("nan"))).sum())
