What number does this program print?

```python
import pandas as pd
s = pd.Series([6, 9], index=["y","x"])
t = pd.Series([1, 3], index=["x","y"])
print((s*t)["y"])
```
