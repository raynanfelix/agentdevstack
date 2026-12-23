---
name: agentdevstack
description: Preparar, diagnosticar, atualizar ou remover o AgentDevStack em projeto novo ou existente. Usar para agentdevstack, troca de perfil e configuração da rotina de engenharia, não para toda alteração de produto.
---

Use o diretório raiz confirmado do projeto como cwd. O pacote local fica em ~/.agentdevstack-cli por padrão. Resolva o caminho de agentdevstack.mjs antes de executar. Não use scripts do projeto durante o inventário.

1. Leia as regras locais. Execute node "$HOME/.agentdevstack-cli/agentdevstack.mjs" doctor --skills e examine manifestos, CI, arquitetura e status Git. Compare comandos reais de lint, tipos, testes, regressão, build, navegador, segurança, dependências e observabilidade. Liste lacunas com evidência, impacto e correção sugerida. Confira no host os plugins, MCPs, skills e limites ativos. Um nome em disco não confirma acesso.
2. Leia o perfil salvo no projeto ou em ~/.config/agentdevstack/profile.json se disponível. Se o pedido já especificou o perfil, não repita a entrevista. No primeiro uso sem perfil, faça a entrevista em um lote de caixas nativas, com alternativa textual. Em atualização mostre preferências e ofereça manter ou mudar, respeitando pedido explícito. Pergunte modo essential (menor consumo), professional (produto, revisão, browser e agentes), complete (inclui continuidade, design, manutenção e performance) ou custom (selecione módulos). Agrupe objetivo mvp/commercial/internal/critical, experiência beginner/intermediate/advanced, budget economic/balanced/quality, autonomia conservative/responsible/extended, agents auto/limited/off, browser auto/request/off, comunicação adaptive/educational/executive/technical, idioma pt-BR/en/es e persistência sessão/projeto/global. Sessão não grava. Dados do projeto prevalecem sobre preferências pessoais. Nunca imponha modelo.
3. Execute node "$HOME/.agentdevstack-cli/agentdevstack.mjs" setup complete budget=quality language=pt-BR substituindo modo e opções pelos valores escolhidos. Para custom acrescente modules=agents,review,design com os módulos escolhidos. update mantém opções. remove preserva estado local. São prévias. Confira a lista de caminhos e aplique somente a operação solicitada repetindo com --apply ao final. Repetição da prévia deve retornar lista vazia. Em conflito pare a escrita e preserve o conteúdo humano.
4. Leia .agentdevstack/workflow.md e .agentdevstack/engineering.md. Configure os controles da stack dentro do escopo autorizado, usando ferramentas instaladas antes de propor dependências. Em projeto vazio descubra a intenção e escolha a stack antes de gerar aplicação. Não trate instalação como prova de testes. Em tarefas longas consulte docs/queue.md do pacote e reserve ondas reais. Antes de aprovação consulte docs/gate.md. Se faltar ambiente, explicite pendências.
5. Entregue efeito em linguagem simples, inventário e links de arquivos alterados, riscos, resultados observados e próximos passos. Ao atualizar o setup, use o pacote local revisado, preserve personalizações e nunca faça pull, push, deploy ou agendamento automaticamente.

## Project Onboarding · perfil completo

Se o setup retornar onboarding, leia docs/onboarding.md do pacote. Se houver bloqueio, informe o que já foi gravado e resolva a causa. Se houver plano, explique controles, lacunas, alternativas, riscos, custo, esforço, arquivos e limites. Aguarde aprovação explícita do plano antes de usar onboard apply ID. Não se autoaprove. Em retomada, consulte onboard report e queue list. Execute as missões aprovadas até obter evidências ou bloqueio concreto. Não instale Docker, não execute scripts que dependam dele nem use produção. Mantenha pendências visíveis quando faltar alternativa local. Conclua com onboard check e relatório antes/depois.

## Operação

- No diagnóstico inclua inspect health, inspect tools e bootstrap (prévia). Não abra conexões MCP só porque existem entradas no inventário.
- Para distribuir implementação, leia docs/dispatch.md no pacote. Confirme suporte a subagentes antes de reservar. Use dispatch native N, delegue cada pacote uma vez e confira testes e diff antes de queue done. Sem delegação, informe execução sequencial. dispatch opencode e watch enviam missões a terceiros e exigem autorização específica.
- Em interface local autorizada use browser com URL e texto de aceite. Leia docs/browser.md para os limites. Para conferir um PR solicitado use inspect pr NUMERO. Para monitoramento consulte docs/inspect.md e respeite os limites escolhidos.

- No OpenCode use /agentdevstack-build para edição e testes no projeto e /agentdevstack-review em contexto separado para parecer. Consulte docs/native.md e gate status. A retomada é do próprio cliente. Não use o executor textual para editar código. Para jornada local consulte browser --steps em docs/browser.md. inspect mcp pode iniciar integrações, use apenas sob pedido.

- GitHub Actions é opcional. Após criar ou atualizar PR autorizado, o coordenador inicia uma revisão independente no aplicativo para o SHA atual. Consulte docs/native.md. O revisor nunca se delega de novo. Sem capacidade nativa ou provas, registre pendência.
