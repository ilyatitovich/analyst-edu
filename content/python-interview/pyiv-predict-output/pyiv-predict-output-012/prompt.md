What number does this program print?

```python
import pandas as pd
d = pd.DataFrame({"g": ["x"]*3 + ["y"], "v": [None] + [4]*3})
print(d.groupby("g").v.count()["x"])
```
