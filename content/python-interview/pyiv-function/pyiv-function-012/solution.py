def above_mean(xs):
    return sum(x*len(xs) > sum(xs) for x in xs)
