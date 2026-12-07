import pandas as pd
d = pd.read_csv("/data/customers.csv")
result = float(d.country.value_counts().nlargest(3).sum()/len(d))
