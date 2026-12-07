What number does this program print?

```python
import pandas as pd
d = pd.DataFrame({"g": ["x"]*2 + ["y"], "v": [None] + [4]*2})
print(d.groupby("g").v.count()["x"])
```
