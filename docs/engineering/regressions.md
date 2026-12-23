# Regressões protegidas

## 2026-12-22 · Resposta tardia de um processo
Após uma missão ser bloqueada, retomada e novamente reservada, o processo anterior ainda podia gravar um checkpoint ou bloquear a nova execução. O ID da tarefa era estável. Agora lib/queue.mjs gera uma reserva única e lib/dispatch.mjs verifica sua identidade sob a trava de escrita. tests/dispatch.test.mjs reproduz retorno tardio de sucesso e de erro.

## 2026-12-22 · Mudança de perfil durante o acompanhamento
A proteção da fila comparava somente a descrição das missões. Alterar o perfil durante a busca de modelos permitia reservar com outras preferências. lib/watch.mjs confere o perfil e o prazo antes de reservar. tests/watch.test.mjs simula alteração entre seleção e reserva.

## 2026-12-22 · Contagem de MCP ao vivo
A leitura global de palavras em lib/inspect.mjs contava uma URL terminada em /connected e uma negação como conexão. O parser passou a reconhecer o campo de estado da linha e a indicar formato desconhecido. tests/inspect.test.mjs cobre URL e mensagem ambígua.

## 2026-12-22 · Entrada de formulário em erro
A mensagem original de JSON.parse podia incluir parte do texto fornecido. lib/browser.mjs devolve um erro sem o conteúdo do cenário. tests/browser.test.mjs protege a omissão da entrada inválida.
