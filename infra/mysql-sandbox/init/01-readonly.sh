#!/usr/bin/env bash
# Create domain databases plus loader / learner_ro / checker_ro users for the MySQL sandbox.
set -euo pipefail

mysql -uroot -p"${MYSQL_ROOT_PASSWORD}" <<-EOSQL
  CREATE DATABASE IF NOT EXISTS ecommerce;
  CREATE DATABASE IF NOT EXISTS ecommerce_v2;
  CREATE DATABASE IF NOT EXISTS saas;
  CREATE DATABASE IF NOT EXISTS saas_v2;
  CREATE DATABASE IF NOT EXISTS mobile_game;
  CREATE DATABASE IF NOT EXISTS mobile_game_v2;
  CREATE DATABASE IF NOT EXISTS interview;
  CREATE DATABASE IF NOT EXISTS interview_v2;
  CREATE DATABASE IF NOT EXISTS marketing;
  CREATE DATABASE IF NOT EXISTS marketing_v2;
  CREATE DATABASE IF NOT EXISTS finance;
  CREATE DATABASE IF NOT EXISTS finance_v2;
  CREATE DATABASE IF NOT EXISTS ecommerce_incident;
  CREATE DATABASE IF NOT EXISTS igaming;
  CREATE DATABASE IF NOT EXISTS igaming_v2;

  CREATE USER IF NOT EXISTS 'loader'@'%' IDENTIFIED BY '${MYSQL_LOADER_PASSWORD}';
  ALTER USER 'loader'@'%' IDENTIFIED BY '${MYSQL_LOADER_PASSWORD}';
  GRANT ALL PRIVILEGES ON ecommerce.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON ecommerce_v2.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON saas.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON saas_v2.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON mobile_game.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON mobile_game_v2.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON interview.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON interview_v2.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON marketing.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON marketing_v2.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON finance.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON finance_v2.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON ecommerce_incident.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON igaming.* TO 'loader'@'%';
  GRANT ALL PRIVILEGES ON igaming_v2.* TO 'loader'@'%';

  CREATE USER IF NOT EXISTS 'learner_ro'@'%' IDENTIFIED BY '${MYSQL_LEARNER_PASSWORD}';
  ALTER USER 'learner_ro'@'%' IDENTIFIED BY '${MYSQL_LEARNER_PASSWORD}';

  GRANT SELECT ON ecommerce.* TO 'learner_ro'@'%';
  GRANT SELECT ON saas.* TO 'learner_ro'@'%';
  GRANT SELECT ON mobile_game.* TO 'learner_ro'@'%';
  GRANT SELECT ON interview.* TO 'learner_ro'@'%';
  GRANT SELECT ON marketing.* TO 'learner_ro'@'%';
  GRANT SELECT ON finance.* TO 'learner_ro'@'%';
  GRANT SELECT ON ecommerce_incident.* TO 'learner_ro'@'%';
  GRANT SELECT ON igaming.* TO 'learner_ro'@'%';

  CREATE USER IF NOT EXISTS 'checker_ro'@'%' IDENTIFIED BY '${MYSQL_CHECKER_PASSWORD:-checker}';
  ALTER USER 'checker_ro'@'%' IDENTIFIED BY '${MYSQL_CHECKER_PASSWORD:-checker}';

  GRANT SELECT ON ecommerce.* TO 'checker_ro'@'%';
  GRANT SELECT ON ecommerce_v2.* TO 'checker_ro'@'%';
  GRANT SELECT ON saas.* TO 'checker_ro'@'%';
  GRANT SELECT ON saas_v2.* TO 'checker_ro'@'%';
  GRANT SELECT ON mobile_game.* TO 'checker_ro'@'%';
  GRANT SELECT ON mobile_game_v2.* TO 'checker_ro'@'%';
  GRANT SELECT ON interview.* TO 'checker_ro'@'%';
  GRANT SELECT ON interview_v2.* TO 'checker_ro'@'%';
  GRANT SELECT ON marketing.* TO 'checker_ro'@'%';
  GRANT SELECT ON marketing_v2.* TO 'checker_ro'@'%';
  GRANT SELECT ON finance.* TO 'checker_ro'@'%';
  GRANT SELECT ON finance_v2.* TO 'checker_ro'@'%';
  GRANT SELECT ON ecommerce_incident.* TO 'checker_ro'@'%';
  GRANT SELECT ON igaming.* TO 'checker_ro'@'%';
  GRANT SELECT ON igaming_v2.* TO 'checker_ro'@'%';

  FLUSH PRIVILEGES;
EOSQL
