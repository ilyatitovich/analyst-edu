import pandas as pd
d = pd.read_csv("/data/customers.csv")
result = float(d.country.value_counts().nlargest(2).sum()/len(d))
