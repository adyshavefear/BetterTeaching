# BetterTeaching

Assistente experimental de transcrição de notas do caderno para SIGEDUC. Sem modelos de IA, chaves ou serviços de reconhecimento. O site processa uma foto por vez no navegador. O assistente Python acessa o diário já aberto pelo professor.

## Instalação local

Python 3.10+ e Chromium. Em Linux, execute na raiz do projeto.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
chromium --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 --user-data-dir="$(mktemp -d)" &
```

Mantenha essa porta restrita ao computador e feche o navegador dedicado após o uso. Entre manualmente no portal, abra um único diário e selecione o bimestre. Espere o carregamento terminar. Exemplo para o segundo bimestre.

```bash
python script_notas.py turma turma.json 2
```

Abra web/index.html diretamente no navegador. Para experimentar sem portal, escolha **Testar exemplo**, depois **Separar linhas**. Preencha a primeira linha com 8,5 / 9 / 7,5 e clique em **Conferi**. As sugestões aparecem em amarelo.

## Uso com o caderno

1. Abra o JSON e uma foto reta e clara. Selecione dois cantos opostos da tabela sem o cabeçalho. Informe o número de linhas e o primeiro aluno. Ajuste a largura dos nomes. São necessárias linhas de altura regular e três colunas de nota de mesma largura.
2. Compare cada recorte com a chamada. O vínculo inicial é pela posição. Não há leitura do nome manuscrito. Corrija diferenças no seletor, inclusive se houver alunos ausentes.
3. Digite notas inéditas e confirme cada linha. O site compara recortes inteiros pela distribuição de pixels escuros em uma grade de 32 por 20. Só sugere valores com exemplo manual semelhante na mesma foto e sem conflito. A demonstração usa texto renderizado. A caligrafia pode exigir digitação integral. Trocar a foto ou refazer a divisão reinicia a revisão.
4. Baixe as notas antes de mudar de foto. Campos vazios são ignorados, zero é uma nota. Mantenha os arquivos pessoais fora do repositório, em pasta privada, e remova-os após o uso.
5. Confira turma, disciplina, bimestre e valores antes de autorizar no terminal.

```bash
python script_notas.py preencher notas.json 2
```

O assistente compara título, bimestre e lista completa de IDs e nomes. Disciplinas diferentes podem ter os mesmos identificadores. O portal pode salvar ao alterar cada campo. Em caso de interrupção, confira os lançamentos parciais antes de tentar novamente. Campos ocupados bloqueiam o lote. Valide em ambiente de testes antes de usar com alunos reais.

## Testes

Execute `python -m unittest -v` e `node test_reader.js`. Não exigem acesso ao portal.

## Atualização de privacidade de 13/12/2026

Use apenas dados fictícios durante o piloto. Atualize o script Python junto com a interface. O novo arquivo de notas contém posições, valores e um resumo SHA-256 da chamada. O script anterior não lê esse formato. O novo script aceita também os arquivos legados. O resumo permite comparar chamadas, mas não autentica o autor e não anonimiza as notas. A lista de entrada ainda contém identificadores e nomes. Nunca publique esses arquivos. A revisão no terminal exibe nomes e notas. Evite gravações do terminal e compartilhamento de tela.

A opção “Digitar sem foto” permite usar a lista importada sem conteúdo visual. Veja a [auditoria e pendências](AUDITORIA.md).
