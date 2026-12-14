# Diário do professor

Use uma turma fictícia para esta demonstração. A imagem de exemplo testa o recorte e a comparação de formatos repetidos. A precisão em cadernos reais ainda precisa de avaliação.

## 1. Montar a chamada

1. Acesse a área do professor com uma assinatura ativa e abra uma turma vazia.
2. Em **Importar chamada**, escolha [chamada.csv](exemplos/chamada.csv). Outra opção é colar duas colunas copiadas de uma planilha.
3. Clique em **Conferir chamada**. A lista de exemplo vem fora da ordem. Confirme que a prévia vai de 1 a 4, de A01 a A04.
4. Selecione **Confirmar matrículas (4)**. Repita a prévia com o mesmo CSV para verificar que as duplicidades são recusadas.

O arquivo deve ser texto UTF-8 de até 64 KB, com duas colunas simples separadas por ponto e vírgula, vírgula ou tabulação. O cabeçalho é opcional. Use números de 1 a 9999 e códigos únicos de até 128 caracteres. Cada lote comporta até 200 alunos. O leitor não interpreta aspas de escape, separadores dentro de campos ou planilhas XLSX.

## 2. Conferir uma foto

Na raiz do projeto, gere um arquivo sintético com três algarismos iguais e uma linha em branco. O comando cria coluna-teste.png no diretório atual e preserva qualquer arquivo existente com esse nome.

```bash
python3 docs/exemplos/gerar_coluna.py
```

1. Escolha um bimestre e uma avaliação sem lançamentos. Digite **0** na primeira linha e salve essa nota individualmente. A imagem de exemplo contém um 7 na primeira linha de propósito, para testar a proteção de notas existentes.
2. Em **Conferir notas por foto**, selecione coluna-teste.png. A imagem já contém somente a coluna, então mantenha o recorte completo.
3. Selecione **Separar linhas (4)**. A primeira linha deve indicar a nota 0 já salva. Digite **7** para A02. Confira a sugestão de 7 em A03 e aceite se o traço corresponder. Deixe A04 em branco.
4. Verifique os códigos e a avaliação selecionada. Marque a confirmação e salve as duas notas.
5. Reabra a turma na mesma avaliação. Confira o resultado esperado na tabela.

| Chamada | Código | Nota |
| --- | --- | --- |
| 1 | A01 | 0 |
| 2 | A02 | 7 |
| 3 | A03 | 7 |
| 4 | A04 | Pendente |

A média exibida deve ser 4,67. O cálculo considera o zero e desconsidera a pendência. A frequência é independente das notas.

## 3. Limites do recorte

Use JPG, PNG ou WebP de até 12 MB. A imagem fica na memória do navegador. Selecione o primeiro e o último aluno visíveis, ajuste as quatro bordas e confira cada faixa. A divisão usa alturas iguais e a sequência dos alunos cadastrados. Uma linha em branco precisa continuar na foto. Uma linha extra, um aluno fora de ordem ou uma página inclinada podem deslocar as correspondências. Em caso de dúvida, descarte a foto e lance manualmente.

O leitor compara os traços de uma célula com exemplos preenchidos na mesma revisão. O professor precisa identificar o primeiro exemplo de cada formato. O sistema não reconhece nomes, não garante leitura de letras ou números arbitrários e não envia dados ao portal escolar. Não há chamada ao Gemini. Ao trocar a avaliação, sair da turma ou descartar a foto, o rascunho da revisão é perdido. Salve os campos manuais antes de iniciar uma importação.

## 4. Corrigir um conflito

A importação de notas preenche apenas posições vazias. Se outro lançamento for salvo depois da abertura da foto ou se o código divergir, o servidor cancela o lote inteiro. Reabra o diário e compare o que já está salvo antes de repetir. Uma alteração de nota existente deve ser feita pelo formulário individual. Em caso de perda de conexão, confira o diário antes de tentar de novo.
