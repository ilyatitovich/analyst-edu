-- avg(Decimal) is Float64 in ClickHouse; cast the Decimal side before comparing.
SELECT item_id, name, price
FROM items
WHERE toFloat64(price) > (SELECT avg(price) FROM items);
