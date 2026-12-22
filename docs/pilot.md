# Prisma Player · piloto local

Branch codex/raynan-pilot sobre 08000c04f928dcd2c8411c81b3605ea3d64d7d8a. Projeto existente Next.js, TypeScript, npm, Vitest, PostgreSQL. Nenhuma alteração no código do aplicativo. A versão 0.1.0 acrescentou instruções a AGENTS.md e CLAUDE.md, isolamento de estado em .gitignore e quatro arquivos sob .raynan. A segunda prévia não encontrou alterações. git check-ignore confirmou o caminho de estado.

## Verificações observadas
- npm test terminou com código 0, 149 arquivos e 1.229 testes aprovados. O ambiente simulado registrou recusas de conexão local e bloqueio do script Turnstile. Isso não valida Cloudflare, autenticação real ou navegador.
- Um agente com contexto novo recebeu o bloco de entrada, consultou perfil e fluxo, encontrou eventos de reprodução e pediu definição do público da retrospectiva antes de implementar. Não verificou se havia histórico anual. Essa amostra não garante adesão de todas as ferramentas.
- Um segundo exercício em projeto temporário preservou a instrução inicial, escolheu professional, navegador mediante pedido e pt-BR. A segunda prévia ficou vazia.
- Verificação local da estrutura da skill e dos dois atalhos SKILL.md pelo quick_validate.py. O comando Markdown do OpenCode foi gravado no diretório padrão. A invocação nativa nos clientes ainda requer teste por versão.

## Lacunas e prioridades

1. O workflow .github/workflows/verify.yml roda geração de tipos, dois typechecks, lint, Vitest, build e audit. AGENTS.md cita Knip no gate. Não há etapa direta nem comando indireto nos scripts chamados. Medir baseline com a versão instalada e reconciliar diferenças antes de alterar o CI.
2. Não identifiquei execução explícita de navegador no workflow. O teste de isolamento usa sessão e banco simulados. Complementar com jornadas de teste em ambiente isolado e identidades sintéticas, incluindo perfis e erro de integração. Não há evidência de pentest.
3. Proteção de branch, revisor distinto, obrigatoriedade de checks e revalidação após push não foram verificadas no servidor. O mecanismo local não altera regras remotas.
4. Aderência do assistente depende do cliente ler as instruções. Em nova ferramenta, iniciar sessão limpa com o mesmo cenário, confirmar as fontes carregadas e registrar se houve entrevista e escopo antes de código. Manter esse ensaio separado dos testes determinísticos.
