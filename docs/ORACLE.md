# Operação local do Oracle Free

## Cópia física com parada programada

Use Linux, Docker Compose v2 atualizado, GnuPG e Python 3. Execute na raiz do projeto, com o Oracle saudável e espaço para a cópia e um segundo volume. Reserve uma janela sem outros processos de escrita. O procedimento para a aplicação e o Oracle, lê o volume em modo somente leitura, compacta e cifra com GPG e tenta religar os serviços que estavam ativos. A duração depende do tamanho do volume. Se houver falha ou interrupção, confira o estado com `docker compose --env-file infra/oracle/.env ps` e, se necessário, use `make up`.

Prepare uma chave aleatória uma única vez. Guarde também uma cópia protegida dela e do arquivo original `infra/oracle/.env` em local separado dos backups. Não substitua a chave ao repetir a operação.

```bash
umask 077
mkdir -p "$HOME/.config/betterteaching" "$HOME/backup-bt"
export BT_BACKUP_KEY="$HOME/.config/betterteaching/backup.key"
( set -C; openssl rand -hex 32 > "$BT_BACKUP_KEY" )
```

Para cada cópia, defina o caminho de uma chave existente e um destino inédito.

```bash
export BT_BACKUP_KEY="$HOME/.config/betterteaching/backup.key"
export BT_ARCHIVE="$HOME/backup-bt/oracle-$(date +%Y%m%d-%H%M%S).tar.gpg"
make backup
```

Registre a imagem de origem exibida, a versão do código e o caminho final. O script verifica a decifragem antes de publicar o arquivo. Copie o arquivo criptografado para outro dispositivo seguro. Não descarte a última cópia recuperável. A cópia contém todo o volume Oracle, inclusive contas e hashes. Fotos, arquivos locais do professor e credenciais do Compose ficam fora dela.

## Ensaio de restauração

Use somente arquivos confiáveis gerados por esse procedimento. Em um host compatível, mantenha o mesmo Oracle e as credenciais originais. Confira se a imagem local corresponde à de origem. Em outro terminal, defina novamente BT_BACKUP_KEY e BT_ARCHIVE com os caminhos existentes e execute `make restore`.

A restauração verifica a mensagem, cria um projeto com nome aleatório, exige um volume novo vazio e inicia apenas o Oracle em rede interna sem publicar portas. O banco original permanece no seu volume. A verificação local confere a estrutura da aplicação. A CI também valida os totais e um lançamento de teste. Antes de qualquer troca de ambiente, compare registros e boletins, teste o login e a separação dos professores em instalação de homologação. Não há promoção automática.

Para parar a cópia restaurada, use o nome exato impresso por `make restore` no lugar de PROJETO_RESTAURADO.

```bash
docker compose --env-file infra/oracle/.env -p PROJETO_RESTAURADO -f compose.yaml -f infra/oracle/recovery.yaml down
```

O volume permanece disponível. Controle seu acesso e remova apenas cópias de teste identificadas e dispensáveis.

## Atualização da V3 para a V4

Antes da atualização, faça a cópia e o ensaio com a versão correspondente ao banco de origem. Guarde o código antigo para esse ensaio. Pare a aplicação antiga com `docker compose --env-file infra/oracle/.env stop app` e suspenda outros escritores. No código atualizado, execute `make up`. A V4 associa cada evento à turma da matrícula, cria a restrição de integridade e o índice por turma e evento. Reserve espaço para os índices e para a atualização do histórico. Em caso de erro, mantenha os escritores parados e investigue a migração antes de prosseguir. DDL no Oracle pode persistir parcialmente. Não volte a iniciar o backend V3 sobre o esquema V4.

## Desempenho

Após usar o diário, rode `make oracle-stats` no host Docker autorizado. A consulta administrativa local lista até 20 comandos por tempo médio no cache da PDB. Mostra identificador SQL, plano, execuções, tempo médio e total em ms e leituras lógicas médias. Os resultados são agregados desde a entrada no cache e podem desaparecer após reinício. O relatório não imprime o texto SQL nem valores de alunos.

A CI cria dez turmas adicionais de 200 alunos, preenche as 12 avaliações e mede 40 leituras por cenário com 1 e 8 requisições concorrentes na mesma sessão. Os tempos HTTP incluem autenticação da sessão, consulta e transformação da resposta. O plano estimado usa o SQL do backend com valores de teste. Pode diferir do plano real com parâmetros JDBC. Compare execuções equivalentes antes de alterar índices ou o pool.

### Ensaio de 15/12/2026

Na [execução da V4](https://github.com/adyshavefear/BetterTeaching/actions/runs/49532325037), a cópia criptografada foi restaurada em outro volume. A CI conferiu 2.203 matrículas, 24.403 notas, 24.408 eventos e duas marcações de frequência, além de um lançamento com nota zero e presença. Este cenário não mede o custo da frequência de um ano letivo.

| Leituras HTTP | p95 com 1 requisição por vez | p95 com 8 simultâneas |
| --- | --- | --- |
| Boletins | 12,1 ms | 65,5 ms |
| Histórico | 7,9 ms | 43,4 ms |

O plano estimado do histórico passou da leitura integral para a varredura decrescente de IX_BT_HIST_TURMA_EVT. Nas medições SQL de 92 execuções, a [V3](https://github.com/adyshavefear/BetterTeaching/actions/runs/49531546077) registrou 2,90 ms e 190 leituras lógicas em média. A [primeira medição da V4](https://github.com/adyshavefear/BetterTeaching/actions/runs/49531777923) registrou 1,75 ms e 232 leituras. A V4 final registrou 3,27 ms e 229 leituras. As duas primeiras execuções concluíram a carga e falharam depois na preparação do volume de restauração. A última passou em todas as etapas. Os tempos variaram entre runners e não demonstram ganho estável de latência. O pool permanece com máximo de quatro conexões. Reavalie com sessões independentes e frequência representativa antes de aumentar esse limite.
