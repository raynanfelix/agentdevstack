# Roteiro de engenharia por risco

Use as seções acionadas pela mudança. Registre o motivo de qualquer verificação relevante omitida. Consulte a pesquisa em docs/research.md no pacote AgentDevStack quando disponíveis no repositório do perfil.

## Antes de editar

- Localize instruções, raiz, estado Git, comandos reais, consumidores e testes. Preserve alterações alheias. Delimite objetivo, comportamento que deve continuar funcionando e critério de aceitação observável.
- Se houver tarefas paralelas, marque dependências e responsáveis por contratos compartilhados. Combine um exemplo de entrada e saída. Integre e reteste os consumidores após a convergência.
- Para defeitos, reproduza com dados mínimos. Registre esperado, observado, frequência e hipótese. Escreva o teste de regressão, confirme a falha correta, aplique a menor correção e repita. Se não reproduzir, registre o limite e procure evidência discriminante antes de mudar outra hipótese.

## Escolha pelo efeito possível

| Gatilho | Verificação | Evidência a guardar |
| --- | --- | --- |
| Mudança visível ou de produto | Percorra tarefa principal, vazio, demora, erro e recuperação em telas relevantes. Use teclado e confira foco, rótulos e mensagens. Defina métrica de sucesso e efeito adverso a vigiar. | Passos, ambientes, resultado observado e hipótese ainda sem dados de uso |
| Dados ou privilégios | Trace entrada, identidade, autorização no servidor, persistência, saída e logs. Teste acesso válido, negado, revogado e entre organizações com dados sintéticos. | Respostas e efeitos permitidos ou ausentes, sem segredos ou dados pessoais |
| Escrita concorrente | Declare o invariante. Verifique constraints, isolamento e atomicidade com duas sessões sincronizadas. Reexecute após interrupção. | Estado durável, contagem de efeitos e resposta de cada sessão |
| Migração | Em cópia segura, teste leitores antigos e novos, retomada, tempo de bloqueio e recuperação. Separe remoções irreversíveis. | Versões compatíveis, totais conciliados e procedimento de restauração ensaiado |
| Integração ou fila | Limite tempo total e tentativas em uma camada. Use espera progressiva com variação aleatória para falhas transitórias quando repetir for seguro. Simule duplicação, atraso, ordem invertida e resposta perdida após aceite. | Contrato, chave de idempotência sanitizada, efeito final e caminho de reconciliação |
| Aumento de volume ou custo | Compare antes e depois em ambiente e carga equivalentes. Inspecione perfil, plano de consulta, paginação, filas e saturação. Teste degradação e recuperação em ambiente isolado. | Volume, concorrência, duração, repetições, p95/p99 com amostra suficiente, erros e vazão útil |
| Mudança operacional | Defina indicador percebido pelo usuário, limite de parada, responsável e reversão compatível com os dados. Para incidente, estabilize dentro da autorização e registre linha do tempo. | Sinal de recuperação, risco residual e ação preventiva com responsável |

## Revisão e entrega

1. Leia o diff integral, incluindo índice e arquivos novos. Confira contratos, dependências, caminhos de falha e duplicação. Prefira nomes do domínio e fluxo direto. Registre decisões difíceis de inferir. Um mantenedor deve conseguir repetir a verificação sem acesso à conversa.
2. Rode testes afetados e verificações exigidas pelo projeto. Inclua suíte completa para alterações amplas ou arriscadas. Separe falhas preexistentes com evidência comparável. Vincule resultados à revisão e às alterações locais efetivamente testadas.
3. Respeite a autorização de cada ação externa. Se autorizado a preparar o commit, selecione arquivos nominalmente e confira o índice. Para push autorizado, confirme destino e referência. Se a reescrita também tiver autorização, proteja o valor remoto esperado com `--force-with-lease=<ref>:<sha-esperado>`.
4. Após abrir ou atualizar um PR autorizado, obtenha a ponta remota e delegue a revisão do diff e das provas de testes a um agente independente em contexto limpo. Use inspect pr NUMERO e envie assignment ao revisor. No OpenCode, /agentdevstack-pr NUMERO é o atalho para uma sessão filha. Não duplique a delegação. O revisor não delega novamente. Sem revisor, diff integral ou testes correspondentes, mantenha a revisão pendente. Confirme o SHA antes e depois. GitHub Actions é opcional e não deve ser ativado automaticamente. Respeite checks e aprovações obrigatórias existentes.
5. Classifique cada apontamento por impacto e evidência. Teste e corrija os procedentes, justifique descartes e mantenha impedimentos explícitos. Novo envio reinicia a conferência. Releia a ponta antes de concluir. Revisão automática não substitui aprovação humana exigida. Merge e deploy precisam de autorização própria.

Relate resultado, causa quando conhecida, arquivos, comandos e resultados reais, regressão protegida e pendências. Diferencie verificado, parcialmente verificado, não verificado e bloqueado.
