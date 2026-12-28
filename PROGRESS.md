# Progresso do Mairú

Atualizado em: 2026-12-28

## Agora

- **Etapa:** 1, vault, flashcards e MAR
- **Tarefa em construção:** nenhuma. A T-18 foi concluída
- **Próxima tarefa:** gerar a versão 0.1.0 com a skill `build`. Depois, usar o app por uma semana antes de começar as histórias
- **Como continuar:** em um clone novo, rode `npm install` e `git config core.hooksPath .githooks`. O instalador do Windows em `dist/` já tem o design novo, e o AppImage que está lá é anterior a ele.

## Tarefas

Legenda: `[ ]` a fazer, `[~]` em construção, `[x]` concluída

**Etapa 0: provas técnicas**

- [x] T-01 Projeto base
- [x] T-02 Áudio
- [x] T-03 Grifo
- [x] T-04 Vault grande
- [x] T-05 Instalador

**Etapa 1: vault, flashcards e MAR**

- [x] T-06 Leitura e escrita do vault
- [x] T-07 Histórico
- [x] T-08 Domínio da revisão
- [x] T-09 Índice
- [x] T-10 Prova de sincronismo
- [x] T-11 Início e vaults
- [x] T-12 Decks e cards
- [x] T-13 Player
- [x] T-14 Revisão
- [x] T-15 MAR
- [x] T-16 Painel
- [x] T-17 Teste de ponta a ponta
- [x] T-18 Design e logo novos

**Próximas etapas:** 2 histórias, 3 anotações, 4 acabamento. As tarefas serão escritas ao fim da etapa 1.

## Decisões tomadas durante o desenvolvimento

Só o que não está em `docs/`. Formato: data, decisão e motivo.

- 2026-12-28: TypeScript 6.0.3, e não o 7, porque o `typescript-eslint` 8 só aceita versões abaixo da 6.1.
- 2026-12-28: as camadas são conferidas por `eslint-plugin-boundaries`. `tests/architecture.test.ts` testa todas as combinações; ao mudar a tabela do `AGENTS.md`, mude também `eslint.config.js` e esse teste.
- 2026-12-28: o `postinstall` roda `install-electron`, porque o Electron 45 não baixa mais o executável sozinho.
- 2026-12-28: o better-sqlite3 13 já traz o binário pronto, igual para Node e Electron. O script que o recompilaria está recusado em `allowScripts`.
- 2026-12-28: o preload é gerado em CommonJS (`index.cjs`), exigência do `sandbox`. A CSP só entra no build, porque o Vite usa scripts inline em desenvolvimento.
- 2026-12-28: `AudioPlayer` (`renderer/components`) recebe o caminho do áudio no vault. `audio-playback.ts` garante um som por vez e guarda a velocidade, que vale para todos os players e volta a 1x ao fechar o app. Quem abrir algo por cima de um player chama `pausePlayback`.
- 2026-12-28: o Chromium guarda a falha de cada endereço de áudio. Por isso, tentar de novo usa `?retry=`, que o `media://` ignora.
- 2026-12-28: grifo sem nenhuma palavra vizinha igual só é aceito se for uma frase única no texto. Assim, um "the" apagado não pula para outra frase. Regra em `docs/formato-do-vault.md`.
- 2026-12-28: a tela extrai o texto renderizado e pede a busca do grifo por IPC, porque o renderer não importa o `domain`.
- 2026-12-28: a página de teste de grifo (`features/highlight-test`, `main/ipc/highlight-test.ts`, `highlightTest` no IPC e `MAIRU_TEST_HIGHLIGHT=1`) sai na etapa 3. Ficam `domain/notes`, `application/notes` e `features/notes`.
- 2026-12-28: `yaml` 2.9.1 para ler e gravar o frontmatter, aprovado pelo usuário. Usado na T-04 e na T-06. `zustand` 5.1.1, já previsto na stack, guarda o estado dos vaults na tela.
- 2026-12-28: os scripts de `scripts/perf/` rodam em TypeScript direto, sem build, porque o Node 24 e o Electron 45 aceitam. Por isso importam com `.ts` no fim.
- 2026-12-28: `electron-builder` 26.18.0 e `@playwright/test` 1.66.1, já previstos na stack. O Playwright abre o Electron do projeto e não baixa navegadores.
- 2026-12-28: o AppImage usa o runtime 1.0.3 (`toolsets`), ainda beta no electron-builder. O padrão exige `libfuse2`, que falta no Fedora 45, e o app não abria.
- 2026-12-28: o `appId` é `dev.vhsyst.mairu`, do domínio do usuário (vhsyst.dev), e aparece em `electron-builder.yml` e `src/main/index.ts`. Mudá-lo depois faz o Windows tratar o app como outro.
- 2026-12-28: `VaultFiles` (`infrastructure/vault`) cumpre a `VaultFilesPort`. Antes de cada gravação, ele relê o arquivo e o `mairu.json`, porque um `git pull` pode trazer um formato mais novo com o app aberto.
- 2026-12-28: `HistoryFiles` (`infrastructure/vault`) cumpre a `HistoryPort` e recebe o id da instalação por parâmetro, vindo de `loadInstallationId` (`infrastructure/app-data`).
- 2026-12-28: `readAll` do histórico devolve os eventos por arquivo, e `mergeHistory` (`domain/history`) os junta. O índice usa a mesma função, em vez de repetir a regra em SQL.
- 2026-12-28: para gerar o `at` de um evento, use `formatDateTime(date, -date.getTimezoneOffset())`, de `domain/vaults/date-time.ts`.
- 2026-12-28: `createScheduler` (`domain/review`) é criado uma vez por vault e calcula o `Schedule` de cada card; `buildDailyQueue` monta as filas.
- 2026-12-28: `buildDailyQueue` recebe todos os cards do vault, porque os respondidos hoje contam no limite de novos. Para obter "hoje", use `studyDayOf` com o `at` atual, no fuso da máquina.
- 2026-12-28: `VaultIndex` (`infrastructure/index`) cumpre a `VaultIndexPort`. Quem grava um arquivo chama depois `saveItem` ou `addEvent`. O `OpenVault` chama `sync` ao abrir e ao voltar para a janela. Quem salvar o `mairu.json` precisa chamá-lo também.
- 2026-12-28: a atualização do índice roda em um worker (`main/vault-index.ts`), e as consultas, no processo principal. O WAL deixa consultar o índice anterior enquanto o novo é gravado.
- 2026-12-28: quem exclui um arquivo chama depois `removeItems` no índice. O histórico do item excluído continua guardado.
- 2026-12-28: `vault-index` é uma segunda entrada do build, para o `perf` e o `test:e2e` abrirem o índice sem tela. Ao mudar as tabelas, aumente `INDEX_VERSION` em `index-database.ts`.
- 2026-12-28: `tests/vault-sync.test.ts` executa o git de verdade, então o `npm test` exige o git instalado. O app continua sem executá-lo.
- 2026-12-28: `OpenVault` (`main/open-vault.ts`) guarda o vault aberto. As ações das telas usam `parts` (arquivos, histórico e índice), que é `null` sem vault. Toda mudança de estado vai para a tela por `vaults:state-changed`.
- 2026-12-28: `contentVersion`, no estado dos vaults, aumenta a cada ação e quando algo muda por fora. As telas buscam os dados de novo com `useVaultData` (`features/decks`).
- 2026-12-28: ações que alteram o vault passam por `OpenVault.run`, para ele não ser trocado nem fechado no meio. Dentro delas, use o `sync` recebido, e não `refresh`, que esperaria a própria ação terminar.
- 2026-12-28: cards, decks e áudios excluídos vão para a lixeira do sistema, aprovado pelo usuário. Um deck com arquivo em problema não é excluído. Regras em `docs/formato-do-vault.md`.
- 2026-12-28: um card precisa de frente ou de áudio, aprovado pelo usuário. O verso pode ficar vazio.
- 2026-12-28: no Markdown dos cards, links `http` e `https` abrem no navegador (`ExternalLink`, conferidos de novo no `main`), os outros viram texto, e imagens não aparecem.
- 2026-12-28: a pasta escolhida vira o vault, sem subpasta. Ela precisa estar vazia, mas arquivos ocultos, README e LICENSE são aceitos, para servir a um repositório recém-clonado.
- 2026-12-28: o id da instalação é guardado por nome de computador, porque copiar a pasta de dados para outra máquina repetiria o id e causaria conflito no histórico.
- 2026-12-28: só uma janela do app por pasta de dados, porque dois processos gravariam no mesmo histórico. O `npm run dev` usa `Mairú Dev`, para rodar junto com o app instalado.
- 2026-12-28: a tela não envia caminhos livres: só abre pastas dos recentes ou escolhidas na janela do sistema.
- 2026-12-28: para responder, a tela devolve o `lastReviewAt` que recebeu com o card. Se ele mudou, a resposta é recusada: um clique duplo ou um `git pull` não conta uma nota a mais.
- 2026-12-28: eventos do histórico são gravados por `recordEvent` (`application/review`), que cuida da ordem arquivo e depois índice. As histórias devem usá-lo também.
- 2026-12-28: `parts.reviewLimits` traz o limite de novos e a virada do dia, relidos do `mairu.json` a cada atualização.
- 2026-12-28: `useVaultData` agora fica em `features/vaults`. `useFocusCount` faz buscar de novo quando a janela recebe o foco, porque "hoje" muda sem nenhum arquivo mudar.
- 2026-12-28: `DashboardScreen` (`features/dashboard`) é a tela inicial do vault e abre a revisão, o MAR e os decks. O progresso e o desfazer da revisão valem só para a sessão aberta.
- 2026-12-28: cards excluídos contam no resumo de MAR, aprovado pelo usuário, porque o estudo aconteceu. O resumo mostra só a semana e o mês atuais.
- 2026-12-28: `reviewsWithin`, no índice, lê só as pastas dos meses do período e pode trazer revisões a mais: quem chama confere o dia de estudo de cada uma.
- 2026-12-28: `findItem` e os resultados comuns de salvar e excluir ficam em `application/vaults`. No `main`, ações que salvam ou excluem passam por `runItemAction`.
- 2026-12-28: `tests/e2e/main-flow.spec.ts` percorre a etapa 1 inteira sem preparar arquivos no vault. `press` e `screenshot`, comuns aos testes, ficam em `tests/e2e/window-actions.ts`. `MAIRU_APP_PATH` faz o `test:package` abrir outra cópia do app, como a instalada.
- 2026-12-28: T-18, aprovado pelo usuário: o painel diz "Bom estudo!", sem nome; sem a etiqueta "6 novos", que o IPC não informa; o gráfico da semana soma os minutos na tela, a partir de `listening.list`; "História atual" sai até a etapa 2, e o MAR fica ao lado do deck do dia. Onde o design contraria uma regra, vale a regra: só Pular antes de virar (RN-18) e "Rever hoje" acima do deck do dia (RN-29). Na revisão, o verso só entra na página ao virar, e o card que sai é uma cópia inerte (`card-exit.ts`), para a animação nunca atrasar a resposta. `VaultScreens` guarda a tela aberta e a navegação. Os pontos de quebra `sm` e `lg` do Tailwind agora são 680 e 1080 px, e os outros não existem. `assetsInlineLimit: 0`, porque a CSP bloqueia `data:`.

## Problemas conhecidos

- Dois computadores com o mesmo nome e a pasta de dados copiada de um para o outro ainda teriam o mesmo id de instalação.
- O AppImage só foi testado no Fedora do WSL. Falta um Linux comum: o usuário testará no CachyOS.
- `npm audit` acusa 8 falhas (1 alta, no `tar`), todas nas dependências do electron-builder, que não vão para o app. Sem correção na versão 26 atual.
- O áudio por `media://` e o grifo ainda não foram verificados no Linux.
- A lixeira do sistema só foi verificada no Windows. Onde não houver lixeira, como em alguns discos de rede, o app avisa e não exclui.
- Uma palavra comum grifada e apagada ainda pode pular para outra igual que tenha a mesma vizinha, como "in the".

## Últimas sessões

As 5 mais recentes, a mais nova primeiro. Formato: data, o que foi feito e o que ficou pendente.

- 2026-12-28: T-18 concluída no Windows: design e logo novos em todas as telas, com o material em `docs/design/`. As metas do `perf` continuam cumpridas (resumo de MAR: 155 ms, p95, meta 200 ms). `validate`, `test:e2e` e `test:package` passam, e os ícones novos aparecem no app e no instalador. `README.md` criado, com fotos em `docs/imagens/`. Pendente: testar no Linux.
- 2026-12-28: T-18 especificada, sem código: `docs/design.md` entrou no repositório, e a tarefa registra as etapas, os limites, a origem da logo e os pontos em que as imagens divergem do app. A primeira versão passou para depois dela. Pendente: tudo da T-18, a começar por copiar as imagens e a marca.
- 2026-12-28: T-17 concluída no Windows: o fluxo principal, da pasta vazia até reabrir o app e refazer o índice, passa no app compilado e no empacotado. Os 11 testes passam nos dois, o que resolve a pendência do app empacotado da T-12 à T-16 no Windows, com a lixeira ainda simulada. Pendente: testar no Linux.
- 2026-12-28: T-16 concluída e testada no Windows: painel com "Rever hoje", deck do dia em destaque, lugar da história atual, MAR e acesso aos decks, também a 480 px. Abrir o app até o painel leva 1.141 ms (p95, meta 3.000 ms). Corrigido o foco do teclado, que às vezes se perdia após excluir um card ou uma sessão. Pendente: testar no Linux.
- 2026-12-28: T-15 concluída e testada no Windows: registrar, editar, excluir e listar sessões de MAR, com o resumo da semana e do mês, só pelo teclado e a 480 px. Links abrem no navegador, também nos cards. Abrir o resumo leva 109 ms (p95, meta 200 ms). Corrigida uma tecla que se perdia logo após o card aparecer na revisão. Pendente: testar no Linux.

---

**Como manter este arquivo**

- Ao iniciar uma tarefa: marque `[~]` e preencha "Agora".
- Ao concluir: marque `[x]`, defina a próxima e registre a sessão.
- Ao interromper: em "Como continuar", diga o arquivo, o ponto exato e o próximo passo.
- Só marque `[x]` se o "Pronto quando" da tarefa foi verificado. Não registre como feito algo que não rodou.
- Mantenha até 120 linhas. O detalhe antigo está no git.
