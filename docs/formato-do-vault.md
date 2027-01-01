# Formato do vault (versão 1)

Este documento é a referência do que é gravado em disco. Mudou o formato? Mude aqui primeiro, aumente `format` e escreva a migração.

Pastas, campos e valores são em inglês, iguais aos nomes no código. O conteúdo é o que você escrever.

## Princípios

1. Os arquivos são a fonte da verdade. O índice SQLite pode ser apagado e refeito a qualquer momento.
2. Um item, um arquivo.
3. Progresso é calculado a partir do histórico, nunca salvo como campo.
4. Cada instalação do app escreve apenas no seu próprio arquivo de histórico.

## Estrutura

```text
<vault>/
├── mairu.json
├── .gitattributes
├── .gitignore
├── stories/<slug>-<id>/story.md
├── stories/<slug>-<id>/translation.md
├── stories/<slug>-<id>/notes/<id>.md
├── decks/<slug>-<id>/deck.md
├── decks/<slug>-<id>/cards/<id>.md
├── listening/<aaaa>/<aaaa-mm-dd>-<id>.md
├── history/<aaaa-mm>/<device>.jsonl
└── audio/<slug>-<hash8>.<ext>
```

O git não guarda pastas vazias. O app trata pasta ausente como vazia e a cria quando precisar.

## Cópias de segurança

Ficam na pasta de dados do app, fora do vault (RN-87):

```text
<dados do app>/backups/<slug do nome>-<id do vault>-<hash8 do caminho>/
├── 2026-12-30 08h15m30 v0.2.0/
└── 2026-12-31 09h02m11 v0.2.0/
```

- Cada pasta é um vault completo, sem os áudios: `mairu.json`, `.gitattributes`, `.gitignore`, `stories`, `decks`, `listening` e `history`, byte a byte. Arquivos com problema ou desconhecidos também entram. Áudios, `.tmp`, nomes que começam com ponto e links simbólicos ficam de fora.
- A data é a do relógio da máquina. O nome da pasta é o único registro de quando a cópia foi feita e por qual versão.
- A cópia é montada em uma pasta que começa com `tmp-` e renomeada no fim, cerca de 40 s depois, quando tudo está garantido no disco. O vault não espera por isso, só pela cópia dos arquivos. Se o app fechar antes, a cópia é refeita na próxima abertura. Uma pasta `tmp-` nunca conta, e a próxima cópia a apaga.
- O dia é o de estudo. Antes da primeira abertura por outra versão, a cópia vem antes da leitura do vault. Nos outros dias, roda depois, em segundo plano.
- O app não abre um vault de dentro de `backups/`: gravaria na cópia. Para restaurar, copie a pasta para outro lugar, junte a pasta `audio` do vault antigo e abra a nova.

## Regras gerais

- **Codificação:** UTF-8 sem BOM, quebras de linha LF. Um arquivo com CRLF ou BOM é lido normalmente e só é convertido quando for editado no app.
- **Ids:** 12 caracteres aleatórios em `a-z` e `0-9`. Nunca mudam nem são reutilizados.
- **Slug:** até 40 caracteres em `a-z`, `0-9` e `-`, sem acento. É definido na criação e **não muda** se o título mudar. O id sempre vem do frontmatter, não do nome do arquivo. Se o título não tiver letras de `a-z` nem números, como em japonês, o nome da pasta é só o id.
- **Datas com hora:** ISO 8601 com fuso, como `2026-12-28T10:33:05-03:00`. Compare sempre como instante, nunca como texto.
- **Frontmatter:** YAML. Campos desconhecidos são preservados ao salvar. Valores simples são lidos como texto, para um id só com números não perder zeros.
- **Gravação:** escrever em arquivo temporário na mesma pasta e renomear. O histórico usa acréscimo ao fim do arquivo, com `fsync`.
- **Antes de sobrescrever:** conferir se o arquivo ainda é o que foi lido. Se mudou por fora, avisar e não gravar. A comparação é pelo conteúdo, não pela data.
- **Marcadores no texto:** um texto que seria lido de volta diferente, como uma frente de card com `<!-- back -->` sozinho em uma linha, é recusado ao salvar.

## mairu.json

```json
{
  "format": 1,
  "id": "v8k2m4x7q1zt",
  "name": "Inglês",
  "review": {
    "newPerDay": 10,
    "retention": 0.9,
    "dayStart": "04:00",
    "fsrs": "FSRS-7",
    "weights": null
  }
}
```

`weights: null` usa os valores padrão da biblioteca. Se preenchido, precisa ter 34 números. Como uma atualização pode mudar esses valores, a versão do `ts-fsrs` fica fixa no `package.json`.

Tema, tamanho da fonte, vaults recentes e id da instalação são da máquina, não do vault. Ficam na pasta de dados do app:

- `recent-vaults.json`: pasta e nome de cada vault recente, com o último usado primeiro.
- `installation.json`: o id da instalação para cada nome de computador. Em um computador com outro nome, o app cria outro id, para duas máquinas não escreverem no mesmo arquivo do histórico.
- `reading.json`: o tamanho do texto das histórias, em px, no campo `fontSize`, e se a coluna de notas aparece na janela larga, em `notesVisible`. Sem esse campo, ela aparece.
- `preferences.json`: o tema, no campo `theme`: `light`, `dark` ou `system`. Sem o arquivo, ou com outro valor, vale `system`, o tema do computador. O idioma da interface fica no campo `language`: `pt-BR`, `en`, `es`, `ja` ou `system`, com a mesma regra. Os campos que o app não conhece são mantidos.

- `backups/`: as cópias de segurança, descritas abaixo.

Se um dos arquivos estiver danificado, o app o guarda com o fim `.damaged` e começa outro.

## História

```markdown
---
id: k3f9a1b2c3d4
title: The Lighthouse
audio: audio/the-lighthouse-1a2b3c4d.mp3
created: 2026-12-28T10:00:00-03:00
---

<!-- part: p7x2m4k8q1za audio="audio/part-1-9f8e7d6c.mp3" -->

The old man climbed the stairs.

<!-- part: p3c5v7b9n2ms -->

The light was already on.
```

- A ordem no arquivo é a ordem das partes.
- Texto antes do primeiro marcador, ou arquivo sem marcadores, é tratado como uma parte. O id é gravado no próximo salvamento, ou antes de a parte ser marcada como lida ou grifada.
- `audio` é opcional nos dois níveis.

## Tradução

Arquivo opcional ao lado do `story.md`, que não é tocado. Existe desde a 0.3.0. As versões anteriores o ignoram e o mantêm.

```markdown
---
story: k3f9a1b2c3d4
---

<!-- part: p7x2m4k8q1za -->

O velho subiu as escadas.
```

- A ligação é pelo id da parte, não pela ordem. Uma parte sem id recebe um no `story.md` antes de ter tradução.
- O marcador não aceita `audio`, e um texto antes do primeiro marcador é um problema: não dá para saber de que parte ele é.
- Parte sem tradução não aparece no arquivo. Sem nenhuma tradução, o arquivo não existe: apagar a última o manda para a lixeira.
- A tradução de uma parte que não existe mais, como depois de um `git pull`, continua no arquivo e não aparece na tela. Excluir a parte no app exclui também a tradução (RN-67).
- Ao salvar no app, a história é gravada primeiro. Antes disso, os dois arquivos são conferidos: se um deles mudou por fora ou tem problema, nada é gravado.

## Nota: grifo ou post-it

```markdown
---
id: n1m2b3v4c5x6
type: highlight
part: p7x2m4k8q1za
quote: climbed the stairs
before: "The old man "
after: "."
position: 12
color: yellow
created: 2026-12-28T10:12:00-03:00
---

**climb** não precisa de "up" aqui.
```

- `type`: `highlight` (grifo) ou `sticky` (post-it geral). O post-it geral não tem `part`, `quote`, `before`, `after`, `position` nem `color`.
- Corpo vazio em um grifo significa grifo sem nota.
- `quote`, `before`, `after` e `position` se referem ao texto já renderizado, sem símbolos de Markdown. `before` e `after` têm até 32 caracteres. Espaços e quebras de linha seguidos contam como um espaço.
- Para localizar: procurar o trecho onde a palavra vizinha, antes ou depois, continua a mesma, e desempatar pelo contexto mais parecido, depois pela posição. Um trecho de palavras inteiras não casa com parte de outra palavra.
- Se nenhuma vizinha combinar, vale só uma frase, de duas ou mais palavras, que apareça uma única vez. Nos outros casos, o trecho conta como apagado: um "the" grifado não pode pular para outra frase.
- Ao salvar a história no app, o grifo encontrado tem `quote`, `before`, `after` e `position` atualizados. Se não achar, ou se a parte foi excluída, com nota vira `sticky`; sem nota, o arquivo fica como está e o app o mostra como "sem lugar" (RN-32).
- Esse `sticky` mantém `id` e `created`. O corpo é `> trecho`, com os símbolos de Markdown escapados, uma linha vazia e a nota.
- A história é gravada primeiro. Uma nota que não pôde ser gravada fica como está e é ajustada no próximo salvamento. Abrir uma história, mesmo alterada por fora, nunca grava.

## Deck e card

```markdown
---
id: a81c9d8e7f6g
name: The Lighthouse
stories: [k3f9a1b2c3d4]
created: 2026-12-28T10:20:00-03:00
---

Descrição opcional.
```

```markdown
---
id: c5d6e7f8g9h0
audio: audio/climb-5a6b7c8d.mp3
created: 2026-12-28T10:21:00-03:00
---

He climbed the stairs.

<!-- back -->

Ele subiu as escadas.
```

- O deck de um card é a pasta em que ele está.
- `clip` é opcional e existe desde a 0.3.0: o trecho do `audio` que o card toca, como `clip: 12.4-15.9 audio/part-1-9f8e7d6c.mp3`. Traz o início e o fim, em segundos com uma casa decimal, e repete o arquivo. As versões anteriores o mantêm e tocam o áudio inteiro.
- O trecho só vale se o arquivo for o mesmo de `audio`, se o fim vier depois do início e se ele não passar da duração, com 0,1 s de tolerância. Se não valer, o card toca o áudio inteiro, o formulário avisa e o arquivo fica como está: não é um problema do vault (RN-70).
- Trocar ou remover o áudio no app tira o `clip`. Um áudio que só aparece em um `clip` que não vale não conta como usado.
- Um card precisa de frente ou de áudio para ser salvo pelo app. O verso pode ficar vazio.
- Ids em `stories` que não existem mais são ignorados.
- O primeiro `<!-- back -->` sozinho em uma linha separa frente e verso. Sem ele, o card é válido e tem o verso vazio.

## Sessão de MAR

```markdown
---
id: m9n8b7v6c5x4
date: 2026-12-28
title: Podcast sobre faróis
link: https://exemplo.com/episodio
minutes: 35
comprehension: 3
---

"by the time" apareceu várias vezes.
```

`title` ou `link` é obrigatório. `comprehension` vai de 1 a 5. `date` é a data local, sem hora. O corpo é "o que ficou na cabeça".

- O app só grava links `http` e `https` completos e recusa datas futuras. Um arquivo com outro tipo de link é lido, mas o link aparece como texto e não abre.
- O nome do arquivo é definido na criação e **não muda** se a data mudar. Vale sempre o campo `date`.

## Histórico

Uma linha JSON por evento. A pasta é o mês do evento, no fuso escrito nele, e o arquivo é o id da instalação do app (`device`).

```json
{"id":"e1...","type":"review","card":"c5d6e7f8g9h0","rating":3,"at":"2026-12-28T10:33:05.120-03:00"}
{"id":"e2...","type":"undo","target":"e1...","at":"2026-12-28T10:33:09.480-03:00"}
{"id":"e3...","type":"part_read","story":"k3f9a1b2c3d4","part":"p7x2m4k8q1za","at":"..."}
```

| Tipo | Campos além de `id` e `at` |
|---|---|
| `review` | `card`, `rating` (1 Pular, 2 Difícil, 3 Moderado, 4 Fácil) |
| `undo` | `target`: id de uma revisão |
| `part_read`, `part_unread` | `story`, `part` |
| `story_started`, `story_finished`, `story_reopened`, `story_reread` | `story` |

**Leitura:** juntar todos os arquivos, descartar ids repetidos, remover as revisões desfeitas e ordenar por instante, com desempate por `id`. Eventos de itens que não existem mais são ignorados, menos no resumo de MAR: um card excluído continua contando como revisado nos dias em que foi estudado.

- O app grava `at` com milissegundos, para dois eventos do mesmo segundo ficarem na ordem certa. Sem eles, o evento também é válido.
- `undo` só anula revisões, esteja em que arquivo estiver. Não anula outro `undo`.
- Se um id repetido tiver conteúdos diferentes, vale o de menor instante e, no empate, o de menor texto.
- Se a última linha não terminar em quebra, ela conta se o JSON estiver completo e é ignorada se estiver cortado. O próximo acréscimo grava antes uma quebra de linha.
- Um evento de tipo desconhecido é ignorado e continua no arquivo, sem virar problema: ele veio de uma versão mais nova (RN-86). Um `type` ausente, ou que não é texto, é um campo inválido.
- Uma linha inválida vai para a lista de problemas, com o seu número, e as outras contam. Isso inclui a linha cortada que ficou no meio do arquivo.
- Um arquivo com conflito do git ou que não é UTF-8 é ignorado por inteiro e não recebe acréscimos.

**O que é calculado**

| Valor | Regra |
|---|---|
| Estado do FSRS | Aplicar as revisões do card em ordem, sem variação aleatória (`enableFuzz: false`) |
| Em "Rever hoje" | A última revisão válida do card é Pular |
| Vencimento exibido | O do FSRS, mas nunca antes do próximo dia de estudo (RN-27) |
| Dia de estudo de uma revisão e do seu vencimento | No fuso escrito na revisão, para duas máquinas calcularem o mesmo. Só "hoje" usa o fuso da máquina |
| Deck do dia | Cards fora de "Rever hoje" que vencem hoje ou antes, do vencimento mais antigo ao mais novo. Depois, os novos, do criado primeiro ao último |
| Ordem de "Rever hoje" | Do Pular mais antigo ao mais novo |
| Novos já usados hoje | Cards cuja primeira revisão foi no dia de estudo atual, inclusive os pulados |
| Parte lida | Último evento da parte é `part_read` e veio depois do último `story_reread` |
| Estado da história | Último evento de história; `part_read` em uma não iniciada também a coloca em andamento |

## Áudio

O arquivo é copiado com nome `<slug>-<8 primeiros caracteres do SHA-256>.<ext>` e nunca é alterado. Se o nome original não tiver letras de `a-z` nem números, o nome é só o hash. Trocar um áudio cria outro arquivo. Ao excluir um item, ou ao trocar ou remover o seu áudio, o arquivo antigo só vai para a lixeira do sistema se nada mais o usar. Se algum arquivo de história, deck ou card não puder ser lido, o áudio fica, porque esse arquivo pode usá-lo. Se o arquivo faltar, o player mostra "áudio não encontrado".

Os caminhos usam `/`, são relativos ao vault e não podem apontar para fora dele.

## Exclusão

Histórias, notas, cards, decks e sessões de MAR excluídos no app vão para a lixeira do sistema. Se ela falhar, nada é excluído. O histórico de revisão continua no vault e só conta no resumo de MAR.

- Excluir um deck leva a pasta inteira, com os cards. Se a quantidade de cards não for a que foi confirmada, nada é excluído.
- Excluir uma história leva a pasta inteira, com a tradução e as notas. Os decks não mudam: o id dela em `stories` passa a ser ignorado (RN-06).
- Um deck ou uma história com arquivo em problema na pasta não é excluído até o arquivo ser corrigido.
- Um arquivo alterado por fora depois de lido não é excluído.

## Arquivos do git

O app cria os dois ao criar o vault e nunca os sobrescreve. Ele não executa comandos de git.

`.gitattributes`

```text
* text=auto eol=lf
*.mp3 binary
*.m4a binary
*.wav binary
*.ogg binary
*.opus binary
*.flac binary
```

`.gitignore`

```text
*.tmp
.DS_Store
Thumbs.db
desktop.ini
```

## Índice local

Fica em `<dados do app>/indexes/<hash do caminho do vault>-2.sqlite`, fora do vault. Guarda tamanho e data de modificação de cada arquivo. Ao abrir o vault e ao voltar para a janela, só o que mudou é lido de novo, e só os cards afetados são recalculados.

- Um arquivo alterado menos de 2 s antes da leitura é lido de novo na próxima vez, porque outra mudança poderia deixá-lo com a mesma data.
- Se `retention`, `weights`, `dayStart`, `fsrs` ou a versão do `ts-fsrs` mudar, todos os cards são recalculados.
- Um índice danificado ou de outra versão do app é refeito sozinho.

## Problemas

Vão para a lista de problemas, sem nunca sobrescrever o arquivo: marcadores de conflito do git, frontmatter, campo ou marcador inválido, texto que não é UTF-8, e id repetido (todos os arquivos envolvidos). O grifo sem lugar não entra aqui: ele aparece na coluna de notas da história.

A lista fica em Ajustes, com o motivo, a linha (só no histórico) e o local de cada arquivo. O app nunca corrige um deles: o arquivo sai da lista quando você o corrige por fora e volta à janela.

Se o problema for no `mairu.json`, o vault não abre: sem ele, não dá para saber a versão do formato (RN-54). Isso inclui `weights` na quantidade certa, mas com valores que o FSRS não consegue usar.
