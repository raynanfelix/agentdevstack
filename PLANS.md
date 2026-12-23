# AgentDevStack

## 0.5.0
Distribuir a CLI e os roteiros no pacote npm. Instalar uma cópia persistente independente do cache do npx. Manter os projetos anteriores intactos e rejeitar conflitos com edições locais. Verificar pacote compactado, instalação, atualização, desinstalação, detecção e suíte completa.

## 0.6.0 · Project Onboarding
Hoje o perfil completo instala instruções sem diagnóstico automático. Integrar inventário local, plano por versão, controles aprovados, fila e gate em lib/onboarding.mjs e CLI. Preservar prévias, outros perfis, fila humana e dados locais. Recusar planos alterados, conflitos e conclusão sem revisão. Testar perfis, aprovação, repetição, deriva, falhas, relatórios e pacote instalado. Publicar guias e release após validação.

Validação 0.6.0 concluída. 80 testes passaram, incluindo conflitos, edição concorrente durante o reteste, revisão vencida e bloqueio de arquivo de ambiente rastreado. Em cópia isolada de um SaaS, o manifesto e o lockfile foram comparados e a entrega ficou bloqueada sem comprovação e revisão. A instalação a partir do arquivo npm também foi verificada em perfil temporário.

## 0.7.0 · Configuração guiada
Manter os quatro perfis e todas as operações, oferecendo orientação em linguagem simples no instalador, na conversa e em um assistente opcional de terminal. Usar o fluxo de setup existente com prévia e confirmação. Testar cancelamento, atualização, personalização, projeto completo e compatibilidade JSON. Revisar documentação, pacote e instalação local.

Validação da versão 0.7.0 concluída. 87 testes passaram. Instalador e menu do pacote foram executados em perfil temporário com projeto existente. A confirmação criou o plano sem aprovar as melhorias. A revisão independente levou a proteções para ativação de novos módulos e alteração concorrente do perfil.
