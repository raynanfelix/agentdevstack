# Raynan Engineering 0.1.0

Ferramenta local de preparação de projetos e coordenação de agentes. Requer Node 22+ e Git. Sem instalação de dependências para o núcleo. A [matriz de escopo](docs/spec.md) mostra a diferença entre comandos, orientações para o agente e recursos externos. Leia também a [pesquisa](docs/research.md).

## Primeira utilização

Em um chat novo no OpenCode ou Claude Code, use /setup-raynan. No Codex use $setup-raynan ou peça para configurar o projeto com Raynan Engineering. Se o cliente não descobrir a skill, abra skill/SKILL.md do pacote como instrução. Informe se prefere alterar o perfil ou manter as escolhas. Não envie segredos.

Na raiz do projeto alvo, em PowerShell, use a CLI local. A prévia lista os caminhos. Confira antes de aplicar.

~~~powershell
$r = "$HOME/raynan-engineering/raynan.mjs"
node $r doctor --skills
node $r setup complete language=pt-BR budget=quality
node $r setup complete language=pt-BR budget=quality --apply
node $r update
~~~

O último comando deve devolver uma lista vazia. doctor lê nomes e indicadores locais, sem executar scripts. missing aponta scripts npm convencionais ausentes. ciHints indica ferramentas sem menção direta em workflows, sujeita a conferência de scripts indiretos. Verifique a disponibilidade real de plugins e MCPs no aplicativo.

Os modos essential, professional, complete e custom controlam a orientação dada aos agentes. Para mudar, repita setup com outro modo. Exemplo para uma equipe pequena com navegador somente sob pedido:

~~~powershell
node $r setup custom modules=agents,review,browser browser=request agents=limited budget=economic --apply
~~~

O perfil pessoal em ~/.config/raynan/profile.json serve de referência para a entrevista. A CLI não mescla preferências pessoais silenciosamente. Para atualizar após revisar uma nova versão do pacote, use update e depois update --apply. Para desfazer a integração, use remove e depois remove --apply. A remoção conserva o estado local e a proteção no .gitignore quando houver estado. Se o manifesto apontar conflito, faça cópia das alterações humanas e reconcilie antes de atualizar. Verifique git check-ignore .raynan/state/example antes de guardar provas. Não versione estado, credenciais ou dados de clientes.

## Executar e revisar

- [Fila e retomada](docs/queue.md). O coordenador do chat despacha os agentes usando as reservas. Para consultar, execute node $r queue list.
- [Evidências e bloqueios](docs/gate.md). Em projeto npm confiável, após revisar scripts e hooks, node $r run dev lint test executa os dois scripts e registra verificação se ambos passarem na mesma árvore. Use a lista completa de scripts necessários no mesmo comando. Cada nova execução invalida a anterior. O comando herda as permissões do processo e exige npm ao lado do Node no Windows. Para outras stacks use as evidências documentadas. Não há aprovação automática nem integração obrigatória ao merge remoto.
- Para verificar o próprio pacote, execute npm run check dentro de raynan-engineering. Os testes usam diretórios temporários.
- Para registrar a instalação na máquina, node $r register install --apply. Para desfazer, node $r register remove --apply antes de mover a pasta. Caminhos globais personalizados exigem adaptação manual. Sem --apply ambos são prévias.

## Ambientes

O comando do OpenCode fica em ~/.config/opencode/commands/setup-raynan.md e a skill do Claude em ~/.claude/skills/setup-raynan. O Codex pode descobrir ~/.agents/skills/setup-raynan. A CLI implanta AGENTS.md e CLAUDE.md no projeto. Cursor, Capy e outros clientes podem usar AGENTS.md ou carregar explicitamente o fluxo. Teste cada cliente em uma sessão nova antes de contar com a aplicação das regras. Registros globais apontam para o pacote original. A CLI isolada não abre navegador, não agenda processos nem acessa serviços de IA.

O modo completo não implica certificação de segurança. O estado é local, identidades são declaradas, o operador pode editar arquivos e controles de PR continuam a depender de CI e configuração remota. Não há servidor, telemetria, push ou deploy automáticos.
