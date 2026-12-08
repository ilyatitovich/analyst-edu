-- Domain schemas for MVP datasets + hidden-test variants.
-- Tables are created later by the dataset-loader (p0-datasets).
-- Learners see visible schemas only; checker_ro also sees *_v2 variants.

CREATE SCHEMA IF NOT EXISTS ecommerce AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS ecommerce_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS saas AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS saas_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS mobile_game AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS mobile_game_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS interview AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS interview_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS marketing AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS marketing_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS finance AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS finance_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS ecommerce_incident AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS igaming AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS igaming_v2 AUTHORIZATION loader;

-- Loader owns the schemas and can create objects.
GRANT USAGE, CREATE ON SCHEMA ecommerce TO loader;
GRANT USAGE, CREATE ON SCHEMA ecommerce_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA saas TO loader;
GRANT USAGE, CREATE ON SCHEMA saas_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA mobile_game TO loader;
GRANT USAGE, CREATE ON SCHEMA mobile_game_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA interview TO loader;
GRANT USAGE, CREATE ON SCHEMA interview_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA marketing TO loader;
GRANT USAGE, CREATE ON SCHEMA marketing_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA finance TO loader;
GRANT USAGE, CREATE ON SCHEMA finance_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA ecommerce_incident TO loader;
GRANT USAGE, CREATE ON SCHEMA igaming TO loader;
GRANT USAGE, CREATE ON SCHEMA igaming_v2 TO loader;

-- Visible schemas: learners + checker
GRANT USAGE ON SCHEMA ecommerce TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA saas TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA mobile_game TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA interview TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA marketing TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA finance TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA ecommerce_incident TO learner_ro, checker_ro;
GRANT USAGE ON SCHEMA igaming TO learner_ro, checker_ro;

-- Hidden variants: checker only
GRANT USAGE ON SCHEMA ecommerce_v2 TO checker_ro;
GRANT USAGE ON SCHEMA saas_v2 TO checker_ro;
GRANT USAGE ON SCHEMA mobile_game_v2 TO checker_ro;
GRANT USAGE ON SCHEMA interview_v2 TO checker_ro;
GRANT USAGE ON SCHEMA marketing_v2 TO checker_ro;
GRANT USAGE ON SCHEMA finance_v2 TO checker_ro;
GRANT USAGE ON SCHEMA igaming_v2 TO checker_ro;

-- Default privileges for future tables
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA saas
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA mobile_game
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA interview
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA marketing
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA finance
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce_incident
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA igaming
  GRANT SELECT ON TABLES TO learner_ro, checker_ro;

ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce_v2
  GRANT SELECT ON TABLES TO checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA saas_v2
  GRANT SELECT ON TABLES TO checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA mobile_game_v2
  GRANT SELECT ON TABLES TO checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA interview_v2
  GRANT SELECT ON TABLES TO checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA marketing_v2
  GRANT SELECT ON TABLES TO checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA finance_v2
  GRANT SELECT ON TABLES TO checker_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA igaming_v2
  GRANT SELECT ON TABLES TO checker_ro;
