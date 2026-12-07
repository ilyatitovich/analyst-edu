# Excel / Sheets cheat sheet

Formulas and patterns for analyst spreadsheet work (Excel and Google Sheets).

## Cell references

| Reference | Meaning | Example |
| --- | --- | --- |
| Relative | Moves when copied | `A1` |
| Absolute | Fixed row and column | `$A$1` |
| Mixed | Fix column or row | `$A1`, `A$1` |

Use `$` for constants (tax rate, target) when filling formulas down a column.

## Arithmetic and basics

```excel
=B2+C2
=B2-C2
=B2*C2
=B2/C2
=B2^2
=(B2+C2)/D2
```

Guard division: `=IF(D2=0, 0, B2/D2)` or `=IFERROR(B2/D2, 0)`.

## Aggregates

| Formula | Purpose |
| --- | --- |
| `=SUM(B2:B100)` | Total |
| `=AVERAGE(B2:B100)` | Mean |
| `=COUNT(B2:B100)` | Count numbers |
| `=COUNTA(B2:B100)` | Count non-empty |
| `=COUNTBLANK(B2:B100)` | Count blanks |
| `=MIN(B2:B100)` / `=MAX(B2:B100)` | Extremes |
| `=MEDIAN(B2:B100)` | Median |
| `=STDEV.S(B2:B100)` | Sample std. deviation |

## Conditional aggregates

```excel
=SUMIF(A:A, "paid", B:B)
=SUMIFS(B:B, A:A, "paid", C:C, ">=2024-01-01")
=COUNTIF(A:A, "paid")
=COUNTIFS(A:A, "paid", B:B, ">100")
=AVERAGEIF(A:A, "paid", B:B)
=AVERAGEIFS(B:B, A:A, "paid", C:C, "US")
```

`SUMIF(range, criteria, [sum_range])` — criteria can be `"paid"`, `">=10"`, or a cell like `$E$1`.

## Logic

```excel
=IF(B2>=100, "high", "low")
=IFS(B2>=100, "high", B2>=50, "mid", TRUE, "low")
=AND(B2>=50, C2="paid")
=OR(B2<0, C2="")
=NOT(A2="")
=IFERROR(VLOOKUP(...), "")
```

## Lookups

### XLOOKUP (preferred when available)

```excel
=XLOOKUP(key, lookup_range, return_range, "not found")
=XLOOKUP(A2, Users!A:A, Users!B:B, "missing")
```

### INDEX + MATCH (portable)

```excel
=INDEX(return_range, MATCH(key, lookup_range, 0))
=INDEX(Users!B:B, MATCH(A2, Users!A:A, 0))
```

`MATCH(..., 0)` is exact match. Approximate match (`1` / `-1`) needs sorted data — avoid unless intentional.

### VLOOKUP (legacy)

```excel
=VLOOKUP(A2, Table!A:C, 3, FALSE)
```

Requires the key in the **leftmost** column; prefer `XLOOKUP` / `INDEX`+`MATCH`.

## Text

```excel
=LEFT(A2, 3)
=RIGHT(A2, 2)
=MID(A2, 2, 5)
=LEN(A2)
=TRIM(A2)
=UPPER(A2) / =LOWER(A2) / =PROPER(A2)
=CONCAT(A2, " ", B2)          # or =A2&" "&B2
=TEXTJOIN(", ", TRUE, A2:A5)
=SUBSTITUTE(A2, "-", "")
=VALUE("123")                  # text → number
=TEXT(B2, "0.0%")              # number → display text
```

## Dates

```excel
=TODAY()
=NOW()
=DATE(2024, 1, 15)
=YEAR(A2) / =MONTH(A2) / =DAY(A2)
=EOMONTH(A2, 0)                # month end
=EDATE(A2, 1)                  # +1 month
=A2+7                          # +7 days (serial dates)
=NETWORKDAYS(start, end)       # weekdays between
=TEXT(A2, "yyyy-mm-dd")
```

Excel stores dates as serial numbers. Mixing text dates and real dates breaks sorts and joins — coerce with `DATEVALUE` / `VALUE`.

## Percentages and variance

```excel
=B2/C2                         # share / rate
=(B2-C2)/C2                    # period-over-period change
=B2/$B$10                      # share of total (absolute denom)
=(B2-TARGET)/TARGET            # variance vs target
```

Format as `%` in the UI; keep formulas as decimals (`0.15` not `15` unless you divide by 100).

## Pivot mental model

1. **Rows** — group labels (user, day, country).
2. **Columns** — optional second split (device, status).
3. **Values** — aggregates (`SUM`, `COUNT`, `AVERAGE`).
4. **Filters** — slice the whole pivot.

Same logic as `GROUP BY` + optional pivot in SQL/pandas. Refresh after source data changes.

## Useful extras

```excel
=UNIQUE(A2:A100)               # distinct list (Excel 365 / Sheets)
=SORT(A2:B100, 2, -1)          # sort by col 2 desc
=FILTER(A2:C100, B2:B100>10)   # spill filtered rows
=XMATCH(key, range, 0)
=RANK.EQ(B2, B$2:B$100, 0)     # 0 = descending
```

## Pitfalls

| Pitfall | Fix |
| --- | --- |
| Totals double-count filtered rows | Prefer `SUBTOTAL` / pivot / `SUMIFS` |
| `#N/A` from lookup | Wrap `IFERROR` / `IFNA` or fix keys |
| Numbers stored as text | `VALUE`, `Paste special → multiply by 1` |
| Circular references | Formula range must not include its own cell unintentionally |
| Hardcoded rates in many cells | One input cell + absolute refs |
