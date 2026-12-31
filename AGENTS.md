# Mairú

App desktop pessoal e offline para estudar idiomas: histórias em partes com áudio, flashcards com FSRS e registro de escuta (MAR). Cada idioma fica em um vault, uma pasta de arquivos comuns.

## Status do projeto

O que já foi feito, o que está em construção e como continuar está em `PROGRESS.md`. **Consulte-o antes de qualquer trabalho em uma sessão ou contexto novo.**

@PROGRESS.md

Atualize esse arquivo ao iniciar, concluir ou interromper uma tarefa.

## Documentos

- `docs/arquitetura.md`: camadas, exemplo completo e onde colocar cada coisa
- `docs/tarefas.md`: o que cada tarefa entrega e quando está pronta
- `docs/roadmap.md`: o detalhe de cada feature da 0.2.0 à 0.4.0
- `docs/planejamento.md`: regras (RN), requisitos (RF, RNF) e etapas
- `docs/formato-do-vault.md`: tudo o que é gravado em disco
- `docs/design.md`: especificação visual. Toda tela nova ou alterada deve segui-la
- `docs/design-escuro.md`: o que muda no tema escuro. Vale sobre o `design.md` nesse tema
- `docs/performance.md`: metas e histórico de medições

Leia só o que a tarefa pede. Se um pedido contrariar uma RN, avise antes de implementar.

## Skills

Ficam em `.ai/skills/<nome>/SKILL.md`. Antes de executar uma, leia o arquivo inteiro.

| Skill | Para que serve |
|---|---|
| `build` | Gerar uma versão validada: testes, verificações, build e instalador |
| `commit` | Organizar as mudanças em commits claros, em inglês e sem coautoria |
| `release` | Publicar uma versão no GitHub: tag, notas e instaladores. Só o usuário a chama |
| `security` | Procurar vulnerabilidades em pacotes e no código, e sugerir correções |
| `performance` | Medir tempos e otimizar até a meta |
| `review-frontend` | Revisar a organização do código e as boas práticas de frontend |

`.claude/skills/` só contém pontes, para o Claude Code achar as skills. Edite sempre a versão em `.ai/`. Ao criar, renomear ou remover uma skill, atualize a ponte e a tabela acima, e rode `node .ai/check.mjs`.

## Stack

Electron 45, electron-vite 6, TypeScript estrito, React 19, Tailwind 4, Zustand 5, better-sqlite3 13, ts-fsrs 6, react-markdown 10, Phosphor Icons 2, Vitest 5, Playwright, electron-builder 26. Node 24 ou superior.

Não adicione dependências sem explicar o motivo.

## Arquitetura

**Hexagonal (Ports and Adapters)**, enxuta. Do DDD, usamos só o domínio isolado e o vocabulário único.

| Pasta | Papel | Pode importar |
|---|---|---|
| `src/domain/` | Regras puras, sem Electron, disco, banco ou relógio | só `ts-fsrs` |
| `src/application/` | Uma ação do usuário por arquivo, e as portas (interfaces) | `domain` |
| `src/infrastructure/` | Adaptadores: arquivos do vault, SQLite, áudio | `application`, `domain` |
| `src/main/` | Início do Electron, janelas, IPC e montagem das peças | `application`, `infrastructure`, `shared` |
| `src/preload/` | Ponte `window.mairu` | `shared` |
| `src/renderer/` | Telas React, em `features/` e `components/` | `shared` |
| `src/shared/` | Tipos do IPC | nada |

Caminho de uma ação: `renderer` → `preload` → `main` → `application` → `domain`, com `infrastructure` gravando o resultado. Agrupe por função: `vaults`, `decks`, `review`, `stories`, `notes`, `listening` (MAR).

## Regras que não podem ser quebradas

1. O vault é a fonte da verdade. Grave o arquivo primeiro e o índice depois.
2. O histórico só recebe acréscimos, e só no arquivo desta instalação.
3. Nunca salve progresso como campo. Vencimento, "Rever hoje" e parte lida são calculados.
4. Nunca sobrescreva arquivo inválido, em conflito ou alterado por fora.
5. O renderer não acessa disco nem banco. `contextIsolation` e `sandbox` ligados, `nodeIntegration` desligado.
6. O app não faz chamadas de rede. Links abrem no navegador, só `http` e `https`.
7. O app não executa git.
8. Só faça commit quando o usuário pedir, usando a skill `commit`.
9. Toda versão nova abre os vaults das anteriores sem perda e sem refazer nada (RN-55). Se uma mudança puder quebrar isso, pare e apresente antes o problema, a migração e a cópia de segurança.

## Cuidados

- **ts-fsrs 6 tem API diferente da v5.** Use `await DefaultScheduler({...})`, `scheduler.newCard({ now })` e `scheduler.review({ card, grade, now })`. O vencimento é `card.dueAt`. Consulte o README instalado, não a memória.
- Configuração: `version: 'FSRS-7'`, `learningSteps: ['10m']`, `relearningSteps: ['10m']`, `enableFuzz: false`. Versão exata no `package.json`.
- O `domain` recebe a data atual como parâmetro, nunca chama `new Date()` sem argumento.
- Áudio passa pelo protocolo `media://`, com `stream: true` e resposta a pedidos `Range` (206). O caminho precisa estar dentro do vault aberto.
- O app roda em Windows, Linux e macOS: use `path`, nunca concatene barras.

## Idioma e convenções

- **Em inglês:** pastas, arquivos de código, nomes no código, scripts do `package.json`, campos do vault e commits.
- **Em português do Brasil:** documentação e respostas ao usuário.
- **Textos da interface:** ficam em `src/shared/locales/`, em português, inglês, espanhol e japonês. Nunca escreva um texto fixo na tela: crie a chave em `pt-BR.ts` e traduza nos outros três.
- **Commits:** título em inglês com até 100 caracteres, no formato `type(scope): summary`.
- Cite o código da regra no teste: `it('RN-27: is never due before the next study day')`.

## Pronto significa

`npm run validate` passa, as RNs da tarefa têm teste e `PROGRESS.md` está atualizado.
