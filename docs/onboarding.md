# Project Onboarding

O perfil completo começa pelo diagnóstico de um projeto existente. Não exige Docker, serviços em nuvem ou dependências npm adicionais. Trabalhe na raiz do projeto, com a CLI instalada. Os exemplos funcionam em PowerShell e bash.

## 1. Preparar e entender

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" setup complete
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" setup complete --apply
```

Se já usa o perfil completo, atualize o pacote global e rode `update` e `update --apply` na raiz do SaaS. O setup mantém os blocos de instruções e gera o plano quando reconhece código ou manifestos. Projetos vazios seguem o fluxo de descoberta. Para repetir o diagnóstico deliberadamente, use `onboard plan`. Outros perfis não iniciam este fluxo.

Ao aplicar em projeto existente, a resposta contém `changes` e `onboarding`. Se a configuração foi gravada e o diagnóstico falhou, o código de saída é 2 com `setupApplied: true`. Resolva a causa antes de continuar. Bloqueios possíveis incluem submódulos, links, conflitos ou estado rastreado. Não apague dados nem contorne o controle.

O diretório local `.agentdevstack/state/onboarding/` contém o plano em **plan.md** e **plan.json**, o registro **approved.json** após aprovação e o relatório em **report.md** e **report.json**. Confira o plano pelo terminal de confiança. Não versione o estado, nem coloque segredos nos registros ou nas evidências.

O inventário procura linguagens, camadas, workspaces, manifestos, lockfiles, sinais de testes, lint, tipos, build, políticas e proteção de ambiente. Conta dependências declaradas na raiz Node. Cada melhoria tem prioridade P1 a P3, escopo de escrita, risco, esforço relativo S/M/L, custo local e aceite. Custo local significa que a CLI não contrata serviços. Tokens de agentes e tempo da equipe dependem do aplicativo. O inventário limita a busca a 20 mil entradas e 12 níveis, ignorando links e artefatos comuns. A verificação Git lê os arquivos da revisão separadamente. Repositórios grandes podem exigir tempo e memória.

## 2. Aprovar uma vez

Mostre ao responsável o plano e os critérios de aceite. Compare o diagnóstico com os fluxos reais, confirme os comandos disponíveis e explicite lacunas. Depois da aprovação, substitua ID pelo identificador completo do plano.

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" onboard apply ID
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" queue list
```

A CLI recalcula a proposta e recusa divergência no conteúdo ou na versão Git. O identificador protege contra desatualização acidental. Quem tem acesso de escrita local pode alterar registros e a CLI não autentica a identidade humana. Sem Git, o diagnóstico e controles locais funcionam com vínculo ao inventário, mas a entrega permanece bloqueada até existir um plano aprovado na raiz Git.

Repetir a aplicação do mesmo plano consulta o andamento. Uma nova proposta aprovada reabre melhorias concluídas que reapareceram. Mudanças de risco, custo ou escopo precisam de nova decisão. A CLI não publica, migra banco ou remove dados.

## 3. Executar as melhorias

- Se houver um .env local na raiz Git sem proteção, o plano pode acrescentar apenas /.env ao .gitignore após aprovação. Um .env já rastreado bloqueia a conclusão. Não há remoção do índice ou leitura de valores para o relatório. Confira arquivos aninhados e variantes separadamente.
- Em projetos mínimos compatíveis, o [controle básico](bootstrap.md) verifica sintaxe e espaços finais em JavaScript ou Python. O limite de execução é de 30 segundos. Em Node já equipado, o controle interno examina o manifesto e, quando aplicável, as declarações da raiz no package-lock v2/v3. Em outras stacks, registre e execute os testes nativos que forem seguros. Controle indisponível não conta como teste aprovado.
- A CLI registra as missões na [fila](queue.md). O coordenador deve ler o plano e trabalhar até concluir ou identificar bloqueios. Use [delegação nativa](dispatch.md) quando permitida, ou execute sequencialmente. Reserve uma missão por vez em computadores com pouca memória. Respeite as demais tarefas na fila. Não amplie caminhos por conta própria.
- Para cada missão, confirme o problema, leia as skills especializadas disponíveis, implemente a correção, rode regressões e anexe prova no encerramento. Revise scripts e hooks antes de executar. Não use Docker. Se o projeto depender de contêineres, use uma alternativa local equivalente e autorizada ou registre a limitação. Não declare cobertura de integrações ausentes.

## 4. Conferir, revisar e manter

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" onboard report
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" onboard retest
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" onboard check
```

Reteste quando o relatório indicar versão alterada ou reprovação e existir um controle interno aprovado. Para comprovar o comportamento, execute a suíte real e use o [procedimento de verificação e revisão](gate.md). O revisor independente deve conferir escopo, diff, regressões e controles de acesso. O controle local sozinho nunca libera a entrega.

O relatório compara os sinais iniciais e atuais. Revise os sinais restantes mesmo após fechar tarefas, inclusive soluções equivalentes que o inventário possa não reconhecer. Novas lacunas exigem novo plano. Um plano sem Git, controle reprovado, tarefas sem prova, evidências vencidas, achados abertos ou ausência de revisão bloqueiam a conclusão. `onboard check` retorna 0 se aprovado, 2 se bloqueado e 1 para erro de operação. O estado registrado não certifica segurança nem substitui revisão humana.

Repita o relatório após alterações, antes de releases e quando atualizar o perfil. Não há daemon ou cron. O assistente precisa estar ativo para executar missões. Cada projeto mantém seu próprio estado.
