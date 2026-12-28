# Progresso do Mairú

Atualizado em: 2026-12-28

## Agora

- **Etapa:** 0, provas técnicas
- **Tarefa em construção:** nenhuma
- **Próxima tarefa:** T-03, grifo
- **Como continuar:** em um clone novo, rode `npm install` e `git config core.hooksPath .githooks`. Leia a T-03 em `docs/tarefas.md` e mostre o plano antes de começar.

## Tarefas

Legenda: `[ ]` a fazer, `[~]` em construção, `[x]` concluída

**Etapa 0: provas técnicas**

- [x] T-01 Projeto base
- [x] T-02 Áudio
- [ ] T-03 Grifo
- [ ] T-04 Vault grande
- [ ] T-05 Instalador

**Etapa 1: vault, flashcards e MAR**

- [ ] T-06 Leitura e escrita do vault
- [ ] T-07 Histórico
- [ ] T-08 Domínio da revisão
- [ ] T-09 Índice
- [ ] T-10 Prova de sincronismo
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

## Problemas conhecidos

- O áudio por `media://` ainda não foi verificado no Linux.

## Últimas sessões

As 5 mais recentes, a mais nova primeiro. Formato: data, o que foi feito e o que ficou pendente.

- 2026-12-28: T-02 concluída e verificada no Windows, em dev e no build: saltos, 0,5x a 2x e recusa fora da pasta. Tom conferido de ouvido pelo usuário. Pendente: Linux.
- 2026-12-28: T-01 concluída e verificada no Windows: janela, SQLite, `validate`, lint das camadas e hook de commit.
- 2026-12-28: arquitetura definida em `docs/arquitetura.md`; pastas, código, scripts, vault e commits em inglês.
- 2026-12-28: planejamento e estrutura do projeto prontos. Falta começar a T-01.

---

**Como manter este arquivo**

- Ao iniciar uma tarefa: marque `[~]` e preencha "Agora".
- Ao concluir: marque `[x]`, defina a próxima e registre a sessão.
- Ao interromper: em "Como continuar", diga o arquivo, o ponto exato e o próximo passo.
- Só marque `[x]` se o "Pronto quando" da tarefa foi verificado. Não registre como feito algo que não rodou.
- Mantenha até 120 linhas. O detalhe antigo está no git.
