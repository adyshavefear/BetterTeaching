"""Teste com dados fictícios apenas no banco descartável de CI."""
import json
import os
import secrets
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import build_opener, HTTPCookieProcessor, Request

if os.environ.get("GITHUB_ACTIONS") != "true":
    raise SystemExit("Este teste cria dados e exige uma instância de CI descartável.")

base = "http://127.0.0.1:8080/api/v1/"
credentials = dict(line.split("=", 1) for line in Path("infra/oracle/.env").read_text().splitlines())
password = secrets.token_urlsafe(20)


class Client:
    def __init__(self, user, secret):
        self.http = build_opener(HTTPCookieProcessor(CookieJar()))
        self.call("login", {"username": user, "password": secret}, expected=204)

    def call(self, path, data=None, method="POST", expected=200):
        headers = {}
        payload = None
        if data is not None:
            headers["X-CSRF-TOKEN"] = self.call("csrf")["token"]
            if path == "login":
                payload = urlencode(data).encode()
            else:
                payload = json.dumps(data).encode()
                headers["Content-Type"] = "application/json"
        req = Request(base + path, payload, headers, method=method if data is not None else "GET")
        try:
            response = self.http.open(req, timeout=10)
        except HTTPError as error:
            response = error
        with response:
            if response.code != expected:
                raise RuntimeError(f"{path} HTTP {response.code}, esperado {expected}")
            return json.loads(response.read() or b"null") if expected == 200 else None


admin = Client("admin", credentials["BT_ADMIN_PASSWORD"])
admin.call("admin/professores", {"login": "teste", "senha": password, "validade": "2099-12-31"}, expected=201)
teacher = Client("teste", password)
teacher.call("turmas", {"nome": "Teste", "ano": 2026}, expected=201)
assert teacher.call("turmas") == [{"nome": "Teste", "ano": 2026}]
account = teacher.call("conta")
assert account["ativa"]
admin.call("admin/professores/" + str(account["id"]), {
    "suspensa": True, "validade": "2099-12-31", "versao": account["versao"]
}, "PUT", 204)
teacher.call("turmas", expected=403)
print("Login, cadastro, turma e suspensão na sessão ativa verificados.")
