def increasing_pairs(xs):
    return sum(b > a for a,b in zip(xs,xs[1:]))
