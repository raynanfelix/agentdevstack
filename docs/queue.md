# Fila local

Execute na raiz do projeto alvo. Exemplo ilustrativo com duas vagas.

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue add api "Validar pedidos" src/api,tests/api test-driven-development medium "Pedidos inválidos retornam 400"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue add guia "Explicar erros" docs writing-plans low "Incluir exemplo de erro"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue add revisao "Revisar contrato" reports code-review high "Conferir exemplo e resposta" api,guia
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue wave 2
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue checkpoint api "Teste falhou como esperado. Implementar validação"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue list
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue resume api
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue block guia "Aguardando exemplo"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue resume guia
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue wave 2
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue done api "node --test tests/api/pedido.test.mjs passou, 3 casos"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue done guia "Exemplo conferido contra a resposta local"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue wave 2
```

Cada add recebe ID único, objetivo, caminhos de escrita relativos, skills, risco, critério de aceite e opcionalmente IDs de dependências já cadastradas. Use low, medium, high ou critical para o risco. Separe listas por vírgula sem espaços. Use caminhos literais sem curingas, links ou segmentos de diretório atual ou pai. Declare todas as escritas previstas.

wave reserva tarefas em ordem de cadastro e devolve apenas as novas delegações. O limite total por chamada inclui tarefas em execução e assume duas vagas por padrão. Caminhos iguais ou aninhados conflitam mesmo com caixa diferente. Só dependências concluídas liberam trabalho. Use um único coordenador por fila. A trava protege cada operação separadamente. A fila não registra a identidade do agente responsável. O coordenador distribui cada item a um único agente, confere habilidades, risco e autorização e revisa o resultado. A fila não executa agentes, não fiscaliza escritas e não autentica evidências. Registre em done apenas resultados reais.

A fila revalida os caminhos antes de reservar ou retomar uma tarefa. O agente ainda precisa conferir o destino antes de escrever, pois a árvore pode mudar depois da reserva. Após interrupção, consulte list e confirme que o agente anterior parou antes de redistribuir. resume em tarefa ativa preserva a reserva e retorna o último checkpoint. block libera a vaga e o escopo. Após resolver o impedimento, resume devolve a tarefa bloqueada à espera de outra wave. Confira alterações concorrentes antes de continuar.

O estado local fica em `.agentdevstack/state/queue.json`. Evite segredos. A gravação substitui o arquivo por renomeação. Se houver colisão no diretório queue.json.lock, aguarde e consulte list. Em caso de encerramento abrupto da CLI durante a gravação, confirme que nenhum processo usa a fila antes de remover manualmente apenas o diretório vazio de trava. Temporários órfãos não contam como estado.

Na versão 0.2 cada wave gera um identificador por reserva. A integração OpenCode confere a reserva dentro da trava antes de registrar o resultado. Para despachar um lote, consulte [distribuição](dispatch.md) e não reserve novamente a mesma onda.
