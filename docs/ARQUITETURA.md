# BetterTeaching · Etapa 2

A branch develop preserva o piloto. Os bancos são independentes e não existe importação automática. O ambiente Docker é para desenvolvimento local com dados fictícios.

## Início rápido em Docker

Use Docker Engine com Compose v2 e suporte a --wait, Python 3.10+, GNU Make e curl. Reserve as portas locais 1521 e 8080. A primeira instalação requer internet para baixar as imagens e dependências. Confira se o serviço Docker está acessível com `docker info` e `docker compose version`.

1. Na raiz do repositório, execute `make up`. O comando gera senhas aleatórias, compila React e Java em etapas separadas, executa os testes, inicia o Oracle e aguarda o serviço FREEPDB1. O Flyway aplica V1, V2 e V3 no esquema BT_APP.
2. Aguarde a verificação das tabelas e da API. Abra [o painel](http://127.0.0.1:8080).
3. Entre como **admin** com a senha da chave BT_ADMIN_PASSWORD em `infra/oracle/.env`. Leia esse valor apenas em um terminal privado. Nunca envie esse arquivo ao GitHub, a um atendimento ou a outro usuário.
4. Crie um professor fictício com validade igual ou posterior ao dia atual. Saia e entre com a nova conta. Crie uma turma e confira se ela aparece na lista.
5. Em outra sessão do navegador, entre como administrador, marque **Suspender acesso** e salve. A próxima requisição do professor às turmas deve ser impedida. Reative desmarcando a suspensão e ajustando a data de validade.
6. Rode `make stop` para parar a aplicação e o banco. Execute `make up` novamente para retomar. O volume oracle_data preserva os dados. Não remova o volume nem as credenciais locais se quiser preservar o acesso.

O arquivo de credenciais tem permissão 600 e é ignorado pelo Git e pelo contexto de construção. As senhas do banco são definidas na primeira inicialização do volume. A senha administrativa cria o primeiro administrador quando ainda não existe um. Alterar o arquivo depois disso não redefine as senhas já cadastradas. Evite exportar variáveis BT_* no shell, pois podem substituir os valores locais.

### Diagnóstico

```bash
docker compose --env-file infra/oracle/.env ps
docker compose --env-file infra/oracle/.env logs --tail 80 app
docker compose --env-file infra/oracle/.env logs --tail 50 oracle
make oracle-check
```

A verificação consulta as seis tabelas, a coluna DS_HASH e o endpoint de disponibilidade. Não compartilhe logs com credenciais ou dados escolares. Em caso de erro de migração, inspecione o esquema antes de tentar novamente. Crie V4 e seguintes para ajustes futuros. O fluxo do GitHub Actions usa um banco isolado e descarta o volume ao terminar. Ele não hospeda a aplicação.

## Desenvolvimento com recarga da interface

Para executar a API e a interface fora dos contêineres, instale também JDK 21 completo, Maven 3.9 e Node 24 com npm. Interrompa a aplicação Docker com `make stop` antes de ocupar a mesma porta.

1. Rode `make prepare` para preparar as credenciais e instalar as dependências do frontend.
2. Rode `make test` para executar os testes em H2 no modo Oracle e verificar TypeScript e Vite.
3. Rode `make db` para iniciar apenas o Oracle Free com a [imagem comunitária](https://github.com/gvenzl/oci-oracle-free).
4. Use `make api` e, em outro terminal, `make web`. Acesse [a interface em desenvolvimento](http://127.0.0.1:5173). Ao terminar, interrompa os servidores e rode `make stop`.

## Acesso e assinatura

O Spring Security autentica usuários locais com BCrypt e sessão de 30 minutos de inatividade. A interface consulta GET /api/v1/csrf antes de enviar o formulário de login, o logout ou uma alteração. O identificador de sessão usa cookie HttpOnly e SameSite=Lax. O simulador público não usa a conta nem altera registros.

| Rota em /api/v1 | Acesso | Função |
| --- | --- | --- |
| POST /login e /logout | Com token CSRF | Abrir e encerrar sessão |
| GET /conta | Autenticado | Consultar perfil e situação |
| GET e POST /admin/professores | Administrador | Listar e criar contas |
| PUT /admin/professores/{id} | Administrador | Alterar validade ou suspensão com controle de versão |
| GET e POST /turmas | Professor ativo | Listar e criar turmas do próprio usuário |

A validade inclui o dia informado no horário de São Paulo. A API verifica a assinatura a cada acesso às turmas. Um professor suspenso pode entrar para consultar a situação da conta. A suspensão preserva os dados e não apaga o conteúdo já carregado no navegador. O controle é manual, sem processamento de pagamentos.

## Componentes e limites

- frontend usa React e TypeScript. O Vite encaminha /api para 127.0.0.1 na porta 8080. A interface não recebe credenciais do banco.
- backend usa Java 21, Spring Boot, JDBC e Flyway. O pacote academic separa o cálculo puro em BigDecimal do controlador HTTP. infra consulta a disponibilidade do esquema.
- GET /api/v1/status consulta TB_BT_TURMA sem retornar registros. Uma falha JDBC produz HTTP 503.
- POST /api/v1/medias/simular recebe quatro notas de mesmo peso e uma meta positiva de até 10, com até uma casa decimal. Null significa pendência. A média necessária é arredondada para cima em décimos. Um valor acima de 10 indica meta inalcançável. A simulação não persiste dados nem usa IA.

## Modelo inicial

| Tabela | Regra |
| --- | --- |
| TB_BT_USUARIO | Identidade única por provedor e código externo, perfil de professor ou administrador |
| TB_BT_ASSINATURA | Uma por usuário, com validade, suspensão e versão |
| TB_BT_TURMA | Professor responsável, ano e nome, com código de origem único |
| TB_BT_MATRICULA | Código do aluno e número de chamada únicos por turma |
| TB_BT_NOTA | Uma nota de 0 a 10 por matrícula, bimestre e avaliação, até três avaliações por bimestre |
| TB_BT_FREQUENCIA | Presença ou falta por matrícula e dia |

A frequência diária e os quatro bimestres são hipóteses iniciais. A simulação recebe médias bimestrais já calculadas. O banco não guarda fotos ou senhas do portal.

## Antes de usar dados reais

Antes de liberar o produto, implementar troca e recuperação de senha, proteção contra tentativas excessivas de login, HTTPS, fluxo de exclusão e retenção, auditoria, backup e restauração. Separar as contas de migração e de execução. Validar o tratamento de dados escolares e o modelo de assinatura antes de importar turmas.

## Diário do professor

Abra a turma pelo nome. Para a matrícula, use o número da chamada e um código fictício único na turma. A lista é ordenada pelo número, mesmo que as matrículas sejam inseridas fora de ordem. Escolha bimestre e avaliação para registrar a nota. Escolha a data da aula para a frequência. Os dois botões salvam separadamente. Salve as alterações antes de trocar filtros ou sair da página. Ausência de lançamento e nota zero são situações distintas.

A API resolve a turma pelo código e pelo professor da sessão. O aluno é localizado pela chamada dentro da turma. Todas as rotas abaixo têm o prefixo /api/v1/turmas/{codigo}.

| Rota | Função |
| --- | --- |
| POST /alunos | Matricular código de aluno e número de chamada |
| GET /diario | Consultar chamada, nota e presença com bimestre, avaliacao e data |
| PUT /notas | Gravar uma nota da chamada em um bimestre e avaliação |
| PUT /frequencia | Gravar presença ou falta da chamada em uma data |

### Importação e conferência

O [guia do diário](DIARIO.md) inclui uma chamada de exemplo e um gerador de imagem sintética. O piloto e a aplicação React compartilham o leitor de traços em `web/reader.js`. O Vite o incorpora no build por meio do módulo virtual:reader. Não há envio de arquivo de imagem ou CSV ao servidor.

| Componente | Responsabilidade |
| --- | --- |
| frontend/src/Diary.tsx | Filtros, estado da consulta, resumo e atualização após gravação |
| frontend/src/diary/roster.ts | Leitura da chamada, ordenação e validação de duplicidade |
| frontend/src/diary/RosterImport.tsx | Arquivo, colagem e prévia das matrículas |
| frontend/src/diary/PhotoReview.tsx | Recorte local, revisão das sugestões e confirmação |
| access/DiaryController | Rotas HTTP e tradução de duplicidade em conflito HTTP 409 |
| academic/DiaryService | Regras do diário, validação de matrícula, JDBC e transações |
| access/AccountService | Identidade da sessão, situação da assinatura e professor responsável |

As rotas novas usam o mesmo prefixo da turma. POST /alunos/lote recebe uma lista de objetos com chamada e aluno. POST /notas/lote recebe bimestre e avaliacao como parâmetros e uma lista com chamada, aluno e nota. O servidor confere os dados independentemente da prévia. Cada lote aceita de 1 a 200 itens. Qualquer erro reverte as inserções da transação. O índice único de matrícula por turma e a chave primária de nota protegem contra inserções concorrentes. O lote de notas nunca atualiza registros existentes.

Rode `make test` com Node 24, Maven e as dependências locais instaladas. O teste do GitHub Actions também executa os casos de conflito e reversão em Oracle real pelo script infra/oracle/smoke.py. Não execute esse script em um banco com dados reais. O histórico registra gravações desde a migração V3. Veja o [roadmap](ROADMAP.md) para a transferência assistida.

## Direção visual e custos

As referências do projeto para próximas páginas e painéis são [Land-book](https://land-book.com/), [Supahero](https://supahero.io/), [Pricing Pages](https://pricingpages.design/) e [Navbar Gallery](https://www.navbar.gallery/). Use a hierarquia de títulos e chamadas da Home, a navegação responsiva do Portal e os indicadores reutilizáveis do Dashboard. A ilustração é própria. DM Sans e Fraunces são empacotadas pelo Vite com as licenças disponíveis no rodapé. Não carregue scripts, fontes ou telemetria de serviços externos na interface.

Mantenha o projeto sem custos contratados. Não cadastre cartões, contrate serviços ou ative recursos com cobrança por uso. O fluxo atual de testes usa o executor padrão em repositório público. Caso a visibilidade do repositório ou o tipo de executor mude, revise os custos antes de executar.

A página pública usa dados fictícios na demonstração. O painel autenticado consulta GET /api/v1/turmas com os parâmetros bimestre e avaliacao. O servidor agrega apenas as turmas ativas do professor da sessão. A média é calculada por avaliação, incluindo notas zero e excluindo notas ausentes. A pendência é a diferença entre matrículas e notas registradas. O painel administrativo agrupa assinaturas ativas, suspensas e vencidas sem efetuar cobranças.

### Aplicação da identidade visual

A página inicial apresenta a demonstração antes da lista de recursos. A composição usa um título central com destaque em Fraunces, navegação em DM Sans e paisagem vetorial original. A abertura do Tally no Supahero e o menu do OnCourse AI na Navbar Gallery orientaram essa escolha. A hierarquia de indicadores se inspira nas colunas do URLbox na Pricing Pages. O Land-book foi consultado por meio de uma [captura pública](https://www.usetools.design/tools/land-book). As galerias servem como referências visuais e não são dependências da aplicação.

Use o azul escuro para texto e o azul intenso para ações. No painel docente, os blocos azul, verde e âmbar identificam matrículas, lançamentos e pendências, sempre com rótulo e valor. A demonstração permite trocar de avaliação e filtrar as turmas. Suas três avaliações são fictícias e ficam em Home.tsx. A tela autenticada usa os dados do servidor.

Para revisar uma alteração visual, confira as larguras de 320, 390, 768, 800, 1024 e 1440 pixels. Verifique o menu por toque, Tab e Escape, a abertura do login, a troca da avaliação, os filtros e a ausência de requisições externas.
