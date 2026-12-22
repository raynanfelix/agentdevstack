# Decisões de engenharia para equipes humanas e agentes

Esta síntese distingue o que as fontes sustentam das decisões propostas para o perfil. Os exemplos são cenários de verificação, sem resultados medidos. A leitura histórica usa a apresentação editorial do livro de Brooks e o artigo original de Saltzer e Schroeder. As práticas contemporâneas vêm de capítulos abertos, especificações e documentação dos fornecedores.

## Divisão do trabalho e manutenção

A [edição de aniversário de The Mythical Man-Month](https://www.informit.com/store/mythical-man-month-anniversary-edition-essays-on-software-9780132119160) retoma a relação entre divisão do trabalho e integridade conceitual. Décadas depois, [Software Engineering at Google, cap. 9](https://abseil.io/resources/swe-book/html/ch09.html) descreve a revisão por pares como forma de transmitir conhecimento e preservar a legibilidade. A experiência de uma organização grande serve como referência, sem impor sua estrutura de aprovação.

**Aplicação.** Duas tarefas em arquivos distintos ainda podem disputar o significado de “pedido concluído”. Antes de paralelizar, descreva o estado final, quem define o contrato e quais decisões dependem dele. Um mantenedor deve conseguir localizar a regra, explicar seus efeitos e executar um teste que a exercite. Se a explicação depender do histórico do chat, registre a decisão junto ao projeto.

## Testes e segurança desde o desenho

O [cap. 12 sobre testes unitários](https://abseil.io/resources/swe-book/html/ch12.html) relaciona testes acoplados à implementação com o custo de refatorar. [Saltzer e Schroeder](https://web.mit.edu/Saltzer/www/publications/protection/) tratam do controle de acesso a informações compartilhadas. O [SSDF do NIST, versão 1.1](https://csrc.nist.gov/pubs/sp/800/218/final) distribui práticas de desenvolvimento seguro pelo ciclo de vida e inclui o tratamento das causas de vulnerabilidades.

**Aplicação.** Para uma exportação por organização, defina quem pode solicitar, ler e baixar o arquivo. Exercite duas organizações em dados sintéticos, incluindo permissão revogada antes do download. Compare resposta, conteúdo persistido e ausência de efeitos indevidos. Um teste de unidade cobre a decisão local. Um teste integrado confirma que o armazenamento e o servidor aplicam a mesma política. A aprovação desses casos deixa outras ameaças fora da evidência.

## Concorrência, dados e serviços remotos

O [manual de isolamento do PostgreSQL](https://www.postgresql.org/docs/current/transaction-iso.html) distingue a visibilidade por comando em Read Committed da visão estável em Repeatable Read e explica quando repetir a transação inteira por falha de serialização. A [AWS Builders’ Library](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) explica por que um timeout pode ocorrer depois do efeito remoto e como novas tentativas em várias camadas amplificam a carga.

**Aplicação.** Ao reservar a última unidade, duas leituras podem observar disponibilidade. Escolha uma operação condicional atômica para uma regra local ou uma estratégia transacional que cubra todas as linhas da regra. Verifique com sessões independentes e início coordenado. Exija uma reserva aceita e saldo zero. Confirme a semântica do banco em uso antes de transferir a solução.

Se a reserva disparar uma cobrança, o rollback local pode deixar a cobrança intacta. Persistir a intenção junto com a reserva permite retomar a entrega. Ainda é preciso deduplicar no destino ou reconciliar o resultado ambíguo. Simule a perda da resposta após o aceite e reinicie o consumidor. Verifique o efeito final por identificador estável. Sem garantia de deduplicação, suspenda o reenvio automático até esclarecer o resultado.

## Desempenho, escala e operação

O livro Site Reliability Engineering propõe observar [latência, tráfego, erros e saturação](https://sre.google/sre-book/monitoring-distributed-systems/) e descreve [controle de sobrecarga](https://sre.google/sre-book/handling-overload/). O [SRE Workbook sobre canários](https://sre.google/workbook/canarying-releases/) trata da comparação entre uma versão candidata e um controle antes de ampliar a exposição.

**Aplicação.** Repita a mesma carga com distribuição realista de tamanhos, concorrência e chaves populares. Separe cache frio e quente, respostas válidas e erros. Registre vazão útil, percentis de latência, tamanho das filas e recurso saturado. Uma resposta de erro rápida pode melhorar a média enquanto menos usuários concluem a tarefa. Aumente a carga em ambiente autorizado e observe também a recuperação após reduzi-la. Um ensaio local não estima sozinho a capacidade em produção.

Antes de publicar, defina qual deterioração interrompe a expansão, o período mínimo de observação e como reverter. Baixo volume pode tornar a comparação inconclusiva. Confirme que o binário anterior ainda lê os dados gravados pelo novo. Se houver incompatibilidade, separe expansão de esquema, transição de leitores e remoção posterior.

## Produto, usabilidade e acessibilidade

O [manual do GOV.UK](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing) explica como observar participantes executando tarefas. A [WCAG 2.2](https://www.w3.org/TR/WCAG22/) oferece critérios verificáveis de acessibilidade. O [relato do encontro sobre experimentos controlados](https://www.microsoft.com/en-us/research/wp-content/uploads/2020/07/2019-FirstPracticalOnlineControlledExperimentsSummit_SIGKDDExplorations.pdf#page=1) discute desafios práticos de medir efeitos de mudanças em produtos digitais.

**Aplicação.** Para encurtar um cadastro, defina conclusão válida por pessoa elegível e acompanhe duplicidades e abandono. Observe onde participantes hesitam sem indicar o botão esperado. Verifique teclado, foco visível, mensagens de erro e preservação de dados após falha. Uma sessão revela dificuldades e orienta hipóteses. Para atribuir uma variação de conversão à alteração, planeje comparação controlada, unidade de alocação e critérios de análise antes de observar resultados. Não extrapole uma inspeção automatizada para conformidade integral.

## Git, revisão automatizada e versão examinada

O [manual de git push](https://git-scm.com/docs/git-push) descreve a proteção por valor esperado da referência remota. O GitHub associa [revisões a commit_id](https://docs.github.com/en/rest/pulls/reviews) e [execuções de checks a head_sha](https://docs.github.com/en/rest/checks/runs). A [configuração do Copilot](https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/configure-code-review) distingue a revisão automática inicial da revisão a cada novo envio.

**Aplicação.** Depois de um push autorizado, confirme o SHA remoto do PR e identifique a versão examinada por cada revisor exigido. Um comentário antigo continua relevante até ser triado, mas não prova revisão da correção. Para CI que valida um merge temporário, confirme a relação entre o commit testado, a base e a ponta atual. Preserve a distinção entre execução bem-sucedida, comentários recebidos e aprovação humana. Releia a ponta ao encerrar e invalide as evidências afetadas por novos commits.

O [roteiro operacional](../skill/references/engineering.md) transforma essas decisões em verificações reproduzíveis.
## Orquestração e portabilidade

O [relato da Anthropic sobre sessões longas](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) separa preparação inicial e progresso incremental. Daí a escolha de checkpoints recuperáveis e critérios de aceitação ligados a tarefas. O [pstack](https://github.com/backnotprop/pstack) separa coordenação de modelos, distribuição e comparação de soluções. Neste pacote a escolha de modelo permanece no host, incluindo opções gratuitas disponíveis. Não há premissa de um provedor melhor para todas as tarefas.

A [especificação Agent Skills](https://agentskills.io/specification) e a [documentação de skills do Codex](https://developers.openai.com/codex/skills/) motivam um ponto de entrada curto com referências sob demanda. O [Claude Code](https://code.claude.com/docs/en/skills) documenta a invocação de skills, enquanto o OpenCode distingue [comandos](https://opencode.ai/docs/commands/) de [skills](https://opencode.ai/docs/skills/). Escolhemos o comando global para oferecer a entrada com barra no OpenCode. As [regras do Cursor](https://cursor.com/docs/context/rules) variam entre superfícies. Um arquivo presente em disco não prova que cada aplicativo o leu.

## Correspondência com competências locais

Antes de aplicar qualquer skill, confira sua descrição e instruções na instalação efetiva. Para compatibilidade, preserve Superpowers como processo do projeto e use pstack quando complementar. Para refatorar por coesão, untangle-codebase ajuda a encontrar partes que mudam juntas. Para custo de contexto e sequência, consulte principle-guard-the-context-window e principle-sequence-verifiable-units. Para transformar aprendizado em proteção, consulte principle-encode-lessons-in-structure. Para criar outra competência, use skill-creator. Não acione uma refatoração global só porque encontrou um problema pontual.
