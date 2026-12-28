# Progresso do Mairú

Atualizado em: 2026-12-28

## Agora

- **Etapa:** 1, vault, flashcards e MAR
- **Tarefa em construção:** nenhuma
- **Próxima tarefa:** T-11, início e vaults
- **Como continuar:** em um clone novo, rode `npm install` e `git config core.hooksPath .githooks`. A T-11 ainda não tem plano: comece lendo-a em `docs/tarefas.md`, `src/main/index.ts`, `src/main/vault-index.ts`, `src/shared/ipc.ts` e as decisões abaixo que citam a T-11.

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
- [ ] T-11 Início e vaults
- [ ] T-12 Decks e cards
- [ ] T-13 Player
- [ ] T-14 Revisão
- [ ] T-15 MAR
- [ ] T-16 Painel
- [ ] T-17 Teste de ponta a ponta

**Próximas etapas:** 2 histórias, 3 anotações, 4 acabamento. As tarefas serão escritas ao fim da etapa 1.

## Decisões tomadas durante o desenvolvimento

Só o que não está em `docs/`. Formato: data, decisão e motivo.

- 2026-12-28: TypeScript 6.0.3, e não o 7, porque o `typescript-eslint` 8 só aceita versões abaixo da 6.1.
- 2026-12-28: as camadas são conferidas por `eslint-plugin-boundaries`. `tests/architecture.test.ts` testa todas as combinações; ao mudar a tabela do `AGENTS.md`, mude também `eslint.config.js` e esse teste.
- 2026-12-28: o `postinstall` roda `install-electron`, porque o Electron 45 não baixa mais o executável sozinho.
- 2026-12-28: o better-sqlite3 13 já traz o binário pronto, igual para Node e Electron. O script que o recompilaria está recusado em `allowScripts`.
- 2026-12-28: o preload é gerado em CommonJS (`index.cjs`), exigência do `sandbox`. A CSP só entra no build, porque o Vite usa scripts inline em desenvolvimento.
- 2026-12-28: a página de teste de áudio (`features/audio-test`, `main/ipc/audio-test.ts`, `audioTest` no IPC e `MAIRU_TEST_AUDIO`) sai na T-13. O protocolo `media://` fica, e a T-11 troca a pasta raiz pelo vault aberto.
- 2026-12-28: grifo sem nenhuma palavra vizinha igual só é aceito se for uma frase única no texto. Assim, um "the" apagado não pula para outra frase. Regra em `docs/formato-do-vault.md`.
- 2026-12-28: a tela extrai o texto renderizado e pede a busca do grifo por IPC, porque o renderer não importa o `domain`.
- 2026-12-28: a página de teste de grifo (`features/highlight-test`, `main/ipc/highlight-test.ts`, `highlightTest` no IPC e `MAIRU_TEST_HIGHLIGHT=1`) sai na etapa 3. Ficam `domain/notes`, `application/notes` e `features/notes`.
- 2026-12-28: `yaml` 2.9.1 para ler e gravar o frontmatter, aprovado pelo usuário. Usado na T-04 e na T-06.
- 2026-12-28: os scripts de `scripts/perf/` rodam em TypeScript direto, sem build, porque o Node 24 e o Electron 45 aceitam. Por isso importam com `.ts` no fim.
- 2026-12-28: `electron-builder` 26.18.0 e `@playwright/test` 1.66.1, já previstos na stack. O Playwright abre o Electron do projeto e não baixa navegadores.
- 2026-12-28: o AppImage usa o runtime 1.0.3 (`toolsets`), ainda beta no electron-builder. O padrão exige `libfuse2`, que falta no Fedora 45, e o app não abria.
- 2026-12-28: o `appId` é `dev.vhsyst.mairu`, do domínio do usuário (vhsyst.dev), e aparece em `electron-builder.yml` e `src/main/index.ts`. Mudá-lo depois faz o Windows tratar o app como outro.
- 2026-12-28: `MAIRU_APP_PATH` faz o `test:package` abrir outra cópia do app, como a instalada.
- 2026-12-28: `VaultFiles` (`infrastructure/vault`) cumpre a `VaultFilesPort`. Antes de cada gravação, ele relê o arquivo e o `mairu.json`, porque um `git pull` pode trazer um formato mais novo com o app aberto.
- 2026-12-28: `HistoryFiles` (`infrastructure/vault`) cumpre a `HistoryPort` e recebe o id da instalação por parâmetro. A T-11 cria e guarda esse id, com 12 caracteres, na pasta de dados do app.
- 2026-12-28: `readAll` do histórico devolve os eventos por arquivo, e `mergeHistory` (`domain/history`) os junta. O índice usa a mesma função, em vez de repetir a regra em SQL.
- 2026-12-28: para gerar o `at` de um evento, use `formatDateTime(date, -date.getTimezoneOffset())`, de `domain/vaults/date-time.ts`.
- 2026-12-28: `createScheduler` (`domain/review`) é criado uma vez por vault e calcula o `Schedule` de cada card; `buildDailyQueue` monta as filas.
- 2026-12-28: `buildDailyQueue` recebe todos os cards do vault, porque os respondidos hoje contam no limite de novos. Para obter "hoje", use `studyDayOf` com o `at` atual, no fuso da máquina.
- 2026-12-28: `VaultIndex` (`infrastructure/index`) cumpre a `VaultIndexPort`. Quem grava um arquivo chama depois `saveItem` ou `addEvent`. Na T-11, chame `sync` ao abrir, ao voltar para a janela e ao salvar o `mairu.json`, e mostre o andamento, que vem em `onProgress`.
- 2026-12-28: a atualização do índice roda em um worker (`main/vault-index.ts`), e as consultas, no processo principal. O WAL deixa consultar o índice anterior enquanto o novo é gravado.
- 2026-12-28: excluir um item não tem método no índice: o próximo `sync` percebe. Rever na T-12.
- 2026-12-28: `vault-index` é uma segunda entrada do build, para o `perf` e o `test:e2e` abrirem o índice sem tela. Ao mudar as tabelas, aumente `INDEX_VERSION` em `index-database.ts`.
- 2026-12-28: `tests/vault-sync.test.ts` executa o git de verdade, então o `npm test` exige o git instalado. O app continua sem executá-lo.

## Problemas conhecidos

- O AppImage só foi testado no Fedora do WSL. Falta um Linux comum: o usuário testará no CachyOS.
- `npm audit` acusa 8 falhas (1 alta, no `tar`), todas nas dependências do electron-builder, que não vão para o app. Sem correção na versão 26 atual.
- O áudio por `media://` ainda não foi verificado no Linux.
- O grifo ainda não foi verificado no Linux.
- Uma palavra comum grifada e apagada ainda pode pular para outra igual que tenha a mesma vizinha, como "in the".

## Últimas sessões

As 5 mais recentes, a mais nova primeiro. Formato: data, o que foi feito e o que ficou pendente.

- 2026-12-28: T-10 concluída e testada no Windows: dois clones alterados em paralelo se juntam sem conflito e calculam o mesmo deck do dia. Nenhuma mudança no app foi necessária. Pendente: rodar os testes no Linux.
- 2026-12-28: T-09 concluída e testada no Windows, também no app empacotado: montar, atualizar e refazer o índice em um worker. Refazer leva 9,6 s (p95 10,3 s, meta 15 s). Ainda não está ligada à tela. Pendente: rodar os testes no Linux.
- 2026-12-28: T-08 concluída e testada no Windows: vencimento, dia de estudo, deck do dia, limite de novos e "Rever hoje". Ainda não está ligada ao app. Pendente: rodar os testes no Linux.
- 2026-12-28: T-07 concluída e testada no Windows: acréscimo, leitura e junção do histórico, e desfazer. Ainda não está ligada ao app. Pendente: rodar os testes no Linux.
- 2026-12-28: T-06 concluída e testada no Windows: leitura e gravação de todos os tipos de arquivo, menos o histórico. Ainda não está ligada ao app. Pendente: rodar os testes no Linux.

---

**Como manter este arquivo**

- Ao iniciar uma tarefa: marque `[~]` e preencha "Agora".
- Ao concluir: marque `[x]`, defina a próxima e registre a sessão.
- Ao interromper: em "Como continuar", diga o arquivo, o ponto exato e o próximo passo.
- Só marque `[x]` se o "Pronto quando" da tarefa foi verificado. Não registre como feito algo que não rodou.
- Mantenha até 120 linhas. O detalhe antigo está no git.
