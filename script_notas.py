import argparse
import json
from pathlib import Path
import hashlib
import os
import logging
from typing import List, Optional
from pydantic import BaseModel, Field
from playwright.sync_api import sync_playwright

# ----------------------------------------------------------------------
# 1. CONFIGURAÇÕES E LOGS
# ----------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler()
    ]
)


# ----------------------------------------------------------------------
# 2. ESTRUTURA DO SCHEMA DE DADOS (3 NOTAS POR ALUNO)
# ----------------------------------------------------------------------
class NotasTriplasMapeadas(BaseModel):
    id_aluno: str
    nome_oficial: str
    nota1: Optional[float] = Field(default=None, ge=0, le=10, allow_inf_nan=False)
    nota2: Optional[float] = Field(default=None, ge=0, le=10, allow_inf_nan=False)
    nota3: Optional[float] = Field(default=None, ge=0, le=10, allow_inf_nan=False)

class ListaNotasMapeadas(BaseModel):
    turma: str
    alunos: List[NotasTriplasMapeadas]

# ----------------------------------------------------------------------
# 3. VALIDAÇÃO DE NOTAS
# ----------------------------------------------------------------------
def validar_e_formatar_nota(valor: Optional[float]) -> Optional[str]:
    if valor is None:
        return None
    try:
        nota_float = float(valor)
        if not (0.0 <= nota_float <= 10.0):
            logging.error(f"⚠️ Nota fora do intervalo permitido (0.0 - 10.0): {valor}")
            return None
        return f"{nota_float:.1f}".replace('.', ',')
    except (ValueError, TypeError):
        logging.error(f"⚠️ Valor de nota inválido: {valor}")
        return None

def validar_mapeamento(resultado: dict, alunos_site: list) -> dict:
    resultado = ListaNotasMapeadas.model_validate(resultado, strict=True).model_dump()
    oficiais = {a["id_aluno"]: a["nome_oficial"] for a in alunos_site}
    if len(oficiais) != len(alunos_site):
        raise ValueError("IDs de alunos duplicados na página.")
    vistos = set()
    for aluno in resultado["alunos"]:
        identificador = aluno["id_aluno"]
        if identificador in vistos or oficiais.get(identificador) != aluno["nome_oficial"]:
            raise ValueError("A resposta contém aluno desconhecido, duplicado ou com nome divergente.")
        vistos.add(identificador)
    return resultado


def planejar_preenchimento(page, resultado: dict, alunos_site: list, bimestre: int):
    resultado = validar_mapeamento(resultado, alunos_site)
    plano = []
    for aluno in resultado["alunos"]:
        painel = page.locator(f'[id={json.dumps(aluno["id_aluno"])}]')
        for numero in range(1, 4):
            valor = aluno[f"nota{numero}"]
            if valor is None:
                continue
            sufixo = f"nt{numero}n{bimestre}"
            campo = painel.locator(f"input[class*='{sufixo}'], input[id*='{sufixo}']")
            if campo.count() != 1:
                raise ValueError(f"Campo da Nota {numero} ausente ou ambíguo; nenhum preenchimento iniciado.")
            # Preserve o elemento aprovado. Um Locator pode resolver outro nó após AJAX.
            elemento = campo.element_handle(timeout=3000)
            plano.append((elemento, validar_e_formatar_nota(valor), aluno["nome_oficial"], numero))
    return plano


# ----------------------------------------------------------------------
# 4. Integração local com o diário


def ler_turma(page, bimestre):
    if page.locator("#bimestreSelect").input_value(timeout=4000) != str(bimestre):
        raise ValueError("Selecione o bimestre solicitado no portal e espere a turma carregar.")
    alunos = []
    for painel in page.query_selector_all(".rich-panel"):
        titulo = painel.query_selector(".rich-panel-header")
        if titulo and (nome := titulo.inner_text().strip()):
            codigo = painel.get_attribute("id")
            if not codigo:
                raise ValueError("Painel sem ID.")
            alunos.append(dict(id_aluno=codigo, nome_oficial=nome))
    if not alunos:
        raise ValueError("Nenhum aluno encontrado.")
    validar_mapeamento(dict(turma="", alunos=[]), alunos)
    return dict(turma=page.title(), bimestre=bimestre, alunos=alunos)


def resumo_turma(turma):
    lista = [[a["id_aluno"], a["nome_oficial"]] for a in turma["alunos"]]
    texto = json.dumps([turma["turma"], turma["bimestre"], lista],
                       ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(texto.encode("utf8")).hexdigest()


def conferir(dados, turma):
    if "origemHash" in dados:
        if dados["origemHash"] != resumo_turma(turma):
            raise ValueError("Turma ou bimestre divergente.")
        alunos = []
        for indice, n1, n2, n3 in dados["notas"]:
            if type(indice) is not int or not 0 <= indice < len(turma["alunos"]):
                raise ValueError("Linha inválida.")
            alunos.append(dict(turma["alunos"][indice], nota1=n1, nota2=n2, nota3=n3))
        dados = dict(origem=turma, alunos=alunos)
    if dados["origem"] != turma:
        raise ValueError("A turma, a ordem ou o bimestre mudou. Exporte de novo.")
    resultado = validar_mapeamento(dict(turma=turma["turma"], alunos=dados["alunos"]), turma["alunos"])
    for aluno in resultado["alunos"]:
        for i in range(1, 4):
            valor = aluno[f"nota{i}"]
            if valor is not None and round(valor, 1) != valor:
                raise ValueError("Use apenas uma casa decimal.")
    return resultado


# A verificação e a escrita usam o mesmo nó, na mesma execução do navegador.
# Cada evento pode atualizar o painel de forma síncrona. Se isso ocorrer, pare.
_VALIDAR_CAMPO = r"""
(campo, {url, titulo, bimestre, codigo, nome, numero, valor, idCampo, nomeCampo}) => {
    const sufixo = 'nt' + numero + 'n' + bimestre;
    const painel = campo.closest('.rich-panel');
    const valido = () => {
        const seletores = document.querySelectorAll('#bimestreSelect');
        if (location.href !== url || document.title !== titulo ||
            seletores.length !== 1 || seletores[0].value !== String(bimestre) ||
            !campo.isConnected || !painel || campo.closest('.rich-panel') !== painel ||
            painel.id !== codigo || document.querySelectorAll('#' + CSS.escape(codigo)).length !== 1 ||
            painel.querySelector('.rich-panel-header')?.innerText.trim() !== nome ||
            campo.matches(':disabled, [readonly]') || !campo.getClientRects().length ||
            getComputedStyle(campo).visibility !== 'visible' ||
            !['text', 'tel', 'search'].includes(campo.type)) return false;
        const candidatos = painel.querySelectorAll(
            'input[class*="' + sufixo + '"], input[id*="' + sufixo + '"]');
        const tokens = (campo.id + ' ' + campo.className).match(/nt\d+n\d+/g) || [];
        return candidatos.length === 1 && candidatos[0] === campo &&
            tokens.length > 0 && tokens.every(t => t === sufixo) &&
            campo.id === idCampo && campo.name === nomeCampo;
    };
    if (!valido() || campo.value.trim() !== '') return false;
    if (valor === null) return true;
    campo.focus();
    if (!valido() || campo.value.trim() !== '') return false;
    campo.value = valor;
    for (const evento of ['input', 'change', 'blur']) {
        if (!valido() || campo.value !== valor) return false;
        if (evento === 'blur') campo.blur();
        else campo.dispatchEvent(new Event(evento, {bubbles:true}));
    }
    return valido() && campo.value === valor;
}
"""


def preencher_com_confirmacao(page, turma, resultado):
    url = page.url
    bimestre = turma["bimestre"]
    plano = planejar_preenchimento(page, resultado, turma["alunos"], bimestre)
    if not plano:
        raise ValueError("Nenhuma nota.")
    ids = [a["id_aluno"] for a in resultado["alunos"]
           for n in range(1, 4) if a[f"nota{n}"] is not None]
    tarefas = []
    for codigo, (campo, nota, nome, numero) in zip(ids, plano, strict=True):
        contexto = dict(url=url, titulo=turma["turma"], bimestre=bimestre,
                        codigo=codigo, nome=nome, numero=numero, valor=None,
                        idCampo=campo.get_attribute("id") or "",
                        nomeCampo=campo.get_attribute("name") or "")
        tarefas.append((campo, contexto, nota))

    def validar_lote():
        if page.url != url or ler_turma(page, bimestre) != turma:
            raise ValueError("Diário alterado. Gere o lote novamente.")
        for campo, contexto, _ in tarefas:
            if not campo.evaluate(_VALIDAR_CAMPO, contexto):
                raise ValueError("Campo alterado, ocupado ou bloqueado. Revise o lote.")

    validar_lote()
    print(turma["turma"], bimestre, "º bimestre")
    for _, contexto, nota in tarefas:
        print(contexto["nome"], contexto["codigo"], "N", contexto["numero"], nota)
    if input("Confirme turma e disciplina no portal. Digite PREENCHER para continuar: ") != "PREENCHER":
        return
    validar_lote()
    for campo, contexto, nota in tarefas:
        if not campo.evaluate(_VALIDAR_CAMPO, {**contexto, "valor": nota}):
            raise ValueError("Diário alterado. Confira o campo atual e os anteriores no portal.")
    print("Confira a gravação no portal.")


def executar_em_aba_ativa(arquivo, bimestre, exportar=False):
    if bimestre not in (1, 2, 3, 4):
        raise ValueError("Bimestre inválido.")
    with sync_playwright() as p:
        navegador = p.chromium.connect_over_cdp("http://127.0.0.1:9222")
        paginas = [aba for ctx in navegador.contexts for aba in ctx.pages
                   if aba.locator("#bimestreSelect").count() == 1]
        if len(paginas) != 1:
            raise ValueError("Mantenha exatamente um diário aberto.")
        page = paginas[0]
        turma = ler_turma(page, bimestre)
        if exportar:
            with open(arquivo, "x", encoding="utf8", opener=lambda p, f: os.open(p, f, 0o600)) as saida:
                json.dump(turma, saida, ensure_ascii=False)
            return
        dados = json.loads(Path(arquivo).read_text(encoding="utf8"))
        resultado = conferir(dados, turma)
        preencher_com_confirmacao(page, turma, resultado)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("acao", choices=["turma", "preencher"])
    parser.add_argument("arquivo")
    parser.add_argument("bimestre", type=int, choices=range(1, 5))
    args = parser.parse_args()
    executar_em_aba_ativa(args.arquivo, args.bimestre, args.acao == "turma")
