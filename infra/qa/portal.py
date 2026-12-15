"""Integra a exportação React com uma página fictícia isolada, sem acessar o SIGEDUC."""
import json
import os
import subprocess
from pathlib import Path
from unittest.mock import patch
from playwright.sync_api import sync_playwright
from script_notas import conferir, ler_turma, preencher_com_confirmacao

ROOT = Path(__file__).resolve().parents[2]


def run():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('BT_CHROME') or None)
        page = browser.new_page()
        page.route("**/*", lambda route: route.abort())
        page.set_content("""
            <title>Matemática · Teste</title>
            <select id="bimestreSelect"><option value="2">2</option></select>
            <div class="rich-panel" id="A01"><div class="rich-panel-header">Exemplo A</div>
              <input id="ant1n2"><input id="ant2n2"><input id="ant3n2"></div>
            <div class="rich-panel" id="A02"><div class="rich-panel-header">Exemplo B</div>
              <input id="bnt1n2"><input id="bnt2n2"><input id="bnt3n2"></div>
        """)
        turma = ler_turma(page, 2)
        js = """
            import {transfer} from './frontend/src/diary/performance.ts'
            import {readFileSync} from 'node:fs'
            const turma=JSON.parse(readFileSync(0,'utf8'))
            const rows=turma.alunos.map((a,i)=>({
              chamada:i+1,aluno:a.id_aluno,notas:[null,null,null,...(i?[null,10,null]:[0,null,7.5]),...Array(6).fill(null)]
            }))
            console.log(JSON.stringify(await transfer(turma,rows,2)))
        """
        lote = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js],
                          cwd=ROOT, input=json.dumps(turma).encode()))
        assert 'Exemplo' not in json.dumps(lote)
        result = conferir(lote, turma)
        with patch('builtins.input', return_value='PREENCHER'):
            preencher_com_confirmacao(page, turma, result)
        assert page.locator('input').evaluate_all('(inputs)=>inputs.map(i=>i.value)') == [
            '0,0', '', '7,5', '', '10,0', '']
        try:
            preencher_com_confirmacao(page, turma, result)
        except ValueError as exc:
            assert 'ocupado' in str(exc)
        else:
            raise AssertionError('Esperado bloqueio por nota ocupada')
        browser.close()


if __name__ == '__main__':
    run()
