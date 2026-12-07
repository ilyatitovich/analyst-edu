#!/usr/bin/env bash
# Create loader (write) and learner_ro (read-only, limited) roles for the SQL sandbox.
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
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION;

  ALTER ROLE learner_ro SET default_transaction_read_only = on;
  ALTER ROLE learner_ro SET statement_timeout = '5s';
  ALTER ROLE learner_ro SET idle_in_transaction_session_timeout = '10s';
  ALTER ROLE learner_ro SET lock_timeout = '3s';
  -- search_path is set per request by ExecutionModule; keep public empty for learners.
  ALTER ROLE learner_ro SET search_path = '';

  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO loader;
  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO learner_ro;

  -- Revoke broad public defaults so learners only see domain schemas we grant.
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
  REVOKE ALL ON DATABASE ${POSTGRES_DB} FROM PUBLIC;
  GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO loader, learner_ro;
  -- loader needs CREATE to materialize user upload schemas (u_*).
  GRANT CREATE ON DATABASE ${POSTGRES_DB} TO loader;
EOSQL
