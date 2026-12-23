# Conferir texto no navegador

Na raiz do projeto com o módulo browser habilitado, inicie a aplicação local confiável com dados sintéticos. Substitua o caminho da CLI se necessário.

```sh
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" browser http://127.0.0.1:3000/ "Criar pedido"
```

A chamada explícita funciona em auto e request. O perfil off ou sem módulo bloqueia a execução. Use uma URL HTTP canônica em 127.0.0.1 com porta explícita e caminho. Não forneça segredos nos argumentos. A máquina precisa de Node 22+ com WebSocket e Chrome, Edge ou Chromium instalado em um dos caminhos de lib/browser.mjs. A suíte usa o navegador real.

O comando inicia um navegador sem janela em perfil temporário, acessa a URL e procura o trecho literal, distinguindo maiúsculas. Aguarda até quatro segundos após a navegação, com limite geral de vinte segundos para a sessão. A primeira etapa deve começar na URL inicial. As seguintes permitem navegação na mesma origem. O filtro Fetch do DevTools bloqueia requisições interceptadas de outra origem, incluindo redirecionamentos para outra porta. Páginas que precisam de APIs em outras portas ou recursos externos podem funcionar de modo diferente. O filtro cobre a página controlada e não garante isolamento de rede de todos os processos, workers ou WebSockets. Use apenas aplicações autorizadas.

Após a validação dos argumentos e do perfil, a tentativa grava JSON em `.agentdevstack/state/browser-<id>.json` com horário, hash do caso, resultado e versão do navegador quando disponível. O arquivo omite URL, texto e conteúdo da página. Confira o caminho em artifact no sucesso e a saída de erro na falha. A evidência complementa a revisão e não aprova o gate automaticamente.

O teste usa innerText do corpo principal após o carregamento. Detecta texto renderizado por JavaScript e exclui elementos hidden comuns. Não verifica pixels, sobreposição, opacidade de cada descendente, posição na tela, status HTTP, acessibilidade ou fluxos interativos. Uma página de erro que contenha o trecho também pode passar. Escolha uma frase específica do estado esperado.

## Jornadas locais

Com a aplicação local de teste já em execução, passe até doze etapas. Exemplo em PowerShell 7 com um formulário descartável:

```powershell
$steps = '[["fill","#name","Exemplo"],["click","button[type=submit]"],["expect","Olá, Exemplo"]]'
node "$HOME/.agentdevstack-cli/agentdevstack.mjs" browser http://127.0.0.1:3000/ --steps $steps
```

fill usa o setter nativo e eventos input/change em campos simples. click dispara o método DOM de um único elemento visível habilitado. expect busca texto em innerText e deve encerrar a sequência. As ações usam seletores CSS únicos. O comando valida todas as etapas antes de abrir a página e registra apenas contagem e metadados da jornada. Falhas geram saída não zero. Cada etapa espera até quatro segundos, sujeita ao limite global da sessão.

Não forneça senhas, dados pessoais ou valores reais. Ações podem alterar dados da aplicação local. Use apenas cenários autorizados com backend de teste. Clique DOM não mede precisão do ponteiro nem substitui testes de acessibilidade.
