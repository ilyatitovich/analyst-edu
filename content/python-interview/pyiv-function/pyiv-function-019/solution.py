from itertools import groupby

def longest_gain(xs):
    return max((sum(1 for _ in g) for k,g in groupby(xs,key=lambda x:x>0) if k),default=0)
