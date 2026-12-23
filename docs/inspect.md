# Diagnóstico e manutenção

Execute na raiz de um projeto confiável.

| Comando | Resultado e limite |
|---|---|
| node "$HOME/.agentdevstack-cli/agentdevstack.mjs" doctor --skills | Nomes de skills, scripts, manifestos e sinais de ferramentas sem menção direta no CI |
| node "$HOME/.agentdevstack-cli/agentdevstack.mjs" inspect health | Lacunas em scripts JS/TS, sinais de testes e lint Python e workflows GitHub. A leitura textual requer confirmação |
| node "$HOME/.agentdevstack-cli/agentdevstack.mjs" inspect tools | Presença de executáveis, catálogo local de modelos e quantidade de MCPs configurados ou desativados. Não inicia servidores. Apenas JSON estrito, sem garantia de conexão, custo ou permissão |
| node "$HOME/.agentdevstack-cli/agentdevstack.mjs" inspect pr 12 | Lê origin do GitHub e consulta duas vezes o SHA com gh autenticado. Informa arquivos, revisões, checks e bloqueios. Não publica, não aprova e não faz merge |
| node "$HOME/.agentdevstack-cli/agentdevstack.mjs" monitor health 3 300 | Três diagnósticos locais, primeiro imediato, demais após cinco minutos cada |
| node "$HOME/.agentdevstack-cli/agentdevstack.mjs" monitor pr 3 300 12 | Verifica o PR 12 até três vezes e para ao detectar impedimento |

monitor requer o módulo maintenance. Aceita de 1 a 2.880 medições com intervalos de 60 a 86.400 segundos. Salva resultados em .agentdevstack/state e depende do processo aberto. Nenhuma tarefa de sistema é criada. Use Ctrl+C para parar. Se o número de um PR estiver errado, interrompa e verifique a origem antes de consultar novamente.

A ausência de checks opcionais não bloqueia. A inspeção devolve assignment com o SHA e a missão do revisor. Ela reprova checks falhos ou pendentes, head instável, retorno parcial de arquivos, pedidos de alteração e aprovação sem referência à revisão correta. A saída de inspect pr é informativa, leia blockers mesmo quando o comando sai com código zero. A ausência de blockers não avalia a lógica do código. Revise o diff completo da ponta e as permissões de merge no GitHub. Se a CLI não devolver o SHA da revisão, o resultado continuará pendente. Após qualquer novo envio, repita a avaliação.

## Conexões do OpenCode

`node "$HOME/.agentdevstack-cli/agentdevstack.mjs" inspect mcp` pede a `opencode mcp list --standalone` o estado do projeto atual. Ao contrário de inspect tools, a execução pode iniciar integrações configuradas. Use em projetos confiáveis e quando autorizado. Não imprime URLs, nomes, credenciais ou mensagens brutas. empty indica ausência de servidores nessa instância. reported conta as etiquetas connected e disconnected. unknown significa formato não reconhecido. Isso não verifica permissões nem exercita uma operação MCP.

A CLI apenas prepara a missão. O coordenador do aplicativo inicia o revisor. O campo review representa aprovação remota ausente ou desatualizada. Um parecer local não falsifica a aprovação no GitHub. Quando o projeto não exige aprovação remota, use a evidência local do SHA correto para decidir se a revisão técnica terminou. Nunca ignore pedido de alteração, conflito ou regra obrigatória do servidor.
