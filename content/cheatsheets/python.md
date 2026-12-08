# Python cheat sheet

Analyst-focused Python: core syntax, pandas, NumPy, and light plotting.

## Core syntax

```python
x = 10
s = "hello"
items = [1, 2, 3]
mapping = {"a": 1, "b": 2}
unique = {1, 2, 2}  # {1, 2}

if x > 5:
    y = "big"
elif x == 5:
    y = "mid"
else:
    y = "small"

for i, value in enumerate(items):
    print(i, value)

while x > 0:
    x -= 1

def add(a: int, b: int = 0) -> int:
    return a + b

total = add(1, 2)
```

Truthiness: `None`, `0`, `""`, `[]`, `{}`, `set()` are falsy.

## Comprehensions and unpacking

```python
squares = [n * n for n in range(10) if n % 2 == 0]
lookup = {k: v * 2 for k, v in mapping.items()}
a, *rest = items
first, second = (10, 20)
```

Prefer comprehensions for simple maps/filters; use loops when logic is multi-step.

## Pandas — create and inspect

```python
import pandas as pd

df = pd.DataFrame({"user_id": [1, 2], "amount": [10.0, 20.0]})
df.head()
df.shape          # (rows, cols)
df.dtypes
df.describe()
df.info()
```

## Pandas — select, filter, assign

```python
df["amount"]
df[["user_id", "amount"]]
df.loc[df["amount"] >= 10, ["user_id", "amount"]]
df.iloc[0:5, 0:2]

df.query("amount >= 10 and user_id == 1")

df = df.assign(
    amount_usd=df["amount"] * 1.1,
    high=df["amount"] >= 50,
)
```

### Pitfalls

- `df[col]` vs `df[[col]]` — Series vs DataFrame.
- Chained indexing (`df[df.a > 1]["b"] = …`) can fail; use `.loc`.
- Boolean filters need `&` / `|` with parentheses, not `and` / `or`.

## Pandas — groupby and agg

```python
(
    df.groupby("user_id", as_index=False)
    .agg(
        orders=("amount", "size"),
        revenue=("amount", "sum"),
        avg_amount=("amount", "mean"),
    )
)

df.groupby("user_id")["amount"].transform("sum")  # same length as df

pd.crosstab(df["region"], df["plan"], margins=True)
```

Named aggregation (`newcol=(col, fn)`) keeps intent clear in interviews.

## Pandas — merge and reshape

```python
merged = orders.merge(
    users,
    how="left",          # inner | left | right | outer
    left_on="user_id",
    right_on="id",
)

long = wide.melt(id_vars=["user_id"], var_name="metric", value_name="value")
wide = long.pivot_table(
    index="user_id",
    columns="metric",
    values="value",
    aggfunc="sum",
).reset_index()
```

Validate merge with `validate="1:1"` / `"m:1"` when keys should be unique.

## Pandas — dates

```python
df["created_at"] = pd.to_datetime(df["created_at"], utc=True)
df["day"] = df["created_at"].dt.floor("D")
df["week"] = df["created_at"].dt.to_period("W").dt.start_time
df["month"] = df["created_at"].dt.to_period("M").astype(str)

ts = df.sort_values("created_at").set_index("created_at")
ts.resample("D")["amount"].sum()
ts["amount"].rolling(7, min_periods=1).mean()
ts["amount"].ewm(span=7, adjust=False).mean()  # recent points weigh more
```

Rolling treats window members equally; EWM prefers recent values—pick one and say why.

## Pandas — missing data

```python
df["amount"].isna()
df.dropna(subset=["user_id"])
df["amount"] = df["amount"].fillna(0)
df["country"] = df["country"].fillna(df["country"].mode().iloc[0])
df["amount"] = df["amount"].fillna(df.groupby("segment")["amount"].transform("median"))
```

`NaN != NaN` — use `isna()` / `notna()`, never `== np.nan`.

## Pandas — bins and indicators

```python
df["price_tier"] = pd.qcut(df["price"], 4, labels=False)   # equal-count
df["age_bucket"] = pd.cut(df["age"], bins=[0, 18, 35, 65, 120])  # edges / equal-width
flags = pd.get_dummies(df["plan"], dtype=int)
```

Use `qcut` for equal counts, `cut` for fixed widths. State quantile fences when filtering outliers.

## NumPy vectorization

```python
import numpy as np

a = np.array([1.0, 2.0, 3.0])
a * 2
a.mean(), a.std(ddof=1)
np.where(a >= 2, "high", "low")
np.clip(a, 0, 2)
np.log1p(a)  # log(1 + x), safe for zeros
```

Prefer vectorized ops over Python `for` loops on large arrays/Series.

## Plotting (quick)

```python
# pandas
df.groupby("day")["amount"].sum().plot(kind="line", title="Revenue")

# matplotlib
import matplotlib.pyplot as plt
plt.plot(df["day"], df["revenue"])
plt.xlabel("Day")
plt.ylabel("Revenue")
plt.tight_layout()
```

For interviews: label axes, choose chart type that matches the question (trend → line, parts → bar, distribution → hist).

## Common gotchas

| Gotcha | Fix |
| --- | --- |
| SettingWithCopy warning | Assign with `.loc` or `.assign` |
| Merge row explosion | Check key uniqueness before merge |
| Timezone-naive vs aware | Normalize with `utc=True` / `tz_convert` |
| `groupby` drops NA keys by default | `dropna=False` if you need null groups |
| Float equality | Use tolerances or round for display, not logic |
| Reading CSV dtypes | `dtype=` / `parse_dates=` to avoid later casts |

Further reading: Wes McKinney, _Python for Data Analysis_ (3rd ed.) — wrangling reference for pandas and NumPy (do not copy exercises).
