"""Teste com dados fictícios apenas no banco descartável de CI."""
import json
import os
import secrets
from time import perf_counter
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
teacher.call("admin/professores", expected=403)
teacher.call("admin/professores/1", {"suspensa": True, "validade": "2099-12-31", "versao": 0}, "PUT", 403)
teacher.call("admin/professores/1/renovar", {"referencia": "NEGADA", "versao": 0}, expected=403)
admin.call("turmas", expected=403)
teacher.call("turmas", {"nome": "Teste", "ano": 2026}, expected=201)
turma = teacher.call("turmas")[0]
assert turma["nome"] == "Teste" and turma["ano"] == 2026
prefix = "turmas/" + turma["codigo"]
teacher.call(prefix + "/alunos", {"chamada": 1, "aluno": "A01"}, expected=201)
exam = "?bimestre=1&avaliacao=1"
date = "data=2026-02-10"
teacher.call(prefix + "/notas" + exam, {"chamada": 1, "nota": 0}, "PUT", 204)
teacher.call(prefix + "/frequencia?" + date, {"chamada": 1, "presenca": "P"}, "PUT", 204)
page = prefix + "/diario" + exam + "&" + date
assert teacher.call(page) == [{"chamada": 1, "aluno": "A01", "nota": 0, "presenca": "P"}]
admin.call("admin/professores", {"login": "outro", "senha": password, "validade": "2099-12-31"}, expected=201)
other = Client("outro", password)
other.call(page, expected=404)
other.call(prefix + "/notas" + exam, {"chamada": 1, "nota": 8}, "PUT", 404)
assert teacher.call(page)[0]["nota"] == 0
students = prefix + "/alunos/lote"
grades = prefix + "/notas/lote" + exam
second = {"chamada": 2, "aluno": "A02"}
third = {"chamada": 3, "aluno": "A03"}
teacher.call(students, [second, second], expected=409)
assert len(teacher.call(page)) == 1
teacher.call(students, [third, second], expected=201)
pending = dict(second, nota=8.5)
other.call(grades, [pending], expected=404)
teacher.call(grades, [pending, dict(third, aluno="errado", nota=6)], expected=409)
teacher.call(grades, [pending, dict(third, nota=12)], expected=400)
teacher.call(grades, [pending, {"chamada": 1, "aluno": "A01", "nota": 5}], expected=409)
assert [row["nota"] for row in teacher.call(page)] == [0, None, None]
teacher.call(grades, [pending, dict(third, nota=0)], expected=201)
assert [row["nota"] for row in teacher.call(page)] == [0, 8.5, 0]
summary = teacher.call("turmas" + exam)[0]
assert (summary["matriculas"], summary["lancadas"], summary["media"]) == (3, 3, 2.83)
pending = teacher.call("turmas?bimestre=2&avaliacao=1")[0]
assert pending["matriculas"] == 3 and pending["lancadas"] == 0 and pending["media"] is None
assert other.call("turmas") == []
teacher.call("turmas?bimestre=5", expected=400)
teacher.call(prefix + "/notas" + exam, {"chamada":2,"nota":9}, "PUT",204)
teacher.call(prefix + "/frequencia?" + date, {"chamada":1,"presenca":"F"}, "PUT",204)
teacher.call(prefix + "/frequencia?" + date, {"chamada":1,"presenca":"P"}, "PUT",204)
records=teacher.call(prefix+"/boletins")
assert records[0]["notas"]==[0]+[None]*11 and records[0]["presencas"]==1
assert records[1]["notas"][0]==9 and records[1]["presencas"]==0
events=teacher.call(prefix+"/historico")
assert len(events)==7 and events[0]["antes"]=="F" and events[2]["antes"]=="8.5"
assert len(teacher.call(prefix+"/historico?antes="+str(events[1]["id"])))==5
other.call(prefix+"/boletins",expected=404)
other.call(prefix+"/historico",expected=404)
# Limite da API, ordem inversa, matrícula repetida e paginação do histórico.
roster = [{"chamada": i, "aluno": f"L{i}"} for i in range(4, 204)]
start = perf_counter()
teacher.call(students, roster, expected=201)
enrolled = perf_counter()
batch = [dict(student, nota=student["chamada"] % 11) for student in reversed(roster)]
teacher.call(grades, batch, expected=201)
saved = perf_counter()
assert len(teacher.call(page)) == 203
final_exam = prefix + "/notas/lote?bimestre=4&avaliacao=3"
teacher.call(final_exam, [batch[0], batch[0]], expected=409)
teacher.call(final_exam, batch, expected=201)
teacher.call(prefix + "/frequencia?" + date, {"chamada": 4, "presenca": "F"}, "PUT", 204)
before_report = perf_counter()
report = teacher.call(prefix + "/boletins")
elapsed = perf_counter() - before_report
assert len(report) == 203
for i, row in enumerate(report[3:], start=4):
    assert (row["chamada"], row["aluno"]) == (i, f"L{i}")
    assert row["notas"] == [i % 11] + [None] * 10 + [i % 11]
    assert row["faltas"] == int(i == 4) and row["presencas"] == 0
history = []
cursor = ""
while True:
    chunk = teacher.call(prefix + "/historico" + cursor)
    if not chunk:
        break
    history.extend(chunk)
    assert len(history) <= 408
    cursor = "?antes=" + str(chunk[-1]["id"])
assert len(history) == len({event["id"] for event in history}) == 408
assert all(event["autor"] == "teste" for event in history)
print(f"Oracle CI: 200 matrículas {enrolled-start:.3f}s, 200 notas {saved-enrolled:.3f}s, "
      f"203 boletins {elapsed:.3f}s (HTTP, incluindo CSRF nas gravações).")

account = teacher.call("conta")
assert account["ativa"]
admin.call("admin/professores/" + str(account["id"]), {
    "suspensa": True, "validade": "2099-12-31", "versao": account["versao"]
}, "PUT", 204)
revoked = teacher
revoked.call("turmas", expected=401)
teacher = Client("teste", password)
teacher.call("turmas", expected=403)
teacher.call(page, expected=403)
teacher.call(students, [second], expected=403)
print("Acesso, matrícula, nota, frequência, isolamento e suspensão verificados.")

teacher.call(prefix+"/boletins",expected=403)
path="admin/professores/"+str(account["id"])+"/renovar"
admin.call(path,{"referencia":"TESTE_01","versao":1},expected=204)
admin.call(path,{"referencia":"TESTE_01","versao":2},expected=409)
revoked.call("conta", expected=401)
assert teacher.call("conta")["validade"]=="2100-01-31"
secret=secrets.token_urlsafe(18)
code=teacher.call("conta/codigo",{"atual":password})["codigo"]
other.call("recuperar",{"login":"teste","codigo":code,"nova":secret},expected=204)
teacher.call("turmas",expected=401)
other.call("recuperar",{"login":"teste","codigo":code,"nova":password},expected=400)
new=Client("teste",secret)
new.call("conta/senha",{"atual":secret,"nova":password},expected=204)
new.call("turmas",expected=401)
assert Client("teste",password).call("conta")["ativa"]
print("Histórico, boletim, renovação e recuperação conferidos.")

# Dados descartáveis. Cada chamada à API passa pela autorização normal.
from concurrent.futures import ThreadPoolExecutor
from statistics import median

load_user = Client("teste", password)
for index in range(10):
    load_user.call("turmas", {"nome": f"Carga {index}", "ano": 2026}, expected=201)
targets = ["turmas/" + t["codigo"] for t in load_user.call("turmas") if t["nome"].startswith("Carga ")]
assert len(targets) == 10
start = perf_counter()
for target in targets:
    load_user.call(target + "/alunos/lote", roster, expected=201)
    for term in range(1, 5):
        for test in range(1, 4):
            load_user.call(f"{target}/notas/lote?bimestre={term}&avaliacao={test}", batch, expected=201)
print(f"Oracle carga: 2000 matrículas e 24000 notas em {perf_counter()-start:.3f}s")


def measure(task):
    target, endpoint = task
    start = perf_counter()
    rows = load_user.call(target + "/" + endpoint)
    elapsed = (perf_counter() - start) * 1000
    if endpoint == "boletins":
        assert len(rows) == 200
        assert all(row["notas"] == [row["chamada"] % 11] * 12 for row in rows)
    else:
        assert len(rows) == 50
        assert all(a["id"] > b["id"] for a, b in zip(rows, rows[1:]))
    return elapsed


for workers in (1, 8):
    for endpoint in ("boletins", "historico"):
        with ThreadPoolExecutor(max_workers=workers) as pool:
            samples = sorted(pool.map(measure, [(t, endpoint) for t in targets * 4]))
        print(f"Oracle HTTP {endpoint} {workers} workers n=40 "
              f"p50={median(samples):.1f}ms p95={samples[37]:.1f}ms max={samples[-1]:.1f}ms")
