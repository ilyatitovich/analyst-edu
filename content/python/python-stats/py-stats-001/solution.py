import math
from scipy import stats

x1, n1 = 120, 2000
x2, n2 = 150, 2000
p1, p2 = x1 / n1, x2 / n2
p_pool = (x1 + x2) / (n1 + n2)
se = math.sqrt(p_pool * (1 - p_pool) * (1 / n1 + 1 / n2))
z = (p2 - p1) / se
p_value = float(stats.norm.sf(z))
result = {"z": round(z, 4), "p_value": round(p_value, 4)}
