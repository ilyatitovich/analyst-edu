SUM ignores NULLs; if every input is NULL, result is NULL. Use COALESCE(SUM(col),0) if you need 0.
