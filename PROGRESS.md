# Progresso do Mairú

Atualizado em: 2026-12-31

## Agora

- **Etapa:** 4, uso diário (0.2.0)
- **Tarefa em construção:** T-40. A licença já está pronta (`LICENSE` e `LICENSE-ARTWORK.md`)
- **Próxima tarefa:** o resto da T-40, README em inglês e português com fotos novas
- **Como continuar:** a T-39 está concluída. Da T-40, falta o README; comece pelo plano, em `docs/tarefas.md` e `docs/roadmap.md`. A 0.2.0 está publicada no GitHub para Linux, e a 0.1.0, para Windows e Linux.
- **Ambiente:** em um clone novo, rode `npm install` e `git config core.hooksPath .githooks`. Para atualizar o app instalado, use a skill `build` e abra o instalador novo por cima. No Linux, feche o app e copie o AppImage novo sobre `~/.local/bin/mairu`; o atalho fica em `~/.local/share/applications/mairu.desktop`.

## Tarefas

Legenda: `[ ]` a fazer, `[~]` em construção, `[x]` concluída

**Etapas 0 a 3 (0.1.0)**

- [x] T-01 a T-25 e T-27 a T-29: vault, flashcards, MAR, design, histórias, anotações, logo oficial e modo escuro
- [x] T-26 Fechamento: ponta a ponta, git, `perf`, README, Linux e a versão 0.1.0

**Etapa 4: uso diário (0.2.0)**

- [x] T-30 Base segura: teste com vault da 0.1.0, eventos desconhecidos e permissões
- [x] T-31 Cópia diária dos textos e do histórico
- [x] T-32 Lista de problemas
- [x] T-33 Idiomas da interface: português, inglês, espanhol e japonês
- [x] T-34 Ícones e cantos mais retos
- [x] T-35 Arrastar e soltar áudio
- [x] T-36 Atalhos `R` e `E`
- [x] T-37 Mover card entre decks
- [x] T-38 Filtro de histórias e decks
- [x] T-39 Busca geral com `Ctrl+F`
- [~] T-40 README em inglês e português, e licença MIT

**Etapa 5: história bilíngue (0.3.0)**

- [ ] T-41 Tradução opcional na história
- [ ] T-42 Trecho de áudio no card
- [ ] T-43 Grifo vira card
- [ ] T-44 Gravar pelo microfone

**Etapa 6: motivação (0.4.0)**

- [ ] T-45 Mural de streaks
- [ ] T-46 Quiz com os decks

## Decisões tomadas durante o desenvolvimento

Só o que não está em `docs/`. Formato: data, decisão e motivo.

- 2026-12-28: TypeScript 6.0.3, e não o 7, porque o `typescript-eslint` 8 só aceita versões abaixo da 6.1.
- 2026-12-28: as camadas são conferidas por `eslint-plugin-boundaries`. `tests/architecture.test.ts` testa todas as combinações; ao mudar a tabela do `AGENTS.md`, mude também `eslint.config.js` e esse teste.
- 2026-12-28: o `postinstall` roda `install-electron`, porque o Electron 45 não baixa mais o executável sozinho. O better-sqlite3 13 já traz o binário pronto, igual para Node e Electron. O script que o recompilaria está recusado em `allowScripts`.
- 2026-12-28: o preload é gerado em CommonJS (`index.cjs`), exigência do `sandbox`. A CSP só entra no build, porque o Vite usa scripts inline em desenvolvimento.
- 2026-12-28: `AudioPlayer` (`renderer/components`) recebe o caminho do áudio no vault. `audio-playback.ts` garante um som por vez e guarda a velocidade, que vale para todos os players e volta a 1x ao fechar o app. Quem abrir algo por cima de um player chama `pausePlayback`. O Chromium guarda a falha de cada endereço de áudio. Por isso, tentar de novo usa `?retry=`, que o `media://` ignora. A escolha de áudio é uma só para cards e histórias: `AudioField` na tela, `main/ipc/audio.ts` e `application/audio`.
- 2026-12-28: grifo sem nenhuma palavra vizinha igual só é aceito se for uma frase única no texto. Assim, um "the" apagado não pula para outra frase. Regra em `docs/formato-do-vault.md`. A tela extrai o texto renderizado e pede a busca do grifo por IPC, porque o renderer não importa o `domain`.
- 2026-12-28: `yaml` 2.9.1 para ler e gravar o frontmatter, aprovado pelo usuário. Usado na T-04 e na T-06. `zustand` 5.1.1, já previsto na stack, guarda o estado dos vaults na tela.
- 2026-12-28: os scripts de `scripts/perf/` rodam em TypeScript direto, sem build, porque o Node 24 e o Electron 45 aceitam. Por isso importam com `.ts` no fim.
- 2026-12-28: `electron-builder` 26.18.0 e `@playwright/test` 1.66.1, já previstos na stack. O Playwright abre o Electron do projeto e não baixa navegadores. O AppImage usa o runtime 1.0.3 (`toolsets`), ainda beta no electron-builder. O padrão exige `libfuse2`, que falta no Fedora 45, e o app não abria. O `appId` é `dev.vhsyst.mairu`, do domínio do usuário (vhsyst.dev), e aparece em `electron-builder.yml` e `src/main/index.ts`. Mudá-lo depois faz o Windows tratar o app como outro.
- 2026-12-28: `VaultFiles` (`infrastructure/vault`) cumpre a `VaultFilesPort`. Antes de cada gravação, ele relê o arquivo e o `mairu.json`, porque um `git pull` pode trazer um formato mais novo com o app aberto. `HistoryFiles` (`infrastructure/vault`) cumpre a `HistoryPort` e recebe o id da instalação por parâmetro, vindo de `loadInstallationId` (`infrastructure/app-data`). `readAll` do histórico devolve os eventos por arquivo, e `mergeHistory` (`domain/history`) os junta. O índice usa a mesma função, em vez de repetir a regra em SQL. Para gerar o `at` de um evento, use `formatDateTime(date, -date.getTimezoneOffset())`, de `domain/vaults/date-time.ts`. Eventos do histórico são gravados por `recordEvent` (`application/history`), que cuida da ordem arquivo e depois índice. As ações da leitura recebem de volta a `revision` e o `progressVersion` (quantidade de eventos e id do último) e são recusadas se um deles mudou.
- 2026-12-28: `createScheduler` (`domain/review`) é criado uma vez por vault e calcula o `Schedule` de cada card; `buildDailyQueue` monta as filas. `buildDailyQueue` recebe todos os cards do vault, porque os respondidos hoje contam no limite de novos. Para obter "hoje", use `studyDayOf` com o `at` atual, no fuso da máquina. Para responder, a tela devolve o `lastReviewAt` que recebeu com o card. Se ele mudou, a resposta é recusada: um clique duplo ou um `git pull` não conta uma nota a mais. `parts.reviewLimits` traz o limite de novos e a virada do dia, relidos do `mairu.json` a cada atualização.
- 2026-12-28: `VaultIndex` (`infrastructure/index`) cumpre a `VaultIndexPort`. Quem grava um arquivo chama depois `saveItem` ou `addEvent`. O `OpenVault` chama `sync` ao abrir e ao voltar para a janela. Quem salvar o `mairu.json` precisa chamá-lo também. A atualização do índice roda em um worker (`main/vault-index.ts`), e as consultas, no processo principal. O WAL deixa consultar o índice anterior enquanto o novo é gravado. Quem exclui um arquivo chama depois `removeItems` no índice. O histórico do item excluído continua guardado. `vault-index` é uma segunda entrada do build, para o `perf` e o `test:e2e` abrirem o índice sem tela. Ao mudar as tabelas, aumente `INDEX_VERSION` em `index-database.ts`. `reviewsWithin`, no índice, lê só as pastas dos meses do período e pode trazer revisões a mais: quem chama confere o dia de estudo de cada uma.
- 2026-12-28: `tests/vault-sync.test.ts` executa o git de verdade, então o `npm test` exige o git instalado. O app continua sem executá-lo.
- 2026-12-28: `OpenVault` (`main/open-vault.ts`) guarda o vault aberto. As ações das telas usam `parts` (arquivos, histórico e índice), que é `null` sem vault. Toda mudança de estado vai para a tela por `vaults:state-changed`. `contentVersion`, no estado dos vaults, aumenta a cada ação e quando algo muda por fora. As telas buscam os dados de novo com `useVaultData` (`features/vaults`). Ações que alteram o vault passam por `OpenVault.run`, para ele não ser trocado nem fechado no meio. Dentro delas, use o `sync` recebido, e não `refresh`, que esperaria a própria ação terminar. `useVaultData` agora fica em `features/vaults`. `useFocusCount` faz buscar de novo quando a janela recebe o foco, porque "hoje" muda sem nenhum arquivo mudar.
- 2026-12-28: cards, decks e áudios excluídos vão para a lixeira do sistema, aprovado pelo usuário. Um deck com arquivo em problema não é excluído. Regras em `docs/formato-do-vault.md`. Um card precisa de frente ou de áudio, aprovado pelo usuário. O verso pode ficar vazio. No Markdown dos cards, links `http` e `https` abrem no navegador (`ExternalLink`, conferidos de novo no `main`), os outros viram texto, e imagens não aparecem. Cards excluídos contam no resumo de MAR, aprovado pelo usuário, porque o estudo aconteceu. O resumo mostra só a semana e o mês atuais.
- 2026-12-28: a pasta escolhida vira o vault, sem subpasta. Ela precisa estar vazia, mas arquivos ocultos, README e LICENSE são aceitos, para servir a um repositório recém-clonado. O id da instalação é guardado por nome de computador, porque copiar a pasta de dados para outra máquina repetiria o id e causaria conflito no histórico. Só uma janela do app por pasta de dados, porque dois processos gravariam no mesmo histórico. O `npm run dev` usa `Mairú Dev`, para rodar junto com o app instalado. A tela não envia caminhos livres: só abre pastas dos recentes ou escolhidas na janela do sistema.
- 2026-12-28: `DashboardScreen` (`features/dashboard`) é a tela inicial do vault e abre a revisão, o MAR e os decks. O progresso e o desfazer da revisão valem só para a sessão aberta. `findItem` e os resultados comuns de salvar e excluir ficam em `application/vaults`. No `main`, ações que salvam ou excluem passam por `runItemAction`.
- 2026-12-28: `tests/e2e/main-flow.spec.ts` percorre a etapa 1 inteira sem preparar arquivos no vault. `press` e `screenshot`, comuns aos testes, ficam em `tests/e2e/window-actions.ts`. `MAIRU_APP_PATH` faz o `test:package` abrir outra cópia do app, como a instalada.
- 2026-12-28: T-18, aprovado pelo usuário: o painel diz "Bom estudo!", sem nome; sem a etiqueta "6 novos", que o IPC não informa; o gráfico da semana soma os minutos na tela, a partir de `listening.list`; "História atual" sai até a etapa 2, e o MAR fica ao lado do deck do dia. Onde o design contraria uma regra, vale a regra: só Pular antes de virar (RN-18) e "Rever hoje" acima do deck do dia (RN-29). Na revisão, o verso só entra na página ao virar, e o card que sai é uma cópia inerte (`card-exit.ts`), para a animação nunca atrasar a resposta. `VaultScreens` guarda a tela aberta e a navegação. Os pontos de quebra `sm` e `lg` do Tailwind agora são 680 e 1080 px, e os outros não existem. `assetsInlineLimit: 0`, porque a CSP bloqueia `data:`.
- 2026-12-28: a semana de uso antes da etapa 2 foi dispensada, e o CodeMirror saiu da stack, aprovados pelo usuário. O editor de histórias usa um campo de texto com prévia.
- 2026-12-28: `progressOf` (`domain/stories`) calcula o progresso com os eventos de `storyEvents` ou `allStoryEvents`, do índice. Reabrir uma história desfaz a última conclusão, para um clique por engano não adiantar a releitura (RN-08).
- 2026-12-28: `StoriesScreen` alterna entre lista, história e editor. O editor protege o texto com `useProtectChanges`, e quem troca de tela ou de vault passa por `leaveScreen` (`renderer/components/unsaved-changes.ts`).
- 2026-12-28: salvar uma história sem mudanças não regrava o arquivo. Por isso, `markPart` preenche o id que falta antes de salvar e só depois grava o evento. Toda parte precisa de texto ou de áudio.
- 2026-12-28: o tamanho da fonte fica em `reading.json` (`ReadingSettingsFile`), que a T-24 pode ampliar. Na leitura, a tela segura `Ctrl +`, `Ctrl -` e `Ctrl 0`, e o menu do Electron não dá zoom. Nas outras telas, ele continua dando.
- 2026-12-28: a recomendação (`recommendStory`, `domain/stories`) é recalculada a cada consulta: ao concluir a história, o painel já sugere a próxima. Aprovado pelo usuário, assim como o limite de 6 em "Outras histórias". `storyIds`, no deck, traz também os ids de histórias que não existem, e o formulário os devolve ao salvar, porque a história pode chegar em um `git pull`. Um id novo só é gravado se a história existir (`linkedStories`). `BrowseScreen` (`features/decks`) folheia o deck só com `decks.show` e reaproveita o `ReviewCard`. `StoriesScreen` e `DecksScreen` recebem de `VaultScreens` o que abrir primeiro.
- 2026-12-28: `HighlightedStory` (`features/notes`) envolve as partes da leitura e cuida de seleção, pintura, popup e lista. `highlights.list` recebe o texto renderizado de cada parte (`data-part-text`) e devolve as posições; abrir a história nunca grava. "Grifar e anotar" só cria o arquivo ao salvar. `FloatingBox` é um popover manual, para um clique fora não perder uma nota não salva. Criar um grifo exige o mouse, porque o Electron não seleciona texto comum pelo teclado; a lista cobre abrir, editar e remover. `ensurePartIds` (`application/stories`) preenche o id que falta antes de gravar algo sobre uma parte. `NotesColumn` junta post-its e grifos, e continua na página quando escondida, para não perder um texto não salvo. O aviso de texto não salvo é um só para o app, então `HighlightedStory` nunca deixa o popup e um post-it em edição abertos juntos. `useNotesVisibility` guarda em `reading.json` só a escolha da janela larga. Ao salvar uma história, `renderPartTexts` (`features/notes`) desenha as partes fora da página, e `editStory` recusa salvar se faltar o texto de uma parte mantida, para nunca converter uma nota por engano. `relocateHighlight` (`domain/notes`) decide o que gravar de cada grifo. Uma nota que falha ao gravar não impede a história de ser salva: o próximo salvamento tenta de novo. Um trecho levado para outra parte conta como apagado, e um post-it convertido não volta a ser grifo. Aprovado pelo usuário no plano.
- 2026-12-28: T-27 e T-28, no plano aprovado pelo usuário: "Rever hoje" segue acima do deck do dia (RN-29), embora o design novo o ponha abaixo. No fim da revisão, "cards revisados" conta só a sessão aberta, e um deck aberto já vazio diz "Nenhum card falta neste deck". `CardPile` (`features/review`) usa `cqw`, então precisa de um bloco `@container`. O `design.md` do pacote novo não tinha as decisões das etapas 2 e 3: foi juntado, não copiado.
- 2026-12-29: T-29, no plano aprovado pelo usuário: o tema fica em `preferences.json`, e não em `reading.json`, que é descartado inteiro se a fonte for inválida. O padrão é igual ao sistema. `nativeTheme.themeSource` comanda o CSS (`prefers-color-scheme`), então a tela não guarda o tema: `theme-store` só reflete o que o `main` avisa. `launchApp`, dos testes, começa no claro, para não depender do computador, e usa `colorScheme: null`, porque o Playwright fixaria o claro. Nos testes, `select` confere a seleção antes de soltar o mouse: com várias janelas abertas, o Chromium às vezes para de estendê-la.
- 2026-12-31: roadmap aprovado pelo usuário, em `docs/roadmap.md`: proteção dos dados antes das features, nenhuma mudança que quebre o vault sem plano e aprovação antes, quatro idiomas, MIT para o código com a arte à parte, e vaquinha que cresce ou se anima sem data. Dicionários próprios no lugar do `i18next` são proposta, a confirmar no plano da T-33.
- 2026-12-31: T-30, no plano aprovado pelo usuário: `tests/vaults/<versão>/` guarda o vault gravado por cada versão publicada e o `expected.json` com o que ela entendia dele. `tests/compatibility.test.ts` percorre todas as pastas, que nunca são refeitas. `npm run compat:vault` gera a da versão atual, na skill `release`. Um campo, arquivo ou evento novo entra em `scripts/compat/create-vault.ts`. Um tipo novo de evento também exige aumentar `INDEX_VERSION`, porque a versão anterior o ignorou. `main/permissions.ts` nega toda permissão, e a T-44 abrirá só o microfone.
- 2026-12-31: T-31, no plano aprovado pelo usuário: `backUpVault` (`application/backups`) copia, avisa que o vault já pode ser lido e só cerca de 40 s depois completa a cópia, porque forçar o `fsync` de 23 mil arquivos levava até 54 s e, depois que o sistema grava sozinho, leva 0,1 s. O nome da pasta é o único registro de data e versão. `OpenVault` guarda as cópias em andamento por vault. Depois de uma falha, só tenta de novo ao reabrir o vault. O app recusa abrir um vault de dentro de `backups/`. Nos testes, `runBackup: runBackupTask` copia sem worker, e `backupSettleMs: 0` tira a espera.
- 2026-12-31: T-32, no plano aprovado pelo usuário: refazer o índice começa sem confirmação, porque não apaga dados, e o app não corrige nem exclui um arquivo com problema. `listProblems` (`application/vaults`) junta os arquivos com o mesmo id. `OpenVault.rebuildIndex` usa a fila das outras ações. Se falhar, ele chama a atualização comum, que mantém o vault aberto com o índice anterior ou o fecha com um aviso.
- 2026-12-31: T-33, no plano aprovado pelo usuário: dicionários próprios, sem `i18next`, como objeto tipado. `pt-BR.ts` define as chaves (`Texts`), e a tela lê com `useTexts()` (`renderer/components/language-store.ts`). O `main` usa `texts()` nas janelas do sistema. O campo de data é do Chromium e só muda de idioma ao abrir o app: `readLanguage` passa `--lang` antes do `ready`, e Ajustes avisa. A ordem dos decks não muda com o idioma. `tests/screen-texts.test.ts` recusa texto fixo nas telas. O espanhol e o japonês ainda não foram lidos por alguém que fale esses idiomas.
- 2026-12-31: T-34, com as telas aprovadas pelo usuário: `renderer/components/icons.ts` liga cada ação ao seu ícone e é o único que importa o Phosphor. `tests/screen-design.test.ts` recusa outra biblioteca e cantos fora de `main.css`. Nos botões de destaque, `icon` entra no lugar da seta ao criar, salvar ou concluir. O tamanho da fonte usa lupas, porque o Phosphor não tem "A menor" e "A maior". A pedido do usuário, o espaçamento é um só em todas as telas: 20 entre blocos e 28 do título da tela ao conteúdo (`docs/design.md`, seção 4).
- 2026-12-31: T-35, no plano aprovado pelo usuário: `followFileDrag` (`renderer/components/file-drag.ts`) acompanha os arquivos arrastados na janela inteira, e cada área se identifica com `data-drop-zone`. O caminho só existe no `preload` (`webUtils.getPathForFile`), e um `File` criado pela tela não tem caminho, então é recusado. `checkAudioSource` (`infrastructure/audio`) serve ao soltar e ao salvar. Nos testes, o `Input.dispatchDragEvent` do Chromium arrasta arquivos com caminho real, mas cancelar por ele não avisa a página.
- 2026-12-31: T-36, no plano aprovado pelo usuário: todo atalho fica em `renderer/components/shortcuts.ts`, e a tela diz o que ele faz com `useShortcuts`. Um novo entra também em `ShortcutsDialog`, a lista do `?`. Os players se registram em `audio-playback.ts`, e `replayAudio` recebe o áudio que vale se nenhum tocou (RN-59). Em uma história sem parte atual, vale o geral, e `E` também funciona ao folhear, aprovados pelo usuário. O card da revisão traz a `revision`, para a edição.
- 2026-12-31: T-37, no plano aprovado pelo usuário: `VaultFiles.moveCard` só renomeia o arquivo, e `moveItem`, no índice, troca o caminho em uma transação. "Desfazer" é a mesma ação, de volta. A pedido do usuário, `MoreMenu` (`renderer/components`) junta as ações menos usadas do card, do deck e da história, e o conteúdo vai até 1152 px, com a lateral de até 280. MAR, post-its e partes do editor seguem com os botões à vista: têm duas ações ou usam as setas várias vezes seguidas. `matchesSearch` (`renderer/components/search-text.ts`) é a busca sem acentos, que a T-38 pode usar. Nos testes, `choose` escolhe uma ação do menu.
- 2026-12-31: T-38, no plano aprovado pelo usuário: `ListFilters` e `useFilter` (`renderer/components`) servem às três listas. A lista usa o filtro com `useDeferredValue` e precisa ser um `memo`, para não atrasar a digitação. Os filtros de Histórias e Decks ficam em `VaultScreens` e valem até trocar de vault; o do deck, só com ele aberto. "Ver todas", no painel, limpa o de Histórias, e criar um card limpa o do deck. `decks.list` traz id e título das histórias ligadas. Nos testes, um card e um deck com o mesmo id somem das listas.
- 2026-12-31: T-39, no plano aprovado pelo usuário: a tabela `texts` (FTS5) tem o mesmo `rowid` de `items` e guarda o texto já por `foldText` (`domain/search`), a mesma regra que acha as palavras no trecho e na tela. O índice agora termina em `-2.sqlite`, e o antigo é apagado: a 0.1.0 não consegue refazer um índice com tabela FTS5, e quem voltasse para ela não abriria o vault. `VaultScreens` abre o resultado, e `FoundText` (`features/search`) espera o texto aparecer, rola até ele e o pinta. A nota de um grifo abre no popup dela. Um item novo que a busca deva ler entra em `searchableTextOf`, com `INDEX_VERSION` maior.
- 2026-12-31: a 0.2.0 saiu com a T-40 pela metade, decidido pelo usuário: a licença entrou, e o README novo vem depois. Conferir o README em um clone novo foi dispensado.

## Problemas conhecidos

- Dois computadores com o mesmo nome e a pasta de dados copiada de um para o outro ainda teriam o mesmo id de instalação.
- No Hyprland, `test:e2e` falha: a janela é encaixada e ignora o tamanho pedido pelos testes. Em 2026-12-30, eles passaram com `--ozone-platform=headless`, acrescentado só em uma cópia temporária de `launch-app.ts`.
- No Linux, os testes que usam a lixeira falham se `/tmp` for `tmpfs`, porque o `gio` a recusa ali. Use `TMPDIR` em uma pasta pessoal.
- `npm audit` acusa 8 falhas (1 alta, no `tar`), todas nas dependências do electron-builder, que não vão para o app. Sem correção na versão 26 atual.
- A lixeira do sistema foi verificada no Windows e no CachyOS. Onde não houver lixeira, como em alguns discos de rede, o app avisa e não exclui.
- Uma palavra comum grifada e apagada ainda pode pular para outra igual que tenha a mesma vizinha, como "in the".

## Últimas sessões

As 5 mais recentes, a mais nova primeiro. Formato: data, o que foi feito e o que ficou pendente.

- 2026-12-31: versão 0.2.0 gerada no CachyOS e publicada no GitHub, com o AppImage. `validate` (604 testes) e os 35 de ponta a ponta passam, no app compilado e no empacotado, com `--ozone-platform=headless`. O usuário decidiu publicar antes do README da T-40. Pendente: gerar o instalador no Windows, a partir da tag, e anexá-lo à release (skill `release`, última seção), e a leitura do espanhol e do japonês.
- 2026-12-31: T-39 concluída no CachyOS, com as telas aprovadas: busca no vault inteiro com `Ctrl+F`. `validate` (604 testes) e os 35 de `test:e2e` passam, com `--ozone-platform=headless`. Do `perf`, `search`, `open` e `rebuild` foram medidos, na meta. Pendente: leitura dos textos novos em espanhol e japonês, `test:package`, na próxima vez que o app for empacotado, e Windows.
- 2026-12-31: T-38 concluída no CachyOS, com as telas aprovadas: filtro em Histórias, Decks e nos cards de um deck. `validate` (583 testes) e os 34 de `test:e2e` passam, com `--ozone-platform=headless`. Do `perf`, `open` e `stories` foram medidos, na meta. Pendente: leitura dos textos novos em espanhol e japonês, `test:package`, na próxima vez que o app for empacotado, e Windows.
- 2026-12-31: T-37 concluída no CachyOS, com as telas aprovadas: mover card com "Desfazer", menu "Mais" e conteúdo e lateral mais largos. `validate` (579 testes) e os 33 de `test:e2e` passam, em tela virtual. Do `perf`, só `open` foi medido, na meta. Pendente: leitura dos textos novos em espanhol e japonês, `test:package`, na próxima vez que o app for empacotado, e Windows.
- 2026-12-31: T-36 concluída no CachyOS, com as telas aprovadas: atalhos `R`, `E` e `?`, registro único de atalhos e botão de editar na revisão e ao folhear. `validate` (574 testes) e os 32 de `test:e2e` passam, em tela virtual. Do `perf`, só `open` foi medido, na meta e igual ao commit anterior. Pendente: leitura dos textos novos em espanhol e japonês, `test:package`, na próxima vez que o app for empacotado, e Windows.

---

**Como manter este arquivo**

- Ao iniciar uma tarefa: marque `[~]` e preencha "Agora".
- Ao concluir: marque `[x]`, defina a próxima e registre a sessão.
- Ao interromper: em "Como continuar", diga o arquivo, o ponto exato e o próximo passo.
- Só marque `[x]` se o "Pronto quando" da tarefa foi verificado. Não registre como feito algo que não rodou.
- Mantenha até 120 linhas. O detalhe antigo está no git.
