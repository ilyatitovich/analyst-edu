#!/usr/bin/env node
/**
 * Beaulieu-complete Learn SQL extras: foundations, expressions, DDL/DML,
 * views, metadata, transactions, indexes/constraints + shared path exams.
 *
 * Run: node scripts/platform-content/sql-complete.mjs
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  writeKata,
  writeMock,
  writeQuiz,
  writeText,
} from './fs-utils.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const content = join(here, '../../content');

/** Stable quiz ids: skill-q-001 */
function quizId(skill, i) {
  return `${skill}-q-${String(i + 1).padStart(3, '0')}`;
}

async function emitQuizzes(skill, dir, items) {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const id = quizId(skill, i);
    const t = {
      id,
      skill,
      title: item.title,
      prompt: item.prompt,
      answer: item.answer,
      wrong: item.wrong,
      explanation: item.explanation,
      tags: item.tags ?? [skill],
      difficulty: item.difficulty ?? 1 + (i % 3),
      competencies: ['sql'],
    };
    await writeQuiz(join(content, dir, id), t);
  }
}

async function emitWritable(skill, dir, items) {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const id = `${skill}-${String(i + 1).padStart(3, '0')}`;
    await writeKata(join(content, dir, id), {
      id,
      skill,
      title: item.title,
      prompt: item.prompt,
      hints: item.hints ?? [],
      tags: item.tags ?? [skill, 'writable'],
      dialects: ['postgres'],
      sandbox: { mode: 'writable', dialect: 'postgres' },
      seed: item.seed ?? '',
      assert: item.assert,
      code: item.code,
      check: {
        mode: item.scalar ? 'scalar' : 'resultset',
        order_sensitive: Boolean(item.orderSensitive),
        float_epsilon: 0.01,
        match_column_names: true,
        hidden_variants: [],
      },
      difficulty: item.difficulty ?? 2,
      competencies: ['sql'],
    });
  }
}

async function emitReadonlyKatas(skill, dir, items) {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const id = `${skill}-${String(i + 1).padStart(3, '0')}`;
    await writeKata(join(content, dir, id), {
      id,
      skill,
      title: item.title,
      prompt: item.prompt,
      hints: item.hints ?? [],
      tags: item.tags ?? [skill],
      dataset: 'ecommerce',
      dialects: ['postgres'],
      code: item.code,
      check: {
        mode: item.scalar ? 'scalar' : 'resultset',
        order_sensitive: Boolean(item.orderSensitive),
        float_epsilon: 0.01,
        match_column_names: true,
        hidden_variants: item.hidden ?? ['ecommerce_v2'],
      },
      difficulty: item.difficulty ?? 2,
      competencies: ['sql'],
    });
  }
}

const foundations = [
  { title: 'Relational model', prompt: 'In the relational model, a table is best described as:', answer: 'A relation: a set of tuples with a fixed set of named attributes', wrong: ['A nested document store', 'A graph of arbitrary edges', 'A single binary file'], explanation: 'SQL tables implement relations: rows (tuples) over a fixed heading of columns.', tags: ['foundations'] },
  { title: 'SQL statement classes', prompt: 'Which class does CREATE TABLE belong to?', answer: 'DDL (data definition)', wrong: ['DML (data manipulation)', 'DCL only', 'TCL only'], explanation: 'CREATE/ALTER/DROP define schema objects — DDL.', tags: ['ddl'] },
  { title: 'DML vs DDL', prompt: 'INSERT, UPDATE, and DELETE are:', answer: 'DML — they change row data inside existing tables', wrong: ['DDL — they redefine columns', 'TCL — they always commit', 'Only allowed in views'], explanation: 'DML manipulates data; DDL changes structure.', tags: ['dml'] },
  { title: 'Primary key', prompt: 'A PRIMARY KEY constraint means:', answer: 'Values are unique and not null for the key columns', wrong: ['Values may repeat if indexed', 'Nulls are allowed once', 'It is only a performance hint'], explanation: 'Primary keys uniquely identify rows and disallow nulls.', tags: ['constraints'] },
  { title: 'Foreign key', prompt: 'A FOREIGN KEY enforces:', answer: 'Referential integrity to a parent key (or null if allowed)', wrong: ['That child rows sort first', 'Automatic index-only scans', 'That both tables share a name'], explanation: 'Foreign keys keep child values matching an existing parent key.', tags: ['constraints'] },
  { title: 'Nonprocedural SQL', prompt: 'SQL is called nonprocedural because:', answer: 'You declare what result you want; the engine chooses an access plan', wrong: ['You must write loops for every join', 'Statements cannot nest', 'Only MySQL supports it'], explanation: 'Declarative queries describe the answer set, not the algorithm.', tags: ['foundations'] },
  { title: 'Schema vs database', prompt: 'In Postgres, a schema is:', answer: 'A namespace inside a database that holds tables and views', wrong: ['Always the same as the server host', 'Only used by MySQL', 'A synonym for a single column'], explanation: 'Schemas group objects inside one database.', tags: ['foundations'] },
  { title: 'NULL meaning', prompt: 'NULL in SQL means:', answer: 'Unknown / missing — not equal to any value including another NULL', wrong: ['Zero for numbers', 'Empty string for text', 'False in every predicate'], explanation: 'NULL marks absence; comparisons with NULL yield UNKNOWN.', tags: ['nulls'] },
  { title: 'Candidate key', prompt: 'A candidate key is:', answer: 'Any minimal set of columns that uniquely identifies a row', wrong: ['Only the first column', 'A non-unique index', 'A foreign key without a parent'], explanation: 'One candidate key is chosen as the primary key.', tags: ['design'] },
  { title: 'OLTP vs OLAP', prompt: 'Analyst warehouse queries are usually closer to:', answer: 'OLAP — scans and aggregates over large historical facts', wrong: ['OLTP — single-row updates by primary key', 'Only graph queries', 'Only DDL'], explanation: 'Analytical workloads emphasize aggregation over history.', tags: ['design'] },
  { title: 'Three-valued logic', prompt: 'WHERE x = 1 when x is NULL:', answer: 'Filters the row out (predicate is UNKNOWN)', wrong: ['Keeps the row', 'Errors', 'Treats NULL as 1'], explanation: 'WHERE keeps only TRUE predicates.', tags: ['nulls'] },
  { title: 'Surrogate key', prompt: 'A surrogate key is typically:', answer: 'A system-generated identifier unrelated to business attributes', wrong: ['Always the customer email', 'Forbidden in star schemas', 'The same as a natural composite key'], explanation: 'Surrogates stabilize joins when natural keys change.', tags: ['design'] },
  { title: 'Set orientation', prompt: 'SQL operates primarily on:', answer: 'Sets (or multisets) of rows', wrong: ['One cursor row unless you write Java', 'Only scalar variables', 'Binary BLOBs'], explanation: 'Think in whole result sets, not row-by-row procedures.', tags: ['foundations'] },
  { title: 'Constraint failure', prompt: 'Inserting a duplicate primary key should:', answer: 'Fail the statement with a uniqueness error', wrong: ['Silently keep both rows', 'Convert the key to NULL', 'Drop the table'], explanation: 'Integrity constraints reject invalid writes.', tags: ['constraints'] },
  { title: 'View vs table', prompt: 'A view is best described as:', answer: 'A stored query presented as a virtual table', wrong: ['A physical copy that always duplicates storage', 'A synonym for an index', 'A transaction log'], explanation: 'Views encapsulate queries; some engines materialize them.', tags: ['views'] },
];

const expressionQuizzes = [
  { title: 'Integer division', prompt: 'In Postgres, SELECT 1/2 returns:', answer: '0 (integer division truncates toward zero)', wrong: ['0.5', '1', 'NULL'], explanation: 'Cast one operand to numeric/float for fractional division.', tags: ['cast'] },
  { title: 'CAST purpose', prompt: 'CAST(x AS numeric) is used to:', answer: 'Convert a value to another type for calculation or comparison', wrong: ['Create an index automatically', 'Drop nulls', 'Rename a column permanently'], explanation: 'Explicit casts make type intent clear across dialects.', tags: ['cast'] },
  { title: 'ROUND', prompt: 'ROUND(12.345, 2) typically yields:', answer: '12.35', wrong: ['12.34 always on every engine', '12', 'NULL'], explanation: 'Round to two decimal places (bankers’ rounding can differ by engine).', tags: ['numeric'] },
  { title: 'COALESCE', prompt: 'COALESCE(NULL, NULL, 5) returns:', answer: '5', wrong: ['NULL', '0', 'An error'], explanation: 'COALESCE returns the first non-null argument.', tags: ['nulls'] },
  { title: 'NULLIF', prompt: 'NULLIF(a, b) returns NULL when:', answer: 'a equals b', wrong: ['a is greater than b', 'Either is NULL only', 'a is text'], explanation: 'Handy to guard divide-by-zero: x / NULLIF(y, 0).', tags: ['nulls'] },
  { title: 'Timezone awareness', prompt: 'Storing event times for global users is safest as:', answer: 'timestamptz (UTC instants) and convert for display', wrong: ['Plain text only', 'Local time without zone', 'Integers of local hours'], explanation: 'Absolute instants plus explicit conversion avoid ambiguity.', tags: ['dates'] },
  { title: 'DATE truncation', prompt: 'date_trunc(\'month\', ts) in Postgres:', answer: 'Returns the timestamp at the start of that month', wrong: ['Returns only the month number 1–12', 'Deletes the row', 'Converts to text irreversibly'], explanation: 'Truncation buckets timestamps for grouping.', tags: ['dates'] },
  { title: 'String to number', prompt: 'Before summing a text amount column you should:', answer: 'Cast/parse to a numeric type after validating formats', wrong: ['Always use MAX instead', 'Concatenate with commas', 'Ignore currency symbols forever'], explanation: 'Aggregates on text do not give monetary math.', tags: ['cast'] },
  { title: 'ABS', prompt: 'ABS(-3) returns:', answer: '3', wrong: ['-3', '0', 'NULL'], explanation: 'Absolute value for magnitudes and distances.', tags: ['numeric'] },
  { title: 'Modulo', prompt: 'A common use of modulo in analytics is:', answer: 'Bucketing ids or detecting even/odd partitions', wrong: ['Joining tables by name', 'Creating foreign keys', 'Replacing GROUP BY'], explanation: 'Modulo helps hash buckets and calendar tricks.', tags: ['numeric'] },
];

const expressionKatas = [
  {
    title: 'Average price as float',
    prompt: 'From `items`, return one row with column `avg_price` = average of `price` as double precision (Postgres `::float` / ClickHouse `toFloat64`).',
    hints: ['Use AVG then cast', 'Scalar result'],
    scalar: true,
    code: 'SELECT AVG(price)::float AS avg_price FROM items;',
    codeCh: 'SELECT toFloat64(avg(price)) AS avg_price FROM items;',
    tags: ['cast', 'numeric'],
  },
  {
    title: 'Safe revenue per order line',
    prompt: 'From `order_items` oi join `items` i on item_id, return oi.order_id, oi.quantity, and `line_total` = quantity * price rounded to 2 decimals for the first 50 rows by order_id, item_id.',
    hints: ['ROUND(quantity * price, 2)', 'LIMIT 50'],
    orderSensitive: true,
    code: `SELECT oi.order_id, oi.quantity, ROUND(oi.quantity * i.price, 2) AS line_total
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
ORDER BY oi.order_id, oi.item_id
LIMIT 50;`,
    tags: ['numeric'],
  },
  {
    title: 'Null-safe status label',
    prompt: 'From `orders`, return order_id and `status_label` = COALESCE(status, \'unknown\') for the 50 lowest order_id values.',
    orderSensitive: true,
    code: `SELECT order_id, COALESCE(status, 'unknown') AS status_label
FROM orders
ORDER BY order_id
LIMIT 50;`,
    tags: ['nulls'],
  },
  {
    title: 'Half-open day filter',
    prompt: 'Count orders with ordered_at on 2024-01-15 (UTC day) using a half-open range `[day, day+1)`. Return `n`.',
    scalar: true,
    code: `SELECT COUNT(*)::bigint AS n
FROM orders
WHERE ordered_at >= TIMESTAMP '2024-01-15'
  AND ordered_at < TIMESTAMP '2024-01-16';`,
    codeCh: `SELECT count() AS n
FROM orders
WHERE ordered_at >= toDateTime('2024-01-15 00:00:00')
  AND ordered_at < toDateTime('2024-01-16 00:00:00');`,
    tags: ['dates'],
  },
  {
    title: 'Percent of max price',
    prompt: 'From items, return item_id, price, and `pct_of_max` = price / NULLIF(MAX(price) OVER (), 0) as float. Order by item_id.',
    orderSensitive: true,
    code: `SELECT item_id, price,
  (price / NULLIF(MAX(price) OVER (), 0))::float AS pct_of_max
FROM items
ORDER BY item_id;`,
    codeCh: `SELECT item_id, price,
  toFloat64(price / nullIf(max(price) OVER (), 0)) AS pct_of_max
FROM items
ORDER BY item_id;`,
    tags: ['numeric', 'window'],
  },
  {
    title: 'Trimmed category key',
    prompt: 'Return distinct trimmed lowercased categories from items as `category_key`, ordered.',
    orderSensitive: true,
    code: `SELECT DISTINCT lower(trim(category)) AS category_key
FROM items
ORDER BY 1;`,
    codeCh: `SELECT DISTINCT lowerUTF8(trim(category)) AS category_key
FROM items
ORDER BY 1;`,
    tags: ['strings'],
  },
  {
    title: 'Signed amount magnitude',
    prompt: 'From order_items join items, return order_id and `mag` = ABS(quantity * price) rounded to 2 decimals for the first 20 rows by order_id, item_id.',
    orderSensitive: true,
    code: `SELECT oi.order_id, ROUND(ABS(oi.quantity * i.price), 2) AS mag
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
ORDER BY oi.order_id, oi.item_id
LIMIT 20;`,
    codeCh: `SELECT oi.order_id, round(abs(oi.quantity * i.price), 2) AS mag
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
ORDER BY oi.order_id, oi.item_id
LIMIT 20;`,
    tags: ['numeric'],
  },
  {
    title: 'Cast id to text',
    prompt: 'Return user_id::text as `user_key` and email from users for the 10 lowest user_id values.',
    orderSensitive: true,
    code: `SELECT user_id::text AS user_key, email
FROM users
ORDER BY user_id
LIMIT 10;`,
    codeCh: `SELECT toString(user_id) AS user_key, email
FROM users
ORDER BY user_id
LIMIT 10;`,
    tags: ['cast'],
  },
];

const ddlQuizzes = [
  { title: 'CREATE TABLE pieces', prompt: 'A minimal CREATE TABLE needs:', answer: 'A table name and at least one column definition', wrong: ['Only an index', 'A SELECT without columns', 'A GRANT'], explanation: 'Tables are named relations with typed columns.', tags: ['ddl'] },
  { title: 'NOT NULL', prompt: 'NOT NULL on a column means:', answer: 'Inserts/updates must supply a non-null value', wrong: ['Nulls are stored as empty strings', 'The column is unique', 'The column is hidden'], explanation: 'NOT NULL is a column constraint.', tags: ['constraints'] },
  { title: 'DEFAULT', prompt: 'DEFAULT 0 on a numeric column:', answer: 'Fills 0 when the insert omits the column', wrong: ['Blocks all inserts', 'Creates a foreign key', 'Forces updates to 0 nightly'], explanation: 'Defaults apply when the column is omitted.', tags: ['ddl'] },
  { title: 'ALTER TABLE', prompt: 'Adding a column is typically done with:', answer: 'ALTER TABLE ... ADD COLUMN', wrong: ['UPDATE COLUMN', 'CREATE INDEX ONLY', 'TRUNCATE'], explanation: 'ALTER changes existing table structure.', tags: ['ddl'] },
  { title: 'DROP TABLE', prompt: 'DROP TABLE removes:', answer: 'The table definition and its data', wrong: ['Only indexes', 'Only one row', 'The database cluster'], explanation: 'Dropping is destructive DDL.', tags: ['ddl'] },
  { title: 'Composite primary key', prompt: 'PRIMARY KEY (a, b) means:', answer: 'The pair (a,b) is unique; neither may be null', wrong: ['Either column alone is unique', 'Only a is unique', 'Null pairs are allowed'], explanation: 'Composite keys unique the combination.', tags: ['constraints'] },
  { title: 'CHECK constraint', prompt: 'CHECK (price >= 0) rejects:', answer: 'Rows where price is negative', wrong: ['All null prices always', 'Positive prices', 'Joins'], explanation: 'CHECK encodes domain rules.', tags: ['constraints'] },
  { title: 'Unique vs primary', prompt: 'UNIQUE allows nulls (in Postgres) while PRIMARY KEY:', answer: 'Disallows nulls and identifies the row', wrong: ['Allows duplicate non-nulls', 'Is slower by definition', 'Cannot be composite'], explanation: 'Primary keys are unique and not null.', tags: ['constraints'] },
  { title: 'ON DELETE CASCADE', prompt: 'ON DELETE CASCADE on a foreign key means:', answer: 'Deleting a parent deletes matching children', wrong: ['Children block parent deletes forever', 'Only updates cascade', 'The parent row is copied'], explanation: 'Cascades propagate parent deletes.', tags: ['constraints'] },
  { title: 'Table design step', prompt: 'Before writing CREATE TABLE you should:', answer: 'Decide grain, keys, and nullability from the business process', wrong: ['Pick random column types', 'Skip keys until production', 'Only model indexes'], explanation: 'Design first; DDL encodes the design.', tags: ['design'] },
];

const ddlWritables = [
  {
    title: 'Create customers table',
    prompt: 'Create table `customers` with: customer_id INT PRIMARY KEY, email TEXT NOT NULL UNIQUE, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP.',
    assert: `SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = current_schema() AND table_name = 'customers'
ORDER BY ordinal_position;`,
    code: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`,
    tags: ['ddl'],
  },
  {
    title: 'Create orders with FK',
    prompt: 'Seed already has `customers(customer_id)`. Create `orders` with order_id INT PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(customer_id), amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0).',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
INSERT INTO customers VALUES (1, 'a@example.com');`,
    assert: `SELECT
  (SELECT COUNT(*) FROM information_schema.table_constraints
   WHERE table_schema = current_schema() AND table_name = 'orders' AND constraint_type = 'FOREIGN KEY')::int AS fk_count,
  (SELECT COUNT(*) FROM information_schema.check_constraints
   WHERE constraint_schema = current_schema())::int AS check_count;`,
    code: `CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(customer_id),
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0)
);`,
    tags: ['ddl', 'constraints'],
  },
  {
    title: 'Add column with ALTER',
    prompt: 'Table `products` exists. Add column `active BOOLEAN NOT NULL DEFAULT TRUE`.',
    seed: `CREATE TABLE products (
  product_id INT PRIMARY KEY,
  name TEXT NOT NULL
);`,
    assert: `SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_schema = current_schema() AND table_name = 'products' AND column_name = 'active';`,
    code: `ALTER TABLE products ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;`,
    tags: ['ddl'],
  },
  {
    title: 'Composite key enrollments',
    prompt: 'Create `enrollments(student_id INT, course_id INT, enrolled_on DATE NOT NULL, PRIMARY KEY (student_id, course_id))`.',
    assert: `SELECT constraint_type
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'enrollments'
ORDER BY 1;`,
    code: `CREATE TABLE enrollments (
  student_id INT,
  course_id INT,
  enrolled_on DATE NOT NULL,
  PRIMARY KEY (student_id, course_id)
);`,
    tags: ['ddl'],
  },
  {
    title: 'Unique nickname',
    prompt: 'Create `profiles(user_id INT PRIMARY KEY, nickname TEXT NOT NULL)` with a UNIQUE constraint named `profiles_nickname_key` on nickname.',
    assert: `SELECT constraint_name
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'profiles' AND constraint_type = 'UNIQUE';`,
    code: `CREATE TABLE profiles (
  user_id INT PRIMARY KEY,
  nickname TEXT NOT NULL,
  CONSTRAINT profiles_nickname_key UNIQUE (nickname)
);`,
    tags: ['constraints'],
  },
  {
    title: 'Drop obsolete table',
    prompt: 'Drop table `legacy_events` if you confirm it exists in the seed.',
    seed: `CREATE TABLE legacy_events (id INT PRIMARY KEY);
CREATE TABLE keep_me (id INT PRIMARY KEY);`,
    assert: `SELECT COUNT(*)::int AS n
FROM information_schema.tables
WHERE table_schema = current_schema() AND table_name = 'legacy_events';`,
    code: `DROP TABLE legacy_events;`,
    scalar: true,
    tags: ['ddl'],
  },
  {
    title: 'Status check constraint',
    prompt: 'Create `tickets(id INT PRIMARY KEY, status TEXT NOT NULL CHECK (status IN (\'open\',\'closed\')))`.',
    assert: `SELECT COUNT(*)::int AS n
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'tickets' AND constraint_type = 'CHECK';`,
    code: `CREATE TABLE tickets (
  id INT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('open', 'closed'))
);`,
    scalar: true,
    tags: ['constraints'],
  },
  {
    title: 'Serial-like identity',
    prompt: 'Create `notes(id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, body TEXT NOT NULL)`.',
    assert: `SELECT column_name, is_identity
FROM information_schema.columns
WHERE table_schema = current_schema() AND table_name = 'notes'
ORDER BY ordinal_position;`,
    code: `CREATE TABLE notes (
  id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  body TEXT NOT NULL
);`,
    tags: ['ddl'],
  },
];

const dmlQuizzes = [
  { title: 'INSERT form', prompt: 'INSERT INTO t(a,b) VALUES (1,2) inserts:', answer: 'One row with a=1, b=2', wrong: ['Two tables', 'Only column defaults', 'A view definition'], explanation: 'VALUES lists supply row literals.', tags: ['dml'] },
  { title: 'INSERT select', prompt: 'INSERT INTO t SELECT ... is used to:', answer: 'Copy/transform rows from a query into t', wrong: ['Delete from t', 'Create t', 'Grant privileges'], explanation: 'Insert-select bulk loads from queries.', tags: ['dml'] },
  { title: 'UPDATE filter', prompt: 'UPDATE without WHERE:', answer: 'Updates every row in the table', wrong: ['Updates one random row', 'Is a syntax error always', 'Only updates indexed rows'], explanation: 'Always scope UPDATEs carefully.', tags: ['dml'] },
  { title: 'DELETE vs TRUNCATE', prompt: 'DELETE FROM t WHERE ... differs from TRUNCATE because:', answer: 'DELETE can filter rows and fires per-row triggers; TRUNCATE empties quickly', wrong: ['DELETE cannot use WHERE', 'TRUNCATE keeps all rows', 'They are identical'], explanation: 'TRUNCATE is bulk empty; DELETE is row-wise.', tags: ['dml'] },
  { title: 'Multi-row insert', prompt: 'INSERT INTO t(a) VALUES (1),(2),(3) inserts:', answer: 'Three rows', wrong: ['One row with array', 'Zero rows', 'A syntax error in SQL'], explanation: 'Comma-separated VALUES lists insert many rows.', tags: ['dml'] },
  { title: 'FK insert failure', prompt: 'Inserting a child row with a missing parent key:', answer: 'Fails with a foreign key violation', wrong: ['Creates the parent', 'Succeeds silently', 'Converts the key to NULL always'], explanation: 'Referential integrity rejects orphans.', tags: ['constraints'] },
  { title: 'UPDATE join', prompt: 'Updating from another table typically uses:', answer: 'UPDATE ... FROM / JOIN (dialect-specific) or correlated subquery', wrong: ['Only CREATE INDEX', 'DROP TABLE', 'GRANT'], explanation: 'Engines differ; pattern is join-driven update.', tags: ['dml'] },
  { title: 'Returning clause', prompt: 'RETURNING in Postgres INSERT/UPDATE/DELETE:', answer: 'Yields affected rows as a result set', wrong: ['Disables constraints', 'Is required always', 'Only works on views'], explanation: 'Handy to fetch generated ids.', tags: ['dml'] },
  { title: 'Idempotent upsert idea', prompt: 'ON CONFLICT DO UPDATE is used to:', answer: 'Insert or update when a uniqueness conflict occurs', wrong: ['Drop duplicates from SELECT', 'Create schemas', 'Ignore CHECK failures'], explanation: 'Upsert handles re-loads safely.', tags: ['dml'] },
  { title: 'Transaction wrapping', prompt: 'Grouping related INSERT/UPDATE statements in one transaction ensures:', answer: 'All succeed or all roll back together (atomicity)', wrong: ['Faster indexes always', 'No locks ever', 'DDL becomes unnecessary'], explanation: 'Transactions protect multi-step writes — studied as theory here.', tags: ['transactions'] },
];

const dmlWritables = [
  {
    title: 'Insert three customers',
    prompt: 'Table customers(customer_id INT PRIMARY KEY, email TEXT NOT NULL) exists. Insert ids 1..3 with emails a@x.com, b@x.com, c@x.com.',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);`,
    assert: `SELECT customer_id, email FROM customers ORDER BY customer_id;`,
    code: `INSERT INTO customers (customer_id, email) VALUES
  (1, 'a@x.com'),
  (2, 'b@x.com'),
  (3, 'c@x.com');`,
    orderSensitive: true,
    tags: ['dml'],
  },
  {
    title: 'Update status',
    prompt: 'Set status to \'shipped\' for order_id = 2.',
    seed: `CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  status TEXT NOT NULL
);
INSERT INTO orders VALUES (1, 'new'), (2, 'new'), (3, 'new');`,
    assert: `SELECT order_id, status FROM orders ORDER BY order_id;`,
    code: `UPDATE orders SET status = 'shipped' WHERE order_id = 2;`,
    orderSensitive: true,
    tags: ['dml'],
  },
  {
    title: 'Delete cancelled',
    prompt: 'Delete rows from orders where status = \'cancelled\'.',
    seed: `CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  status TEXT NOT NULL
);
INSERT INTO orders VALUES (1, 'paid'), (2, 'cancelled'), (3, 'cancelled');`,
    assert: `SELECT order_id, status FROM orders ORDER BY order_id;`,
    code: `DELETE FROM orders WHERE status = 'cancelled';`,
    orderSensitive: true,
    tags: ['dml'],
  },
  {
    title: 'Insert select copy',
    prompt: 'Copy all rows from staging into customers (same columns).',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE staging (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
INSERT INTO staging VALUES (10, 's@x.com'), (11, 't@x.com');`,
    assert: `SELECT customer_id, email FROM customers ORDER BY customer_id;`,
    code: `INSERT INTO customers (customer_id, email)
SELECT customer_id, email FROM staging;`,
    orderSensitive: true,
    tags: ['dml'],
  },
  {
    title: 'Bump amounts',
    prompt: 'Increase amount by 10 for every order with amount < 50.',
    seed: `CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  amount NUMERIC NOT NULL
);
INSERT INTO orders VALUES (1, 40), (2, 50), (3, 20);`,
    assert: `SELECT order_id, amount FROM orders ORDER BY order_id;`,
    code: `UPDATE orders SET amount = amount + 10 WHERE amount < 50;`,
    orderSensitive: true,
    tags: ['dml'],
  },
  {
    title: 'Clear table with DELETE',
    prompt: 'Delete all rows from events (keep the table).',
    seed: `CREATE TABLE events (id INT PRIMARY KEY);
INSERT INTO events VALUES (1), (2), (3);`,
    assert: `SELECT COUNT(*)::int AS n FROM events;`,
    code: `DELETE FROM events;`,
    scalar: true,
    tags: ['dml'],
  },
  {
    title: 'Parent then child',
    prompt: 'Insert customer 5 (email p@x.com) then order 100 for that customer with amount 12.50.',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(customer_id),
  amount NUMERIC NOT NULL
);`,
    assert: `SELECT o.order_id, o.customer_id, o.amount, c.email
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
ORDER BY o.order_id;`,
    code: `INSERT INTO customers (customer_id, email) VALUES (5, 'p@x.com');
INSERT INTO orders (order_id, customer_id, amount) VALUES (100, 5, 12.50);`,
    orderSensitive: true,
    tags: ['dml', 'constraints'],
  },
  {
    title: 'Fix null emails',
    prompt: 'Update customers setting email to \'unknown@example.com\' where email IS NULL.',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT
);
INSERT INTO customers VALUES (1, 'a@x.com'), (2, NULL), (3, NULL);`,
    assert: `SELECT customer_id, email FROM customers ORDER BY customer_id;`,
    code: `UPDATE customers
SET email = 'unknown@example.com'
WHERE email IS NULL;`,
    orderSensitive: true,
    tags: ['dml', 'nulls'],
  },
];

const viewQuizzes = [
  { title: 'Why views', prompt: 'A common reason to create a view is:', answer: 'Hide join complexity and expose a stable analyst-facing shape', wrong: ['Replace all indexes', 'Disable SELECT', 'Store passwords'], explanation: 'Views encapsulate logic and security boundaries.', tags: ['views'] },
  { title: 'Querying a view', prompt: 'SELECT from a view:', answer: 'Runs the view’s stored query (possibly optimized/merged)', wrong: ['Always materializes a new physical table', 'Ignores WHERE clauses', 'Requires INSERT privileges'], explanation: 'Views behave like virtual tables for reads.', tags: ['views'] },
  { title: 'Updatable views', prompt: 'Simple views over one table may be updatable; complex joins usually:', answer: 'Are read-only unless INSTEAD OF triggers exist', wrong: ['Are always updatable', 'Cannot be selected', 'Delete the base tables'], explanation: 'Updatability is restricted for complex views.', tags: ['views'] },
  { title: 'Security view', prompt: 'Restricting columns via a view helps with:', answer: 'Column-level data security for less-privileged roles', wrong: ['Faster VACUUM only', 'Removing PRIMARY KEYs', 'Disabling WAL'], explanation: 'Expose only safe columns/rows.', tags: ['views'] },
  { title: 'CREATE OR REPLACE', prompt: 'CREATE OR REPLACE VIEW updates:', answer: 'The view definition in place (with compatibility limits)', wrong: ['All base table data', 'Only indexes', 'User passwords'], explanation: 'Replace refreshes the stored query.', tags: ['views'] },
  { title: 'Dependency', prompt: 'Dropping a base table used by a view typically:', answer: 'Fails or invalidates the view depending on CASCADE options', wrong: ['Silently keeps serving old rows forever without storage', 'Converts the view to a table automatically', 'Has no effect'], explanation: 'Views depend on underlying objects.', tags: ['views'] },
  { title: 'Aggregation view', prompt: 'A view that GROUP BYs daily revenue is useful to:', answer: 'Reuse the same aggregate logic across dashboards', wrong: ['Guarantee row-level OLTP locks', 'Replace PRIMARY KEY', 'Avoid CAST forever'], explanation: 'Shared metrics definitions.', tags: ['views'] },
  { title: 'Name collision', prompt: 'View and table names share a namespace, so:', answer: 'You cannot have both with the same name in one schema', wrong: ['Views live in a separate server', 'Names may freely collide', 'Only indexes collide'], explanation: 'Relations share the schema namespace.', tags: ['views'] },
];

const viewWritables = [
  {
    title: 'Simple customer view',
    prompt: 'Create view `v_customers` selecting customer_id, email from customers.',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL,
  secret TEXT
);
INSERT INTO customers VALUES (1, 'a@x.com', 'x'), (2, 'b@x.com', 'y');`,
    assert: `SELECT customer_id, email FROM v_customers ORDER BY customer_id;`,
    code: `CREATE VIEW v_customers AS
SELECT customer_id, email FROM customers;`,
    orderSensitive: true,
    tags: ['views'],
  },
  {
    title: 'Join view',
    prompt: 'Create view `v_order_customer` with order_id, email, amount from orders⋈customers.',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT REFERENCES customers(customer_id),
  amount NUMERIC NOT NULL
);
INSERT INTO customers VALUES (1, 'a@x.com');
INSERT INTO orders VALUES (10, 1, 5.5);`,
    assert: `SELECT order_id, email, amount FROM v_order_customer ORDER BY order_id;`,
    code: `CREATE VIEW v_order_customer AS
SELECT o.order_id, c.email, o.amount
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;`,
    orderSensitive: true,
    tags: ['views'],
  },
  {
    title: 'Filtered active view',
    prompt: 'Create view `v_active_items` as items where active is true (columns item_id, name).',
    seed: `CREATE TABLE items (
  item_id INT PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL
);
INSERT INTO items VALUES (1, 'a', true), (2, 'b', false), (3, 'c', true);`,
    assert: `SELECT item_id, name FROM v_active_items ORDER BY item_id;`,
    code: `CREATE VIEW v_active_items AS
SELECT item_id, name FROM items WHERE active;`,
    orderSensitive: true,
    tags: ['views'],
  },
  {
    title: 'Aggregate view',
    prompt: 'Create view `v_spend_by_customer(customer_id, total_amount)` summing orders.amount.',
    seed: `CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL,
  amount NUMERIC NOT NULL
);
INSERT INTO orders VALUES (1, 1, 10), (2, 1, 5), (3, 2, 7);`,
    assert: `SELECT customer_id, total_amount FROM v_spend_by_customer ORDER BY customer_id;`,
    code: `CREATE VIEW v_spend_by_customer AS
SELECT customer_id, SUM(amount) AS total_amount
FROM orders
GROUP BY customer_id;`,
    orderSensitive: true,
    tags: ['views'],
  },
  {
    title: 'Replace view definition',
    prompt: 'View `v_names` exists selecting name. Replace it to select upper(name) AS name.',
    seed: `CREATE TABLE people (id INT PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO people VALUES (1, 'ada');
CREATE VIEW v_names AS SELECT name FROM people;`,
    assert: `SELECT name FROM v_names ORDER BY 1;`,
    code: `CREATE OR REPLACE VIEW v_names AS
SELECT upper(name) AS name FROM people;`,
    orderSensitive: true,
    tags: ['views'],
  },
  {
    title: 'Drop a view',
    prompt: 'Drop view `v_old`. Keep table `t`.',
    seed: `CREATE TABLE t (id INT PRIMARY KEY);
CREATE VIEW v_old AS SELECT id FROM t;`,
    assert: `SELECT COUNT(*)::int AS n
FROM information_schema.views
WHERE table_schema = current_schema() AND table_name = 'v_old';`,
    code: `DROP VIEW v_old;`,
    scalar: true,
    tags: ['views'],
  },
];

const metadataQuizzes = [
  { title: 'information_schema', prompt: 'information_schema provides:', answer: 'Standard SQL views describing tables, columns, and constraints', wrong: ['Application business metrics', 'Only MySQL binary logs', 'OS file permissions'], explanation: 'Portable metadata catalog for SQL clients.', tags: ['metadata'] },
  { title: 'columns view', prompt: 'To list column data types for a table, query:', answer: 'information_schema.columns', wrong: ['pg_sleep', 'ONLY pg_authid', 'mysql.user always'], explanation: 'columns describes attributes per table.', tags: ['metadata'] },
  { title: 'tables view', prompt: 'information_schema.tables includes:', answer: 'Base tables and views (with table_type)', wrong: ['Only indexes', 'Only roles', 'Only sequences in every engine'], explanation: 'Filter by table_schema/table_type.', tags: ['metadata'] },
  { title: 'Deployment check', prompt: 'A migration verifier can use metadata to:', answer: 'Confirm expected tables/columns exist after deploy', wrong: ['Train ML models', 'Bypass RLS always', 'Delete WAL'], explanation: 'Schema assertions catch failed migrations.', tags: ['metadata'] },
  { title: 'current_schema', prompt: 'current_schema() in Postgres returns:', answer: 'The first schema in search_path that exists', wrong: ['The server version', 'The OS user', 'A random table'], explanation: 'Useful when writing portable catalog filters.', tags: ['metadata'] },
  { title: 'Constraint catalog', prompt: 'Foreign keys appear in:', answer: 'information_schema.table_constraints / key_column_usage / referential_constraints', wrong: ['Only EXPLAIN', 'SELECT INTO OUTFILE', 'LISTEN/NOTIFY'], explanation: 'Join constraint views to describe FKs.', tags: ['metadata'] },
  { title: 'Dynamic SQL risk', prompt: 'Generating SQL from metadata is powerful but must:', answer: 'Quote identifiers safely and avoid string-concatenating untrusted input', wrong: ['Disable all constraints', 'Run as superuser always', 'Ignore search_path'], explanation: 'Dynamic SQL is an injection hazard.', tags: ['metadata'] },
  { title: 'Ordinal position', prompt: 'ordinal_position in columns means:', answer: 'The 1-based order of the column in the table definition', wrong: ['Primary key rank only', 'Index selectivity', 'Vacuum age'], explanation: 'Stable for CREATE TABLE scripts.', tags: ['metadata'] },
  { title: 'is_nullable', prompt: 'is_nullable = \'NO\' means:', answer: 'The column has a NOT NULL constraint', wrong: ['The column is unused', 'The column is a view', 'The column is dropped'], explanation: 'Maps directly to nullability.', tags: ['metadata'] },
  { title: 'Why not pg_catalog first', prompt: 'Prefer information_schema in portable lessons because:', answer: 'It is SQL-standard and less engine-specific than pg_catalog', wrong: ['It is faster than every index', 'It contains user passwords', 'It replaces EXPLAIN'], explanation: 'pg_catalog is richer but Postgres-specific.', tags: ['metadata'] },
  { title: 'Views metadata', prompt: 'information_schema.views describes:', answer: 'View names and their definitions (where exposed)', wrong: ['Only materialized scan costs', 'Replication slots', 'TCP settings'], explanation: 'Useful for dependency reviews.', tags: ['metadata'] },
  { title: 'Schema filter', prompt: 'Always filter catalog queries by schema because:', answer: 'Catalogs include many schemas; you usually want yours', wrong: ['Schemas cannot contain tables', 'Filters disable indexes', 'SQL forbids unqualified names'], explanation: 'Avoid leaking other tenants’ object names.', tags: ['metadata'] },
  { title: 'Check constraints list', prompt: 'CHECK constraints are listed in:', answer: 'information_schema.check_constraints (joined to table_constraints)', wrong: ['ONLY pg_stat_activity', 'mysql.proc exclusively', 'ClickHouse system.numbers'], explanation: 'Standard catalogs expose CHECKs.', tags: ['metadata'] },
  { title: 'Generate CREATE sketch', prompt: 'A schema generation script often reads metadata to:', answer: 'Emit CREATE TABLE statements for documentation or rebuilds', wrong: ['Train GANs', 'Set GUCs randomly', 'Drop roles nightly'], explanation: 'Metadata → DDL is a classic ops pattern.', tags: ['metadata'] },
  { title: 'Privileges note', prompt: 'In locked-down sandboxes, catalog access may be limited so that:', answer: 'Learners cannot probe unrelated schemas or roles', wrong: ['SELECT becomes impossible', 'DDL is required for SELECT', 'Indexes stop working'], explanation: 'Our writable drills allow information_schema inside your schema only.', tags: ['metadata'] },
];

const txnQuizzes = [
  { title: 'ACID Atomicity', prompt: 'Atomicity means:', answer: 'A transaction takes the DB from one valid state to another — all or nothing', wrong: ['Reads are never allowed', 'Indexes are optional', 'DDL cannot run'], explanation: 'Partial writes must not remain visible after failure.', tags: ['transactions'] },
  { title: 'Consistency', prompt: 'Consistency in ACID means:', answer: 'Constraints remain satisfied when a transaction commits', wrong: ['Every query uses the same plan', 'Networks never fail', 'Disks are infinite'], explanation: 'Committed states honor declared rules.', tags: ['transactions'] },
  { title: 'Isolation', prompt: 'Isolation controls:', answer: 'How concurrent transactions see each other’s uncommitted/committed data', wrong: ['Only backup schedules', 'SSL certificates', 'Column types'], explanation: 'Levels trade anomalies vs throughput.', tags: ['transactions'] },
  { title: 'Durability', prompt: 'Durability means:', answer: 'Committed data survives crashes (within the durability model)', wrong: ['Uncommitted data is kept forever', 'RAM is enough', 'Replicas are forbidden'], explanation: 'WAL/fsync strategies implement durability.', tags: ['transactions'] },
  { title: 'BEGIN/COMMIT', prompt: 'COMMIT:', answer: 'Makes the transaction’s changes permanent and visible per isolation rules', wrong: ['Always rolls back', 'Drops the database', 'Creates a new role'], explanation: 'COMMIT ends the transaction successfully.', tags: ['transactions'] },
  { title: 'ROLLBACK', prompt: 'ROLLBACK:', answer: 'Discards the transaction’s uncommitted changes', wrong: ['Deletes all tables', 'Vacums the cluster', 'Grants superuser'], explanation: 'Use rollback on errors or abandoned work.', tags: ['transactions'] },
  { title: 'Dirty read', prompt: 'A dirty read is:', answer: 'Reading another transaction’s uncommitted changes', wrong: ['Reading only indexed columns', 'A successful COMMIT', 'VACUUM'], explanation: 'Prevented at READ COMMITTED and stricter.', tags: ['transactions'] },
  { title: 'Nonrepeatable read', prompt: 'A nonrepeatable read happens when:', answer: 'A row you read changes because another transaction committed an update', wrong: ['You use LIMIT', 'You create an index', 'You SELECT 1'], explanation: 'Same query, different values within one transaction.', tags: ['transactions'] },
  { title: 'Phantom read', prompt: 'Phantoms are:', answer: 'New rows appearing in a re-executed range query due to concurrent inserts', wrong: ['Corrupt pages only', 'Missing schemas', 'SSL errors'], explanation: 'Range queries see membership changes.', tags: ['transactions'] },
  { title: 'Savepoint', prompt: 'A SAVEPOINT lets you:', answer: 'Roll back part of a transaction without aborting all work', wrong: ['Create a new database', 'Disable FKs permanently', 'Skip durability'], explanation: 'Nested recovery markers inside a transaction.', tags: ['transactions'] },
  { title: 'Locking purpose', prompt: 'Locks exist primarily to:', answer: 'Protect concurrent access so isolation semantics hold', wrong: ['Speed up SELECT 1', 'Replace primary keys', 'Store JSON'], explanation: 'Row/table locks coordinate writers/readers.', tags: ['transactions'] },
  { title: 'DDL in transactions', prompt: 'In Postgres, many DDL statements:', answer: 'Can run inside a transaction and roll back on failure', wrong: ['Never lock', 'Are forbidden always', 'Skip WAL'], explanation: 'Transactional DDL is a Postgres strength (with caveats).', tags: ['transactions'] },
  { title: 'Autocommit', prompt: 'With autocommit on, each statement:', answer: 'Is its own short transaction unless you open an explicit one', wrong: ['Shares one global transaction forever', 'Cannot fail', 'Disables constraints'], explanation: 'Interactive tools often autocommit.', tags: ['transactions'] },
  { title: 'Long transactions risk', prompt: 'Holding open write transactions too long can:', answer: 'Block others and bloat version storage / vacuum work', wrong: ['Improve all SELECTs', 'Remove the need for indexes', 'Disable networking'], explanation: 'Keep write transactions short.', tags: ['transactions'] },
  { title: 'Sandbox note', prompt: 'In Analyst Edu writable drills, explicit BEGIN/COMMIT are blocked so that:', answer: 'Each practice script resets cleanly without multi-session lock demos', wrong: ['Transactions do not exist in Postgres', 'ACID is unimportant', 'DDL is impossible'], explanation: 'Learn transaction theory via quizzes; practice DDL/DML statement-by-statement.', tags: ['transactions'] },
];

const indexQuizzes = [
  { title: 'Index purpose', prompt: 'B-tree indexes mainly help:', answer: 'Speed equality/range lookups and some ORDER BY/joins', wrong: ['Guarantee correct JOINs without keys', 'Replace NOT NULL', 'Store CSV files'], explanation: 'Indexes are performance structures with write costs.', tags: ['indexes'] },
  { title: 'Write downside', prompt: 'Extra indexes slow:', answer: 'INSERT/UPDATE/DELETE that must maintain each index', wrong: ['Only SELECT *', 'Only COMMIT', 'DNS'], explanation: 'Index maintenance is the write tax.', tags: ['indexes'] },
  { title: 'Composite order', prompt: 'For WHERE a = ? AND b = ?, a composite index (a,b) is generally:', answer: 'Useful; leading column a supports the equality', wrong: ['Useless unless b is first always', 'Identical to two unrelated heaps', 'Forbidden'], explanation: 'Left-prefix rule guides composite design.', tags: ['indexes'] },
  { title: 'Covering index idea', prompt: 'An index that includes all needed columns can:', answer: 'Satisfy a query without heap fetches (index-only scan)', wrong: ['Delete the table', 'Disable MVCC', 'Remove SQL'], explanation: 'INCLUDE/covering designs reduce IO.', tags: ['indexes'] },
  { title: 'Sargability', prompt: 'WHERE YEAR(ts) = 2024 often cannot use a plain ts index because:', answer: 'The column is wrapped in a function (not sargable)', wrong: ['Years are not integers', 'Indexes forbid dates', 'SQL bans functions'], explanation: 'Prefer range predicates on bare columns.', tags: ['indexes'] },
  { title: 'Unique index', prompt: 'A UNIQUE index enforces:', answer: 'Uniqueness (and is used for lookups)', wrong: ['Only sort order without uniqueness', 'NULL = NULL matches', 'Foreign keys alone'], explanation: 'Unique indexes back UNIQUE/PK constraints.', tags: ['indexes'] },
  { title: 'Partial index', prompt: 'CREATE INDEX ... WHERE status = \'open\' is a:', answer: 'Partial index — smaller, specialized to a predicate', wrong: ['Materialized view', 'Foreign table', 'Sequence'], explanation: 'Great for hot subsets.', tags: ['indexes'] },
  { title: 'EXPLAIN', prompt: 'EXPLAIN helps you see:', answer: 'The chosen plan: scans, joins, estimated costs', wrong: ['User passwords', 'Disk SMART data', 'TLS keys'], explanation: 'Use EXPLAIN (ANALYZE) carefully in prod.', tags: ['performance'] },
  { title: 'Seq scan when OK', prompt: 'A sequential scan can be best when:', answer: 'You need most/all rows anyway', wrong: ['You always filter one primary key', 'The table is empty of indexes only by law', 'Networking is down'], explanation: 'Selectivity drives index usefulness.', tags: ['performance'] },
  { title: 'Partitioning benefit', prompt: 'Table partitioning helps large data mainly by:', answer: 'Pruning irrelevant partitions during scans', wrong: ['Removing the need for SQL', 'Making OLTP slower always on purpose', 'Deleting constraints'], explanation: 'Partition pruning cuts IO.', tags: ['performance'] },
  { title: 'FK index tip', prompt: 'Indexing foreign key columns often helps:', answer: 'Joins and ON DELETE/UPDATE checks find children quickly', wrong: ['Prevent SELECT', 'Replace CASCADE', 'Store JSON only'], explanation: 'Unindexed FKs cause slow cascading checks.', tags: ['indexes'] },
  { title: 'Hash index use', prompt: 'Hash indexes (where available) suit:', answer: 'Equality lookups, not ranges', wrong: ['BETWEEN ranges best', 'Prefix LIKE best always', 'Full text ranking'], explanation: 'Know index type strengths.', tags: ['indexes'] },
  { title: 'Constraint vs index', prompt: 'PRIMARY KEY implies:', answer: 'A uniqueness constraint and usually an underlying unique index', wrong: ['No storage structure', 'A view', 'A foreign server'], explanation: 'Constraints and indexes are related but not identical concepts.', tags: ['constraints'] },
  { title: 'Too many indexes', prompt: 'Over-indexing a write-heavy table risks:', answer: 'Slower writes and bloated storage for little read gain', wrong: ['Faster every INSERT', 'Automatic correctness', 'Free replicas'], explanation: 'Index deliberately from query patterns.', tags: ['indexes'] },
  { title: 'Clustering note', prompt: 'Clustered organization (engine-specific) means:', answer: 'Heap/index layout keeps rows ordered by a key physically', wrong: ['SQL stops working', 'All tables are temporary', 'Foreign keys vanish'], explanation: 'Physical order affects range IO.', tags: ['performance'] },
];

const indexWritables = [
  {
    title: 'Index email',
    prompt: 'Create a B-tree index named `customers_email_idx` on customers(email).',
    seed: `CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);`,
    assert: `SELECT indexname
FROM pg_indexes
WHERE schemaname = current_schema() AND tablename = 'customers' AND indexname = 'customers_email_idx';`,
    code: `CREATE INDEX customers_email_idx ON customers (email);`,
    tags: ['indexes'],
  },
  {
    title: 'Unique constraint via DDL',
    prompt: 'Alter `products` to add UNIQUE (sku).',
    seed: `CREATE TABLE products (
  product_id INT PRIMARY KEY,
  sku TEXT NOT NULL
);`,
    assert: `SELECT constraint_type
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'products' AND constraint_type = 'UNIQUE';`,
    code: `ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);`,
    tags: ['constraints'],
  },
  {
    title: 'Composite index',
    prompt: 'Create index `orders_cust_created_idx` on orders(customer_id, created_at).',
    seed: `CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL
);`,
    assert: `SELECT indexname
FROM pg_indexes
WHERE schemaname = current_schema() AND indexname = 'orders_cust_created_idx';`,
    code: `CREATE INDEX orders_cust_created_idx ON orders (customer_id, created_at);`,
    tags: ['indexes'],
  },
  {
    title: 'Partial open tickets index',
    prompt: 'Create partial index `tickets_open_idx` on tickets(id) WHERE status = \'open\'.',
    seed: `CREATE TABLE tickets (
  id INT PRIMARY KEY,
  status TEXT NOT NULL
);`,
    assert: `SELECT indexname
FROM pg_indexes
WHERE schemaname = current_schema() AND indexname = 'tickets_open_idx';`,
    code: `CREATE INDEX tickets_open_idx ON tickets (id) WHERE status = 'open';`,
    tags: ['indexes'],
  },
];

async function emitExam(examId, skill, title, questions) {
  const refs = [];
  for (let i = 0; i < questions.length; i += 1) {
    const qid = `${examId}-q${String(i + 1).padStart(2, '0')}`;
    const qq = questions[i];
    refs.push(qid);
    await writeQuiz(join(content, 'roles/shared', qid), {
      id: qid,
      skill,
      title: `${title}: ${qq.title}`,
      prompt: qq.prompt,
      answer: qq.answer,
      wrong: qq.wrong,
      explanation: qq.explanation,
      tags: ['path-exam', ...(qq.tags ?? [])],
      difficulty: 2,
      competencies: ['sql'],
      roles: ['product', 'bi', 'data', 'marketing', 'financial'],
    });
  }
  await writeMock(join(content, 'roles/shared', examId), {
    id: examId,
    skill,
    kind: 'mock',
    difficulty: 3,
    title,
    prompt: `Timed SQL block exit test (${questions.length} questions). Pass with at least 70%. Review mistakes and retry if needed.`,
    minutes: 25,
    refs,
    competencies: ['sql'],
    roles: ['product', 'bi', 'data', 'marketing', 'financial'],
    tags: ['path-exam', 'block-assessment'],
  });
}

async function main() {
  await writeText(
    join(content, 'sql/sql-foundations/theory.md'),
    `# SQL foundations\n\nRelational basics, DDL vs DML, keys, and how SQL statements fit together before you write analytics queries.\n`,
  );
  await emitQuizzes('sql-foundations', 'sql/sql-foundations', foundations);

  await writeText(
    join(content, 'sql/sql-expressions/theory.md'),
    `# SQL expressions\n\nCasts, numeric helpers, null-safe expressions, and careful temporal conversions across Postgres and ClickHouse.\n`,
  );
  await emitQuizzes('sql-expressions', 'sql/sql-expressions', expressionQuizzes);
  await emitReadonlyKatas('sql-expressions', 'sql/sql-expressions', expressionKatas);

  await writeText(
    join(content, 'sql/schema-ddl/theory.md'),
    `# Schema and DDL\n\nDesign tables, types, and constraints, then practice CREATE/ALTER/DROP in a private Postgres write sandbox.\n`,
  );
  await emitQuizzes('schema-ddl', 'sql/schema-ddl', ddlQuizzes);
  await emitWritable('schema-ddl', 'sql/schema-ddl', ddlWritables);

  await writeText(
    join(content, 'sql/dml-basics/theory.md'),
    `# DML basics\n\nINSERT, UPDATE, and DELETE with constraint-aware patterns in the writable sandbox.\n`,
  );
  await emitQuizzes('dml-basics', 'sql/dml-basics', dmlQuizzes);
  await emitWritable('dml-basics', 'sql/dml-basics', dmlWritables);

  await writeText(
    join(content, 'sql/sql-views/theory.md'),
    `# Views\n\nEncapsulate queries, expose safe shapes, and practice CREATE/REPLACE/DROP VIEW.\n`,
  );
  await emitQuizzes('sql-views', 'sql/sql-views', viewQuizzes);
  await emitWritable('sql-views', 'sql/sql-views', viewWritables);

  await writeText(
    join(content, 'sql/sql-metadata/theory.md'),
    `# SQL metadata\n\nUse information_schema to inspect tables, columns, and constraints. Writable drills may query catalogs for your ephemeral schema.\n`,
  );
  await emitQuizzes('sql-metadata', 'sql/sql-metadata', metadataQuizzes);

  await writeText(
    join(content, 'sql/sql-transactions/theory.md'),
    `# Transactions\n\nACID, isolation anomalies, and why write transactions stay short. Practice remains statement-level in the sandbox; this skill is quiz-first.\n`,
  );
  await emitQuizzes('sql-transactions', 'sql/sql-transactions', txnQuizzes);

  await writeText(
    join(content, 'sql/sql-indexes-constraints/theory.md'),
    `# Indexes and constraints\n\nHow indexes speed lookups, when they hurt writes, and how constraints encode integrity — plus a few DDL index drills.\n`,
  );
  await emitQuizzes('sql-indexes-constraints', 'sql/sql-indexes-constraints', indexQuizzes);
  await emitWritable('sql-indexes-constraints', 'sql/sql-indexes-constraints', indexWritables);

  await emitExam(
    'path-shared-exam-sql-foundations',
    'sql-foundations',
    'SQL foundations block exam',
    [
      { title: 'Execution order', prompt: 'Logical order starts with:', answer: 'FROM/JOIN then WHERE then GROUP BY/HAVING then SELECT then ORDER BY', wrong: ['SELECT first always', 'ORDER BY before WHERE', 'LIMIT before FROM'], explanation: 'Remember logical processing order.', tags: ['execution-order'] },
      { title: 'JOIN type', prompt: 'LEFT JOIN keeps:', answer: 'All left rows, with nulls when the right side has no match', wrong: ['Only matches', 'Only right rows', 'Cartesian product only'], explanation: 'Outer joins preserve one side.', tags: ['joins'] },
      { title: 'GROUP BY', prompt: 'Non-aggregated selected columns must:', answer: 'Appear in GROUP BY (strict SQL)', wrong: ['Be omitted from SELECT always', 'Use OR in WHERE', 'Be primary keys only'], explanation: 'Aggregation rules.', tags: ['aggregation'] },
      { title: 'DDL class', prompt: 'ALTER TABLE is:', answer: 'DDL', wrong: ['DML', 'DCL only', 'A window function'], explanation: 'Structure changes are DDL.', tags: ['ddl'] },
      { title: 'INSERT safety', prompt: 'INSERT with a bad foreign key:', answer: 'Fails with a referential integrity error', wrong: ['Creates the parent', 'Ignores the value', 'Drops the child table'], explanation: 'Constraints protect relationships.', tags: ['dml'] },
    ],
  );

  await emitExam(
    'path-shared-exam-sql-analytics',
    'sql-indexes-constraints',
    'SQL analytics block exam',
    [
      { title: 'Window rank', prompt: 'ROW_NUMBER() differs from RANK() because:', answer: 'ROW_NUMBER never ties; RANK leaves gaps after ties', wrong: ['RANK never ties', 'They are identical', 'ROW_NUMBER needs GROUP BY'], explanation: 'Ranking flavors matter for top-n.', tags: ['window'] },
      { title: 'CTE use', prompt: 'A CTE is useful to:', answer: 'Name intermediate result sets for readable multi-step logic', wrong: ['Replace indexes', 'Disable NULL', 'Force nested loops'], explanation: 'CTEs structure complex queries.', tags: ['cte'] },
      { title: 'View role', prompt: 'Views help analysts by:', answer: 'Hiding join complexity behind a stable interface', wrong: ['Deleting fact tables', 'Removing date types', 'Blocking SELECT'], explanation: 'Views encapsulate.', tags: ['views'] },
      { title: 'Isolation', prompt: 'A dirty read means:', answer: 'Seeing another transaction’s uncommitted data', wrong: ['Reading only PK columns', 'A successful vacuum', 'Using LIMIT'], explanation: 'Isolation anomalies.', tags: ['transactions'] },
      { title: 'Index selectivity', prompt: 'Indexes help most when predicates are:', answer: 'Highly selective (few matching rows)', wrong: ['Always SELECT *', 'Always true', 'Only on booleans that are half/half with no other filters'], explanation: 'Selectivity drives plans.', tags: ['indexes'] },
    ],
  );

  // Interview theory add-ons (unique ids under theory-design)
  const interviewExtras = [
    { title: 'DDL in interviews', prompt: 'When an interviewer asks how you would model orders/customers, start with:', answer: 'Grain, keys, and relationships before diving into indexes', wrong: ['Only ClickHouse codecs', 'Random wide tables without keys', 'Skipping nullability'], explanation: 'Design clarity beats premature indexing.', tags: ['ddl', 'design'] },
    { title: 'Upsert verbal', prompt: 'Explain upsert briefly as:', answer: 'Insert a row, or update it when a uniqueness conflict occurs', wrong: ['Drop and recreate the database', 'Only DELETE', 'Disable FKs'], explanation: 'Common warehouse loading pattern.', tags: ['dml'] },
    { title: 'View vs CTE verbal', prompt: 'Prefer a view over a CTE when:', answer: 'Many queries/jobs should reuse the same definition', wrong: ['The logic runs once in a single query only', 'You need a temp column for one SELECT', 'You dislike names'], explanation: 'Views persist reusable logic.', tags: ['views'] },
    { title: 'Catalog verbal', prompt: 'To confirm a column exists in production you can:', answer: 'Query information_schema.columns (or the engine catalog) filtered to the schema', wrong: ['Guess from memory only', 'SELECT from pg_authid', 'Disable monitoring'], explanation: 'Metadata checks catch drift.', tags: ['metadata'] },
    { title: 'Index interview trap', prompt: 'Adding an index on every column is usually bad because:', answer: 'Write amplification and storage grow while many indexes stay unused', wrong: ['SELECT becomes illegal', 'Primary keys vanish', 'SQL parsers crash'], explanation: 'Index from evidence (EXPLAIN, slow queries).', tags: ['indexes'] },
  ];
  for (let i = 0; i < interviewExtras.length; i += 1) {
    const item = interviewExtras[i];
    const id = `sqli-th-des-schema-${String(i + 1).padStart(3, '0')}`;
    await writeQuiz(join(content, 'sql-interview/theory-design', id), {
      id,
      skill: 'iv-theory-design',
      title: `Schema literacy: ${item.title}`,
      prompt: item.prompt,
      answer: item.answer,
      wrong: item.wrong,
      explanation: item.explanation,
      tags: item.tags,
      difficulty: 2,
      competencies: ['sql'],
    });
  }

  console.log('sql-complete: foundations/expressions/ddl/dml/views/metadata/txn/indexes + path exams written');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
