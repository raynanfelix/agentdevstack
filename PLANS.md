# Plano e especificação aprovada | Raynan Engineering
Objetivo: instalar perfil portátil e verificável em projetos novos e existentes. Node 22+, ESM sem pacotes externos. Preservar arquivos e privilégios. O Prisma tem CI com Vitest sem etapa Knip explícita. Riscos: sobreposição de escrita, perda de contexto, aprovação sem prova e custo.
- [x] Pesquisa e matriz 01–21 em docs. Verificar fontes e distinguir limites.
- [x] lib/queue.mjs e tests/queue.test.mjs. Rodar node --test antes e depois para dependências, retomada e conflitos.
- [x] lib/gate.mjs e tests/gate.test.mjs. Bloquear crítico, ausência de evidência e alteração posterior.
- [x] CLI e instalação via skill. Provar reinstalação, atualização, preservação e reversão com node --test em temporários.
- [x] Revisar em contexto independente e testar piloto existente, sem publicação, gastos ou alteração do produto.

Resultado da versão local 0.1.0 em docs/pilot.md. Limites e dependências externas em docs/spec.md.
## 0.2 · Orquestração e publicação privada
- [x] Executor de ondas com limites, perfil, modelo gratuito detectado, subprocesso sem shell, timeout, interrupção, checkpoints e revisão separada. Testar sucesso, erro 429 e dependências.
- [x] Diagnóstico, navegador local e configuração inicial opcionais em módulos independentes com testes isolados. Sem credenciais ou automações externas implícitas.
- [x] Documentar operação, mapa visual, limites reais e resultados. Rodar npm run check. Publicar somente no remoto privado confirmado e conferir SHA e README.

Validação local do núcleo 0.2 com 47 testes. Consulta externa de modelo interrompida por cota HTTP 429. O coordenador nativo concluiu duas tarefas em paralelo na pasta temporária. O executor CLI de pareceres não altera código por conta própria.

## 0.3 · Entrega no aplicativo nativo
Aprovação de continuidade do proprietário. O OpenCode já mantém sessões. Evitar duplicar agentes ou criar serviços. A versão 0.2 tem consultas textuais, leitura estática de MCP e uma asserção de navegador.
- [x] lib/register.mjs e CLI para Build, revisão com Plan, testes de scripts e conferência de mudanças. Não publicar código de terceiros ou liberar por consenso.
- [x] lib/browser.mjs para ações declarativas em aplicação local, com dados sintéticos e evidência sem conteúdo.
- [x] Conferir MCP via OpenCode sob pedido e checks de PR somente leitura. Bloquear falta de prova. GitHub retornou 403 ao consultar regras da branch privada.
- [x] Testes de regressão, revisão do diff, atualização privada e documentação de limites.

Versão 0.3 validada localmente com 52 testes e exercício do OpenCode 2.4.3 em projeto descartável. A sessão de Plan foi somente leitura. Não há proteção remota comprovada nem execução remota da suíte nesta atualização.

## 0.3.1 · Revisão de PR pelo agente
Actions desativado por escolha do dono. Remover workflow de PR do Raynan, manter CI opcional e preservar regras de outros projetos. Ajustar inspect, atalhos e guias. Sem checks externos, exigir revisão independente local e preservar pedidos de alteração e checks falhos. Provar com fixtures, suíte completa e leitura remota.

## 0.4.0 — instalação
O registro exige clone manual. Encapsular clone e atualização rápida de main, detectar clientes e reutilizar register. Proteger alterações locais e manter projetos intactos. Validar instalação limpa, repetição, atualização, remoção e conflitos em perfis temporários.
