COMPOSE = docker compose --env-file infra/oracle/.env
.PHONY: prepare test db api web oracle-check stop

prepare:
	python3 infra/oracle/prepare.py
	npm --prefix frontend ci --no-audit --no-fund

test:
	node --test frontend/roster.test.mjs test_reader.js
	mvn -f backend/pom.xml clean verify
	npm --prefix frontend run build

db:
	$(COMPOSE) up -d --wait oracle

api: provision
	@export BT_DB_USER=BT_RUNTIME BT_DB_PASSWORD="$$(sed -n 's/^BT_RUNTIME_PASSWORD=//p' infra/oracle/.env)" SPRING_FLYWAY_ENABLED=false BT_INIT_SQL="ALTER SESSION SET CURRENT_SCHEMA=BT_APP" && mvn -f backend/pom.xml spring-boot:run

web:
	npm --prefix frontend run dev

CHECK_SQL ?= infra/oracle/verify.sql

oracle-check:
	$(COMPOSE) exec -T oracle sh -c '{ echo "whenever sqlerror exit failure"; echo "connect $$APP_USER/$$APP_USER_PASSWORD@//localhost:1521/FREEPDB1"; cat; } | sqlplus -s -L /nolog' < $(CHECK_SQL)
	curl -fsS http://127.0.0.1:8080/api/v1/status

stop:
	$(COMPOSE) stop app oracle

.PHONY: up provision
provision:
	python3 infra/oracle/prepare.py
	$(COMPOSE) up -d --wait oracle
	$(COMPOSE) build app
	$(COMPOSE) stop app
	@export BT_DB_PASSWORD="$$(sed -n 's/^BT_DB_PASSWORD=//p' infra/oracle/.env)" BT_ADMIN_PASSWORD="$$(sed -n 's/^BT_ADMIN_PASSWORD=//p' infra/oracle/.env)" && $(COMPOSE) run --rm --no-deps -e BT_DB_PASSWORD -e BT_ADMIN_PASSWORD -e BT_DB_USER=BT_APP app migrate
	python3 infra/oracle/runtime.py

up: provision
	$(COMPOSE) up -d --no-build app
	@for i in $$(seq 1 90); do curl -fs http://127.0.0.1:8080/api/v1/status && break; $(COMPOSE) ps --status running --services | grep -qx app || exit 1; sleep 2; done
	$(MAKE) oracle-check
	@echo "BetterTeaching disponível em http://127.0.0.1:8080"

.PHONY: backup restore
backup restore:
	@bash infra/oracle/recovery.sh $@ "$$BT_ARCHIVE"

.PHONY: oracle-stats
oracle-stats:
	$(COMPOSE) exec -T oracle sqlplus -s -L / as sysdba < infra/oracle/stats.sql

.PHONY: backup-review
backup-review:
	python3 infra/oracle/retention.py
