-- Apenas no contêiner local, sem conceder acesso ao catálogo ao BT_APP.
WHENEVER OSERROR EXIT FAILURE
WHENEVER SQLERROR EXIT FAILURE
SET PAGESIZE 80 LINESIZE 150 VERIFY OFF
ALTER SESSION SET CONTAINER=FREEPDB1;
COLUMN area FORMAT A14
COLUMN sql_id FORMAT A14
SELECT CASE
           WHEN INSTR(UPPER(sql_text),'TB_BT_HISTORICO') > 0 THEN 'HISTORICO'
           WHEN INSTR(UPPER(sql_text),'TB_BT_FREQUENCIA') > 0
            AND INSTR(UPPER(sql_text),'MAX(CASE') > 0 THEN 'BOLETINS'
           WHEN INSTR(UPPER(sql_text),'TB_BT_NOTA') > 0 THEN 'NOTAS'
           ELSE 'OUTRAS'
       END AS area,
       sql_id, plan_hash_value, executions,
       ROUND(elapsed_time / executions / 1000, 2) AS media_ms,
       ROUND(elapsed_time / 1000, 2) AS total_ms,
       ROUND(buffer_gets / executions) AS buffers_exec
  FROM v$sqlstats
 WHERE executions > 0
   AND INSTR(UPPER(sql_text),'TB_BT_') > 0
   AND REGEXP_LIKE(sql_text, '^[[:space:]]*(SELECT|UPDATE|INSERT|DELETE|MERGE)', 'i')
   AND INSTR(UPPER(sql_text),'V$SQLSTATS') = 0
 ORDER BY media_ms DESC, total_ms DESC
 FETCH FIRST 20 ROWS ONLY;
EXIT SUCCESS
