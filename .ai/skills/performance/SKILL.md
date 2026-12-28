---
name: performance
description: Mede quanto tempo o Mairú leva para abrir, carregar, criar e concluir ações, e otimiza até a meta. Use quando o usuário pedir para medir desempenho ou quando algo estiver lento.
argument-hint: "[operação] [meta em ms]"
---

# Medir e otimizar o desempenho

As metas e o histórico ficam em `docs/performance.md`. Se o usuário passar uma operação, trate só dela. Se passar uma meta, use-a nesta execução e pergunte se deve virar a oficial.

## 1. Medir antes de mexer

1. Rode `npm run perf`. Ele usa o app compilado e um vault gerado com 500 histórias, 20 mil cards e 200 mil revisões, nunca o vault real. Para uma operação só, use `npm run perf -- open` (ou `rebuild`, `pull`).
2. Se a operação ainda não é medida, crie a medição primeiro.
3. Descarte a primeira execução e faça pelo menos 10 (em `rebuild`, use `--full`). Registre a **mediana** e o **p95**. Para abertura, separe a primeira vez (sem índice) das seguintes.
4. Anote máquina, sistema e commit. Só compare números da mesma máquina.

A meta vale para o p95. Se tudo já está dentro da meta, registre e pare: não otimize sem necessidade.

## 2. Achar a causa

Comece pela operação mais distante da meta. Use o perfil do Node ou do Chromium e descubra onde o tempo é gasto. Não otimize por palpite.

Suspeitos comuns neste projeto:

- reler ou recalcular o vault inteiro em vez de só o que mudou;
- consulta sem índice (`EXPLAIN QUERY PLAN`) ou uma consulta por item em um laço;
- muitas gravações no índice fora de uma transação;
- trabalho pesado travando o processo principal;
- mensagens grandes entre main e renderer;
- lista longa toda na tela, ou componente redesenhado sem necessidade.

## 3. Otimizar em ciclos

1. Escreva a hipótese e o ganho esperado.
2. Faça **uma** mudança.
3. Rode `npm run validate` e meça de novo, do mesmo jeito.
4. Mantenha só se o ganho for maior que a variação entre execuções. Senão, desfaça apenas a sua mudança.

Pare quando a meta for atingida, ou após três tentativas seguidas sem ganho. Nesse caso, explique o limite encontrado e as opções.

## Limites

Nenhum ganho justifica:

- quebrar uma regra do `AGENTS.md`, como gravar o índice antes do arquivo;
- adiar ou agrupar a gravação de uma resposta (RNF-05);
- diminuir o vault de teste ou afrouxar a meta sem o usuário aprovar.

## 4. Registrar

Acrescente uma linha por operação ao histórico de `docs/performance.md`. Informe ao usuário antes, depois e meta de cada operação, o que mudou no código e o que ainda está fora da meta.
