# Tarefas: etapas 0 e 1

Este arquivo diz **o que** cada tarefa entrega. O andamento fica em `PROGRESS.md`.

Faça uma tarefa por vez, na ordem. Comece uma conversa nova a cada tarefa, com este pedido:

> Continue o projeto a partir do PROGRESS.md. Mostre o plano antes de escrever código.

## Etapa 0: provas técnicas

- **T-01 Projeto base.** Criar o projeto com electron-vite, React, TypeScript e Tailwind, com as pastas de `docs/arquitetura.md`, na pasta atual e sem apagar os arquivos que já existem. Rodar `git config core.hooksPath .githooks`. Criar os scripts `dev`, `build`, `typecheck`, `lint`, `test` e `validate`. O `validate` roda `node .ai/check.mjs`, `typecheck`, `lint` e `test`, nessa ordem. Configurar o lint para recusar importações entre camadas fora da tabela do `AGENTS.md`.
  - Pronto quando: a janela abre com `npm run dev` e uma consulta simples ao better-sqlite3 responde no processo principal, `npm run validate` passa, uma importação de `infrastructure` dentro de `domain` falha no lint, e o git recusa um commit de teste com `Co-Authored-By` ou com título acima de 100 caracteres.
- **T-02 Áudio.** Página de teste com um MP3 local de pelo menos 10 minutos, servido por `media://`.
  - Pronto quando: a barra salta para qualquer ponto, a velocidade vai de 0,5x a 2x sem mudar o tom, e um caminho fora da pasta é recusado.
- **T-03 Grifo.** Página de teste que grifa um trecho de Markdown com a CSS Custom Highlight API e o reencontra após editar o texto.
  - Pronto quando: há testes para texto inserido antes, trecho repetido, trecho com negrito no meio e trecho apagado.
- **T-04 Vault grande.** Script que gera um vault com 20 mil cards e 200 mil revisões e mede a primeira abertura e as seguintes. Vira o script `perf`, usado pela skill `performance`.
  - Pronto quando: a abertura normal fica abaixo de 3 s no seu Windows. Anotar os números em `docs/performance.md`.
- **T-05 Instalador.** Gerar o instalador do Windows e o AppImage do Linux. Criar os scripts `dist`, `test:e2e` e `test:package`, usados pela skill `build`. Por ora, os testes só abrem o app e conferem o SQLite.
  - Pronto quando: o app instalado abre, e o SQLite funciona nele.

As páginas de teste de T-02 e T-03 são descartáveis. A lógica de grifo e o protocolo de áudio ficam.

## Etapa 1: vault, flashcards e MAR

### Base

- **T-06 Leitura e escrita do vault.** Ler e gravar todos os tipos de arquivo de `formato-do-vault.md`, com gravação segura e detecção de problemas.
  - Regras: RN-48, RN-52, RN-54. Requisitos: RNF-05, RNF-16.
  - Pronto quando: ler e gravar um arquivo sem mudanças não altera nenhum byte do conteúdo, e um arquivo com conflito de git nunca é tocado.
- **T-07 Histórico.** Acrescentar eventos, juntar arquivos de várias instalações e desfazer.
  - Regras: RN-23, RN-49, RN-51.
  - Pronto quando: o resultado é o mesmo em qualquer ordem de leitura dos arquivos, inclusive com fusos diferentes.
- **T-08 Domínio da revisão.** FSRS, dia de estudo, deck do dia, limite de novos e "Rever hoje".
  - Regras: RN-16, RN-19 a RN-22, RN-24 a RN-29, RN-50. A RN-23 vem do histórico (T-07).
  - Pronto quando: cada regra tem teste, incluindo estudo à 1h da manhã e "Rever hoje" pendente de um dia para o outro.
- **T-09 Índice.** Montar, atualizar só o que mudou e refazer do zero.
  - Requisitos: RF-51, RNF-04.
  - Pronto quando: apagar o índice e reabrir mostra exatamente os mesmos dados.
- **T-10 Prova de sincronismo.** Teste automatizado com dois clones git do mesmo vault, alterados em paralelo.
  - Requisito: RNF-15.
  - Pronto quando: o merge sai limpo e os dois lados calculam o mesmo deck do dia.

### Telas

- **T-11 Início e vaults.** Criar, abrir, trocar e reabrir o último. Requisitos: RF-48, RF-49, RF-50. Regras: RN-45, RN-46, RN-47, RN-53.
- **T-12 Decks e cards.** Criar, editar, excluir e ver todos, com áudio já na criação. Requisitos: RF-22, RF-24, RF-25. Regras: RN-10, RN-14, RN-15, RN-34, RN-35. A ligação com histórias (RF-23) entra na etapa 2.
- **T-13 Player.** Componente único, usado depois nas histórias. Requisitos: RF-35, RF-36, RF-37. Regra: RN-36.
- **T-14 Revisão.** Virar o card, quatro ações, progresso da sessão e "Rever hoje". Requisitos: RF-27, RF-29. Regras: RN-17, RN-18, RN-23. Incluir teclado (RF-30) e desfazer (RF-31), que são baratos aqui.
- **T-15 MAR.** Registrar, listar, editar, excluir e ver o resumo da semana e do mês. Requisitos: RF-43, RF-44, RF-45, RNF-14. Regras: RN-37 a RN-44.
- **T-16 Painel.** Deck do dia, "Rever hoje" e MAR, com espaço reservado para a história atual. Requisitos: RF-01, RF-02, RNF-06, RNF-07.
- **T-17 Teste de ponta a ponta.** Criar vault, deck e cards, revisar com um Pular, registrar MAR, fechar e reabrir. Vale para `test:e2e` e `test:package`. Depois, gerar a primeira versão com a skill `build`.

**Fim da etapa:** use o app por uma semana antes de começar as histórias. Anote o que incomodar.
