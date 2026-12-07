from __future__ import annotations


def split_sql(sql: str) -> list[str]:
    """Split a SQL script into executable statements (no procedure bodies expected)."""
    statements: list[str] = []
    buf: list[str] = []
    for raw_line in sql.splitlines():
        line = raw_line
        stripped = line.strip()
        if stripped.startswith("--"):
            continue
        # Drop inline -- comments for simple DDL scripts.
        if "--" in line:
            line = line[: line.index("--")]
        buf.append(line)
        if line.rstrip().endswith(";"):
            statement = "\n".join(buf).strip().rstrip(";").strip()
            if statement:
                statements.append(statement)
            buf = []
    trailing = "\n".join(buf).strip().rstrip(";").strip()
    if trailing:
        statements.append(trailing)
    return statements
