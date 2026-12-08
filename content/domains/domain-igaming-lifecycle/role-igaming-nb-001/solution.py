import pandas as pd
deposits = pd.read_csv("/data/deposits.csv")
completed = deposits[deposits["status"] == "completed"]
ftds = set(completed.loc[completed["is_first_deposit"].astype(str).str.lower().isin(["1", "true", "t"]), "player_id"])
repeaters = set(completed.loc[~completed["is_first_deposit"].astype(str).str.lower().isin(["1", "true", "t"]), "player_id"])
one_and_done = ftds - repeaters
result = float(len(one_and_done) / len(ftds)) if ftds else 0.0
