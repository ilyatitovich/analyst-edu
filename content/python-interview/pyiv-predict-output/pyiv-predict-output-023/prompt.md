What number does this program print?

```python
import pandas as pd
s = pd.Series([5, 8, 13])
print(int(s.diff().sum()))
```
