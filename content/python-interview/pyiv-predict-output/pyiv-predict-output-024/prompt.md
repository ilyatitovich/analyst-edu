What number does this program print?

```python
import pandas as pd
d = pd.DataFrame({"g": ["x"]*5 + ["y"], "v": [None] + [4]*5})
print(d.groupby("g").v.count()["x"])
```
