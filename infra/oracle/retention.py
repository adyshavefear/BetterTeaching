"""Triagem local de cópias do piloto. Não lê o conteúdo nem exclui arquivos."""
import argparse
import os
import re
import stat
import time
from pathlib import Path


def review(folder, days, now):
    if folder.is_symlink() or not folder.is_dir():
        raise ValueError("Use um diretório de cópias existente, sem link simbólico.")
    copies = []
    for path in sorted(folder.iterdir()):
        if not re.fullmatch(r"oracle-[0-9]{8}-[0-9]{6}\.tar\.gpg", path.name):
            continue
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode):
            continue
        age = int((now - info.st_mtime) // 86400)
        flags = []
        if age >= days:
            flags.append("revisar prazo")
        if age < 0 or not info.st_size:
            flags.append("verificar arquivo")
        if info.st_mode & 0o077:
            flags.append("restringir acesso")
        copies.append((path.name, age, flags))
    return copies


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--folder", type=Path, default=Path(os.getenv("BT_BACKUP_DIR") or Path.home() / "backup-bt"))
    parser.add_argument("--days", type=int, default=7)
    args = parser.parse_args()
    if args.days < 1:
        parser.error("O prazo deve ser positivo.")
    try:
        items = review(args.folder, args.days, time.time())
    except (ValueError, OSError) as error:
        parser.error(str(error))
    for name, age, flags in items:
        print(name, age, "dias", ", ".join(flags) or "dentro do prazo")
    print(len(items), "cópia(s). Confirme a última restauração antes de qualquer descarte.")
