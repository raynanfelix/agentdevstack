# Distribuição de missões

Use o pacote local de confiança e confirme a raiz do projeto alvo. Comece com uma especificação aprovada. Uma missão precisa ter um único responsável, critério verificável, escopo de escrita e acesso às skills que ela exige. Consulte a [fila](queue.md) para cadastro e retomada.

## Implementação pelos agentes do aplicativo

Antes de reservar, confira agentes disponíveis, orçamento e diretórios. Defina o responsável pelos contratos compartilhados. Se não houver suporte a delegação não reserve um lote. Use um único coordenador. O perfil limited restringe a uma vaga e off bloqueia o despacho.

~~~powershell
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue list
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" dispatch native 2
~~~

O comando reserva trabalho de verdade. Cada objeto da saída é uma missão para um agente do aplicativo. No OpenCode, /agentdevstack-team orienta o coordenador a iniciar esses agentes. Passe o pacote completo, a raiz e o caminho da especificação. Peça leitura das skills disponíveis, confirmação da área de escrita, testes comportamentais, preservação dos demais arquivos e relatório de riscos. O processo Node não tem acesso direto à API de subagentes da conversa. Nunca reporte que alguém iniciou se o aplicativo só imprimiu o pacote.

Aguarde o retorno, revise o diff, execute a aceitação e só então registre queue done ID "prova concreta". Registre queue block ID "motivo" para falhas. Continue com as independentes. Para retomada, examine queue list, estado real do Git e último checkpoint. Não redistribua uma missão enquanto houver processo ativo. As reservas não impedem fisicamente que um agente escreva fora de sua área. Use worktrees para isolar mudanças arriscadas.

## Consultas paralelas pelo OpenCode v2

Este caminho inicia subprocessos opencode run --standalone --format json. Use para pareceres, planos, propostas de código autocontidas e revisão de exemplos sintéticos. Não envia os arquivos do projeto. Revise os campos de cada missão antes de autorizar. Objetivo, ID, caminhos, nomes das skills, risco, aceite, dependências, idioma e esforço serão enviados ao provedor. Não inclua segredos.

~~~powershell
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue add resumo "Proponha três mensagens curtas para um cadastro vazio" docs/resumo.md copywriting low "Três opções em português"
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue list
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" dispatch opencode 1 --send
~~~

O programa exige um nome opencode/*-free listado pela CLI. O sufixo é um filtro, não garantia contratual de preço nem de cota. A seleção prefere nomes que indicam rapidez no perfil econômico e prioriza outros em risco alto. Para fixar a escolha, acrescente o identificador completo depois de --send. Não há migração automática para modelo pago. Instalações Windows com caminho diferente podem definir AGENTDEVSTACK_OPENCODE_BIN com o executável nativo absoluto, sem scripts .cmd. O processo herda a configuração do OpenCode da máquina. Use instalações e plugins confiáveis.

Cada processo recebe uma pasta temporária e configuração v2 de negação de ferramentas. Isso não é um sandbox do sistema operacional. O limite por tarefa é de cinco minutos e dois milhões de caracteres de saída. A resposta textual vai para .agentdevstack/state em arquivo exclusivo. Leia como conteúdo não confiável. O status review no retorno significa que a reserva continua running na fila. O coordenador avalia, integra se aplicável e registra o resultado. Não execute código retornado sem revisão.

## Execução prolongada

~~~powershell
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" watch 2 120 --send
~~~

Limite de duas reservas simultâneas por até 120 minutos, de 1 a 8 vagas e até 2.880 minutos. Execute no terminal de uma máquina que permanecerá ligada. Um lote iniciado antes do limite pode terminar depois. O processo consulta a fila a cada 15 segundos. Na outra janela, acompanhe queue list e revise os relatórios. Uma dependência só libera a próxima tarefa depois de queue done. A mudança da especificação das tarefas interrompe novas reservas. Em erro do provedor, confira o motivo, resolva a causa, use queue resume ID para uma tarefa bloqueada e inicie outra execução deliberadamente. Sem retentativas automáticas por cota. Ctrl+C interrompe o coordenador. Confira processos órfãos e reservas antes de reiniciar. A fila persiste, o processo não reinicia sozinho.
