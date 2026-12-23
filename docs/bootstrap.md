# Controles iniciais de JavaScript e Python

Na raiz do projeto, use Node 22 ou superior para examinar a proposta.

~~~powershell
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" bootstrap
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" bootstrap --apply
~~~

A primeira chamada exibe os arquivos propostos em `changes`. A segunda cria o controle se não houver conflito. Nenhuma chamada instala dependências, acessa a rede, modifica manifestos ou roda scripts. Confira o conteúdo criado antes de executar o comando indicado em `command`.

| Indício na raiz | Comando de verificação | Controle inicial |
| --- | --- | --- |
| package.json | `node .agentdevstack/baseline.mjs` | node:test com node --check em .js, .cjs e .mjs |
| pyproject.toml ou requirements.txt | `python -I .agentdevstack/baseline.py` | unittest com compile em .py usando Python 3 |

Os dois controles rejeitam espaços ou tabulações ao final da linha, sintaxe inválida e ausência de fontes. Percorrem subpastas, excluindo nomes ocultos, dependências e saídas comuns de compilação. Não interpretam .gitignore. Execute apenas no projeto autorizado. Ajuste filtros antes de analisar repositórios extensos ou com arquivos gerados.

A regra de estilo é mínima. Acrescente testes de comportamento para o primeiro requisito, use o linter próprio da equipe e registre os comandos no CI. Um resultado verde aqui só comprova os controles descritos na tabela e a regra de espaços.

## Quando não há arquivo novo

- Se houver `command`, o controle idêntico já existe. Uma edição local divergente interrompe a operação. Preserve a personalização.
- Sem `command`, consulte `guidance`. Em uma raiz ambígua, escolha a pasta de um único pacote. Em diretório vazio, defina a linguagem e crie o manifesto apropriado antes de prosseguir.
- A detecção é conservadora. Diretórios de testes, scripts de verificação, workspaces, TypeScript ou configurações conhecidas podem indicar ferramentas existentes. Revise os scripts e dependências reais. Se já houver suíte, adicione o cenário de regressão ali e configure o controle que falta junto aos demais.
- A remoção do perfil mantém o controle independente. Para desfazer exclusivamente esta criação, confirme pelo diff que o arquivo gerado continua sem personalizações e remova apenas esse arquivo com autorização.
