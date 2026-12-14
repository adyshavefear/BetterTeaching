# BetterTeaching • Revisão do piloto privado

13/12/2026 · Escopo limitado à aplicação estática e ao assistente Python. Revisão técnica e documental. Não equivale a certificação, parecer jurídico ou teste de intrusão.

## Dados e integrações

| Etapa | Observação e ação |
|---|---|
| Entrada | Lista JSON até 2 MB com título, bimestre, IDs e nomes. Campos extras descartados na importação. Foto opcional em PNG, JPEG ou WebP até 15 MB. A abertura lê a imagem inteira. Cortar dados alheios antes da seleção. |
| Revisão | Processamento em memória. Sem cadastro, cobrança, envio de formulário, persistência deliberada no navegador ou telemetria própria. Limpeza explícita da sessão. Downloads, arquivos de origem, cópias, histórico e portal não são apagados. |
| Saída | Só linhas com nota, posições e SHA-256 da turma. Sem lista nominal no novo arquivo. Não é anonimização, assinatura digital ou criptografia. Conferir o arquivo antes de autorizar. |
| Aplicação | Inspeção do HTML e JS encontrou apenas reader.js e app.js locais. Sem Google Analytics, GTM, pixels, SDK publicitário, fontes remotas, Gemini, formulários externos ou cookies definidos pelo código. CSP restringe scripts e bloqueia conexões iniciadas por scripts da aplicação. Não cobre extensões ou a página de autenticação. |
| Hospedagem | Acesso privado. Inventário de cookies, logs, retenção, suboperadores e transferências do provedor ainda não confirmado. Inspecionar rede, cabeçalhos e armazenamento com sessão autenticada antes de abrir o acesso. Não há banner de aceite fictício. Qualquer futura categoria opcional deve permanecer bloqueada até escolha válida, com recusa e revogação acessíveis quando baseada em consentimento. |
| Python | Playwright acessa o Chromium dedicado por 127.0.0.1. Pydantic valida o lote. Arquivo da chamada criado com modo 0600 nos sistemas POSIX. Impressões no terminal podem expor registros. O SIGEDUC pode salvar parcialmente antes de uma falha. Validar em homologação e revisar permissões da instituição. |
| Imagens e publicidade | Marca, avião, sol e sublinhado em SVG local, nuvens CSS e caderno desenhado no canvas com dados fictícios. Sem fotografia de banco, depoimentos, selo de parceria, estatística de desempenho ou garantia de economia. O inventário não atesta disponibilidade da marca. Confirmar titularidade e licenças antes da venda. |

## Acessibilidade

Referência [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Conferidos no Chromium o primeiro Tab, salto ao diário, foco no seletor JSON, abertura por Enter do exemplo, separação das linhas, nomes acessíveis dos campos, modo sem foto e exportação bloqueada antes da revisão. Limites de recorte disponíveis por números. Sugestões têm marca textual e rótulo acessível. SVG decorativo oculto, imagem fictícia acompanhada de transcrição. A descrição de cada recorte informa posição e finalidade, sem interpretar a caligrafia.

Contraste calculado em sRGB para pares selecionados. Botão azul sobre branco 7,98:1, texto sobre o azul mais escuro do fundo 6,74:1, título escuro 10,41:1, título azul 4,56:1 e bordas sobre o painel 4,50:1. A grade sobre uma foto arbitrária pode perder contraste. Verificar com imagens diversas.

Pendentes testes com NVDA, VoiceOver e TalkBack, zoom de 200% e 400%, cores forçadas, dispositivos móveis e seleção e download de arquivos reais de teste. A leitura visual de caligrafia não tem equivalente automático completo. O modo manual requer fonte acessível das notas.

## Antes de usar dados reais ou vender

1. Identificar fornecedor, controlador, eventual operador, encarregado quando exigido e canal de direitos. O usuário adiou a publicação desse contato. Validar identidade, representação, prazos, registro e resposta a pedidos. Limpeza local não substitui o canal. Definir retenção e tratamento de incidentes.
2. Documentar finalidade, necessidade, base legal e melhor interesse por operação. Examinar o vínculo com a escola, o tratamento pelo poder público, riscos para menores, contratos de hospedagem e transferências internacionais. Avaliar relatório de impacto. Verificar incidência do ECA Digital conforme público e probabilidade de acesso de menores.
3. Avaliar obrigações de registros de acesso do Marco Civil, inclusive o art. 15 se aplicável. Distinguir registros técnicos dos arquivos escolares.
4. Antes de cobrar, informar identificação e contatos do fornecedor, oferta, preços, renovação, suporte e cancelamento. Implementar arrependimento e estorno, comprovar atendimento e testar o fluxo. Nenhuma compra disponível no piloto.
5. Validar segurança, acessibilidade, direitos de uso dos materiais, regras do SIGEDUC e textos legais com os respectivos responsáveis.

## Fontes oficiais

- [LGPD, arts. 6 a 9, 14 a 19, 23, 33, 37, 41 e 46 a 49](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
- [ANPD, tratamento de dados de crianças e adolescentes](https://bibliotecadigital.mj.gov.br/bitstream/1/10215/2/Enunciado_ANPD_2023_1.html) e [cookies](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/processo-guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf)
- [ECA Digital](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm) e [Marco Civil](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm)
- [CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm) e [Decreto do comércio eletrônico](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm)
- [LBI, art. 63](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm) e [direitos autorais](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)

## Alteração posterior • contas e turmas

A análise anterior da versão estática não se aplica integralmente ao novo servidor. A aplicação agora usa autenticação da plataforma, formulários POST na própria origem, banco D1 e consulta de validade antes do download. A política de conexão admite a mesma origem. A aplicação armazena o ID do professor, código, estado de suspensão, validade, versão de alteração e apelidos de turmas. O e-mail autenticado é lido no servidor e o do administrador é configurado como segredo. As relações de alunos, fotografias e notas continuam locais.

Testes automatizados com banco SQLite em memória e identidades simuladas cobrem autorização e isolamento. Validar login com professores convidados e a configuração de origem em homologação antes da abertura. Definir canal de direitos, retenção de contas e histórico financeiro antes de vender. A suspensão não apaga dados e a identificação de pagamento é manual.

## Painel de produtividade

/painel exige sessão, titularidade da turma e acesso ativo. /demonstracao usa exemplos fictícios. A interface do painel não transmite nomes, notas, agendas ou imagens ao servidor. Esses dados permanecem na aba até descarte ou exportação. A cópia local usa Web Crypto com AES-GCM, salt e IV aleatórios e derivação PBKDF2-SHA-256, vinculada ao identificador da turma. Guardar a senha e manter acesso à turma são necessários para restaurar. CSV e impressão são saídas sem proteção criptográfica. A cópia não equivale a sincronização. A suspensão não revoga código já carregado, impressões ou arquivos já baixados.

A correção exige seleção manual dos pontos, revisão visual ou entrada por teclado e confirmação antes de substituir uma nota. Não houve aferição em fotos de papel reais. Pendentes testes com impressão, iluminação diversa, leitores de tela, restauração em outros navegadores e verificação da política de retenção. O piloto permanece restrito a exemplos fictícios.

## Revisão integrada de acesso e notas

Foram verificados em ambiente de teste a política de incorporação das respostas do aplicativo, o destino de login, a rejeição de formulários de outra origem, o isolamento por titular e o ciclo arquivar, restaurar e excluir. O arquivamento conserva o ID. A exclusão definitiva invalida a restauração pela interface. A verificação do acesso na abertura da cópia não impede o uso de conteúdo previamente baixado.

Na importação de cópias e de CSV, validações precedem a troca dos dados. Na correção de provas, a mudança de foto invalida o resultado anterior. O Python volta a validar os campos antes de escrever. Permanecem pendentes o teste autenticado no visualizador e a homologação do SIGEDUC real.

## Planilhas e boletins

O leitor .xlsx processa localmente os XMLs do arquivo, com limites para tamanho, número de entradas e descompressão. Rejeita fórmulas e não resolve relacionamentos externos. A planilha exportada contém nomes e notas sem criptografia. O boletim mostra um aluno por vez. A frequência ignora chamadas sem marcação. Verifique o conteúdo na prévia de impressão. Os testes automatizados não substituem homologação de documentos físicos e navegadores móveis.
