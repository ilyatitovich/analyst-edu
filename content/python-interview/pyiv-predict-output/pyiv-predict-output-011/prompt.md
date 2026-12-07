What number does this program print?

```python
import pandas as pd
s = pd.Series([3, 6, 9])
print(int(s.diff().sum()))
```
