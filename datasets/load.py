#!/usr/bin/env python3
"""Load generated CSV datasets into Postgres, ClickHouse, and optional MySQL sandboxes."""

from __future__ import annotations

import argparse
import csv
import os
import re
import sys
import time
from datetime import date, datetime
from pathlib import Path
from typing import Any

import clickhouse_connect
import psycopg2

try:
    import pymysql
except ImportError:  # pragma: no cover - optional until phase 2 profile
    pymysql = None  # type: ignore[assignment]

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.sqlutil import split_sql  # noqa: E402

# Domain -> ordered tables (respect FK order for Postgres).
TABLES: dict[str, list[str]] = {
    "ecommerce": ["users", "items", "orders", "order_items", "sessions"],
    "saas": ["plans", "accounts", "subscriptions", "invoices", "events"],
    "mobile_game": ["installs", "ab_assignments", "sessions", "purchases"],
    "interview": [
        "departments",
        "employees",
        "salary_history",
        "logins",
        "transactions",
        "customers",
        "products",
        "sales",
        "scores",
        "follows",
        "events",
    ],
    "marketing": ["campaigns", "ad_spend", "touchpoints", "conversions"],
    "finance": [
        "accounts",
        "cost_centres",
        "gl_entries",
        "budgets",
        "monthly_revenue",
    ],
    "igaming": ["players", "deposits", "ab_assignments", "bets", "bonuses"],
}

VARIANT_DOMAIN = {
    "ecommerce": "ecommerce",
    "ecommerce_v2": "ecommerce",
    "ecommerce_incident": "ecommerce",
    "saas": "saas",
    "saas_v2": "saas",
    "mobile_game": "mobile_game",
    "mobile_game_v2": "mobile_game",
    "interview": "interview",
    "interview_v2": "interview",
    "marketing": "marketing",
    "marketing_v2": "marketing",
    "finance": "finance",
    "finance_v2": "finance",
    "igaming": "igaming",
    "igaming_v2": "igaming",
}

BOOL_COLUMNS = {
    "items": {"is_active"},
    "purchases": {"is_refunded"},
    "players": {"is_self_excluded"},
    "deposits": {"is_first_deposit"},
}


def env(name: str, default: str) -> str:
    return os.environ.get(name, default)


def wait_postgres(dsn: str, attempts: int = 30) -> None:
    last: Exception | None = None
    for _ in range(attempts):
        try:
            conn = psycopg2.connect(dsn)
            conn.close()
            return
        except Exception as exc:  # noqa: BLE001 - retry any connect failure
            last = exc
            time.sleep(2)
    raise RuntimeError(f"Postgres not ready: {last}")


def wait_clickhouse(host: str, port: int, username: str, password: str, attempts: int = 30) -> None:
    last: Exception | None = None
    for _ in range(attempts):
        try:
            client = clickhouse_connect.get_client(
                host=host, port=port, username=username, password=password
            )
            client.query("SELECT 1")
            return
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(2)
    raise RuntimeError(f"ClickHouse not ready: {last}")


def read_csv_rows(path: Path) -> tuple[list[str], list[list[Any]]]:
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames is None:
            raise ValueError(f"No header in {path}")
        fieldnames = list(reader.fieldnames)
        rows: list[list[Any]] = []
        table = path.stem
        bool_cols = BOOL_COLUMNS.get(table, set())
        for raw in reader:
            row: list[Any] = []
            for col in fieldnames:
                value = raw[col]
                if value == "":
                    row.append(None)
                elif col in bool_cols:
                    row.append(value.lower() in {"1", "true", "t", "yes"})
                else:
                    row.append(value)
            rows.append(row)
        return fieldnames, rows


def apply_postgres_schema(cur: Any, domain: str, schema: str) -> None:
    sql_path = ROOT / domain / "schema.postgres.sql"
    cur.execute(f"SET search_path TO {schema}")
    # Idempotent reloads (compose up + compose run can race).
    for table in TABLES[domain]:
        cur.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
    for statement in split_sql(sql_path.read_text(encoding="utf-8")):
        cur.execute(statement)


def load_postgres_variant(conn: Any, data_dir: Path, variant: str, domain: str) -> None:
    schema_sql = ROOT / domain / "schema.postgres.sql"
    if not schema_sql.exists():
        raise FileNotFoundError(schema_sql)

    with conn.cursor() as cur:
        apply_postgres_schema(cur, domain, variant)
        for table in TABLES[domain]:
            csv_path = data_dir / variant / f"{table}.csv"
            cols, _ = read_csv_rows(csv_path)
            col_list = ", ".join(cols)
            with csv_path.open(encoding="utf-8") as handle:
                # Skip header for COPY
                next(handle)
                cur.copy_expert(
                    f"COPY {table} ({col_list}) FROM STDIN WITH (FORMAT csv, NULL '')",
                    handle,
                )
            cur.execute(f"SELECT COUNT(*) FROM {table}")
            count = cur.fetchone()[0]
            print(f"  pg {variant}.{table}: {count} rows")
    conn.commit()


def apply_clickhouse_schema(client: Any, domain: str, database: str) -> None:
    sql_path = ROOT / domain / "schema.clickhouse.sql"
    client.command(f"CREATE DATABASE IF NOT EXISTS `{database}`")
    # Idempotent reload: drop in reverse FK-ish order, then recreate.
    for table in reversed(TABLES[domain]):
        client.command(
            f"DROP TABLE IF EXISTS `{database}`.`{table}`",
            settings={"database": database},
        )
    for statement in split_sql(sql_path.read_text(encoding="utf-8")):
        client.command(statement, settings={"database": database})


_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_DATETIME_RE = re.compile(
    r"^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$"
)


def _parse_clickhouse_cell(value: Any) -> Any:
    """Convert CSV strings into types clickhouse-connect expects for Date/DateTime."""
    if not isinstance(value, str):
        return value
    if _DATE_RE.match(value):
        return date.fromisoformat(value)
    if _DATETIME_RE.match(value):
        normalized = value.replace("Z", "+00:00").replace(" ", "T", 1)
        # Allow "2024-01-01T00:00:00+00:00" and "2024-01-01T00:00:00+0000"
        if re.search(r"[+-]\d{4}$", normalized):
            normalized = normalized[:-2] + ":" + normalized[-2:]
        return datetime.fromisoformat(normalized)
    return value


def load_clickhouse_variant(client: Any, data_dir: Path, variant: str, domain: str) -> None:
    apply_clickhouse_schema(client, domain, variant)
    for table in TABLES[domain]:
        csv_path = data_dir / variant / f"{table}.csv"
        cols, rows = read_csv_rows(csv_path)
        # Convert Python bools to 0/1 for ClickHouse UInt8 columns
        bool_cols = BOOL_COLUMNS.get(table, set())
        converted_rows: list[list[Any]] = []
        for row in rows:
            new_row = [_parse_clickhouse_cell(cell) for cell in row]
            if bool_cols:
                for idx, col in enumerate(cols):
                    if col not in bool_cols:
                        continue
                    if new_row[idx] is None:
                        new_row[idx] = 0
                    else:
                        new_row[idx] = 1 if new_row[idx] else 0
            converted_rows.append(new_row)
        rows = converted_rows
        if rows:
            client.insert(
                table,
                rows,
                column_names=cols,
                database=variant,
            )
        count = client.query(f"SELECT count() FROM {variant}.{table}").result_rows[0][0]
        print(f"  ch {variant}.{table}: {count} rows")


def wait_mysql(host: str, port: int, user: str, password: str, attempts: int = 40) -> None:
    if pymysql is None:
        raise RuntimeError("PyMySQL is required to load MySQL sandboxes")
    last: Exception | None = None
    for _ in range(attempts):
        try:
            conn = pymysql.connect(host=host, port=port, user=user, password=password)
            conn.close()
            return
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(2)
    raise RuntimeError(f"MySQL not ready: {last}")


def apply_mysql_schema(cur: Any, domain: str, database: str) -> None:
    sql_path = ROOT / domain / "schema.mysql.sql"
    if not sql_path.exists():
        raise FileNotFoundError(sql_path)
    cur.execute(f"CREATE DATABASE IF NOT EXISTS `{database}`")
    cur.execute(f"USE `{database}`")
    for statement in split_sql(sql_path.read_text(encoding="utf-8")):
        cur.execute(statement)


def load_mysql_variant(conn: Any, data_dir: Path, variant: str, domain: str) -> None:
    with conn.cursor() as cur:
        apply_mysql_schema(cur, domain, variant)
        for table in TABLES[domain]:
            csv_path = data_dir / variant / f"{table}.csv"
            cols, rows = read_csv_rows(csv_path)
            cur.execute(f"DELETE FROM `{table}`")
            if not rows:
                print(f"  mysql {variant}.{table}: 0 rows")
                continue
            placeholders = ", ".join(["%s"] * len(cols))
            col_list = ", ".join(f"`{c}`" for c in cols)
            cur.executemany(
                f"INSERT INTO `{table}` ({col_list}) VALUES ({placeholders})",
                rows,
            )
            cur.execute(f"SELECT COUNT(*) FROM `{table}`")
            count = cur.fetchone()[0]
            print(f"  mysql {variant}.{table}: {count} rows")
    conn.commit()


def mysql_enabled() -> bool:
    return env("MYSQL_LOAD", "0").lower() in {"1", "true", "yes", "on"}


def load_all(data_dir: Path) -> None:
    pg_dsn = (
        f"host={env('PG_SANDBOX_HOST', 'pg-sandbox')} "
        f"port={env('PG_SANDBOX_PORT', '5432')} "
        f"dbname={env('PG_SANDBOX_DB', 'sandbox')} "
        f"user={env('PG_SANDBOX_LOADER_USER', 'loader')} "
        f"password={env('PG_SANDBOX_LOADER_PASSWORD', 'loader')}"
    )
    ch_host = env("CLICKHOUSE_HOST", "clickhouse")
    ch_port = int(env("CLICKHOUSE_HTTP_PORT", "8123"))
    ch_user = env("CLICKHOUSE_LOADER_USER", "loader")
    ch_password = env("CLICKHOUSE_LOADER_PASSWORD", "loader")

    print("Waiting for Postgres...")
    wait_postgres(pg_dsn)
    print("Waiting for ClickHouse...")
    wait_clickhouse(ch_host, ch_port, ch_user, ch_password)

    pg_conn = psycopg2.connect(pg_dsn)
    ch_client = clickhouse_connect.get_client(
        host=ch_host, port=ch_port, username=ch_user, password=ch_password
    )
    mysql_conn = None
    if mysql_enabled():
        if pymysql is None:
            raise RuntimeError("MYSQL_LOAD is set but PyMySQL is not installed")
        mysql_host = env("MYSQL_SANDBOX_HOST", "mysql")
        mysql_port = int(env("MYSQL_SANDBOX_PORT", "3306"))
        mysql_user = env("MYSQL_LOADER_USER", "loader")
        mysql_password = env("MYSQL_LOADER_PASSWORD", "loader")
        print("Waiting for MySQL...")
        wait_mysql(mysql_host, mysql_port, mysql_user, mysql_password)
        mysql_conn = pymysql.connect(
            host=mysql_host,
            port=mysql_port,
            user=mysql_user,
            password=mysql_password,
            autocommit=False,
            charset="utf8mb4",
        )

    try:
        for variant, domain in VARIANT_DOMAIN.items():
            variant_dir = data_dir / variant
            if not variant_dir.exists():
                raise FileNotFoundError(f"Missing generated data for {variant}: {variant_dir}")
            print(f"Loading {variant}...")
            load_postgres_variant(pg_conn, data_dir, variant, domain)
            load_clickhouse_variant(ch_client, data_dir, variant, domain)
            if mysql_conn is not None:
                load_mysql_variant(mysql_conn, data_dir, variant, domain)
        print("Load complete.")
    finally:
        pg_conn.close()
        if mysql_conn is not None:
            mysql_conn.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=ROOT / "out")
    args = parser.parse_args()
    if not args.data.exists():
        raise SystemExit(f"Data directory not found: {args.data}")
    load_all(args.data)


if __name__ == "__main__":
    main()
