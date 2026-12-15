"""Provisiona a conta de serviço local. Nunca exibe o SQL que contém a senha."""
from pathlib import Path
import re
import subprocess

env = Path(__file__).with_name(".env")
keys = [s.split("=", 1)[1] for s in env.read_text().splitlines() if s.startswith("BT_RUNTIME_PASSWORD=")]
if len(keys) != 1 or not re.fullmatch(r"Rt[0-9a-f]{26}", keys[0]):
    raise SystemExit("Credencial de serviço inválida. Confira o arquivo privado original.")

compose = ["docker", "compose", "--env-file", str(env), "exec", "-T", "oracle", "sqlplus", "-s", "-L"]
prefix = "WHENEVER OSERROR EXIT FAILURE\nWHENEVER SQLERROR EXIT FAILURE\nSET DEFINE OFF ECHO OFF VERIFY OFF\n"


def run(args, sql, marker):
    proc = subprocess.run(compose + args, input=prefix + sql + "\nEXIT SUCCESS\n",
                          capture_output=True, text=True)
    if proc.returncode or marker not in proc.stdout:
        codes = sorted(set(re.findall(r"(?:ORA|SP2)-[0-9]+", proc.stdout + proc.stderr)))
        raise SystemExit("Falha no provisionamento de BT_RUNTIME " + " ".join(codes))


run(["/", "as", "sysdba"], f"""
ALTER SESSION SET CONTAINER=FREEPDB1;
DECLARE
  n NUMBER;
BEGIN
  SELECT COUNT(*) INTO n FROM dba_users WHERE username='BT_RUNTIME';
  IF n=0 THEN
    EXECUTE IMMEDIATE 'CREATE USER BT_RUNTIME IDENTIFIED BY "{keys[0]}"';
    EXECUTE IMMEDIATE 'GRANT CREATE SESSION TO BT_RUNTIME';
  END IF;
  SELECT COUNT(*) INTO n FROM dba_sys_privs
   WHERE grantee='BT_RUNTIME' AND (privilege <> 'CREATE SESSION' OR admin_option='YES');
  IF n<>0 THEN RAISE_APPLICATION_ERROR(-20010,'Privilegios inesperados'); END IF;
  SELECT COUNT(*) INTO n FROM dba_role_privs WHERE grantee='BT_RUNTIME';
  IF n<>0 THEN RAISE_APPLICATION_ERROR(-20011,'Perfil inesperado'); END IF;
END;
/
PROMPT CONTA_OK
""", "CONTA_OK")

# Confirme a identidade da conta existente antes de conceder qualquer acesso.
login = f"CONNECT BT_RUNTIME/{keys[0]}@//localhost:1521/FREEPDB1\n"
run(["/nolog"], login + "SELECT 'LOGIN_OK' FROM dual;", "LOGIN_OK")
run(["/", "as", "sysdba"], """
ALTER SESSION SET CONTAINER=FREEPDB1;
GRANT SELECT, INSERT (NM_PROVEDOR,CD_EXTERNO,DS_HASH), UPDATE (DS_HASH,CD_RECUPERACAO,NU_SESSAO) ON BT_APP.TB_BT_USUARIO TO BT_RUNTIME;
GRANT SELECT, INSERT, UPDATE (DT_VALIDADE,FL_SUSPENSA,NU_VERSAO) ON BT_APP.TB_BT_ASSINATURA TO BT_RUNTIME;
GRANT SELECT, INSERT ON BT_APP.TB_BT_TURMA TO BT_RUNTIME;
GRANT SELECT, INSERT ON BT_APP.TB_BT_MATRICULA TO BT_RUNTIME;
GRANT SELECT, INSERT, UPDATE (VL_NOTA) ON BT_APP.TB_BT_NOTA TO BT_RUNTIME;
GRANT SELECT, INSERT, UPDATE (FL_PRESENCA) ON BT_APP.TB_BT_FREQUENCIA TO BT_RUNTIME;
GRANT SELECT, INSERT ON BT_APP.TB_BT_HISTORICO TO BT_RUNTIME;
GRANT INSERT ON BT_APP.TB_BT_RENOVACAO TO BT_RUNTIME;
DECLARE
  n NUMBER;
BEGIN
  SELECT COUNT(*) INTO n FROM dba_tab_privs WHERE grantee='BT_RUNTIME'
   AND (owner <> 'BT_APP' OR grantable='YES' OR NOT (
       (privilege='SELECT' AND table_name IN ('TB_BT_USUARIO','TB_BT_ASSINATURA','TB_BT_TURMA',
        'TB_BT_MATRICULA','TB_BT_NOTA','TB_BT_FREQUENCIA','TB_BT_HISTORICO'))
    OR (privilege='INSERT' AND table_name IN ('TB_BT_ASSINATURA','TB_BT_TURMA','TB_BT_MATRICULA',
        'TB_BT_NOTA','TB_BT_FREQUENCIA','TB_BT_HISTORICO','TB_BT_RENOVACAO'))));
  IF n<>0 THEN RAISE_APPLICATION_ERROR(-20012,'Acesso inesperado'); END IF;
  SELECT COUNT(*) INTO n FROM dba_col_privs WHERE grantee='BT_RUNTIME';
  IF n<>11 THEN RAISE_APPLICATION_ERROR(-20013,'Colunas inesperadas'); END IF;
END;
/
PROMPT GRANTS_OK
""", "GRANTS_OK")
print("BT_RUNTIME verificado. Migração e serviço usam contas separadas.")
