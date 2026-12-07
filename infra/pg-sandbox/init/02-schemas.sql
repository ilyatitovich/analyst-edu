-- Domain schemas for MVP datasets + hidden-test variants.
-- Tables are created later by the dataset-loader (p0-datasets).

CREATE SCHEMA IF NOT EXISTS ecommerce AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS ecommerce_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS saas AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS saas_v2 AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS mobile_game AUTHORIZATION loader;
CREATE SCHEMA IF NOT EXISTS mobile_game_v2 AUTHORIZATION loader;

-- Loader owns the schemas and can create objects.
GRANT USAGE, CREATE ON SCHEMA ecommerce TO loader;
GRANT USAGE, CREATE ON SCHEMA ecommerce_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA saas TO loader;
GRANT USAGE, CREATE ON SCHEMA saas_v2 TO loader;
GRANT USAGE, CREATE ON SCHEMA mobile_game TO loader;
GRANT USAGE, CREATE ON SCHEMA mobile_game_v2 TO loader;

-- Learners can only read; ExecutionModule sets search_path to one schema per run.
GRANT USAGE ON SCHEMA ecommerce TO learner_ro;
GRANT USAGE ON SCHEMA ecommerce_v2 TO learner_ro;
GRANT USAGE ON SCHEMA saas TO learner_ro;
GRANT USAGE ON SCHEMA saas_v2 TO learner_ro;
GRANT USAGE ON SCHEMA mobile_game TO learner_ro;
GRANT USAGE ON SCHEMA mobile_game_v2 TO learner_ro;

-- Future tables/views/sequences created by loader are automatically SELECT-able.
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce
  GRANT SELECT ON TABLES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce_v2
  GRANT SELECT ON TABLES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA saas
  GRANT SELECT ON TABLES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA saas_v2
  GRANT SELECT ON TABLES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA mobile_game
  GRANT SELECT ON TABLES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA mobile_game_v2
  GRANT SELECT ON TABLES TO learner_ro;

ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce
  GRANT SELECT ON SEQUENCES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA ecommerce_v2
  GRANT SELECT ON SEQUENCES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA saas
  GRANT SELECT ON SEQUENCES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA saas_v2
  GRANT SELECT ON SEQUENCES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA mobile_game
  GRANT SELECT ON SEQUENCES TO learner_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE loader IN SCHEMA mobile_game_v2
  GRANT SELECT ON SEQUENCES TO learner_ro;
