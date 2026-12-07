What number does this program print?

```python
import pandas as pd
s = pd.Series([4, 7, 11])
print(int(s.diff().sum()))
```
