# Etapa 4 · Piloto escolar

Use uma turma fictícia e um diário de teste autorizado. Mantenha fotos, chamadas e lotes em pasta privada fora do projeto. Evite gravações da tela ou do terminal. Descarte as cópias de trabalho ao terminar. Registre apenas versão, cenário, contagens, resultado e decisão.

## 1. Regras e caderno físico

Peça à escola que confirme pesos, arredondamento, tratamento das faltas, metas e recuperação. Compare o boletim com o cálculo independente da escola. Por exemplo, com pesos iguais, A1 = 0, A2 em branco e A3 = 8, a média bimestral esperada é 4. Sem lançamentos, a média deve ficar pendente.

Escreva em papel uma chamada fictícia com três colunas. Inclua zero, dez, vírgula decimal, lacunas, valores repetidos e rasura. Fotografe a mesma tabela com luz uniforme, sombra e leve inclinação. Faça uma segunda rodada com outra caligrafia e omita uma linha da chamada para testar a correção da posição.

Para cada foto, conte células legíveis, sugestões, sugestões incorretas e entradas manuais. Compare a exportação revisada com o gabarito célula por célula. Uma associação errada de aluno ou nota após a revisão impede a aprovação. A escola deve decidir se a quantidade de correções é aceitável.

## 2. Portal de teste

Prepare o navegador conforme o README. Confira a disciplina visualmente, pois duas disciplinas podem compartilhar título e chamada. Exemplo para o segundo bimestre, com arquivos em diretório privado.

1. Exporte com `python script_notas.py turma turma.json 2`. Importe a chamada e gere o lote revisado `notas.json`.
2. Rode `python script_notas.py simular notas.json 2`. Compare o total com as notas não vazias. Troque o bimestre e repita. A operação deve falhar sem alterar a tela. Volte ao bimestre correto.
3. Apenas no diário de teste autorizado, rode `python script_notas.py preencher notas.json 2`. Cancele primeiro e verifique que nada mudou. Repita e confirme com PREENCHER depois de revisar os destinos. Cada campo pode ser salvo imediatamente.
4. Aguarde a gravação, feche e reabra o diário pelo portal e selecione o bimestre. Execute `python script_notas.py conferir notas.json 2`. Exija zero divergências e zero vazios. O comando lê a tela atual e não consulta o banco do portal. Verifique separadamente que os campos fora do lote permaneceram intactos.
5. Simule novamente com os campos ocupados. O lote deve ser bloqueado. Em caso de interrupção, reabra e confira antes de qualquer correção manual. Nunca repita o lote inteiro às cegas.

## 3. Recuperação e decisão

Em instalação isolada, registre contagens de turmas, alunos, notas, presenças e histórico fictícios. Faça a cópia do banco, restaure em volume separado e compare as contagens e o conteúdo dos boletins. Teste login e isolamento entre dois professores. Preserve o volume original. A recriação de contêineres com o mesmo volume não comprova restauração.

| Versão | Cenário | Esperado | Observado | Decisão |
| --- | --- | --- | --- | --- |
| — | Regras da escola | Cálculos conferidos | — | Pendente |
| — | Fotos por condição | Zero divergências finais | — | Pendente |
| — | SIGEDUC autorizado | Zero alterações indevidas e lote completo após reabertura | — | Pendente |
| — | Restauração isolada | Conteúdo íntegro e acesso segregado | — | Pendente |

Mantenha o piloto restrito enquanto houver pendências. A publicação depende também da revisão de segurança, privacidade e operação descrita no roadmap.
