# Predict the output

Trace the index, evaluation order and collection identity. Write out intermediate values before running the snippet.

**Example.** What number does this program print?

```python
x = [2]
y = x
y.append(5)
print(sum(x))
```

7 Both names point to the same list.
