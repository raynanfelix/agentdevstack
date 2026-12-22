# Plano e especificação aprovada | Raynan Engineering
Objetivo: instalar perfil portátil e verificável em projetos novos e existentes. Node 22+, ESM sem pacotes externos. Preservar arquivos e privilégios. O Prisma tem CI com Vitest sem etapa Knip explícita. Riscos: sobreposição de escrita, perda de contexto, aprovação sem prova e custo.
- [x] Pesquisa e matriz 01–21 em docs. Verificar fontes e distinguir limites.
- [x] lib/queue.mjs e tests/queue.test.mjs. Rodar node --test antes e depois para dependências, retomada e conflitos.
- [x] lib/gate.mjs e tests/gate.test.mjs. Bloquear crítico, ausência de evidência e alteração posterior.
- [x] CLI e instalação via skill. Provar reinstalação, atualização, preservação e reversão com node --test em temporários.
- [x] Revisar em contexto independente e testar piloto existente, sem publicação, gastos ou alteração do produto.

Resultado da versão local 0.1.0 em docs/pilot.md. Limites e dependências externas em docs/spec.md.
