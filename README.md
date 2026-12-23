# AgentDevStack

Configure seu assistente de IA para planejar mudanças, testar o resultado e pedir uma segunda revisão. Você escolhe quanto apoio quer em cada projeto.

**Versão 0.7.0** · [Guia para iniciantes](docs/comecar.md) · [Atualizar ou remover](#primeiros-passos) · [Todos os comandos](#referência-rápida) · [Documentação](#documentação)

## Já instalou? Comece aqui

Abra a pasta do projeto no seu assistente. Inicie uma conversa nova e escreva:

> Use AgentDevStack neste projeto. Me guie passo a passo, explique as opções e mostre o que vai mudar antes de salvar.

No Codex, chame `$agentdevstack`. No OpenCode ou Claude Code, use `/agentdevstack` se o atalho estiver disponível. **Escolha uma das duas formas de configurar**. Se já fez pelo chat, não precisa repetir no terminal.

| O que você quer? | Perfil |
| --- | --- |
| Começar com o mínimo e economizar recursos | Essencial |
| Planejar, testar a interface e revisar em equipe | Profissional |
| Também avaliar um projeto existente e planejar melhorias | Completo |
| Escolher cada recurso | Personalizado |

Na dúvida, escolha **Profissional** e **Usar recomendações**. Para um sistema existente que precisa de diagnóstico e plano de melhorias, escolha **Completo**. Você pode mudar de ideia depois.

### Prefere um menu no terminal?

Abra o terminal **na pasta do projeto**. Copie este comando no PowerShell, bash ou zsh:

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" guide
```

Responda com números, confira a pasta e os arquivos e escreva `sim` para salvar. Digite `0` para sair sem salvar. No perfil completo, aprovar a configuração ainda deixa o plano de melhorias aguardando sua decisão.

## Instalação rápida pelo GitHub

Faça uma vez por computador. Requer Node.js 22.4+, npm e Git. Não exige login no npm nem Docker.

```sh
npx --allow-git=root github:raynanfelix/agentdevstack#main
```

Depois, [configure o primeiro projeto](#já-instalou-comece-aqui). No dia a dia, descreva a tarefa em linguagem comum. Exemplo:

> Quero permitir que o leitor compartilhe a retrospectiva sem revelar dados privados. Avalie a ideia, proponha o plano e explique como vai testar.

**Precisa de outra coisa?** [Veja exemplos de pedidos para cada recurso](docs/comecar.md) ou consulte o [mapa da operação](#mapa-da-operação).

## Project Onboarding no perfil completo

Ao aplicar o perfil completo na raiz de um projeto existente, o AgentDevStack gera um [plano local de modernização](docs/onboarding.md). O diagnóstico não inicia Docker, instala dependências ou executa scripts do projeto. A prévia de setup não grava arquivos.

```mermaid
flowchart TD
  A[Aplicar perfil completo] --> B{Projeto reconhecido?}
  B -->|Novo| C[Descoberta e escolha da stack]
  B -->|Existente| D[Inventário local e controles ausentes]
  D --> E[Plano com custo, esforço, risco e aceite]
  E --> F{Usuário aprovou esta versão?}
  F -->|Ainda não| G[Manter proposta sem aplicar melhorias]
  F -->|Sim| H[Controles locais e fila de melhorias]
  H --> I[Agente implementa e testa as missões]
  I --> J[Reteste e revisão independente]
  J --> K{Evidências atuais e sem bloqueios?}
  K -->|Não| I
  K -->|Sim| L[Relatório de maturidade e manutenção]
```

Em uma nova conversa, peça para configurar o projeto com o perfil completo. O agente deve mostrar o plano, pedir uma aprovação e executar as missões dentro do escopo autorizado. A CLI pode executar controles internos e organizar o trabalho. Implementações específicas do produto e a revisão dependem de agentes ou pessoas. O relatório registra pendências mesmo quando a instalação foi bem-sucedida.

## Fluxo recomendado no OpenCode

> [!IMPORTANT]
> **Para editar e testar no OpenCode**, use `/agentdevstack-build`. Abra um contexto separado para `/agentdevstack-review`. **Para implementar com vários agentes**, use `/agentdevstack-team` num host que ofereça subagentes. **Para pareceres em paralelo**, a CLI pode iniciar processos OpenCode diretamente. Estes produzem texto para revisão, sem editar o projeto. Os dois caminhos compartilham a fila.


Após registrar o pacote e abrir o projeto, experimente os comandos abaixo em uma alteração autorizada. O primeiro prepara o projeto. O segundo usa o modo Build nativo no diretório atual. O terceiro usa Plan, de preferência em uma sessão nova para evitar herdar a justificativa de quem implementou.

```text
/agentdevstack
/agentdevstack-build Corrigir a soma de itens vazios. Criar regressão e rodar os testes.
/agentdevstack-review Conferir o diff, o caso vazio e o impacto nos consumidores.
```

```mermaid
flowchart LR
  A["Projeto aberto"] --> B["Build · edita e testa"]
  B --> C["gate status · identifica a versão"]
  C --> D["Plan · revisa em outra sessão"]
  D -->|Achado| B
  D -->|Parecer independente| E["Registrar provas e gate check"]
  E --> F["PR autorizado"]
  F --> G["Revisor independente · diff e testes por SHA"]
```

O aplicativo controla as permissões e o histórico de sessões. Retome o chat pelo cliente e confira a árvore Git antes de continuar. Não é preciso manter um segundo serviço do AgentDevStack. O [roteiro nativo](docs/native.md) explica a distinção entre execução, parecer e aprovação.

**Verificação local.** No OpenCode 2.4.3 para Windows, o agente Build editou um módulo de exemplo e executou um teste Node. Plan leu a implementação e o teste em uma sessão independente. O exercício usou a CLI com os agentes nativos e dados sintéticos. Os atalhos foram registrados em disco. O exercício não cobre todos os aplicativos, modelos ou interfaces gráficas.

### Após abrir ou atualizar um PR

O coordenador chama um revisor em contexto separado, sem solicitar revisão a outra pessoa no GitHub. Para iniciar manualmente no OpenCode, use `/agentdevstack-pr 12`. O comando pede uma sessão filha de Plan. O revisor verifica a ponta antes e depois de ler o diff, examina as provas dos testes locais e devolve um parecer ao coordenador. Novo push exige nova revisão. [Procedimento e limites](docs/native.md).

## Mapa da operação

```mermaid
flowchart TB
  U["Você descreve o resultado desejado"] --> S["/agentdevstack · diagnóstico e perfil"]
  S --> I["Inventário de código, comandos, skills, CLI e MCP"]
  I --> P["Descoberta de produto · usuários, jornadas e riscos"]
  P --> D{"Há decisões em aberto?"}
  D -->|Sim| Q["Entrevista agrupada e recomendação"]
  Q --> A["Especificação aprovada"]
  D -->|Não| A
  A --> T["Fila · objetivo, dono, caminhos, skills, risco e aceite"]
  T --> W{"Dependências atendidas e vagas livres?"}
  W -->|Não| H["Aguardar evidência ou resolver bloqueio"]
  H --> W
  W -->|Sim| R["Reservar onda com identificador por tarefa"]
  subgraph host["Implementação no aplicativo"]
    N["dispatch native"] --> F["Agente de interface"]
    N --> B["Agente de domínio"]
    N --> X["Agente de testes"]
  end
  subgraph cli["Pareceres pelo OpenCode"]
    O["dispatch opencode ou watch"] --> M["Modelo gratuito disponível"]
    M --> E{"Resposta completa?"}
    E -->|Sim| TXT["Artefato de texto local"]
    E -->|Erro ou cota| STOP["Bloquear missão e preservar contexto"]
  end
  R --> N
  R -->|Envio autorizado| O
  F --> V["Coordenador compara diff e critérios"]
  B --> V
  X --> V
  TXT --> V
  STOP --> H
  V --> C{"Aceite confirmado?"}
  C -->|Não| H
  C -->|Sim| DONE["queue done · liberar dependentes"]
  DONE -->|Há pendências| W
  DONE -->|Integração| TEST["Testes, build e navegador conforme risco"]
  TEST --> REV["Revisão independente na mesma versão"]
  REV --> G{"gate check"}
  G -->|Falha ou evidência antiga| FIX["Correção e regressão"]
  FIX --> TEST
  G -->|Passou| REPORT["Resumo para o usuário e provas técnicas"]
  REPORT -->|PR autorizado| PR["Delegar revisão do PR e conferir o SHA"]
```

O diagrama descreve responsabilidades do assistente e operações locais. As caixas de produto e julgamento dependem do modelo. A CLI controla reservas, executa comandos e verifica o estado registrado. Publicação, merge e produção têm autorização própria.

## Primeiros passos

### Instalação

Use Node.js 22.4+, npm e Git. Execute no PowerShell, bash ou zsh. A instalação vem do GitHub público. Não exige conta npm, clone manual ou GitHub CLI.

```sh
npx --allow-git=root github:raynanfelix/agentdevstack#main
```

Abra uma sessão nova no projeto e use `/agentdevstack` no OpenCode ou `$agentdevstack` no Codex. Para conferir os clientes detectados, execute `node "$HOME/.agentdevstack-cli/agentdevstack.mjs" clients`.

**Atualizar as integrações globais**

```sh
npx --allow-git=root github:raynanfelix/agentdevstack#main update
```

**Remover as integrações globais sem acessar a rede**

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" register remove --apply
```

O npm 12 restringe pacotes Git por padrão. `--allow-git=root` vale só para o pacote solicitado naquela execução. O comando acompanha a branch principal. Para fixar uma versão, substitua `#main` pela tag da release.

**Se aparecer E404** · O nome curto `agentdevstack@latest` depende da publicação no registro npm. Este projeto é distribuído diretamente pelo GitHub. Use o comando acima. Quem instala não precisa fazer login. Se sua política bloquear Git, baixe `agentdevstack.tgz` em Releases e execute `npx "file:$PWD/agentdevstack.tgz"` na pasta do download. Acrescente `update` ou `uninstall` para as demais operações.

O instalador mantém a CLI em `~/.agentdevstack-cli`. A remoção preserva essa cópia e os projetos. A atualização global e a atualização de um projeto são operações independentes. Evite misturar versões de outros instaladores no mesmo projeto.

A detecção usa configurações locais e executáveis no PATH. O registro em ~/.agents/skills atende clientes compatíveis como Codex. Os atalhos de Claude Code e OpenCode ficam preparados mesmo antes da instalação desses clientes. Cursor, Gemini CLI e Copilot detectados recebem a skill em suas pastas padrão de usuário. Diretórios personalizados e clientes sem suporte a skills podem exigir configuração manual. Abra uma sessão nova no projeto e verifique se a skill foi carregada.

| Aplicativo | Entrada |
|---|---|
| OpenCode | `/agentdevstack` para configurar e `/agentdevstack-team` para distribuir a fila |
| Claude Code | `/agentdevstack` se a skill foi carregada pelo cliente |
| Codex | `$agentdevstack` ou solicitação natural pelo nome |
| Capy, Cursor e outros | Verifique se o cliente lê AGENTS.md ou indique [a skill](skill/SKILL.md) e [o fluxo](skill/references/workflow.md) |

### Configure o projeto alvo

Entre na raiz do projeto. Os exemplos seguintes usam PowerShell. No bash, defina `r="$HOME/.agentdevstack-cli/agentdevstack.mjs"` e use `node "$r"`.

```powershell
$r = "$HOME/.agentdevstack-cli/agentdevstack.mjs"
node $r doctor --skills
node $r inspect tools
node $r inspect health
node $r setup complete language=pt-BR budget=quality
node $r setup complete language=pt-BR budget=quality --apply
node $r update
```

Para atualizar um projeto já configurado, confira `node $r update` e aplique com `node $r update --apply` na raiz dele. A prévia lista arquivos. A última chamada deve devolver `[]` quando o projeto estiver atualizado. Você encontrará um **bloco delimitado** em AGENTS.md e CLAUDE.md, uma regra de proteção no .gitignore e o perfil, dois roteiros e um manifesto em .agentdevstack. Confira `git check-ignore .agentdevstack/state/example` antes de guardar qualquer evidência.

| Perfil | Quando usar | O que acrescenta |
|---|---|---|
| essential | Tarefa curta ou orçamento apertado | Núcleo, critérios de qualidade e segurança |
| professional | Produto com equipe | Produto, revisão, navegador e agentes |
| complete | Projetos extensos | Design, escala, continuidade e manutenção |
| custom | Equipe com preferências próprias | Escolha explícita de módulos adicionais |

```powershell
node $r setup custom modules=agents,review,browser agents=limited browser=request budget=economic --apply
```

A [skill](skill/SKILL.md) conduz a entrevista, usa preferências pessoais em `~/.config/agentdevstack/profile.json` quando disponíveis e respeita escolhas explícitas. A CLI usa as opções fornecidas e o perfil do projeto. Para alterar, repita setup. Não use um perfil menor para dispensar um bloqueio crítico.

## Uma entrega com três missões

Você quer uma página de pedidos que mostre o total e tenha um guia. Duas pessoas podem trabalhar em paralelo e uma terceira valida a integração. Use um projeto de teste e adapte os critérios ao seu caso.

```powershell
node $r queue add total "Somar pedidos em centavos" src/total,tests/total test-driven-development medium "Soma exata e lista vazia dão o total esperado"
node $r queue add guia "Explicar o total na ajuda" docs/total writing-plans low "Incluir exemplo com dois pedidos"
node $r queue add integrar "Conferir interface e contrato" tests/journey code-review medium "Exemplo do guia coincide com a tela" total,guia
node $r queue list
```

No OpenCode, peça `/agentdevstack-team 2`. Se o cliente não suporta esse comando, um coordenador com duas vagas pode executar `node $r dispatch native 2` e enviar cada objeto retornado a um agente separado. **Escolha uma das duas formas**, pois o comando já reserva os itens. Substitua nomes de skills indisponíveis antes de cadastrar.

```mermaid
sequenceDiagram
  participant C as Coordenador
  participant Q as Fila local
  participant A as Agente de cálculo
  participant B as Agente de documentação
  participant R as Revisor
  C->>Q: Reservar duas vagas
  Q-->>C: total e guia
  par Escopos distintos
    C->>A: Regra, caminhos, testes e aceite
    A-->>C: Alterações e testes
  and
    C->>B: Exemplo e critérios
    B-->>C: Guia revisável
  end
  C->>C: Conferir os dois resultados
  C->>Q: Registrar evidências de total e guia
  Q-->>C: integrar disponível
  C->>R: Especificação, diff e revisão exata
  R-->>C: Aprovação ou problemas com evidência
```

Se o agente parar, consulte a fila, o diff e os processos ativos. Registre `queue checkpoint ID "próxima ação"` ou `queue block ID "motivo"`. Retome com `queue resume ID`. Apenas depois de conferir o resultado use `queue done ID "evidência real"`. O coordenador decide quando executar outra onda. [Guia da fila](docs/queue.md).

### Consultas e trabalho prolongado

```powershell
opencode models
node $r queue list
# Escolha um dos comandos abaixo somente após revisar as missões
node $r dispatch opencode 2 --send
node $r watch 2 120 --send
```

`--send` autoriza envio ao provedor. Nunca coloque dados sensíveis nas missões. watch acompanha a fila por até 120 minutos neste exemplo. Para trabalhar diretamente em código, use Build no projeto aberto. A CLI de consultas seleciona candidatos gratuitos do OpenCode sem fixar um fornecedor de modelo. O perfil de custo é uma heurística pelos nomes, não mede preços ou tokens. Uma resposta fica em revisão até o coordenador confirmar o resultado. O limite de cota interrompe o trabalho afetado. [Detalhes de isolamento, privacidade e retomada](docs/dispatch.md).

## Referência rápida

| Objetivo | Comando após `node $r` | Efeito |
|---|---|---|
| Configurar pelo menu | `guide` | Mostra escolhas, arquivos e confirmação |
| Consultar ajuda | `--help` | Lista os grupos de comandos |
| Entender o projeto | `doctor --skills` | Mostra o perfil e as habilidades encontradas |
| Avaliar melhorias | `onboard plan` | Gera o plano do perfil completo |
| Aplicar o plano aprovado | `onboard apply ID` | Use o identificador exibido após aprovação |
| Acompanhar melhorias | `onboard report` | Mostra pendências e evidências atuais |
| Repetir controle local | `onboard retest` | Revalida o controle aprovado |
| Conferir conclusão | `onboard check` | Sinaliza pendências ou conclusão |
| Conferir MCPs ao vivo | `inspect mcp` | Consulta o OpenCode local sob pedido e exibe somente contagens reconhecidas |
| Acompanhar revisão | `gate status` | Confere versão, provas arquivadas, pendências e revisão atual |
| Descobrir recursos | `inspect tools` | Lê presença de CLIs e metadados locais de modelos e MCP |
| Encontrar lacunas | `inspect health` | Sugere controles ausentes de JS, Python e CI |
| Iniciar verificações | `bootstrap` | Prévia de controle básico JS ou Python. Adicione `--apply` para gravar |
| Exercitar scripts | `run dev lint test` | Executa scripts npm confiáveis e registra resultado vinculado à árvore |
| Ver a página | `browser http://127.0.0.1:3000/ "Meus pedidos"` | Abre Chrome ou Edge sem janela e procura texto renderizado |
| Verificar versão | `gate snapshot` | SHA e impressão digital incluindo mudanças locais |
| Avaliar entrega | `gate check` | Exige verificação e revisão atuais sem pendências altas ou críticas |
| Conferir PR | `inspect pr 12` | Lê GitHub, confere SHA e aponta bloqueios |
| Acompanhar PR | `monitor pr 3 300 12` | Até três consultas com intervalo de cinco minutos |
| Manutenção | `monitor health 3 300` | Salva diagnósticos locais periódicos |
| Atualizar | `update --apply` | Reaplica os roteiros da versão local preservando personalizações |
| Desinstalar do projeto | `remove --apply` | Remove partes gerenciadas, preserva estado |
| Remover atalhos | `register remove --apply` | Execute antes de mover o pacote |

## O que bloqueia uma entrega

```mermaid
stateDiagram-v2
  [*] --> SemProva
  SemProva --> Verificada: testes na revisão atual
  Verificada --> Revisada: outro revisor
  Revisada --> Elegivel: gate check
  Elegivel --> SemProva: índice ou código mudou
  Verificada --> Bloqueada: achado alto ou crítico
  Revisada --> Bloqueada: achado alto ou crítico
  Bloqueada --> Reavaliar: corrigir e testar
  Reavaliar --> Verificada: confirmar resolução
  Reavaliar --> Bloqueada: árvore reprovada voltou
```

O [protocolo de evidências](docs/gate.md) registra achados, verifica arquivos arquivados e invalida resultados antigos. IDs distintos não provam identidades distintas. O diário é local, sob controle do operador. Proteção de branch, CI obrigatório e aprovação independente no servidor devem ser configurados separadamente. Não há pentest automático, merge ou deploy.

GitHub Actions é opcional e está desativado neste repositório. A suíte roda localmente com npm run check. A revisão depende de um coordenador ativo no aplicativo. Não há robô observando o GitHub quando ninguém está executando o fluxo. Outros projetos mantêm seus próprios checks e exigências de aprovação.

## Como verificar a instalação

Na pasta do pacote, rode `npm run check`. A suíte exercita pastas temporárias, Git, subprocessos, Python e um navegador real. Requer Chrome, Chromium ou Edge em um caminho suportado, além de Python 3. O teste de provedor usa respostas controladas e não consome créditos.

| Situação | Ação |
|---|---|
| Atalho ausente | Reinicie a sessão e confira os caminhos de registro. No Windows use AGENTDEVSTACK_OPENCODE_BIN para apontar ao executável nativo |
| Erro 429 | Consulte a fila e aguarde a cota antes de retomar. Não há troca automática para um serviço pago |
| Tarefa parada em running | Confira o checkpoint e processos anteriores. Uma proposta textual ainda precisa de revisão |
| Conflito ao atualizar | Compare o bloco gerenciado e as edições humanas. Preserve o texto original antes de reconciliar |
| Arquivo de evidência ausente | Repita a verificação necessária e investigue a perda do arquivo. Não apague o histórico para liberar a entrega |

## Documentação

- [Distribuição e OpenCode](docs/dispatch.md) · [Fila e retomada](docs/queue.md) · [Monitoramento e GitHub](docs/inspect.md)
- [Controles iniciais](docs/bootstrap.md) · [Navegador real](docs/browser.md) · [Revisões e evidências](docs/gate.md)
- [Especificação de produto](docs/spec.md) · [Pesquisa e referências](docs/research.md) · [Piloto inicial](docs/pilot.md)

O núcleo não instala serviços persistentes. O acompanhamento termina se o processo for encerrado. As avaliações de produto e segurança continuam exigindo julgamento e evidência. O fluxo foi desenhado para comunicar o efeito ao usuário e deixar caminhos reproduzíveis para quem mantém o código.
