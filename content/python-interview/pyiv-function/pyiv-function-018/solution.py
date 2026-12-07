def winsorize(xs):
    return [min(5,max(0,x)) for x in xs]
