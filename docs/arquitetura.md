# Arquitetura

**Nome:** Arquitetura Hexagonal, também chamada de *Ports and Adapters*, em versão enxuta.

**A ideia em uma frase:** as regras do app ficam no centro e não sabem que existem Electron, React, arquivos ou SQLite. Tudo isso fica em volta e pode mudar sem mexer nas regras.

## É Domain-Driven Design?

Não por completo. DDD é uma forma de **modelar** um negócio complexo, geralmente com vários times. A Arquitetura Hexagonal é uma forma de **organizar** o código. As duas combinam, e daqui pegamos só o que ajuda:

| Do DDD, usamos | Não usamos, por ser excesso aqui |
|---|---|
| Camada `domain` isolada | Agregados e repositórios formais |
| Um vocabulário único: *deck*, *card*, *review* | Eventos de domínio com mensageria |
| Regras com nome e código (RN) | Vários contextos separados |

## As camadas

```text
src/
├── domain/           O QUE o app decide. Regras puras.
├── application/      O QUE o usuário pode fazer. Um arquivo por ação.
├── infrastructure/   COMO guardar e ler: arquivos, SQLite, áudio.
├── main/             Início do Electron, janelas e canais IPC.
├── preload/          Ponte segura entre a tela e o main.
├── renderer/         As telas, em React.
└── shared/           Tipos da conversa entre tela e main.
tests/                Testes de ponta a ponta. Os de unidade ficam ao lado do código.
tests/vaults/         Um vault de teste por versão publicada, que nunca é refeito (RN-55).
```

`main`, `preload` e `renderer` são nomes do próprio Electron. `domain`, `application` e `infrastructure` são as camadas da arquitetura.

| Camada | Exemplo do que faz | Pode importar |
|---|---|---|
| `domain` | Calcular quando um card volta | Só ela mesma e `ts-fsrs` |
| `application` | Responder um card | `domain` |
| `infrastructure` | Gravar uma linha no histórico | `application`, `domain` |
| `main` | Receber o clique e chamar a ação certa | `application`, `infrastructure`, `shared` |
| `preload` | Expor `window.mairu` | `shared` |
| `renderer` | Mostrar o card e os botões | `shared` |

O `ts-fsrs` é a única biblioteca aceita no `domain`, porque só faz contas: não acessa disco, tela nem rede.

## A regra principal

**As importações apontam para o centro.** `infrastructure` conhece `domain`, mas `domain` nunca conhece `infrastructure`.

```mermaid
flowchart LR
  R["renderer"] -->|IPC| M["main"]
  M --> A["application"]
  A --> D["domain"]
  I["infrastructure"] -->|implementa as portas| A
  M -->|monta| I
```

Como a `application` grava algo sem conhecer a `infrastructure`? Com uma **porta**: uma interface que diz do que ela precisa. A `infrastructure` tem o **adaptador**, que cumpre essa interface. O `main` junta os dois quando o app abre.

Crie portas só para o que está fora do código: arquivos, índice, relógio e áudio. Não crie interface para o resto.

## Exemplo: você clica em "Difícil"

| Passo | Arquivo | O que acontece |
|---|---|---|
| 1 | `renderer/features/review/ReviewScreen.tsx` | O botão chama `window.mairu.review.answerCard(...)` |
| 2 | `preload/index.ts` | Repassa o pedido pelo canal IPC |
| 3 | `main/ipc/review.ts` | Confere os dados recebidos e chama a ação |
| 4 | `application/review/answer-card.ts` | Coordena: grava a resposta no arquivo e depois a registra no índice |
| 5 | `infrastructure/vault/history-files.ts` | Acrescenta a linha no arquivo do histórico |
| 6 | `infrastructure/index/vault-index.ts` | Guarda o evento no SQLite e pede o recálculo dos cards afetados |
| 7 | `domain/review/schedule.ts` | Calcula o novo vencimento (RN-16, RN-27) |
| 8 | `ReviewScreen.tsx` | É avisada da mudança, pede o próximo card a `show-review.ts` e o mostra |

O passo 4, em código:

```ts
// application/ports.ts: do que a aplicação precisa
export interface HistoryPort {
  append(event: HistoryEvent): Promise<AppendResult>
}

export interface VaultIndexPort {
  addEvent(path: string, event: HistoryEvent): Promise<void>
  scheduleOf(cardId: string): Schedule | null
  // ...
}

// application/review/answer-card.ts: a ação
export async function answerCard(
  deps: { history: HistoryPort; index: VaultIndexPort; now: () => Date; newId: () => string },
  input: { cardId: string; lastReviewAt: string | null; rating: Rating },
) {
  // O card pode ter recebido outra resposta depois que a tela o mostrou.
  const { lastReviewAt = null } = deps.index.scheduleOf(input.cardId) ?? {}
  if (lastReviewAt !== input.lastReviewAt) return { status: 'changed-outside' }

  const now = deps.now()
  const event: ReviewEvent = {
    id: deps.newId(),
    type: 'review',
    card: input.cardId,
    rating: input.rating,
    at: formatDateTime(now, -now.getTimezoneOffset()),
  }
  const result = await deps.history.append(event)
  if (result.status !== 'saved') return result
  await deps.index.addEvent(result.path, event)
  return { status: 'saved', answerId: event.id }
}
```

O arquivo é gravado antes do índice (RN-48). No teste, `history` e `now` são versões falsas, então dá para simular "o dia seguinte" sem esperar e sem abrir o app.

## Dentro de cada camada

Agrupe por função do app, com os mesmos nomes em todas as camadas:

| Pasta | Assunto |
|---|---|
| `vaults` | Criar, abrir e trocar de vault |
| `decks` | Decks e cards |
| `review` | Revisão, FSRS e "Rever hoje" |
| `stories` | Histórias, partes, progresso e tamanho do texto |
| `history` | Eventos do histórico, comuns à revisão e às histórias |
| `notes` | Grifos e post-its |
| `listening` | Sessões de MAR e resumo |
| `audio` | Escolher, copiar e liberar os áudios de cards, histórias e partes |
| `links` | Abrir links no navegador |

No `renderer`, elas ficam em `features/`. O que serve a várias telas, como botão e player, fica em `renderer/components/`. A `infrastructure` é agrupada por tecnologia: `vault/`, `index/`, `audio/` e `app-data/` (o que é da máquina, como os recentes).

## Onde coloco isto?

1. É uma regra ou um cálculo, que valeria até no papel? `domain`
2. É uma ação do usuário, que coordena passos? `application`
3. Lê ou grava em disco, SQLite ou áudio? `infrastructure`
4. Aparece na tela? `renderer`
5. É janela, menu ou canal IPC? `main`

Na dúvida entre `domain` e `application`: se precisa esperar algo externo, é `application`.
