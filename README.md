# BetterTeaching

## Etapa 4 · Homologação com Oracle Free

Leia o [guia de segurança do piloto](docs/SEGURANCA.md) para atualizar credenciais, revisar permissões e conferir a retenção das cópias.

**Instalações existentes** — Antes de executar `make up`, leia o [guia do Oracle](docs/ORACLE.md), faça uma cópia com `make backup` e confira a restauração em volume separado com `make restore`. A migração V4 preenche a turma dos eventos antigos. Interrompa os serviços antigos de escrita durante a atualização.

Consulte o [roadmap e o guia da etapa 3](docs/ROADMAP.md) para boletins, histórico, recuperação de acesso e integração assistida com o SIGEDUC.

Em Linux com Docker Compose v2, Make, Python 3 e curl, rode na raiz do repositório

```bash
make up
```

Abra [BetterTeaching](http://127.0.0.1:8080). Entre como **admin** com a senha gerada em `infra/oracle/.env` na chave `BT_ADMIN_PASSWORD`. Mantenha o arquivo privado. Para parar os dois serviços preservando o banco, use `make stop`.

A aplicação permite cadastrar professores, controlar a validade e a suspensão das assinaturas, cadastrar turmas e matrículas por professor, lançar notas, registrar frequência e simular médias. Use apenas dados fictícios.

No diário, use **Importar chamada** para carregar um CSV ou colar duas colunas. Em **Conferir notas por foto**, recorte uma coluna e valide as sugestões locais de notas repetidas. Consulte o [passo a passo com dados fictícios](docs/DIARIO.md).

Veja o [guia de instalação, arquitetura e verificação](docs/ARQUITETURA.md) e as [execuções do teste de integração](https://github.com/adyshavefear/BetterTeaching/actions/workflows/oracle.yml).

## Piloto · Python e navegador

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
5. Execute `python script_notas.py simular notas.json 2` para validar os campos sem alterar o diário. Confira turma, disciplina, bimestre e valores antes de autorizar o preenchimento no terminal.

```bash
python script_notas.py preencher notas.json 2
```

Após a gravação, reabra o diário, selecione o mesmo bimestre e execute `python script_notas.py conferir notas.json 2`. O comando compara somente as notas do lote com os valores exibidos. Retorna erro se houver campo vazio, divergência ou falha de validação. Não reenvia notas. Veja o [roteiro de homologação](docs/HOMOLOGACAO.md).

O assistente compara título, bimestre e lista completa de IDs e nomes. Disciplinas diferentes podem ter os mesmos identificadores. O portal pode salvar ao alterar cada campo. Em caso de interrupção, confira os lançamentos parciais antes de tentar novamente. Campos ocupados bloqueiam o lote. Valide em ambiente de testes antes de usar com alunos reais.

## Testes

Execute `python -m unittest -v` e `node test_reader.js`. Não exigem acesso ao portal.

## Atualização de privacidade de 13/12/2026

Use apenas dados fictícios durante o piloto. Atualize o script Python junto com a interface. O novo arquivo de notas contém posições, valores e um resumo SHA-256 da chamada. O script anterior não lê esse formato. O novo script aceita também os arquivos legados. O resumo permite comparar chamadas, mas não autentica o autor e não anonimiza as notas. A lista de entrada ainda contém identificadores e nomes. Nunca publique esses arquivos. A revisão no terminal exibe nomes e notas. Evite gravações do terminal e compartilhamento de tela.

A opção “Digitar sem foto” permite usar a lista importada sem conteúdo visual. Veja a [auditoria e pendências](AUDITORIA.md).

## Contas e assinaturas • atualização de 13/12/2026

A versão hospedada usa login ChatGPT e banco D1. A publicação permanece privada. O administrador é identificado no servidor pelo e-mail autenticado da conta proprietária, comparado à variável secreta ADMIN_EMAIL. Nunca grave o valor no Git. Não há senha própria do BetterTeaching.

1. Acesse /entrar e continue para /conta. Cada professor cria um perfil e informa seu código ao administrador por um canal combinado. Não use o código como senha.
2. Em /admin o proprietário pode confirmar manualmente o pagamento e adicionar um mês à validade atual ou à data de hoje, prevalecendo a mais recente. O último dia do mês limita a data. Acesso até o final do dia exibido em Brasília. A renovação remove suspensão. A reativação simples não estende a validade.
3. Em /conta, adicione um apelido de turma e abra o diário. Para testar como administrador, crie seu perfil. O administrador tem acesso de teste sem pagamento. Arquivos continuam locais e precisam ser selecionados novamente. O título não comprova correspondência com a turma importada. Confirme no portal.
4. O bloqueio vale para rotas hospedadas e verificações de exportação. Não revoga downloads, programa Python, código local ou sessões de terceiros. Não há integração financeira, emissão de nota fiscal ou conciliação automática.
5. O site privado só permite o proprietário até que a política de acesso seja alterada. Não abra o acesso a alunos reais sem resolver as pendências da auditoria.

A instrução anterior de abrir web/index.html diretamente serve apenas para demonstração visual. Para importar e exportar use a versão hospedada. As rotas do worker exigem que a infraestrutura valide e substitua os cabeçalhos de identidade. Não exponha esse worker diretamente com cabeçalhos fornecidos pelo cliente. O banco requer a migração em drizzle/ e o vínculo DB. Para executar os testes locais com Node 24, em uma cópia local crie .openai/hosting.json com o conteúdo {"d1":"DB","r2":null} e execute:

```sh
node scripts/build.mjs
node scripts/validate-artifact.mjs
node scripts/test.mjs
```

## Painel de produtividade

Abra /demonstracao para testar com dados fictícios ou escolha uma turma em /conta e clique em **Abrir painel**. O piloto ainda não deve ser usado com registros escolares reais.

### Rotina de aula

1. Em Arquivos, abra o JSON do assistente ou importe uma planilha salva em CSV UTF-8 com separador ponto e vírgula. Use as colunas Nome, B1, B2, B3 e B4. O modelo está no painel. O limite é de 150 alunos. A importação substitui a lista e a frequência. O JSON traz apenas os nomes.
2. Em Notas e médias, adicione alunos e ajuste a meta. Os quatro bimestres têm o mesmo peso. A média parcial ignora campos vazios e considera zero. A meta de referência é 7. A projeção arredonda a média necessária nos períodos restantes para cima em décimos. Acima de 10 significa que só os períodos regulares não permitem alcançar a meta. Verifique as regras da instituição.
3. Em Frequência, escolha a data, marque as faltas e preencha as presenças restantes. Há uma chamada por data. O indicador considera presenças divididas pelo total de marcações, excluindo pendências.
4. Cadastre atividades e prazos em Agenda. Não são enviados avisos externos.
5. Use Salvar cópia. Guarde o .bt e a senha em locais separados. Confira a restauração em outra aba da mesma turma antes de sair. Excluir a turma e recriá-la com o mesmo nome não restaura o identificador necessário à abertura da cópia. Para mudar de turma, exporte um CSV antes da exclusão. Esse arquivo inclui nomes e notas em texto aberto, sem frequência ou agenda.

### Prova objetiva

- Em Corrigir prova, digite o gabarito com até 20 letras de A a E. Prepare e imprima a folha sem respostas. A impressão usa o navegador, que também pode salvar em PDF.
- Fotografe a folha plana e bem iluminada, com os quatro quadrados visíveis. Selecione a imagem e indique o centro dos quatro quadrados na ordem numérica. A projeção geométrica compensa parte da perspectiva. A comparação de pixels escuros depende de iluminação, resolução, alinhamento e preenchimento. Não usa modelos de IA.
- Confira inclusive as respostas pré-selecionadas. Use o traço para questões em branco ou com dupla marcação sem ponto. Cada questão tem peso igual. O resultado equivale a dez vezes a fração de acertos, com uma casa decimal.
- Na demonstração, use Testar com folha fictícia. Marque 9 e 10 com o traço e calcule a nota. O exemplo deve resultar em 7,0.
- A transferência para o painel é opcional e substitui a nota inteira do bimestre escolhido. Não transfira dessa maneira se a prova for apenas uma parte da média. A cópia não guarda respostas individuais ou a foto.

### Integração

Se o valor bimestral corresponder a um dos três campos do portal, exporte as notas CSV. No diário da mesma turma abra a chamada JSON, escolha Trazer notas do painel por CSV e selecione o campo. A importação seletiva exige ordem e nomes coincidentes e rejeita homônimos. Revise cada linha e baixe o lote para o assistente Python. Nenhum desses passos dispensa a confirmação no portal.

### Testes adicionais

Execute `node scripts/grades-test.mjs` para verificar cálculos, leitura de CSV, transferência e duas folhas sintéticas. Valide fotos impressas, dispositivos móveis e a integração em homologação antes de uso efetivo.

## Revisão de acesso e integridade

- O login deve abrir no nível superior do navegador. A política de incorporação do aplicativo permite a própria origem e https://chatgpt.com. A tela de autenticação da hospedagem é anterior ao aplicativo. Para testar, abra /entrar em uma aba e depois confira /demonstracao na prévia autenticada.
- Arquive uma turma quando precisar interromper o trabalho. Restaure em Minhas turmas para reutilizar o mesmo identificador e abrir a cópia .bt. Para excluir definitivamente, arquive primeiro, leia o aviso e digite EXCLUIR. Essa operação remove o identificador necessário para abrir a cópia no painel.
- O painel valida os dados completos antes de substituir uma sessão por uma cópia. A restauração na conta requer validação online. Guarde a senha e verifique o download antes de sair.
- A chamada admite até 150 alunos. O recorte de uma foto continua limitado a 100 linhas. CSV com cabeçalho deve seguir a ordem Nome;B1;B2;B3;B4.
- Após a confirmação, o assistente volta a conferir os campos aprovados. Se o portal substituir os controles durante o preenchimento, o lote pode parar parcialmente preenchido. Confira o portal antes de gerar outro lote. Testes com mocks não substituem homologação.
- O banco requer também drizzle/0001_archive.sql após 0000_accounts.sql. Turmas anteriores com archived nulo permanecem ativas.

## Excel, boletim e leitura de caderno

- Em **Arquivos**, baixe o modelo Excel. Edite uma única aba visível, com Nome, B1, B2, B3 e B4 nas células A1 a E1. Aceita .xlsx de até 2 MB e 150 alunos, notas de 0 a 10 com uma casa decimal. Use valores simples. Fórmulas, mesclagens e linhas de dados ocultas são recusadas. Não use datas ou percentuais nas colunas de nota, pois a leitura considera o valor interno da célula. O formato antigo .xls não é suportado. Importar substitui a lista, notas e frequência após confirmação. Salve a cópia .bt antes de substituir a turma.
- Exporte o arquivo Excel no painel e selecione **Trazer notas do painel por Excel ou CSV** no diário, depois de abrir o JSON do portal. A validação exige a mesma chamada, sem homônimos. Escolha o campo apenas se ele corresponder à nota do bimestre. A planilha contém dados em texto aberto.
- Em **Boletim individual**, escolha o aluno pelo nome e pela posição na chamada. Confira notas, meta, projeção e frequência. Em **Imprimir ou salvar PDF**, use a opção de PDF do navegador. Verifique o destinatário e a prévia antes de compartilhar.
- O leitor usa contraste local e suavização dos recortes. Sugestões continuam dependendo de exemplos conferidos na foto. Diferenças pequenas entre candidatos fazem o campo ficar vazio. Sombras e caligrafias variadas ainda precisam de validação com fotos físicas.
- Testes adicionais com Node 24 e Python 3 em `node scripts/excel-test.mjs`, `node scripts/grades-test.mjs` e `node test_reader.js`. Os testes Node usam um adaptador XML de teste com a biblioteca padrão do Python. No site o leitor utiliza DOMParser e DecompressionStream do navegador.
