# Regressões protegidas

## 2026-12-22 · Resposta tardia de um processo
Após uma missão ser bloqueada, retomada e novamente reservada, o processo anterior ainda podia gravar um checkpoint ou bloquear a nova execução. O ID da tarefa era estável. Agora lib/queue.mjs gera uma reserva única e lib/dispatch.mjs verifica sua identidade sob a trava de escrita. tests/dispatch.test.mjs reproduz retorno tardio de sucesso e de erro.

## 2026-12-22 · Mudança de perfil durante o acompanhamento
A proteção da fila comparava somente a descrição das missões. Alterar o perfil durante a busca de modelos permitia reservar com outras preferências. lib/watch.mjs confere o perfil e o prazo antes de reservar. tests/watch.test.mjs simula alteração entre seleção e reserva.
