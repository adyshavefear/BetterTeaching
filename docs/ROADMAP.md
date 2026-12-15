# BetterTeaching · Roadmap de entrega

| Etapa | Entregas | Situação |
| --- | --- | --- |
| 1 · Piloto | Leitor local sem Gemini, comparação de traços, assistente Python | Implementado. A identificação depende da chamada conferida |
| 2 · Aplicação | Java 21, Spring Boot, React, Oracle Free, Docker, login, turmas, notas, frequência e painel | Implementado em desenvolvimento |
| 3 · Experiência docente | Gráficos, boletins, alertas, recuperação, histórico, exportações, transferência assistida, novo visual e acesso | Implementado para testes com dados fictícios |
| 4 · [Homologação](HOMOLOGACAO.md) | Aprovar regras escolares, testar fotos físicas e o portal autorizado, exercitar recuperação de dados | Em andamento. Simulação e conferência disponíveis. Cópia e restauração validadas na CI com dados fictícios. Homologação escolar e ensaio na instalação local pendentes |
| 5 · Operação comercial | Hospedagem permanente, segurança operacional, privacidade, suporte e eventual conciliação bancária | Pendente. Sem contratação ou cobrança automática |

## Segurança do piloto

Consulte o [guia de segurança](SEGURANCA.md) antes de atualizar. O fluxo local separa o proprietário do Oracle da conta HTTP e inclui revisão manual das cópias. A homologação de produção permanece pendente.

## Roteiro de uso

1. Atualize a develop e rode `make up`. Preserve o volume e as credenciais. Faça uma cópia do banco antes de atualizar uma instalação existente. O Flyway aplica a V4. Siga o [procedimento de atualização do Oracle](ORACLE.md) antes de atualizar.
2. Em **Minha conta**, confirme a senha e gere um código de uso único. Guarde-o em local privado separado. Em **Esqueci minha senha**, informe usuário, código e nova senha. Gerar outro código substitui o antigo. A troca de senha invalida o código e as sessões anteriores. Não há envio por e-mail. Sem senha e sem código, não há recuperação autônoma.
3. O administrador pode registrar uma mensalidade já recebida com referência única. A validade avança um mês a partir da data mais recente entre hoje em Brasília e o vencimento anterior. O registro reativa a conta. Nenhum dinheiro é movimentado.
4. Abra a turma e selecione **Boletins e gráficos**. Escolha a turma inteira ou um aluno. A média bimestral considera as avaliações registradas e a média geral considera os bimestres preenchidos, com pesos iguais. Zero conta e ausência de nota fica pendente. A frequência usa somente as datas marcadas.
5. O filtro destaca alunos abaixo da meta, sem concluir reprovação. A meta anual inicial é 7. A projeção distribui os pontos restantes pelos bimestres sem nota. A simulação de recuperação usa duas vezes a meta pós-recuperação menos a média atual, com mínimo zero e arredondamento para cima em décimos. A meta pós-recuperação inicial é 6. Acima de 10 indica que a fórmula não atinge a meta. Ajuste as metas conforme a instituição.
6. Use a impressão do navegador para salvar PDF. O Excel contém os códigos e as médias B1 a B4 da seleção. Confira destinatário e armazenamento antes de compartilhar. Em **Histórico**, consulte autor, horário e valores anterior e novo, em páginas de 50 registros. Não há reconstrução de mudanças anteriores à V3.

## SIGEDUC em homologação

Com o assistente Python preparado conforme o README, abra um diário de teste autorizado e execute `python script_notas.py turma turma.json 2` para o segundo bimestre. Em uma turma vazia, escolha **Importar chamada** e abra esse JSON. A matrícula recebe o identificador do painel e a posição. Os nomes permanecem no computador. Confirme a correspondência antes de cadastrar, pois IDs do portal podem mudar.

No diário, selecione o mesmo bimestre e abra **SIGEDUC**. Carregue a chamada de novo, confira cada nome e os campos A1 a A3, confirme e baixe o lote. O assistente compara a chamada ao executar `python script_notas.py preencher notas.json 2`. Confirme somente no ambiente autorizado e confira a gravação. O portal pode salvar cada campo imediatamente. Em caso de interrupção, revise lançamentos parciais antes de tentar novamente. O teste em página simulada não comprova compatibilidade com a instância da escola.

## Verificações e limites

- Execute `make test`, `python -m unittest test_script_notas.py` e `python -m infra.qa.portal`. O último usa Node 24 e Chromium do Playwright ou o caminho em BT_CHROME. O cenário é inteiramente fictício.
- O perfil opcional https requer BT_TLS_STORE com URI de um certificado PKCS12 e BT_TLS_PASSWORD. O perfil ativa cookie Secure. A configuração Docker padrão usa HTTP apenas em loopback. Não publique esse ambiente diretamente.
- A aplicação limita tentativas por endereço em memória. Antes de abrir acesso externo, valide proxy, limites, segregação de privilégios no Oracle, cópia e restauração, retenção, atendimento de exclusão e revisão de privacidade. Não há certificado público, domínio ou serviço pago provisionado.
