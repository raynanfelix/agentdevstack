# Gate local

Execute na raiz de um projeto Git confiável com Node 22+. Substitua agentdevstack.mjs pelo caminho do CLI. Ignore /.agentdevstack/state/ e mantenha ali os relatórios JSON em UTF-8 sem BOM, até 1 MiB. Use nomes distintos e guarde os originais para auditoria.

1. Execute `node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate snapshot`. Copie revision e fingerprint para o relatório do trabalho que será executado nessa versão. Repita após qualquer mudança.
2. Execute as verificações aplicáveis ao projeto. Registre em details os comandos, resultados, contagens e referências aos logs sem segredos. Use pass apenas após sucesso. O revisor deve inspecionar o diff completo em contexto independente e produzir seu próprio relatório.
3. Cada arquivo tem esta estrutura. Substitua os valores de exemplo. args contém os argumentos entre a ação e o caminho do arquivo, na mesma ordem e grafia.

```json
{"revision":"SHA ou UNBORN","fingerprint":"valor de snapshot","action":"verify","args":["ana"],"result":"pass","details":"node --test, 12 aprovados, 0 falhas, execução CI 123"}
```

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate verify ana .agentdevstack/state/testes.json
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate review bia .agentdevstack/state/revisao.json
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate check
```

Para review use args ["bia"]. O check exige saída de sucesso e ok verdadeiro. Se houver achado alto ou crítico, registre imediatamente com action finding, result fail e args ["F1","high"] ou ["F1","critical"]. Isso invalida as aprovações. Após corrigir, obtenha novo snapshot, repita os testes e peça ao revisor que confirme a correção com action resolve, args ["F1","bia"] e result pass. Repita para cada pendência antes da revisão final.

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate finding F1 high .agentdevstack/state/F1.json
# corrigir, obter snapshot e gerar novos relatórios
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate verify ana .agentdevstack/state/reteste.json
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate resolve F1 bia .agentdevstack/state/F1-revisado.json
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate review bia .agentdevstack/state/final.json
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate check
```

## Limites

O diário local gate.jsonl registra hashes e metadados. Os relatórios são declarações estruturadas. O gate não autentica identidades, não comprova a veracidade dos resultados, não executa scripts do projeto e não protege contra adulteração local. Para impor publicação use CI protegida com evidências e identidades verificadas. Mantenha a árvore estável durante as chamadas. O lock serializa somente operações do gate.

O cálculo lê HEAD, índice e conteúdo dos arquivos rastreados e novos não ignorados. Não cobre artefatos ignorados, serviços externos ou ambiente. Recusa links na árvore examinada e submódulos. Em projetos grandes a leitura integral pode custar tempo e memória.

## Histórico de reprovação e evidências

O campo tree identifica os caminhos, modos e conteúdos presentes, independentemente do índice e de HEAD. O gate recusa resolver um achado apenas com git add ou um novo commit sem alteração da árvore. Mesmo após resolução, review e check recusam uma árvore idêntica a qualquer versão reprovada nesse diário. Mudanças em outros arquivos podem gerar uma árvore diferente. O revisor continua responsável por verificar a correção específica.

Cada registro salva uma cópia em `.agentdevstack/state/<sha256>.json`. O check confere todas as cópias referenciadas no diário, inclusive relatórios de achados e resoluções anteriores. Preserve o diretório completo. Se faltar uma cópia, restaure o relatório original com os mesmos bytes no caminho indicado pelo hash do registro.

## Antes da revisão

`node "$HOME/.agentdevstack-cli/agentdevstack.mjs" gate status` consulta os arquivos arquivados e exibe a impressão atual, verified, author, reviewed, previouslyRejected e open. Não registra uma autorização. Um verified verdadeiro não resolve achados pendentes. Use gate check para decidir se os critérios locais foram atendidos. Nunca use outro identificador para simular um revisor.
