What number does this program print?

```python
import pandas as pd
d = pd.DataFrame({"g": ["x"]*6 + ["y"], "v": [None] + [4]*6})
print(d.groupby("g").v.count()["x"])
```
