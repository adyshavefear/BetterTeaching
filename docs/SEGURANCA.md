# Segurança do piloto

O ambiente continua restrito à máquina local e a dados fictícios. Não publique as portas do Compose nem encaminhe tráfego externo para elas. A configuração local usa HTTP em loopback. O perfil https requer certificado e senha, além da configuração de acesso indicada no roadmap.

## Atualização de uma instalação

1. Na versão de origem, siga o [guia de cópia e restauração](ORACLE.md). Guarde o arquivo privado de credenciais fora do repositório e separado da cópia.
2. Pare escritores externos. Na versão atualizada, execute `make up`. O preparo acrescenta BT_RUNTIME_PASSWORD ao arquivo local existente. Preserve o arquivo atualizado com permissão 600. A chave antiga de BT_APP continua necessária para migrações.
3. O processo de preparação constrói a imagem, interrompe o servidor antigo e executa o Flyway e a criação inicial do administrador em um contêiner temporário. O comando local de provisionamento usa o administrador do Oracle dentro do contêiner. Se falhar, mantenha a API parada e confira a versão da base e a correspondência do arquivo de credenciais com o volume. Não redefina a conta automaticamente.
4. Confira o estado em `http://127.0.0.1:8080/api/v1/status`. Teste com um administrador e dois professores fictícios. Verifique a separação das turmas, a suspensão e uma nova autenticação. Troque a senha inicial e gere um novo código de recuperação em Minha conta.

A conta BT_APP mantém o esquema e as migrações. O serviço HTTP iniciado pelo Make usa BT_RUNTIME, sem senha inicial do administrador e com Flyway desligado. O acesso ao Docker e ao arquivo de credenciais continua privilegiado. Restrinja ambos aos operadores da instalação. Não compartilhe saídas de configuração que possam conter segredos.

| Objeto | Permissões de BT_RUNTIME |
| --- | --- |
| Usuário | Consulta, cadastro sem definir perfil e atualização de senha, código de recuperação e versão de sessão |
| Assinatura | Consulta, cadastro e alteração de validade, suspensão e versão |
| Turma e matrícula | Consulta e cadastro |
| Nota e frequência | Consulta, cadastro e alteração apenas do valor ou da presença |
| Histórico | Consulta e inclusão |
| Renovação | Inclusão |

A conta de serviço é compartilhada pelas requisições. A aplicação continua responsável por filtrar o professor. Uma suspensão invalida as sessões anteriores na próxima requisição. O professor pode entrar novamente para consultar a situação da conta, mas o diário continua bloqueado enquanto a assinatura estiver suspensa. Uma troca de perfil também invalida a sessão anterior. O prazo de inatividade é de 30 minutos. Uma página aberta sem comunicação com o servidor pode continuar visível. Em equipamento compartilhado use Sair e feche o navegador.

## Dados do piloto

| Informação | Local e cuidado |
| --- | --- |
| Fotografias e chamada | Use exemplos fictícios. Mantenha arquivos em pasta privada e remova as cópias de trabalho ao fim do ensaio. |
| Diário | O Oracle guarda códigos, chamada, avaliações, presença e histórico. Um código pode identificar um aluno. Evite usar nomes, CPF ou telefone como código. |
| Conta e cobrança | O banco guarda login, hash da senha, resumo do código de recuperação, situação, datas e referência da renovação. Evite colocar dados bancários ou pessoais na referência. |
| Arquivos exportados | Revise o destinatário e os arquivos baixados. Encerrar a sessão não remove PDFs, planilhas ou lotes do dispositivo. |

Não registre nomes, senhas, fotos, códigos de recuperação ou notas em issues ou logs de suporte. Para solicitar correção ou exclusão durante o piloto, o operador deve confirmar o solicitante e o escopo com a escola, localizar os registros e cópias afetados e documentar a decisão sem duplicar os dados. Não há exclusão automática do histórico. Antes de trabalhar com dados reais, defina responsáveis, canal de atendimento, prazos por categoria, tratamento de incidentes e como reaplicar exclusões após restaurar cópias.

## Retenção proposta para dados fictícios

Revise semanalmente com `make backup-review`. A pasta padrão é `$HOME/backup-bt`. Para usar outra, exporte BT_BACKUP_DIR. O comando considera arquivos regulares no formato oracle-AAAAMMDD-HHMMSS.tar.gpg e a data de modificação. Ignora links e não percorre subdiretórios. Para ajustar o alerta, use `python3 infra/oracle/retention.py --days 14`.

O alerta inicial de sete dias é uma proposta para o piloto. Antes de descartar uma cópia antiga, confirme que há outra recuperável e que não existe motivo para preservá-la. Verifique também volumes de ensaio, dispositivos externos e credenciais antigas. O relatório não apaga arquivos, não comprova a integridade do conteúdo e não agenda tarefas.

## Antes de abrir acesso externo

- Validar TLS, cookies Secure, proxy, limites de requisições e recuperação de acesso em ambiente autorizado.
- Avaliar contas administrativas individuais, segundo fator, rotação de segredos, registro de operações administrativas e monitoramento sem dados escolares.
- Homologar a restauração com controle de acesso e confirmar a política de privacidade e retenção com a instituição.
- Avaliar hospedagem e limites gratuitos separadamente. Nenhum recurso externo é provisionado por estes comandos.
