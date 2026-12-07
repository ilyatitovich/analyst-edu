With ORDER BY, many engines default to RANGE/ROWS from unbounded preceding to current row, which makes SUM a running total. Always make frames explicit when it matters (especially LAST_VALUE).
