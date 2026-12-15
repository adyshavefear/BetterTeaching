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

api:
	@export BT_ADMIN_PASSWORD="$$(sed -n 's/^BT_ADMIN_PASSWORD=//p' infra/oracle/.env)" BT_DB_PASSWORD="$$(sed -n 's/^BT_DB_PASSWORD=//p' infra/oracle/.env)" && test -n "$$BT_DB_PASSWORD" && mvn -f backend/pom.xml spring-boot:run

web:
	npm --prefix frontend run dev

CHECK_SQL ?= infra/oracle/verify.sql

oracle-check:
	$(COMPOSE) exec -T oracle sh -c '{ echo "whenever sqlerror exit failure"; echo "connect $$APP_USER/$$APP_USER_PASSWORD@//localhost:1521/FREEPDB1"; cat; } | sqlplus -s -L /nolog' < $(CHECK_SQL)
	curl -fsS http://127.0.0.1:8080/api/v1/status

stop:
	$(COMPOSE) stop app oracle

.PHONY: up
up:
	python3 infra/oracle/prepare.py
	$(COMPOSE) up -d --build app
	@for i in $$(seq 1 90); do curl -fs http://127.0.0.1:8080/api/v1/status && break; sleep 2; done
	$(MAKE) oracle-check
	@echo "BetterTeaching disponível em http://127.0.0.1:8080"

.PHONY: backup restore
backup restore:
	@bash infra/oracle/recovery.sh $@ "$$BT_ARCHIVE"

.PHONY: oracle-stats
oracle-stats:
	$(COMPOSE) exec -T oracle sqlplus -s -L / as sysdba < infra/oracle/stats.sql
