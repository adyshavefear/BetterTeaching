"""Cria credenciais locais uma única vez, sem exibi-las no terminal."""
import os
import secrets
from pathlib import Path

path = Path(__file__).with_name(".env")
os.umask(0o077)
try:
    with path.open("x", encoding="ascii") as env:
        for key in ("BT_ORACLE_PASSWORD", "BT_DB_PASSWORD"):
            print(f"{key}=Bt{secrets.token_hex(13)}", file=env)
except FileExistsError:
    if path.is_symlink() or not path.is_file():
        raise SystemExit("Arquivo de credenciais inválido.")
    path.chmod(0o600)
    print("Credenciais locais preservadas.")

# Compatível com ambientes criados antes da introdução do login.
if not any(line.startswith("BT_ADMIN_PASSWORD=") for line in path.read_text().splitlines()):
    with path.open("a", encoding="ascii") as env:
        print(f"BT_ADMIN_PASSWORD={secrets.token_urlsafe(24)}", file=env)

if not any(line.startswith("BT_RUNTIME_PASSWORD=") for line in path.read_text().splitlines()):
    with path.open("a", encoding="ascii") as env:
        print(f"BT_RUNTIME_PASSWORD=Rt{secrets.token_hex(13)}", file=env)
