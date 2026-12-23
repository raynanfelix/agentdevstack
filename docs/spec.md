# Especificação mestra e critérios de aceite

A matriz registra o desenho de 0.1. Para 0.2, veja o [guia atualizado](../README.md), a [orquestração](dispatch.md), o [monitoramento](inspect.md), o [navegador](browser.md) e a [preparação de controles](bootstrap.md).

O pedido é transformar intenção em produto sustentável, com pouca supervisão repetitiva. Este mapa separa controles executáveis (CLI), procedimentos dependentes de um agente (fluxo) e capacidades que requerem integração externa (host). A seleção de um perfil não certifica a entrega.

| Decisão | Como funciona | Como conferir |
|---|---|---|
| 01 Julgamento | Fluxo. Investigar a premissa, oferecer alternativas, registrar divergência e executar a decisão | Um pedido de migração começa pelo problema e por comparação de custo e impacto |
| 02 Autonomia | Fluxo. Uma aprovação por especificação, decisões reversíveis locais e retorno por mudança de risco, custo ou escopo | Bloquear só dependentes de uma autorização |
| 03 Produto | Fluxo. Pesquisar a jornada e oportunidades, também o caso de pouca informação | Retrospectiva considera público, histórico, privacidade, compartilhamento e falta de dados |
| 04 Manutenção | Fluxo e doctor. Preferir módulos coesos, extrair serviços por evidência e proteger regras com testes | Outro mantenedor encontra o contrato, reproduz um erro e verifica correção sem ler o chat |
| 05 Segurança | Fluxo e gate. Prevenção, mínimos privilégios, camadas, autorização por operação, melhoria contínua e recuperação | Alto e crítico bloqueiam. Sem dispensa para crítico. Registro local não autentica revisores |
| 06 Equipe | queue reserva ondas por dependências e caminhos. Host inicia agentes, não a fila | Reservas simultâneas não compartilham escopo de escrita declarado |
| 07 Configuração | CLI e entrevista nativa da skill, quatro modos | Troca preserva regras preexistentes. Repetição não modifica nada |
| 08 Descoberta | doctor lista nomes locais. Host confirma skills, plugins, MCP e recursos ativos | Distinguir ferramenta instalada de chamada executada |
| 09 Custo | Perfil e fluxo. Seleção por impacto, incerteza e esforço. Sem preferência fixa de modelo | Limite não observável é informado. Cobranças exigem autorização |
| 10 Continuidade | CLI persiste estado e checkpoints. Executor persistente depende do host | Retomar sem perder escopo ou duplicar execução |
| 11 Qualidade | run executa scripts npm escolhidos. Roteiro de engenharia escolhe as verificações por risco | Erro e mudança na árvore invalidam a aprovação |
| 12 UX | Fluxo. Pesquisa, direção visual, estados, acessibilidade e navegador quando aplicável | Descrever a execução real ou a pendência |
| 13 Escala | Fluxo. Orçamento de latência, vazão útil, saturação e recuperação | Comparar mesma carga, ambiente e distribuição |
| 14 Dados | Fluxo. Invariantes, concorrência, migração compatível, privacidade, falhas de integração | Testar reentrega, isolamento e restauração em dados de teste |
| 15 Git | Fluxo e gate local. Conferir ponta de PR e checks após push autorizado | PR novo exige nova revisão. Proteção de branch e CI dependem do repositório remoto |
| 16 Aprendizado | Preferências pessoais, perfil local, docs de engenharia, estado de execução | Evitar que um defeito recorrente dependa só de memória textual |
| 17 Comunicação | Fluxo. Explicação leiga seguida de detalhes técnicos e links | Localizar arquivos, testes, riscos e limites em uma leitura |
| 18 Rotinas | Host. Preparar proposta com frequência, limites, dono e cancelamento | Somente agendar com autorização e confirmar o registro no agendador |
| 19 Distribuição | CLI pública, registro local e guias portáteis | Checar manifesto, prévia, reversão e arquivos de entrada |
| 20 Piloto | Testes Node em temporários e Aplicativo SaaS em branch separada | Comparar conteúdo humano, checar Git, rodar suíte, simular novo chat |
| 21 Preferências | Perfil pessoal completo em pt-BR. Sem telemetria no núcleo | Consultar profile.json e configuração global, sem segredos |

## Decisões de implementação

Usar um único comando com subcomandos reduz duplicação entre adaptadores. O projeto depende de Node e Git, sem SDK de IA. A escolha reduz a superfície de instalação e exige um host para deliberar e iniciar agentes. O perfil global é lido pela skill. A CLI direta usa somente opções explícitas e perfil do projeto. O contrato de instalação v1 aceita texto UTF-8 e trata edições nos trechos administrados como conflito. Uma remoção não apaga relatórios ou arquivos humanos.

O limite de confiança é a máquina local e seu operador. Para aprovação organizacional, use identidades distintas e CI protegido em infraestrutura autorizada. A fila não isola processos. O manifesto previne conflitos acidentais, não autentica um repositório malicioso. Em checkout desconhecido revise o conteúdo antes de aplicar ou executar scripts.

## Procedimento para trabalhos longos

Crie uma especificação local com objetivo, jornada, premissas, alternativas e motivo, requisitos essenciais e opcionais, fora de escopo, risco de dados, modelo de permissões, custo permitido, critérios observáveis, comandos e reversão. Após aprovação, distribua por contratos. Anexe ao item da fila o caminho da especificação, papel, caminhos de escrita, skill, orçamento, dados permitidos e prova esperada. Reserve uma onda, confira slots e envie uma missão por reserva. Continue itens independentes. Antes de encerrar a sessão registre o checkpoint com branch, revisão, resultado, arquivos e próxima ação. Após reinício confirme processos anteriores e Git. Não invente que o trabalho continuou sem executor.

Para manutenção, proponha diagnóstico semanal de dependências e falhas de CI, revisão mensal de custos, disponibilidade e arquitetura, e revisão de causa após incidente. Prefira relatórios locais. Cada rotina precisa de identificador, frequência, fuso, autorização, limite de duração, exclusão mútua, tentativas, destino e forma de desativação. Sem agendamento confirmado, mantenha o estado como proposta.
