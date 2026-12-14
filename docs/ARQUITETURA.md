# BetterTeaching · Etapa 2

A branch develop reúne a próxima aplicação e preserva o piloto. Os dois ambientes têm bancos independentes. Nenhum dado do piloto é copiado automaticamente.

## Ambiente local

Use Linux com Make, Python 3.10+, JDK 21 completo, Maven 3.9, Node 24 com npm, curl e Docker com Compose v2 e suporte a --wait. Reserve as portas locais 1521, 8080 e 5173.

1. Rode `make prepare` na raiz. Instala os pacotes pelo lockfile e gera duas senhas aleatórias em `infra/oracle/.env` com permissão 600. Repetir mantém os valores. Preserve esse arquivo enquanto usar o volume.
2. Rode `make test`. O Maven compila a API e executa a migração e os testes em H2 no modo Oracle. O npm verifica TypeScript e empacota a interface. Esse comando dispensa Docker.
3. Rode `make db`. O Compose baixa a [imagem comunitária do Oracle Free](https://github.com/gvenzl/oci-oracle-free) e aguarda o serviço FREEPDB1. O usuário BT_APP e as senhas são definidos na primeira inicialização do volume. Não substitua as senhas apenas editando o arquivo.
4. Rode `make api` e deixe o processo aberto. O Flyway executa V1 no esquema BT_APP. Evite definir BT_DB_URL, BT_DB_USER ou senhas no shell para não substituir o destino local. Use somente um esquema de desenvolvimento.
5. Em outro terminal, rode `make oracle-check`. A consulta SQL verifica as seis tabelas no contêiner e o curl consulta a API. Espere a mensagem de sucesso e o campo ready igual a true.
6. Rode `make web` e abra [a interface](http://127.0.0.1:5173). Com 6, 7, 8 e o último bimestre vazio, uma meta de 7 exige 7.
7. Interrompa cada servidor com Ctrl+C e rode `make stop`. O volume permanece.

Para diagnosticar a inicialização, use `docker compose --env-file infra/oracle/.env logs --tail 50 oracle`. Não compartilhe credenciais ou dados escolares. Em caso de erro de migração inspecione o esquema antes de tentar novamente. Versione novas alterações em V2 e seguintes, preservando migrações aplicadas.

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

Implementar autenticação, autorização por professor em todas as consultas e escritas, controle de assinatura no servidor, testes de isolamento entre contas e rotinas de exclusão e restauração. Separar a conta de migração da conta de execução em produção. Validar a migração em Oracle e ensaiar a importação com dados fictícios antes de qualquer transição. A versão local não possui login nem rotas de cadastro e não deve ser exposta na internet.
