---
name: build
description: Gera uma versão validada e funcional do Mairú. Use quando o usuário pedir para gerar uma versão, um build ou um instalador.
argument-hint: "[patch|minor|major]"
---

# Gerar uma versão validada

Só existe versão se todas as etapas passarem. Pare na primeira falha.

## 1. Preparar

1. Rode `git status --short`. Se houver mudanças sem commit, avise que a versão não corresponderá a um commit e pergunte se deve seguir.
2. Rode `npm ci`, para usar exatamente o `package-lock.json`.
3. Se o usuário passou `patch`, `minor` ou `major`, rode `npm version <tipo> --no-git-tag-version`. Sem argumento, mantenha a versão.

## 2. Validar

| Ordem | Comando | O que garante |
|---|---|---|
| 1 | `npm run validate` | Estrutura, tipos, lint e testes de unidade |
| 2 | `npm run build` | O código compila para produção |
| 3 | `npm run test:e2e` | O app compilado abre e o SQLite carrega. O fluxo principal entra na T-17 |

Se um desses scripts não existir, a versão não pode ser validada. Diga qual falta e pare.

## 3. Empacotar e provar

1. Apague só a pasta de saída do electron-builder (`dist/`) e rode `npm run dist`. Ele gera o instalador do sistema atual.
2. Rode `npm run test:package`, que abre o app **empacotado**, confere se o SQLite carrega e fecha. A partir da T-17, ele também cria um vault temporário e revisa um card. Um app pode passar em tudo e falhar só depois de empacotado, sobretudo por causa do SQLite nativo.

## Se algo falhar

- Mostre o erro e a causa provável.
- Corrija só se a causa for clara e pequena. Depois da correção, recomece da etapa 2.
- Nunca pule, apague ou enfraqueça um teste, nem desligue uma regra de lint, para passar.
- Se a mesma falha voltar após duas correções, pare e explique.

## Entregar

Informe: versão, sistema, caminho e tamanho do instalador, commit de origem, resultado de cada etapa e o que **não** foi testado, como os outros sistemas. Atualize `PROGRESS.md` com a versão gerada.

Não faça commit, tag nem publicação sem pedido.
