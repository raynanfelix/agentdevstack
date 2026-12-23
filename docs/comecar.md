# Comece por uma tarefa

O AgentDevStack ajuda seu assistente a planejar, executar e conferir mudanças. Você pode usá-lo pelo chat. Os comandos técnicos continuam disponíveis para quem quiser automatizar o trabalho.

## Primeiros cinco minutos

1. **Instale no computador** seguindo a [instalação rápida](../README.md#instalação-rápida-pelo-github). Se já instalou, pule esta etapa.
2. **Abra o projeto certo**. É a pasta que contém os arquivos do aplicativo. Em um projeto novo, abra a pasta vazia que vai receber o trabalho. Se tiver três aplicativos, configure um por vez.
3. **Escolha chat ou terminal**. No chat, peça “Use AgentDevStack e configure este projeto comigo”. No Codex use `$agentdevstack`. No OpenCode ou Claude Code experimente `/agentdevstack`. No Capy peça a skill pelo nome, caso ela esteja instalada no seu perfil.
4. **Confira as escolhas**. Se não souber qual opção selecionar, siga as recomendações abaixo. Confira a pasta antes de confirmar. A configuração afeta instruções e preferências locais. Um plano de melhorias em um projeto existente exige aprovação separada.
5. **Comece uma tarefa real**. Peça “Mostre o que falta para o cadastro funcionar do começo ao fim. Explique o plano antes de mudar o código”. Ao terminar, peça o resultado dos testes, o que ainda falta e como conferir a mudança.

### Se preferir o terminal

Na pasta do projeto, execute:

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" guide
```

Para experimentar o perfil Profissional em um projeto sem configuração, digite **2**, pressione Enter, escolha **1** para usar as recomendações e confirme com **sim**. Para um projeto existente que precisa de melhorias, comece com **3**. Se já estiver configurado, o primeiro menu muda e oferece manter ou alterar suas escolhas. Digite **0** para cancelar.

O guia mostra o que vai mudar. Após salvar, abra uma conversa nova. Se aparecer um plano, peça ao agente para explicar os riscos e o custo de cada melhoria. Se aparecer um bloqueio, peça para explicar a causa antes de tentar novamente.

## Qual perfil escolher?

| Perfil | Exemplo de uso | O que você recebe |
| --- | --- | --- |
| Essencial | Ajustar uma tela em um computador modesto | Instruções de qualidade, segurança e verificação |
| Profissional | Criar uma funcionalidade e conferir a experiência | Essencial, planejamento de produto, revisão, navegador e agentes |
| Completo | Assumir um aplicativo que já tem usuários | Profissional, desempenho, continuidade, design, manutenção e plano de melhorias em projetos reconhecidos |
| Personalizado | Usar revisão e testes visuais sem delegar | Base essencial e os módulos que escolher. O diagnóstico completo é exclusivo do perfil Completo |

**Usar recomendações** mantém o consumo equilibrado, uma aprovação por plano e explicações adaptadas. Quando habilitados, a preferência é reservar uma missão por vez e perguntar antes de usar o navegador. Se quiser evitar totalmente esses recursos, escolha Desativar. Essas preferências orientam o assistente e não impõem um teto de cobrança. Uma aprovação não autoriza gastos, publicação, exclusão de dados ou mudanças em produção.

## Todas as preferências

O menu está em português. O idioma escolhido orienta as respostas do assistente. O modo detalhado só pergunta sobre os recursos ativos. A última coluna serve para quem configura pela CLI.

| Escolha | Como decidir | Opções técnicas |
| --- | --- | --- |
| Consumo | Economizar para tarefas simples, equilibrar no dia a dia, priorizar qualidade para problemas difíceis | budget = economic, balanced, quality |
| Autonomia | Conferir cada etapa, aprovar o plano uma vez ou delegar mais decisões dentro do escopo | autonomy = conservative, responsible, extended |
| Idioma | Português, inglês ou espanhol | language = pt-BR, en, es |
| Explicação | Adaptada, resumo de impacto, detalhes técnicos ou aula passo a passo | communication = adaptive, executive, technical, educational |
| Equipe | Divisão automática, uma missão por vez ou sem delegação | agents = auto, limited, off |
| Navegador | Quando aplicável, perguntar antes ou desativar | browser = auto, request, off |
| Tipo de produto | Protótipo, comercial, interno ou operação crítica | product = mvp, commercial, internal, critical |
| Experiência | Iniciante para explicar os termos, intermediária ou avançada | experience = beginner, intermediate, advanced |
| Onde guardar | O guia grava no projeto. Pelo chat você também pode pedir uma simulação sem gravar ou definir preferências pessoais | sessão, projeto ou perfil pessoal |

No Personalizado, escolha os números separados por vírgulas. Produto ajuda a entender o pedido. Revisão confere o trabalho. Navegador testa a interface. Agentes dividem tarefas. Desempenho mede lentidão. Continuidade ajuda a retomar. Design avalia a experiência. Manutenção planeja melhorias ao longo do tempo.

## O que pedir no chat

| Quero… | Exemplo de pedido | Detalhes |
| --- | --- | --- |
| Entender o projeto | “Que ferramentas e integrações temos e onde faltam testes?” | [Diagnóstico](inspect.md) |
| Melhorar um aplicativo existente | “Explique o plano por prioridade e mostre o que precisa da minha aprovação.” | [Plano de melhorias](onboarding.md) |
| Preparar verificações | “Veja quais testes locais podemos adicionar sem instalar nada.” | [Controles iniciais](bootstrap.md) |
| Testar uma tela | “Confira o formulário no navegador local usando dados de teste.” | [Navegador](browser.md) |
| Organizar trabalho longo | “Divida a entrega em tarefas e salve onde parou.” | [Fila](queue.md) |
| Trabalhar em equipe | “Distribua o que for independente e evite editar os mesmos arquivos.” | [Delegação](dispatch.md) |
| Conferir uma entrega | “Mostre os testes executados e peça uma segunda revisão.” | [Evidências](gate.md) |
| Revisar um pedido de alteração no GitHub | “Revise o PR 12 no projeto atual sem publicar comentários.” | [Revisão](native.md) |
| Acompanhar pendências | “Confira a situação do projeto três vezes com intervalo de cinco minutos.” | [Monitoramento](inspect.md) |

Os recursos dependem das permissões e ferramentas disponíveis. O agente deve informar se algo não foi executado. Não há serviço permanente em segundo plano.

## Atualizar sem perder suas escolhas

1. Para atualizar a ferramenta neste computador, siga [Atualizar as integrações globais](../README.md#primeiros-passos).
2. Em cada projeto que quiser atualizar, abra o guia e escolha **Atualizar este projeto mantendo as escolhas**. No chat, peça “Atualize as instruções deste projeto e preserve minhas preferências”.
3. Quer trocar de perfil? Escolha **Trocar perfil ou preferências**. Confira as mudanças antes de salvar.

Para retirar o setup de um projeto, peça “Mostre o que seria removido apenas deste projeto”. A prévia é `remove` e a confirmação é `remove --apply`. O estado de trabalho é preservado. Remover atalhos do computador é outra operação, descrita no README.

## Se algo der errado

- **O atalho não aparece**. Abra outra sessão e peça a skill pelo nome. Se ainda não funcionar, use o guia no terminal e confira se o assistente lê AGENTS.md ou CLAUDE.md.
- **O terminal não encontra o arquivo**. Confira se instalou a ferramenta com o mesmo usuário do computador. Use o instalador do GitHub. O pacote não é distribuído pelo registro npm.
- **Apareceu um conflito**. Preserve as alterações existentes. Peça ao agente que compare os arquivos e explique como reconciliá-los.
- **O diagnóstico terminou com pendências**. Isso é esperado enquanto houver tarefas sem verificação. Pergunte “O que já foi comprovado e o que falta para concluir?”.
