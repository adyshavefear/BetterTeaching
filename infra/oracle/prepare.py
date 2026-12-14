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
