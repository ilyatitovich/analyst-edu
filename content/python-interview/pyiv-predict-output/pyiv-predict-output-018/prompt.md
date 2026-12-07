What number does this program print?

```python
import pandas as pd
d = pd.DataFrame({"g": ["x"]*4 + ["y"], "v": [None] + [4]*4})
print(d.groupby("g").v.count()["x"])
```
