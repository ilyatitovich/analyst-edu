import pandas as pd

users = pd.read_csv("/data/users.csv")
result = sorted(users.columns.tolist())
