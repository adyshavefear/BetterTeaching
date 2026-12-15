import unittest
from unittest.mock import MagicMock, patch

from script_notas import (
    executar_em_aba_ativa,
    inspecionar_lote,
    preencher_com_confirmacao,
    planejar_preenchimento,
    conferir,
    validar_mapeamento,
)


class NotasTest(unittest.TestCase):
    def setUp(self):
        self.alunos = [{"id_aluno": "aluno:1", "nome_oficial": "Aluno de teste"}]
        self.resultado = {
            "turma": "Turma de teste",
            "alunos": [{**self.alunos[0], "nota1": 0.0, "nota2": 10.0, "nota3": None}],
        }

    def test_aceita_limites_e_preserva_ausencia_de_nota(self):
        self.assertEqual(validar_mapeamento(self.resultado, self.alunos), self.resultado)

    def test_rejeita_identidade_duplicidade_e_notas_invalidas(self):
        aluno = self.resultado["alunos"][0]
        for alteracao in ({"id_aluno": "outro"}, {"nome_oficial": "Outro aluno"},
                          {"nota1": -1.0}, {"nota1": 11.0}, {"nota1": float("nan")},
                          {"nota1": "9"}):
            with self.subTest(alteracao=alteracao), self.assertRaises(ValueError):
                validar_mapeamento({"turma": "teste", "alunos": [{**aluno, **alteracao}]}, self.alunos)
        with self.assertRaises(ValueError):
            validar_mapeamento({"turma": "teste", "alunos": [aluno, aluno]}, self.alunos)

    def test_campo_ausente_ou_ambiguo_cancela_antes_de_preencher(self):
        for quantidade in (0, 2):
            page = MagicMock()
            campo = page.locator.return_value.locator.return_value
            campo.count.return_value = quantidade
            with self.assertRaises(ValueError):
                planejar_preenchimento(page, self.resultado, self.alunos, 3)
            campo.fill.assert_not_called()

    def test_plano_identifica_campos_sem_usar_posicao(self):
        page = MagicMock()
        page.locator.return_value.locator.return_value.count.return_value = 1
        plano = planejar_preenchimento(page, self.resultado, self.alunos, 3)
        self.assertEqual([item[1] for item in plano], ["0,0", "10,0"])
        page.locator.assert_called_with('[id="aluno:1"]')

    def test_origem_divergente_e_precisao(self):
        origem = dict(turma="Teste", alunos=self.alunos, bimestre=2)
        dados = dict(origem=origem, alunos=self.resultado["alunos"])
        self.assertEqual(conferir(dados, origem)["alunos"], dados["alunos"])
        for mudanca in (dict(bimestre=3), dict(turma="Outra"), dict(alunos=[])):
            with self.assertRaises(ValueError):
                conferir(dados, {**origem, **mudanca})
        dados["alunos"][0]["nota1"] = 7.55
        with self.assertRaises(ValueError):
            conferir(dados, origem)

    def test_exportacao_minima(self):
        origem = dict(turma="Turma Á", alunos=self.alunos, bimestre=2)
        dados = dict(origemHash="d7951505f14e39ab41fae84dbec65161bfce7ecf7b76f175ad9cb6a13254dd52", notas=[[0, 0, 10, None]])
        self.assertEqual(conferir(dados, origem)["alunos"], self.resultado["alunos"])
        with self.assertRaises(ValueError):
            conferir(dados, {**origem, "bimestre": 3})
        for indice in [-1, 1, True]:
            with self.assertRaises(ValueError):
                conferir({**dados, "notas": [[indice, 0, 2, None]]}, origem)
        with self.assertRaises(ValueError):
            conferir({**dados, "notas": dados["notas"] * 2}, origem)

    def simular_lote(self, respostas, confirmar="PREENCHER", mudar_url=False):
        page = MagicMock(url="https://exemplo.invalid/turma")
        turma = dict(turma="Teste", alunos=self.alunos, bimestre=2)
        campos = [MagicMock(), MagicMock()]
        page.locator.return_value.locator.return_value.count.return_value = 1
        page.locator.return_value.locator.return_value.element_handle.side_effect = campos
        self.escritas = []

        def avaliar(_, contexto):
            if contexto["valor"] is not None:
                self.escritas.append((contexto["codigo"], contexto["numero"], contexto["valor"]))
            return next(respostas)

        for campo in campos:
            campo.evaluate.side_effect = avaliar

        def aceitar(_):
            if mudar_url:
                page.url = "https://exemplo.invalid/outra"
            return confirmar

        with patch("script_notas.ler_turma", return_value=turma), \
             patch("builtins.input", side_effect=aceitar), patch("builtins.print"):
            preencher_com_confirmacao(page, turma, self.resultado)

    def test_nao_escreve_se_ultimo_campo_mudar_durante_confirmacao(self):
        with self.assertRaises(ValueError):
            self.simular_lote(iter([True, True, True, False]))
        self.assertEqual(self.escritas, [])

    def test_mudanca_de_pagina_ou_cancelamento_nao_escreve(self):
        with self.assertRaises(ValueError):
            self.simular_lote(iter([True, True]), mudar_url=True)
        self.assertEqual(self.escritas, [])
        self.simular_lote(iter([True, True]), confirmar="cancelar")
        self.assertEqual(self.escritas, [])

    def test_mudanca_apos_primeira_escrita_interrompe_lote(self):
        with self.assertRaises(ValueError):
            self.simular_lote(iter([True] * 4 + [False]))
        self.assertEqual(self.escritas, [("aluno:1", 1, "0,0")])

    def test_lote_confirmado_mantem_destino_e_ordem(self):
        self.simular_lote(iter([True] * 6))
        self.assertEqual(self.escritas, [("aluno:1", 1, "0,0"), ("aluno:1", 2, "10,0")])

    def inspecionar(self, estados, comparar):
        turma = dict(turma="Teste", alunos=self.alunos, bimestre=2)
        page = MagicMock(url="https://exemplo.invalid")
        campo = page.locator.return_value.locator.return_value
        campo.count.return_value = 1
        elemento = campo.element_handle.return_value
        elemento.evaluate.side_effect = estados
        with patch("script_notas.ler_turma", return_value=turma), \
             patch("builtins.input", side_effect=AssertionError), patch("builtins.print") as saida:
            try:
                inspecionar_lote(page, turma, self.resultado, comparar=comparar)
            finally:
                for chamada in elemento.evaluate.call_args_list:
                    self.assertIsNone(chamada.args[1]["valor"])
                self.assertNotIn("Aluno de teste", str(saida.call_args_list))
        return [c.args[1].get("esperado") for c in elemento.evaluate.call_args_list]

    def test_simulacao_sem_escrita(self):
        self.assertEqual(self.inspecionar([True, True], False), [None, None])
        with self.assertRaises(ValueError):
            self.inspecionar([True, False], False)

    def test_conferencia_sem_reenvio(self):
        self.assertEqual(self.inspecionar(["igual", "igual"], True), ["0,0", "10,0"])
        for estado in ("vazio", "divergente", False):
            with self.subTest(estado=estado), self.assertRaises(ValueError):
                self.inspecionar(["igual", estado], True)

    def test_acao_desconhecida_nao_abre_navegador(self):
        with patch("script_notas.sync_playwright") as navegador:
            with self.assertRaises(ValueError):
                executar_em_aba_ativa("notas.json", 2, acao="outra")
            navegador.assert_not_called()

    def test_bimestre_invalido_nao_abre_navegador(self):
        with patch("script_notas.sync_playwright") as navegador:
            with self.assertRaises(ValueError):
                executar_em_aba_ativa([], 5)
            navegador.assert_not_called()


if __name__ == "__main__":
    unittest.main()
