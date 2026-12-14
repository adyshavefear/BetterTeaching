"""Gera uma coluna sintética em PNG para testar a sugestão de notas repetidas."""
import struct
import zlib
from pathlib import Path


def chunk(kind, payload):
    return (struct.pack(">I", len(payload)) + kind + payload
            + struct.pack(">I", zlib.crc32(kind + payload)))


def pixel(x, y):
    row, dy = divmod(y, 80)
    horizontal = 10 <= dy <= 14 and 45 <= x <= 90
    diagonal = 12 <= dy <= 64 and abs(x - 90 + (dy - 12) * 0.63) <= 2.5
    return 0 if row < 3 and (horizontal or diagonal) else 255


if __name__ == "__main__":
    width, height = 140, 320
    raw = b"".join(b"\0" + bytes(pixel(x, y) for x in range(width)) for y in range(height))
    header = struct.pack(">IIBBBBB", width, height, 8, 0, 0, 0, 0)
    image = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
             + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))
    with Path("coluna-teste.png").open("xb") as output:
        output.write(image)
