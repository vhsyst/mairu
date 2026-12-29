# Progresso do Mairú

Atualizado em: 2026-12-28

## Agora

- **Etapa:** 3, anotações
- **Tarefa em construção:** nenhuma. A T-24 foi aprovada pelo usuário
- **Próxima tarefa:** T-25, pelo passo 1 de `docs/tarefas.md`
- **Como continuar:** o passo a passo de cada tarefa, da T-25 à T-26, está em `docs/tarefas.md`. O plano já foi aprovado: faça uma tarefa por vez, na ordem, e espere a aprovação das telas ao fim de cada uma. Não gere versão antes de concluir a T-25, porque até lá editar uma história pode deixar grifos sem lugar.
- **Ambiente:** em um clone novo, rode `npm install` e `git config core.hooksPath .githooks`. Para atualizar o app instalado, use a skill `build` e abra o instalador novo por cima.

## Tarefas

Legenda: `[ ]` a fazer, `[~]` em construção, `[x]` concluída

**Etapas 0 e 1**

- [x] T-01 a T-18: provas técnicas, vault, flashcards, MAR e design

**Etapa 2: histórias**

- [x] T-19 Domínio e índice
- [x] T-20 Criar, editar e excluir
- [x] T-21 Leitura: marcar como lida, "Você está aqui", continuar de onde parou, fonte, concluir, reabrir e reler
- [x] T-22 Painel e decks: história recomendada, "Continuar", ligar decks a histórias e folhear sem afetar o FSRS

**Etapa 3: anotações**

- [x] T-23 Grifos: grifar com ou sem nota, nota flutuante, remover, e tirar a página de teste
- [x] T-24 Post-its: coluna lateral que se esconde, com os grifos sem lugar
- [ ] T-25 Edição sem perder notas: a nota cujo trecho sumiu vira post-it
- [ ] T-26 Fechamento: ponta a ponta, git, `perf`, README, Linux e nova versão

**Próxima etapa:** 4, acabamento. As tarefas serão escritas ao fim da etapa 3.

## Decisões tomadas durante o desenvolvimento

Só o que não está em `docs/`. Formato: data, decisão e motivo.

- 2026-12-28: TypeScript 6.0.3, e não o 7, porque o `typescript-eslint` 8 só aceita versões abaixo da 6.1.
- 2026-12-28: as camadas são conferidas por `eslint-plugin-boundaries`. `tests/architecture.test.ts` testa todas as combinações; ao mudar a tabela do `AGENTS.md`, mude também `eslint.config.js` e esse teste.
- 2026-12-28: o `postinstall` roda `install-electron`, porque o Electron 45 não baixa mais o executável sozinho. O better-sqlite3 13 já traz o binário pronto, igual para Node e Electron. O script que o recompilaria está recusado em `allowScripts`.
- 2026-12-28: o preload é gerado em CommonJS (`index.cjs`), exigência do `sandbox`. A CSP só entra no build, porque o Vite usa scripts inline em desenvolvimento.
- 2026-12-28: `AudioPlayer` (`renderer/components`) recebe o caminho do áudio no vault. `audio-playback.ts` garante um som por vez e guarda a velocidade, que vale para todos os players e volta a 1x ao fechar o app. Quem abrir algo por cima de um player chama `pausePlayback`.
- 2026-12-28: o Chromium guarda a falha de cada endereço de áudio. Por isso, tentar de novo usa `?retry=`, que o `media://` ignora.
- 2026-12-28: grifo sem nenhuma palavra vizinha igual só é aceito se for uma frase única no texto. Assim, um "the" apagado não pula para outra frase. Regra em `docs/formato-do-vault.md`.
- 2026-12-28: a tela extrai o texto renderizado e pede a busca do grifo por IPC, porque o renderer não importa o `domain`.
- 2026-12-28: `yaml` 2.9.1 para ler e gravar o frontmatter, aprovado pelo usuário. Usado na T-04 e na T-06. `zustand` 5.1.1, já previsto na stack, guarda o estado dos vaults na tela.
- 2026-12-28: os scripts de `scripts/perf/` rodam em TypeScript direto, sem build, porque o Node 24 e o Electron 45 aceitam. Por isso importam com `.ts` no fim.
- 2026-12-28: `electron-builder` 26.18.0 e `@playwright/test` 1.66.1, já previstos na stack. O Playwright abre o Electron do projeto e não baixa navegadores.
- 2026-12-28: o AppImage usa o runtime 1.0.3 (`toolsets`), ainda beta no electron-builder. O padrão exige `libfuse2`, que falta no Fedora 45, e o app não abria.
- 2026-12-28: o `appId` é `dev.vhsyst.mairu`, do domínio do usuário (vhsyst.dev), e aparece em `electron-builder.yml` e `src/main/index.ts`. Mudá-lo depois faz o Windows tratar o app como outro.
- 2026-12-28: `VaultFiles` (`infrastructure/vault`) cumpre a `VaultFilesPort`. Antes de cada gravação, ele relê o arquivo e o `mairu.json`, porque um `git pull` pode trazer um formato mais novo com o app aberto.
- 2026-12-28: `HistoryFiles` (`infrastructure/vault`) cumpre a `HistoryPort` e recebe o id da instalação por parâmetro, vindo de `loadInstallationId` (`infrastructure/app-data`).
- 2026-12-28: `readAll` do histórico devolve os eventos por arquivo, e `mergeHistory` (`domain/history`) os junta. O índice usa a mesma função, em vez de repetir a regra em SQL.
- 2026-12-28: para gerar o `at` de um evento, use `formatDateTime(date, -date.getTimezoneOffset())`, de `domain/vaults/date-time.ts`.
- 2026-12-28: `createScheduler` (`domain/review`) é criado uma vez por vault e calcula o `Schedule` de cada card; `buildDailyQueue` monta as filas. `buildDailyQueue` recebe todos os cards do vault, porque os respondidos hoje contam no limite de novos. Para obter "hoje", use `studyDayOf` com o `at` atual, no fuso da máquina.
- 2026-12-28: `VaultIndex` (`infrastructure/index`) cumpre a `VaultIndexPort`. Quem grava um arquivo chama depois `saveItem` ou `addEvent`. O `OpenVault` chama `sync` ao abrir e ao voltar para a janela. Quem salvar o `mairu.json` precisa chamá-lo também.
- 2026-12-28: a atualização do índice roda em um worker (`main/vault-index.ts`), e as consultas, no processo principal. O WAL deixa consultar o índice anterior enquanto o novo é gravado.
- 2026-12-28: quem exclui um arquivo chama depois `removeItems` no índice. O histórico do item excluído continua guardado.
- 2026-12-28: `vault-index` é uma segunda entrada do build, para o `perf` e o `test:e2e` abrirem o índice sem tela. Ao mudar as tabelas, aumente `INDEX_VERSION` em `index-database.ts`.
- 2026-12-28: `tests/vault-sync.test.ts` executa o git de verdade, então o `npm test` exige o git instalado. O app continua sem executá-lo.
- 2026-12-28: `OpenVault` (`main/open-vault.ts`) guarda o vault aberto. As ações das telas usam `parts` (arquivos, histórico e índice), que é `null` sem vault. Toda mudança de estado vai para a tela por `vaults:state-changed`.
- 2026-12-28: `contentVersion`, no estado dos vaults, aumenta a cada ação e quando algo muda por fora. As telas buscam os dados de novo com `useVaultData` (`features/vaults`).
- 2026-12-28: ações que alteram o vault passam por `OpenVault.run`, para ele não ser trocado nem fechado no meio. Dentro delas, use o `sync` recebido, e não `refresh`, que esperaria a própria ação terminar.
- 2026-12-28: cards, decks e áudios excluídos vão para a lixeira do sistema, aprovado pelo usuário. Um deck com arquivo em problema não é excluído. Regras em `docs/formato-do-vault.md`.
- 2026-12-28: um card precisa de frente ou de áudio, aprovado pelo usuário. O verso pode ficar vazio.
- 2026-12-28: no Markdown dos cards, links `http` e `https` abrem no navegador (`ExternalLink`, conferidos de novo no `main`), os outros viram texto, e imagens não aparecem.
- 2026-12-28: a pasta escolhida vira o vault, sem subpasta. Ela precisa estar vazia, mas arquivos ocultos, README e LICENSE são aceitos, para servir a um repositório recém-clonado.
- 2026-12-28: o id da instalação é guardado por nome de computador, porque copiar a pasta de dados para outra máquina repetiria o id e causaria conflito no histórico.
- 2026-12-28: só uma janela do app por pasta de dados, porque dois processos gravariam no mesmo histórico. O `npm run dev` usa `Mairú Dev`, para rodar junto com o app instalado.
- 2026-12-28: a tela não envia caminhos livres: só abre pastas dos recentes ou escolhidas na janela do sistema.
- 2026-12-28: para responder, a tela devolve o `lastReviewAt` que recebeu com o card. Se ele mudou, a resposta é recusada: um clique duplo ou um `git pull` não conta uma nota a mais.
- 2026-12-28: `parts.reviewLimits` traz o limite de novos e a virada do dia, relidos do `mairu.json` a cada atualização.
- 2026-12-28: `useVaultData` agora fica em `features/vaults`. `useFocusCount` faz buscar de novo quando a janela recebe o foco, porque "hoje" muda sem nenhum arquivo mudar.
- 2026-12-28: `DashboardScreen` (`features/dashboard`) é a tela inicial do vault e abre a revisão, o MAR e os decks. O progresso e o desfazer da revisão valem só para a sessão aberta.
- 2026-12-28: cards excluídos contam no resumo de MAR, aprovado pelo usuário, porque o estudo aconteceu. O resumo mostra só a semana e o mês atuais.
- 2026-12-28: `reviewsWithin`, no índice, lê só as pastas dos meses do período e pode trazer revisões a mais: quem chama confere o dia de estudo de cada uma.
- 2026-12-28: `findItem` e os resultados comuns de salvar e excluir ficam em `application/vaults`. No `main`, ações que salvam ou excluem passam por `runItemAction`.
- 2026-12-28: `tests/e2e/main-flow.spec.ts` percorre a etapa 1 inteira sem preparar arquivos no vault. `press` e `screenshot`, comuns aos testes, ficam em `tests/e2e/window-actions.ts`. `MAIRU_APP_PATH` faz o `test:package` abrir outra cópia do app, como a instalada.
- 2026-12-28: T-18, aprovado pelo usuário: o painel diz "Bom estudo!", sem nome; sem a etiqueta "6 novos", que o IPC não informa; o gráfico da semana soma os minutos na tela, a partir de `listening.list`; "História atual" sai até a etapa 2, e o MAR fica ao lado do deck do dia. Onde o design contraria uma regra, vale a regra: só Pular antes de virar (RN-18) e "Rever hoje" acima do deck do dia (RN-29). Na revisão, o verso só entra na página ao virar, e o card que sai é uma cópia inerte (`card-exit.ts`), para a animação nunca atrasar a resposta. `VaultScreens` guarda a tela aberta e a navegação. Os pontos de quebra `sm` e `lg` do Tailwind agora são 680 e 1080 px, e os outros não existem. `assetsInlineLimit: 0`, porque a CSP bloqueia `data:`.
- 2026-12-28: a semana de uso antes da etapa 2 foi dispensada, e o CodeMirror saiu da stack, aprovados pelo usuário. O editor de histórias usa um campo de texto com prévia.
- 2026-12-28: `progressOf` (`domain/stories`) calcula o progresso com os eventos de `storyEvents` ou `allStoryEvents`, do índice. Reabrir uma história desfaz a última conclusão, para um clique por engano não adiantar a releitura (RN-08).
- 2026-12-28: `StoriesScreen` alterna entre lista, história e editor. O editor protege o texto com `useProtectChanges`, e quem troca de tela ou de vault passa por `leaveScreen` (`renderer/components/unsaved-changes.ts`).
- 2026-12-28: a escolha de áudio é uma só para cards e histórias: `AudioField` na tela, `main/ipc/audio.ts` e `application/audio`.
- 2026-12-28: salvar uma história sem mudanças não regrava o arquivo. Por isso, `markPart` preenche o id que falta antes de salvar e só depois grava o evento. Toda parte precisa de texto ou de áudio.
- 2026-12-28: eventos do histórico são gravados por `recordEvent` (`application/history`), que cuida da ordem arquivo e depois índice. As ações da leitura recebem de volta a `revision` e o `progressVersion` (quantidade de eventos e id do último) e são recusadas se um deles mudou.
- 2026-12-28: o tamanho da fonte fica em `reading.json` (`ReadingSettingsFile`), que a T-24 pode ampliar. Na leitura, a tela segura `Ctrl +`, `Ctrl -` e `Ctrl 0`, e o menu do Electron não dá zoom. Nas outras telas, ele continua dando.
- 2026-12-28: a recomendação (`recommendStory`, `domain/stories`) é recalculada a cada consulta: ao concluir a história, o painel já sugere a próxima. Aprovado pelo usuário, assim como o limite de 6 em "Outras histórias". `storyIds`, no deck, traz também os ids de histórias que não existem, e o formulário os devolve ao salvar, porque a história pode chegar em um `git pull`. Um id novo só é gravado se a história existir (`linkedStories`). `BrowseScreen` (`features/decks`) folheia o deck só com `decks.show` e reaproveita o `ReviewCard`. `StoriesScreen` e `DecksScreen` recebem de `VaultScreens` o que abrir primeiro.
- 2026-12-28: `HighlightedStory` (`features/notes`) envolve as partes da leitura e cuida de seleção, pintura, popup e lista. `highlights.list` recebe o texto renderizado de cada parte (`data-part-text`) e devolve as posições; abrir a história nunca grava. "Grifar e anotar" só cria o arquivo ao salvar. `FloatingBox` é um popover manual, para um clique fora não perder uma nota não salva. Criar um grifo exige o mouse, porque o Electron não seleciona texto comum pelo teclado; a lista cobre abrir, editar e remover. `ensurePartIds` (`application/stories`) preenche o id que falta antes de gravar algo sobre uma parte. `NotesColumn` junta post-its e grifos, e continua na página quando escondida, para não perder um texto não salvo. O aviso de texto não salvo é um só para o app, então `HighlightedStory` nunca deixa o popup e um post-it em edição abertos juntos. `useNotesVisibility` guarda em `reading.json` só a escolha da janela larga.

## Problemas conhecidos

- Dois computadores com o mesmo nome e a pasta de dados copiada de um para o outro ainda teriam o mesmo id de instalação.
- O AppImage só foi testado no Fedora do WSL. Falta um Linux comum: o usuário testará no CachyOS.
- `npm audit` acusa 8 falhas (1 alta, no `tar`), todas nas dependências do electron-builder, que não vão para o app. Sem correção na versão 26 atual.
- O áudio por `media://` e o grifo ainda não foram verificados no Linux.
- A lixeira do sistema só foi verificada no Windows. Onde não houver lixeira, como em alguns discos de rede, o app avisa e não exclui.
- Uma palavra comum grifada e apagada ainda pode pular para outra igual que tenha a mesma vizinha, como "in the".

## Últimas sessões

As 5 mais recentes, a mais nova primeiro. Formato: data, o que foi feito e o que ficou pendente.

- 2026-12-28: T-24 concluída no Windows, com as telas aprovadas: coluna de notas com post-its, esconder e mostrar, e grifos sem lugar. `validate` e os 16 testes de `test:e2e` passam. Pendente: `perf`, `test:package` e Linux, na T-26.
- 2026-12-28: T-23 concluída no Windows, com as telas aprovadas: grifar com ou sem nota, popup, lista de grifos, remoção e saída da página de teste. `validate` e os 15 testes de `test:e2e` passam. Pendente: `perf`, `test:package` e Linux, na T-26.
- 2026-12-28: T-22 concluída no Windows, com as telas aprovadas: recomendação, painel, ligação entre decks e histórias, e folhear. `validate` e os 14 testes de `test:e2e` passam. Pendente: `perf`, `test:package` e Linux, na T-26.
- 2026-12-28: T-21 concluída no Windows, com as telas aprovadas: leitura com progresso, conclusão, releitura e tamanho da fonte. `validate` e os 13 testes de `test:e2e` passam. Pendente: `perf`, `test:package` e Linux, na T-26.
- 2026-12-28: etapas 2 e 3 planejadas (T-19 a T-26). T-19 concluída: progresso das histórias e eventos por história no índice, que é refeito ao atualizar o app. T-20 construída no Windows: lista, editor e exclusão de histórias. `validate` e os 12 testes de `test:e2e` passam. Telas aprovadas, e T-21 a T-26 detalhadas em `docs/tarefas.md`. Pendente: `perf`, `test:package` e Linux, na T-26.

---

**Como manter este arquivo**

- Ao iniciar uma tarefa: marque `[~]` e preencha "Agora".
- Ao concluir: marque `[x]`, defina a próxima e registre a sessão.
- Ao interromper: em "Como continuar", diga o arquivo, o ponto exato e o próximo passo.
- Só marque `[x]` se o "Pronto quando" da tarefa foi verificado. Não registre como feito algo que não rodou.
- Mantenha até 120 linhas. O detalhe antigo está no git.
