---
name: agentdevstack
description: Preparar, diagnosticar, atualizar ou remover o AgentDevStack em projeto novo ou existente. Usar para agentdevstack, troca de perfil e configuração da rotina de engenharia, não para toda alteração de produto.
---

Use o diretório raiz confirmado do projeto como cwd. O pacote local fica em ~/.agentdevstack-cli por padrão. Resolva o caminho de agentdevstack.mjs antes de executar. Não use scripts do projeto durante o inventário.

1. Leia as regras locais. Execute node "$HOME/.agentdevstack-cli/agentdevstack.mjs" doctor --skills e examine manifestos, CI, arquitetura e status Git. Compare comandos reais de lint, tipos, testes, regressão, build, navegador, segurança, dependências e observabilidade. Liste lacunas com evidência, impacto e correção sugerida. Confira no host os plugins, MCPs, skills e limites ativos. Um nome em disco não confirma acesso.
2. Leia o perfil em .agentdevstack/profile.json e as preferências pessoais em ~/.config/agentdevstack/profile.json se existirem. O projeto tem precedência. Siga a entrevista abaixo, sem repetir escolhas já dadas. Se o pedido for apenas explicar, diagnosticar ou consultar pendências, responda sem iniciar a configuração.
3. Execute node "$HOME/.agentdevstack-cli/agentdevstack.mjs" setup complete budget=quality language=pt-BR substituindo modo e opções pelos valores escolhidos. Para custom acrescente modules=agents,review,design com os módulos escolhidos. update mantém opções. remove preserva estado local. São prévias. Confira a lista de caminhos e aplique somente a operação solicitada repetindo com --apply ao final. Repetição da prévia deve retornar lista vazia. Em conflito pare a escrita e preserve o conteúdo humano.
4. Leia .agentdevstack/workflow.md e .agentdevstack/engineering.md. Configure os controles da stack dentro do escopo autorizado, usando ferramentas instaladas antes de propor dependências. Em projeto vazio descubra a intenção e escolha a stack antes de gerar aplicação. Não trate instalação como prova de testes. Em tarefas longas consulte docs/queue.md do pacote e reserve ondas reais. Antes de aprovação consulte docs/gate.md. Se faltar ambiente, explicite pendências.
5. Entregue efeito em linguagem simples, inventário e links de arquivos alterados, riscos, resultados observados e próximos passos. Ao atualizar o setup, use o pacote local revisado, preserve personalizações e nunca faça pull, push, deploy ou agendamento automaticamente.

## Como guiar a pessoa

Use a conversa no idioma dela. Mostre o nome e caminho do projeto e o que já encontrou. Quando algo estiver em aberto, use caixas de escolha do aplicativo ou uma lista curta. Não transfira comandos de terminal, nomes internos, códigos de aprovação ou edição de arquivos ao usuário se puder fazer a operação.

- Projeto configurado: descreva o perfil atual e ofereça manter e atualizar, mudar preferências, consultar pendências ou sair. Atualizar só a ferramenta não atualiza o projeto. Preserve opções não mencionadas. Não reinicie a entrevista para uma tarefa já definida.
- Primeira configuração: descubra a intenção se ainda estiver ambígua. Apresente Essencial (qualidade e segurança, menos consumo), Profissional (produto, revisão, navegador e agentes), Completo (também diagnóstico com plano, desempenho, continuidade, design e manutenção) e Personalizado (escolha por recurso). Explique o que o perfil escolhido fará neste projeto, inclusive que controles automáticos não comprovam segurança.
- Ofereça "Usar recomendações" ou "Escolher cada detalhe". Se escolher recomendações, proponha consumo equilibrado, uma aprovação por plano, explicação adaptada, idioma da conversa e, quando ativos, uma missão por vez e navegador mediante pedido. Equivalentes internos: budget=balanced autonomy=responsible communication=adaptive agents=limited browser=request. São preferências de trabalho, não limites de cobrança. Não imponha modelo.
- Se quiser personalizar, use a tabela de docs/comecar.md. Mantenha acesso a módulos, objetivo, experiência, orçamento, autonomia, idioma, comunicação, agentes, navegador e persistência. Ofereça sessão sem gravação, projeto ou preferências pessoais quando solicitado. Na sessão não aplique alterações. Só salve preferências globais com autorização explícita. Não invente suporte da CLI para opções exclusivas da conversa.
- Resuma as escolhas e o efeito dos arquivos em português simples ou no idioma solicitado. Mostre como voltar atrás. Confirme se ainda não houver autorização. Para o plano de melhorias siga a aprovação abaixo. Ao terminar, explique o que já funciona, o que falta verificar e dê um exemplo de pedido útil ao projeto. Inclua detalhes técnicos e caminhos em uma seção separada.

## Project Onboarding · perfil completo

Se o setup retornar onboarding, leia docs/onboarding.md do pacote. Se houver bloqueio, informe o que já foi gravado e resolva a causa. Se houver plano, explique controles, lacunas, alternativas, riscos, custo, esforço, arquivos e limites. Aguarde aprovação explícita do plano antes de usar onboard apply ID. Não se autoaprove. Em retomada, consulte onboard report e queue list. Execute as missões aprovadas até obter evidências ou bloqueio concreto. Não instale Docker, não execute scripts que dependam dele nem use produção. Mantenha pendências visíveis quando faltar alternativa local. Conclua com onboard check e relatório antes/depois.

## Operação

- No diagnóstico inclua inspect health, inspect tools e bootstrap (prévia). Não abra conexões MCP só porque existem entradas no inventário.
- Para distribuir implementação, leia docs/dispatch.md no pacote. Confirme suporte a subagentes antes de reservar. Use dispatch native N, delegue cada pacote uma vez e confira testes e diff antes de queue done. Sem delegação, informe execução sequencial. dispatch opencode e watch enviam missões a terceiros e exigem autorização específica.
- Em interface local autorizada use browser com URL e texto de aceite. Leia docs/browser.md para os limites. Para conferir um PR solicitado use inspect pr NUMERO. Para monitoramento consulte docs/inspect.md e respeite os limites escolhidos.

- No OpenCode use /agentdevstack-build para edição e testes no projeto e /agentdevstack-review em contexto separado para parecer. Consulte docs/native.md e gate status. A retomada é do próprio cliente. Não use o executor textual para editar código. Para jornada local consulte browser --steps em docs/browser.md. inspect mcp pode iniciar integrações, use apenas sob pedido.

- GitHub Actions é opcional. Após criar ou atualizar PR autorizado, o coordenador inicia uma revisão independente no aplicativo para o SHA atual. Consulte docs/native.md. O revisor nunca se delega de novo. Sem capacidade nativa ou provas, registre pendência.
