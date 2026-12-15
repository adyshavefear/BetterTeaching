"""Extrai os SELECTs do backend para EXPLAIN PLAN no banco descartável."""
import os
from pathlib import Path

if os.getenv("GITHUB_ACTIONS") != "true":
    raise SystemExit("Somente CI")
source = Path("backend/src/main/java/br/com/betterteaching/academic/ReportController.java").read_text()
print("""WHENEVER SQLERROR EXIT FAILURE
SET PAGESIZE 100 LINESIZE 180 FEEDBACK OFF VERIFY OFF
COLUMN passo FORMAT A95
COLUMN turma NEW_VALUE codigo NOPRINT
SELECT ID_TURMA turma FROM TB_BT_TURMA WHERE NM_TURMA='Carga 0';
""")
for label, params in [("boletins", ["&codigo", "&codigo"]), ("historico", ["&codigo", "9223372036854775807"])]:
    query = source.split(f'@GetMapping("/{label}")')[1].split('"""')[1]
    assert query.count("?") == len(params)
    for value in params:
        query = query.replace("?", value, 1)
    print(f"PROMPT Plano estimado {label}")
    print(f"EXPLAIN PLAN SET STATEMENT_ID='{label}' FOR {query.strip()};")
    print(f"""SELECT LPAD(' ',2*depth)||operation||' '||options||' '||object_name AS passo,
                     cardinality AS linhas, cost AS custo
                FROM plan_table WHERE statement_id='{label}' ORDER BY id;""")
print("ROLLBACK;\nEXIT SUCCESS")
