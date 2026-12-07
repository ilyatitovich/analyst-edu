What number does this program print?

```python
import pandas as pd
s = pd.Series([6, 9, 15])
print(int(s.diff().sum()))
```
