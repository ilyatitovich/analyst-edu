#!/usr/bin/env bash
# Create loader (write), learner_ro, and checker_ro roles for the SQL sandbox.
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  -- Dataset loader: writes schemas/tables; used by the dataset-loader service.
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'loader') THEN
      CREATE ROLE loader LOGIN PASSWORD '${PG_SANDBOX_LOADER_PASSWORD}';
    END IF;
  END
  \$\$;

  ALTER ROLE loader WITH LOGIN PASSWORD '${PG_SANDBOX_LOADER_PASSWORD}';
  ALTER ROLE loader SET statement_timeout = '60s';
  ALTER ROLE loader SET default_transaction_read_only = off;

  -- Learner role: read-only, short timeout. API sets search_path per request.
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'learner_ro') THEN
      CREATE ROLE learner_ro LOGIN PASSWORD '${PG_SANDBOX_LEARNER_PASSWORD}';
    END IF;
  END
  \$\$;

  ALTER ROLE learner_ro WITH LOGIN PASSWORD '${PG_SANDBOX_LEARNER_PASSWORD}'
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION
    CONNECTION LIMIT 20;

  ALTER ROLE learner_ro SET default_transaction_read_only = on;
  ALTER ROLE learner_ro SET statement_timeout = '5s';
  ALTER ROLE learner_ro SET idle_in_transaction_session_timeout = '10s';
  ALTER ROLE learner_ro SET lock_timeout = '3s';
  -- search_path is set per request by ExecutionModule; keep public empty for learners.
  ALTER ROLE learner_ro SET search_path = '';

  -- Learner write role: ephemeral w_* schemas for DDL/DML practice only.
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'learner_rw') THEN
      CREATE ROLE learner_rw LOGIN PASSWORD '${PG_SANDBOX_LEARNER_RW_PASSWORD:-learner_rw}';
    END IF;
  END
  \$\$;

  ALTER ROLE learner_rw WITH LOGIN PASSWORD '${PG_SANDBOX_LEARNER_RW_PASSWORD:-learner_rw}'
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION
    CONNECTION LIMIT 10;

  ALTER ROLE learner_rw SET default_transaction_read_only = off;
  ALTER ROLE learner_rw SET statement_timeout = '8s';
  ALTER ROLE learner_rw SET idle_in_transaction_session_timeout = '15s';
  ALTER ROLE learner_rw SET lock_timeout = '3s';
  ALTER ROLE learner_rw SET search_path = '';

  -- Checker role: separate from learners so reference SQL is not visible via
  -- pg_stat_activity same-role visibility, and so hidden *_v2 schemas can be
  -- granted only here.
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'checker_ro') THEN
      CREATE ROLE checker_ro LOGIN PASSWORD '${PG_SANDBOX_CHECKER_PASSWORD:-checker}';
    END IF;
  END
  \$\$;

  ALTER ROLE checker_ro WITH LOGIN PASSWORD '${PG_SANDBOX_CHECKER_PASSWORD:-checker}'
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION
    CONNECTION LIMIT 10;

  ALTER ROLE checker_ro SET default_transaction_read_only = on;
  ALTER ROLE checker_ro SET statement_timeout = '10s';
  ALTER ROLE checker_ro SET idle_in_transaction_session_timeout = '15s';
  ALTER ROLE checker_ro SET lock_timeout = '5s';
  ALTER ROLE checker_ro SET search_path = '';

  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO loader;
  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO learner_ro;
  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO learner_rw;
  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO checker_ro;

  -- Revoke broad public defaults so learners only see domain schemas we grant.
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
  REVOKE ALL ON DATABASE ${POSTGRES_DB} FROM PUBLIC;
  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO loader, learner_ro, learner_rw, checker_ro;
  -- loader needs CREATE to materialize user upload schemas (u_*) and write practice (w_*).
  GRANT CREATE ON DATABASE ${POSTGRES_DB} TO loader;

  -- Prevent learners from cancelling each other's backends.
  -- PG 16+: pg_terminate_backend(pid integer, timeout bigint DEFAULT 0)
  REVOKE EXECUTE ON FUNCTION pg_terminate_backend(integer, bigint) FROM PUBLIC, learner_ro, learner_rw;
  REVOKE EXECUTE ON FUNCTION pg_cancel_backend(integer) FROM PUBLIC, learner_ro, learner_rw;
EOSQL
