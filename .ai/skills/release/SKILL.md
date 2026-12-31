---
name: release
description: Publica uma versão validada do Mairú no GitHub, com tag, notas e instaladores. Só o usuário pode chamá-la.
argument-hint: "[patch|minor|major]"
disable-model-invocation: true
---

# Publicar uma versão no GitHub

Pare na primeira falha. Até a etapa 4, nada sai do computador.

## 1. Conferir

| O que | Como | Se faltar |
|---|---|---|
| `gh` instalado | `gh --version` | Instalar de https://cli.github.com e abrir outro terminal |
| `gh` autenticado | `gh auth status` | O usuário roda `gh auth login` |
| Remoto no GitHub, com permissão de escrita | `git remote get-url origin` e `gh repo view <dono>/<repo> --json nameWithOwner,visibility,viewerPermission,defaultBranchRef` | Corrigir o `origin`, ou trocar de conta com `gh auth switch` |
| Branch principal | `git branch --show-current` | Voltar para ela |
| Nada sem commit | `git status --short` | Usar a skill `commit` |
| Em dia com o remoto | `git fetch origin` e `git status -sb` | Atrás ou divergente: o usuário decide como juntar. À frente: mostrar os commits, que serão enviados na etapa 6 |

O `origin` pode usar um apelido de SSH. Por isso, passe sempre `-R <dono>/<repo>` ao `gh`. Nunca mostre o token.

Depois, escolha a versão. A última tag é `git describe --tags --abbrev=0 --match 'v*'`.

- **A versão do `package.json` ainda não tem tag:** proponha publicá-la como está, sem subir o número. Se o usuário passou um tipo, pergunte qual dos dois ele quer.
- **Já tem tag, com argumento:** use o tipo pedido.
- **Já tem tag, sem argumento:** leia `git log <tag>..HEAD`, sugira um tipo e pergunte. `major`: quebra o formato do vault ou remove uma função. `minor`: há `feat`. `patch`: o resto. Sem commits novos, não há o que publicar.

## 2. Gerar

1. Calcule o número novo e confira que a tag não existe: `git tag -l vX.Y.Z` e `git ls-remote --tags origin vX.Y.Z` precisam vir vazios.
2. Siga `.ai/skills/build/SKILL.md` por inteiro, com o tipo escolhido, ou sem tipo se o número não muda. Se testes, build ou instalador falharem, não publique.
3. Se `tests/vaults/X.Y.Z/` não existe, rode `npm run compat:vault` e depois `npx vitest run tests/compatibility.test.ts`. Ele grava o vault de teste desta versão, que as próximas precisam abrir (RN-55). Antes, confira se `scripts/compat/create-vault.ts` já inclui os campos, arquivos e eventos novos. Nunca refaça o vault de uma versão publicada.
4. Rode `git status --short`. Só `package.json`, `package-lock.json`, `PROGRESS.md` e `tests/vaults/X.Y.Z/` podem ter mudado. Se o código mudou, por exemplo para corrigir uma falha, pare: a correção precisa de um commit próprio, e a skill recomeça.

## 3. Escrever as notas

Em português, para quem usa o app, a partir dos commits desde a última tag. Sem tag anterior, use todos e apresente o app. Grave em um arquivo temporário, fora do projeto.

- Seções: "Novidades", "Melhorias" e "Correções". Omita as vazias.
- Descreva o que a pessoa passa a poder fazer. Omita testes, refatorações, documentação e outras mudanças internas.
- Termine com "Instaladores": para quais sistemas há arquivo e para quais não há. Diga que o instalador não é assinado e que o Windows pode avisar sobre isso.

## 4. Confirmar

Mostre a versão, as notas, os arquivos que serão anexados com o tamanho, os commits que serão enviados e se o repositório é público. Espere o ok do usuário: a partir daqui, a versão vai para o GitHub.

## 5. Salvar

Siga a skill `commit`, só com os arquivos da versão que mudaram: `package.json`, `package-lock.json`, `PROGRESS.md` e `tests/vaults/X.Y.Z/`. O título é `build: release vX.Y.Z`. Se nenhum mudou, não crie um commit vazio: a tag vai no commit atual.

## 6. Marcar e enviar

```bash
git tag -a vX.Y.Z -m "Mairú vX.Y.Z"
git push origin <branch>
git push origin refs/tags/vX.Y.Z
```

Nunca use `--force` nem `--tags`. Se o push da branch for recusado, não envie a tag.

## 7. Publicar

```bash
gh release create vX.Y.Z -R <dono>/<repo> --verify-tag --title "Mairú vX.Y.Z" --notes-file <notas> <instaladores>
```

Anexe só os instaladores desta versão, pelo nome: `dist/mairu-X.Y.Z-*.exe`, `.AppImage` ou `.dmg`. Ficam de fora `*.blockmap`, `builder-debug.yml`, `latest*.yml` e as pastas `*-unpacked`.

## 8. Conferir

Rode `gh release view vX.Y.Z -R <dono>/<repo> --json url,isDraft,tagName,assets`. O nome e o tamanho de cada anexo precisam ser iguais aos de `dist/`. Informe o link, os anexos e os sistemas que ficaram sem instalador.

## Se algo falhar depois da etapa 5

Diga o que já foi feito (commit, tag local, branch enviada, tag enviada, release, anexos) e continue dali, sem subir a versão de novo. Se a release existe sem um anexo, envie só o que falta com `gh release upload`.

Nunca apague nem mova uma tag já enviada. Para corrigir uma versão publicada, gere um novo `patch`.

## Só anexar o instalador de outro sistema

Use quando a versão já está publicada e o usuário está em outro sistema. Não cria versão, commit nem tag.

1. Faça as conferências do `gh` e do remoto da etapa 1, rode `git fetch origin refs/tags/vX.Y.Z:refs/tags/vX.Y.Z` e confira a release com `gh release view`.
2. Crie uma cópia separada, fora do projeto: `git worktree add --detach <pasta> vX.Y.Z`. Nela, siga a skill `build` sem tipo. Não altere o `PROGRESS.md` da cópia.
3. Mostre o arquivo e o tamanho e espere o ok. Envie com `gh release upload vX.Y.Z <instalador> -R <dono>/<repo>`, sem `--clobber`: um anexo já publicado não é trocado.
4. Atualize a seção "Instaladores" das notas com `gh release edit --notes-file`, repita a etapa 8 e remova a cópia com `git worktree remove`.

## Sem coautoria

Nenhuma mensagem, tag ou nota menciona coautoria ou ferramenta de IA.
