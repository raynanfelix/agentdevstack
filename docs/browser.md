# Conferir texto no navegador

Na raiz do projeto com o módulo browser habilitado, inicie a aplicação local confiável com dados sintéticos. Substitua o caminho da CLI se necessário.

```sh
node raynan.mjs browser http://127.0.0.1:3000/ "Criar pedido"
```

A chamada explícita funciona em auto e request. O perfil off ou sem módulo bloqueia a execução. Use uma URL HTTP canônica em 127.0.0.1 com porta explícita e caminho. Não forneça segredos nos argumentos. A máquina precisa de Node 22+ com WebSocket e Chrome, Edge ou Chromium instalado em um dos caminhos de lib/browser.mjs. A suíte usa o navegador real.

O comando inicia um navegador sem janela em perfil temporário, acessa a URL e procura o trecho literal, distinguindo maiúsculas. Aguarda até quatro segundos após a navegação, com limite geral de vinte segundos para a sessão. A URL final deve coincidir com a inicial. O filtro Fetch do DevTools bloqueia requisições interceptadas de outra origem, incluindo redirecionamentos para outra porta. Páginas que precisam de APIs em outras portas ou recursos externos podem funcionar de modo diferente. O filtro cobre a página controlada e não garante isolamento de rede de todos os processos, workers ou WebSockets. Use apenas aplicações autorizadas.

Após a validação dos argumentos e do perfil, a tentativa grava JSON em `.raynan/state/browser-<id>.json` com horário, hash do caso, resultado e versão do navegador quando disponível. O arquivo omite URL, texto e conteúdo da página. Confira o caminho em artifact no sucesso e a saída de erro na falha. A evidência complementa a revisão e não aprova o gate automaticamente.

O teste usa innerText do corpo principal após o carregamento. Detecta texto renderizado por JavaScript e exclui elementos hidden comuns. Não verifica pixels, sobreposição, opacidade de cada descendente, posição na tela, status HTTP, acessibilidade ou fluxos interativos. Uma página de erro que contenha o trecho também pode passar. Escolha uma frase específica do estado esperado.
