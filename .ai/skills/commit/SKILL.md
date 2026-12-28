---
name: commit
description: Organiza as mudanças em commits claros e separados, em inglês e sem coautoria. Use só quando o usuário pedir um commit.
argument-hint: "[contexto opcional]"
disable-model-invocation: true
---

# Fazer commits organizados

## 1. Entender

Rode `git status --short`, `git diff` e `git diff --staged`. Leia também os arquivos novos.

Pare e avise se encontrar:

- senha, chave, `.env` ou dado pessoal;
- um vault real, áudio pessoal ou arquivo gerado (`dist/`, `out/`, `*.sqlite`);
- marcador de conflito.

## 2. Verificar

Se houver mudança de código, rode `npm run validate`. Se falhar, mostre o erro e pergunte antes de continuar. Confira se `PROGRESS.md` reflete o que está sendo salvo.

## 3. Separar

- Cada commit tem um só motivo. Uma correção e uma função nova são dois commits.
- O teste vai junto com o código que ele testa.
- Mudança só de formatação fica separada.
- Adicione arquivos pelo nome. Não use `git add -A` nem `git add .`.
- Se um arquivo mistura motivos e não dá para separar com segurança, junte e explique no corpo.

Se forem mais de três commits, mostre a lista antes de começar.

## 4. Escrever

```text
feat(review): keep skipped cards in the review again deck

Skipped cards now stay available until answered. Refs T-08, RN-25.
```

A mensagem inteira é em **inglês**. O corpo é opcional: explique o motivo, se não for óbvio, e cite a tarefa e as regras.

- **Formato:** `type(scope): summary`
- **Título:** até **100 caracteres**, no imperativo ("add", não "added") e sem ponto final
- **Tipos:** `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `chore`
- **Escopos:** `vaults`, `decks`, `review`, `stories`, `notes`, `listening`, `audio`, `ui`, `ai`

## 5. Sem coautoria

A mensagem **nunca** contém `Co-Authored-By`, "Generated with", link de sessão ou menção a ferramenta de IA. O autor é o usuário, conforme o `git config`. Não altere essa configuração.

O hook `.githooks/commit-msg` recusa essas linhas e títulos com mais de 100 caracteres. Se ele recusar, corrija a mensagem. Nunca use `--no-verify`.

## 6. Conferir

Rode `git log --format='%h %an%n%B' -n <quantidade>` e `git status --short`. Mostre os commits feitos e o que ficou de fora.

Não faça `push`, `amend`, `rebase` nem `reset` sem pedido.
