What number does this program print?

```python
import pandas as pd
s = pd.Series([2, 5, 7])
print(int(s.diff().sum()))
```
