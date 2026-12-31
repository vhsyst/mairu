# Roadmap do Mairú: da 0.2.0 à 0.4.0

Escrito em 31/12/2026, a partir da versão 0.1.0, e revisado no mesmo dia com o usuário, depois de conferido no código.

Este arquivo detalha cada feature (F). A ordem, os limites e o risco para os dados de cada tarefa (T) estão em `docs/tarefas.md`, as regras (RN) em `docs/planejamento.md` e o andamento em `PROGRESS.md`. Se dois deles divergirem, vale `docs/tarefas.md`.

## Visão geral

| Ordem | Feature | Tarefa | Tamanho | Depende de |
|---|---|---|---|---|
| **0.2.0** | **Uso diário** |  |  |  |
|  | Base segura, cópia diária e lista de problemas | T-30 a T-32 | Médio |  |
| F-01 | Idiomas da interface (I18N) | T-33 | Grande |  |
| F-02 | Ícones e cantos mais retos | T-34 | Médio |  |
| F-03 | Arrastar e soltar áudio | T-35 | Pequeno |  |
| F-04 | Atalhos `R` e `E` | T-36 | Pequeno |  |
| F-05 | Mover card entre decks | T-37 | Pequeno | T-32 |
| F-06 | Filtro de histórias e decks | T-38 | Pequeno |  |
| F-07 | Busca geral com `Ctrl+F` | T-39 | Médio |  |
| F-08 | README em inglês e português | T-40 | Pequeno | F-01, F-02 |
| **0.3.0** | **História bilíngue** |  |  |  |
| F-09 | Tradução opcional na história | T-41 | Grande | T-30, T-31 |
| F-10 | Trecho de áudio no card | T-42 | Médio |  |
| F-11 | Grifo vira card | T-43 | Grande | F-09, F-10 |
| F-12 | Gravar pelo microfone | T-44 | Médio | F-03, prova técnica |
| **0.4.0** | **Motivação** |  |  |  |
| F-13 | Mural de streaks | T-45 | Médio |  |
| F-14 | Quiz com os decks | T-46 | Grande |  |
| **Sem data** | **Adiadas** |  |  |  |
| F-15 | Vaquinha que cresce |  | Médio | desenhos novos |
| F-16 | Vaquinha animada |  | Médio | aprovação da arte |

**Por que esta ordem**

- **Proteção dos dados antes de tudo.** O vault já tem conteúdo real.
- **I18N antes das telas novas.** Cada tela nova escrita com texto fixo teria de ser refeita.
- **Visual logo depois.** As telas novas já nascem com os ícones e cantos definitivos.
- **O que incomoda todo dia vem antes do que é novo.** Arrastar áudio, atalhos e mover card são pequenos e ajudam desde o primeiro dia.
- **O trecho de áudio (F-10) vem antes do grifo (F-11).** Assim o grifo só junta peças que já funcionam.
- **Motivação por último.** O streak e o quiz usam o histórico e os cards acumulados.

Não há prazo. A 0.3.0 mexe nos dados do vault, então não vale correr com ela.

## Como trabalhar

1. Uma tarefa por conversa, na ordem.
2. Mostre o plano e espere o ok antes de escrever código.
3. Siga as camadas e regras do `AGENTS.md`. Toda regra nova tem teste em `domain` ou `application`.
4. Cada feature termina com `npm run validate` passando, `PROGRESS.md` atualizado e um commit, quando o usuário pedir.
5. Ao fechar uma versão, gere-a como `minor` pela skill `release`, que só o usuário chama.

As regras novas vão da RN-55 à RN-87. A RN-78, do dia de folga, foi cortada, e o número não é reutilizado. RN-83 a RN-85 são da F-15 e só valem se ela for retomada.

### Regras que valem para todas

- RN-55 e RN-56, em `docs/planejamento.md`.
- Tudo funciona nos temas claro e escuro, só com o teclado, com movimento reduzido e em 480 px de largura.
- Nenhuma feature faz chamada de rede.

### Documentos que mudam

| Documento | O que muda | Quando |
|---|---|---|
| `AGENTS.md`, "Idioma e convenções" | Textos da interface passam a vir dos arquivos de tradução | F-01 |
| `docs/planejamento.md`, RNF-13 | De "interface em português" para português, inglês, espanhol e japonês | F-01 |
| `docs/design.md`, seções 1, 5, 6 e 9 | Cantos, ícones e tokens | F-02 |
| `docs/planejamento.md`, "Fora do escopo" | Só a tradução **automática** continua fora | F-09 |
| `docs/formato-do-vault.md` | `translation.md`, campo `clip` e evento do quiz | F-09, F-10, F-14 |
| `docs/design.md`, "Mascote e logo" | Onde e como ela pode se mover | F-15, F-16 |

### Formato do vault: continuar na versão 1

Conferido no código da 0.1.0 em 31/12/2026. Tudo o que é novo é acréscimo, então o vault continua em `format: 1`:

| O que a 0.1.0 faz | Efeito |
|---|---|
| Preserva campos desconhecidos do frontmatter | O campo `clip` (F-10) sobrevive a uma edição na versão antiga |
| Só enxerga os arquivos que conhece | O `translation.md` (F-09) é ignorado e vai junto se a história for excluída |
| Registra um evento desconhecido como problema da linha, sem apagá-lo | O `quiz_finished` (F-14) não conta nela, mas o resto do histórico conta e continua recebendo acréscimos |

A partir da T-30, um evento de tipo desconhecido é ignorado, sem virar problema.

---

## Versão 0.2.0: uso diário

### F-01 Idiomas da interface (I18N)

**Objetivo:** usar o app em português, inglês, espanhol ou japonês.

**Entrega**
- Todo texto visível sai do código e vai para arquivos de tradução: telas, `aria-label`, mensagens de erro, menus e diálogos nativos.
- Escolha em Ajustes: "Igual ao sistema", "Português (Brasil)", "English", "Español" e "日本語". Se o idioma do sistema não for um deles, vale o inglês. A troca vale na hora e continua depois de fechar o app.
- Datas, números e plurais seguem o idioma escolhido, com `Intl`.

**Regras**
- RN-57 e RN-58, em `docs/planejamento.md`.

**Como fazer**
- Sem biblioteca: um dicionário em TypeScript por idioma, lido na tela como objeto tipado (`t.review.skipped`) e `Intl.PluralRules` para os plurais. Se faltar uma chave em um idioma, o app não compila. O japonês não tem plural, e o português e o espanhol têm uma forma a mais, `many`, que o `Intl` informa.
- Primeiro a estrutura, com português e inglês. Depois, espanhol e japonês, que são só dois arquivos novos e a conferência das telas.
- Figtree e Lemonada não têm japonês: a tela usa a fonte do sistema para esses caracteres. O `lang` da página muda com o idioma, para os ideogramas saírem na forma japonesa.
- As traduções para espanhol e japonês precisam da leitura de alguém que saiba o idioma. Até lá, o `PROGRESS.md` as registra como não revisadas.
- Os testes de ponta a ponta fixam o português, como já fazem com o tema claro, para não depender do computador.
- `domain`, `application` e `infrastructure` devolvem **códigos** de erro, não frases. Quem traduz é o `renderer`, ou o `main` nos diálogos nativos.
- Os arquivos ficam em um lugar que `main` e `renderer` possam importar, como `src/shared/locales/`, com `pt-BR.ts`, `en.ts`, `es.ts` e `ja.ts`.
- Mairú, MAR e FSRS não são traduzidos. Notas em inglês: Skip, Hard, Moderate, Easy. "Rever hoje" vira "Review again today".

**Pronto quando**
- A compilação falha se um idioma tiver uma chave que outro não tem.
- Percorrer todas as telas em inglês, espanhol e japonês não mostra nenhum texto em português, exceto o conteúdo do usuário.
- As telas continuam inteiras em 480 px nos quatro idiomas.

### F-02 Ícones e cantos mais retos

**Objetivo:** botões mais ricos e um visual menos arredondado.

**Entrega: cantos**

Troque os tokens em um só lugar, sem raio solto nos componentes:

| Elemento | Hoje | Novo |
|---|---|---|
| Flashcard | 40 | 28 |
| Bloco roxo de destaque | 32 | 28 |
| Diálogo | 36 | 20 |
| Card comum e barra lateral | 32 | 16 |
| Post-it, popup e área de texto | 24 | 12 |
| Botão com texto e campo de uma linha | pílula | 12 |
| Quadro dentro de um card | 16 a 20 | 10 |
| Barra de gráfico | 12 | 6 |
| Checkbox e grifo | 8 | 6 |
| Botão redondo de ícone, etiqueta, player e barra de progresso | pílula | sem mudança |

Só o flashcard e o bloco de destaque continuam bem redondos: são os elementos principais. Os números são uma proposta. **Mostre o painel e a revisão ao usuário antes de aplicar nas outras telas.**

**Entrega: ícones**
- Phosphor (`@phosphor-icons/react`) no lugar do Lucide, que hoje está em 27 arquivos. Troque todos e remova a biblioteca antiga: duas famílias juntas destoam.
- Peso `regular` nos botões, `fill` no item ativo do menu e `duotone` em destaques e telas vazias.
- Todo botão de ação com texto ganha um ícone à esquerda: criar, editar, excluir, salvar, anexar, gravar, revisar, mover, concluir, exportar. "Cancelar" fica sem ícone, para não competir.
- As quatro notas da revisão continuam sem ícone, para a escolha ser rápida.
- Um só arquivo liga cada ação ao seu ícone, para "editar" ser igual no app todo.

**Pronto quando**
- `docs/design.md` traz os novos valores e a nova família.
- Não há raio fixo nem importação da biblioteca antiga no código.
- Botão só com ícone tem nome acessível. Em botão com texto, o ícone usa `aria-hidden`.

### F-03 Arrastar e soltar áudio

**Objetivo:** soltar o arquivo direto na área de anexo, sem abrir o explorador.

**Entrega**
- Vale em todos os lugares que aceitam áudio: card, história e cada parte. É um componente único, e o clique continua funcionando.
- Ao arrastar um arquivo sobre a janela, as áreas de áudio se destacam. A que está sob o cursor mostra "Solte para anexar".
- Se já houver um áudio, a área diz "Solte para trocar". A troca só vale ao salvar.
- Tipo não aceito, pasta ou mais de um arquivo: mensagem que explica o problema, sem mudar nada.

**Como fazer**
- `File.path` não existe mais no Electron. Use `webUtils.getPathForFile(file)` no `preload`.
- O `main` valida de novo a extensão e se é um arquivo comum. Depois, a cópia segue o mesmo caminho do anexo atual (RN-35).
- Soltar um arquivo **fora** da área não pode fazer a janela navegar até ele: cancele `dragover` e `drop` na janela inteira.

**Pronto quando**
- Soltar um MP3 em uma parte o anexa só àquela parte.
- Soltar fora da área não faz nada.
- Um `.txt` renomeado para `.mp3` não quebra a tela: o player mostra um erro claro.

### F-04 Atalhos `R` e `E`

**Objetivo:** repetir o áudio e editar sem usar o mouse.

**Regras**
- RN-59 a RN-61, em `docs/planejamento.md`.

**Como fazer**
- Um registro central de atalhos em `renderer`, que também receba os atuais (`espaço`, `1` a `4`, zoom). Evite um `keydown` por tela.
- Mostre a tecla na dica do botão, como "Editar (E)".
- Uma lista de atalhos ao apertar `?` **(sugestão)**.

**Pronto quando**
- Escrever "Remember" em um campo não toca áudio nem abre edição.
- Editar um card no meio da revisão preserva o histórico (RN-14) e o progresso da sessão.

### F-05 Mover card entre decks

**Objetivo:** reorganizar cards sem recriá-los.

**Entrega**
- Ação "Mover para..." no card, com lista de decks e campo de busca.
- Um card por vez. Mover vários de uma vez fica para depois.
- Aviso "Movido para X" com "Desfazer".

**Regra**
- RN-62, em `docs/planejamento.md`.

**Como fazer**
- O deck de um card é a pasta em que ele está. Mover é **renomear** o arquivo de `decks/A/cards/<id>.md` para `decks/B/cards/<id>.md`, e depois atualizar o índice. Nada muda no histórico, que usa só o id do card.
- Não crie um card novo e apague o antigo: isso perderia o FSRS.
- Mover o mesmo card para decks diferentes em duas máquinas deixa dois arquivos com o mesmo id depois do merge, e o card some das listas. A lista de problemas (T-32) mostra os dois arquivos.
- Se já existir um arquivo com esse nome no destino, ou se o card tiver mudado por fora, pare e avise.

**Pronto quando**
- Um teste move um card com revisões e confere que o vencimento é o mesmo antes, depois e após refazer o índice.

### F-06 Filtro de histórias e decks

**Objetivo:** achar uma história ou um deck na lista. Corresponde ao RF-05.

**Entrega**
- Campo de texto no topo de Histórias e de Decks, que filtra enquanto se digita.
- Histórias: filtro por estado (todas, não iniciadas, em andamento, concluídas).
- Decks: filtro por história ligada. Dentro de um deck, o mesmo campo filtra os cards por frente e verso.
- Quantidade de resultados e botão "Limpar filtros". Sem resultado, mostra o texto procurado.

**Regra**
- RN-63, em `docs/planejamento.md`.

**Pronto quando**
- Abrir um item e voltar mantém o filtro.
- Não há atraso visível com o vault de teste (500 histórias).

### F-07 Busca geral com `Ctrl+F`

**Objetivo:** achar uma palavra em qualquer lugar do vault.

**Leitura adotada:** `Ctrl+F` abre uma busca **do vault inteiro**, e não só da tela. Se houver uma história aberta, os resultados dela vêm primeiro.

**Entrega**
- Uma janela de busca sobre a tela atual, com `Ctrl+F` (`Cmd+F` no macOS).
- Procura em histórias (título e texto), cards (frente e verso), decks e notas. A tradução entra na F-09.
- Resultados agrupados por tipo, com o trecho e a palavra destacada. Setas navegam, `Enter` abre e `Esc` fecha.
- Abrir um resultado leva ao ponto exato: rola até a parte e destaca a palavra por um instante, sem criar grifo.

**Como fazer**
- FTS5 no índice SQLite, que o better-sqlite3 já inclui. Use `unicode61` com `remove_diacritics 2` e busca por início de palavra, para "climb" achar "climbed".
- O FTS5 não separa palavras em japonês e chinês. Para esses textos, use uma busca simples por trecho.
- Trate o que for digitado como texto puro. Aspas, `*` e `-` não podem gerar erro de sintaxe do FTS5.
- O índice é descartável: aumente a versão dele e refaça na primeira abertura.

**Pronto quando**
- Uma busca no vault de teste responde em até 150 ms. Acrescente essa meta a `docs/performance.md`.
- Editar, mover ou excluir um item se reflete na busca, também após um `git pull`.
- Apertar `Ctrl+F` durante a revisão e fechar volta ao mesmo card.

### F-08 README em inglês e português

**Objetivo:** apresentar o projeto a quem chega pelo GitHub.

**Entrega**
- `LICENSE` com a licença MIT para o código. A arte da mascote fica fora dela, com um aviso próprio.
- `README.md` em inglês e `README.pt-BR.md` em português, com link de um para o outro no topo.
- Conteúdo: logo oficial, uma frase, imagens das telas, o que o app faz, como instalar, como rodar o código, onde ficam os dados, atalhos e licença.
- Imagens novas, tiradas da 0.2.0 com um vault de exemplo. **Não use textos ou áudios pessoais ou de terceiros.**

**Pronto quando**
- Uma pasta recém-clonada roda só com os comandos do README.
- O README só descreve o que já existe.
- O README explica o aviso de "autor desconhecido" do instalador.

---

## Versão 0.3.0: história bilíngue

Antes de começar: a cópia diária (T-31) precisa estar funcionando com o vault de uso real.

### F-09 Tradução opcional na história

**Objetivo:** ler a versão em português de uma parte ou do texto todo.

**Entrega**
- No editor, cada parte ganha um campo "Tradução (opcional)", recolhido por padrão.
- Colar a tradução inteira e dividi-la pelas linhas em branco, com prévia antes de salvar **(sugestão)**. Se a quantidade não bater com a de partes, a tela mostra onde e o usuário ajusta.
- Na leitura, um botão no topo mostra ou esconde a tradução de tudo, e cada parte tem o seu. A tradução aparece **abaixo** do original, em `ink-2`.
- Atalho `T` para a parte atual **(sugestão)**.

**Regras**
- RN-64 a RN-67, em `docs/planejamento.md`.

**Formato:** um arquivo novo ao lado do `story.md`, que não é tocado.

```text
stories/the-lighthouse-k3f9a1b2c3d4/
├── story.md
├── translation.md
└── notes/
```

```markdown
---
story: k3f9a1b2c3d4
---

<!-- part: p7x2m4k8q1za -->

O velho subiu as escadas.
```

- A ligação é pelo id da parte, não pela ordem.
- Tradução de uma parte que não existe mais é preservada no arquivo e ignorada na tela.
- Sem nenhuma tradução, o arquivo não existe.

**Por que não dentro do `story.md`:** uma versão antiga do app mostraria a tradução no meio do texto original, e isso atrapalharia a posição dos grifos.

**Pronto quando**
- Uma história da 0.1.0 abre igual, e nenhum byte dela muda.
- Traduzir só a segunda parte mostra o botão só nela.
- Editar o original em uma máquina e a tradução em outra se junta no git sem conflito.
- A busca da F-07 acha palavras da tradução.

### F-10 Trecho de áudio no card

**Objetivo:** usar em um card só um pedaço de um áudio que já está no vault, sem criar outro MP3.

**Entrega**
- No formulário do card, "Usar trecho de um áudio": escolher uma história ou parte ligada, e marcar início e fim.
- Marcação: "Marcar início" e "Marcar fim" enquanto toca, ajuste fino de 0,1 s e "Ouvir trecho". O desenho da onda fica para depois, se fizer falta.
- No card, o player mostra só o trecho: 3,5 s de áudio aparecem como 0:00 a 0:03. Velocidade e `R` funcionam igual.

**Formato:** um campo opcional no card, com os tempos em segundos e o arquivo.

```yaml
audio: audio/part-1-9f8e7d6c.mp3
clip: 12.4-15.9 audio/part-1-9f8e7d6c.mp3
```

O arquivo se repete de propósito: se a 0.1.0 trocar o áudio do card, ela mantém o `clip` antigo. Como ele não é do áudio atual, é ignorado, em vez de cortar o áudio errado.

**Regras**
- RN-68 a RN-70, em `docs/planejamento.md`.

**Como fazer**
- `timeupdate` dispara poucas vezes por segundo e deixaria passar um pedaço da palavra seguinte. Confira o fim com `requestAnimationFrame` enquanto toca, e mantenha o `timeupdate` como garantia com a janela oculta.
- Em uma versão antiga do app, o card toca o áudio inteiro. Isso é aceitável.

**Pronto quando**
- O trecho para em até 0,1 s do fim marcado, de 0,5x a 2x.
- Excluir a história mantém o card tocando, e o arquivo continua no vault.
- Cards antigos, sem o campo, tocam como antes.
- Um `clip` de outro arquivo é ignorado, e o card toca o áudio inteiro.

### F-11 Grifo vira card

**Objetivo:** grifar uma frase e criar o card com tradução e áudio, sem redigitar. Corresponde ao RF-21, ampliado.

**Fluxo**
1. O usuário seleciona um trecho. O menu do grifo ganha "Criar card".
2. Abre um formulário já preenchido, todo editável:
   - **Frente:** o trecho selecionado.
   - **Verso:** a tradução sugerida.
   - **Deck:** o último usado nessa história. Se não houver, o primeiro ligado a ela. Dá para criar um deck ali mesmo.
   - **Áudio:** o player da parte, com os controles da F-10 para marcar o trecho. Pode ficar sem áudio.
3. Salvar cria o card e, se o trecho ainda não estava grifado, pergunta se quer grifar também. O usuário continua no mesmo ponto da leitura.

**O que o app consegue saber sozinho**

A tradução é ligada **à parte**, não à frase, e nada nos arquivos diz em que segundo cada frase é falada. Por isso a tradução é uma **sugestão para conferir**, e o trecho do áudio é marcado de ouvido. Estimar o tempo pela posição no texto foi cortado: pausas e introduções fariam errar.

*Tradução:*

| Situação | O que o verso traz |
|---|---|
| Original e tradução têm o mesmo número de parágrafos e, no parágrafo, o mesmo número de frases | A frase na mesma posição |
| O número de frases é diferente | A tradução do parágrafo inteiro, com o aviso "Apague o que não faz parte" |
| O número de parágrafos é diferente | A tradução da parte inteira, com o mesmo aviso |
| O trecho é só um pedaço da frase, como uma palavra | Verso vazio, com a frase traduzida ao lado para consulta e um botão "Usar a frase inteira" |
| Não há tradução | Verso vazio |

*Áudio:*

| Situação | O que o formulário traz |
|---|---|
| A parte tem áudio | O player da parte, sem trecho marcado |
| Só a história inteira tem áudio | O player da história, sem trecho marcado |
| Não há áudio | Anexar, arrastar ou, depois da F-12, gravar |

**Regras**
- RN-71 e RN-72, em `docs/planejamento.md`.

**Como fazer**
- Separe as frases com `Intl.Segmenter` (`granularity: 'sentence'`), que já vem no Chromium e no Node. A lógica fica em `domain`. Ele corta depois de "Mr." e de "Sr." (testado no Node 24): junte de novo com uma lista de abreviações por idioma.
- Compare o texto renderizado, sem símbolos de Markdown, como já faz o grifo.

**Pronto quando**
- Cada linha das duas tabelas tem teste, além de frase com abreviação ("Mr. Smith"), diálogo entre aspas e trecho com negrito no meio.
- Uma seleção que atravessa duas partes não oferece a ação e explica o motivo (RN-31).
- O card criado aparece no deck escolhido e entra na revisão como novo.

**Não fazer agora:** achar a frase no áudio por reconhecimento de fala. Exigiria embutir um modelo grande no app. Vale avaliar só se o ajuste manual incomodar.

### F-12 Gravar pelo microfone

**Objetivo:** gravar o áudio do card, da história ou da parte dentro do app.

**Entrega**
- A área de áudio mantém o anexo como opção principal e ganha "Gravar" ao lado.
- Durante a gravação: tempo, nível do som, pausar e parar. Depois: ouvir, regravar ou usar.
- Escolha do microfone, quando houver mais de um.

**Regras**
- RN-73 e RN-74, em `docs/planejamento.md`.

**Como fazer**
- **Prova técnica primeiro**, como na T-02. O `MediaRecorder` do Chromium costuma gerar WebM sem a duração, o que quebra a barra do player. Grave, feche o app, reabra e salte para o meio. Se falhar, escreva a duração no arquivo ou grave em WAV. Decida pelo teste e registre no `PROGRESS.md`.
- A 0.1.0 não toca WebM. Prefira um formato que ela já aceite: `.wav`, `.ogg`, `.opus`, `.m4a`, `.mp3` ou `.flac`.
- A CSP só aceita áudio de `media:`. Ouvir antes de salvar pede liberar `blob:` só para mídia, ou servir a gravação temporária por `media://`.
- Atenção ao tamanho: WAV mono de 48 kHz ocupa cerca de 5,5 MB por minuto, e o git guarda tudo para sempre. Serve para frases, não para histórias longas.
- Inclua a extensão escolhida na lista de áudios aceitos e no `.gitattributes` de vaults **novos**. O dos vaults existentes não é sobrescrito.
- No `main`, libere só a permissão de áudio, só para a janela do app, e continue negando as outras, como a T-30 deixou. No macOS, também são necessários `NSMicrophoneUsageDescription` e `systemPreferences.askForMediaAccess('microphone')`.
- Permissão negada ou sem microfone: explique como liberar e mantenha o anexo funcionando.

**Pronto quando**
- Funciona no app **instalado**, e não só em desenvolvimento.
- A gravação toca, salta para qualquer ponto e aceita as velocidades depois de reabrir o app.
- Fechar a janela no meio da gravação não deixa arquivo no vault.

---

## Versão 0.4.0: motivação

### F-13 Mural de streaks

**Objetivo:** ver os dias seguidos de estudo.

**Entrega**
- No painel: sequência atual e se hoje já conta.
- Uma tela com calendário do ano, em que o tom indica quanto se estudou, além da maior sequência e do total de dias. Clicar em um dia mostra cards, partes lidas e minutos de MAR.

**Regras**
- RN-75 a RN-77, em `docs/planejamento.md`.
- O streak é de cada vault (RN-45).

**Pronto quando**
- O mural já aparece preenchido com o histórico anterior à 0.4.0.
- Há teste para estudo à 1h da manhã, dois computadores, resposta desfeita e virada de ano.
- O tom do calendário não é a única informação: cada dia tem um texto acessível.

### F-14 Quiz com os decks

**Objetivo:** praticar os mesmos cards de outro jeito.

**Entrega**
- Escolher um ou mais decks, o modo e a quantidade (10, 20 ou todos). No fim, acertos, erros e "Repetir os que errei".

| Modo | Como funciona | Precisa de |
|---|---|---|
| Múltipla escolha | Mostra a frente e quatro versos | 4 cards com versos diferentes |
| Ditado | Ouvir o áudio e escrever a frente. Mostra palavra por palavra o que diferiu | Cards com áudio |

"Pares" foi cortado: ensina menos que os outros dois. Faça nessa ordem. Cada modo já pode ser entregue sozinho.

**Regras**
- RN-79 a RN-82, em `docs/planejamento.md`.

**Formato:** novo tipo de evento no histórico.

```json
{"id":"e4...","type":"quiz_finished","mode":"choice","decks":["a81c9d8e7f6g"],"correct":8,"total":10,"at":"..."}
```

**Pronto quando**
- Um teste confere que o vencimento de todos os cards é idêntico antes e depois de um quiz.
- O sorteio recebe a semente como parâmetro, para o teste ser repetível.
- Os dois modos funcionam só com o teclado.

## Adiadas, sem data

Esperam desenhos novos e a aprovação da autora da arte. Não comece sem o usuário pedir.

### F-15 Vaquinha que cresce

**Objetivo:** ver a constância virar algo vivo.

**A condição da arte:** a mascote é um desenho de autoria própria e existe **só a cabeça**. O Claude Code não desenha corpo, filhote, expressão nem acessório nela. A feature tem duas fases, e a primeira não precisa de desenho novo.

**Fase 1: com a arte atual**
- Uma área no painel com a cabeça oficial em um pasto feito em CSS, com as cores do app.
- **Crescimento:** a cabeça aumenta de tamanho por fases, sempre inteira e na mesma proporção.
- **Saúde:** aparece no **pasto**, nunca nela. Com estudo em dia, há mais grama e flores. Sem estudo, o pasto fica mais simples.

| Fase | Dias de estudo no total | Largura da cabeça |
|---|---|---|
| 1 | 0 | 96 |
| 2 | 7 | 120 |
| 3 | 30 | 150 |
| 4 | 90 | 180 |
| 5 | 180 | 215 |
| 6 | 365 | 250 |

**Fase 2: se a autora quiser desenhar**
- Um desenho por fase, em SVG. O código já escolhe a arte pela fase, então basta trocar os arquivos.

**Regras**
- **RN-83** O crescimento usa o **total de dias estudados** e nunca volta atrás. Perder dias só pausa o crescimento.
- **RN-84** A saúde usa os últimos 7 dias: 5 ou mais é ótima, de 2 a 4 é boa, e 0 ou 1 é "com saudade". Um vault novo começa em boa.
- **RN-85** O app nunca mostra a vaquinha doente, triste ou morrendo, nem usa texto de culpa.

Não há pontuação separada: os dias de estudo já são os pontos, e uma segunda moeda confundiria.

**Pronto quando**
- Fase e saúde são funções puras em `domain`, com teste nos limites de cada faixa.
- A arte exibida é o arquivo oficial, sem alteração, na versão certa para o fundo.
- A seção "Mascote e logo" do design descreve essa nova área.

### F-16 Vaquinha animada

**Objetivo:** dar vida à mascote com Lottie.

**Antes de começar:** `docs/design.md` proíbe animar a mascote, e o traço original deve ser preservado. Esta feature muda essa regra, então **a prévia precisa do ok do usuário e da autora antes de entrar no app**.

**O que dá para fazer com o desenho atual**

O SVG oficial tem três formas, uma por cor. As orelhas e os chifres são soltos da cabeça, separados por um vão. Dá para agrupar essas peças sem mudar nenhuma curva.

| Movimento | Pode agora? |
|---|---|
| Respirar, com a cabeça subindo e descendo de leve | Sim |
| Mexer as orelhas | Sim |
| Pequeno pulo ao terminar a revisão ou subir de fase | Sim |
| Piscar, sorrir ou mastigar | Não, pede desenho novo |

**Entrega**
1. Uma prévia em HTML, fora do app, com os três movimentos nos dois temas, para aprovação.
2. O arquivo Lottie, gerado a partir das curvas oficiais, e um componente único que o toca.
3. Uso só no fim da revisão, na área da F-15 e nas telas vazias. Fora da leitura e dos cards, para não distrair.

**Como fazer**
- `lottie-web`, importando a versão **light** (`lottie_light`). A versão completa usa `eval`, que uma política de segurança estrita bloqueia. Carregue-a só quando a animação aparecer.
- Evite players que baixam WASM da internet: o app não usa a rede.
- Se a prévia só tiver esses três movimentos, SVG com CSS faz o mesmo sem dependência. A preferência é por CSS. Lottie compensa quando houver uma animação feita por um artista.
- Com movimento reduzido ou a janela oculta, ela fica parada.

**Pronto quando**
- O primeiro quadro, sobreposto ao SVG oficial, é idêntico.
- A animação não atrasa nenhuma ação nem piora as metas de `docs/performance.md`.

---

## Ideias para depois da 0.4.0 (sugestões)

1. **Repetir trecho:** marcar A e B no player da história e ouvir em repetição. Aproveita a F-10.
2. **Imitar a pronúncia:** gravar a própria voz e ouvi-la ao lado do original. Aproveita a F-12.
3. **Cards difíceis:** lista dos que mais foram pulados, para reescrever ou dividir.
4. **Importar cards:** trazer um CSV ou um deck do Anki.
5. **Exportar e importar o vault em `.zip` (RF-39).** Até lá, copiar a pasta resolve.
6. **Mover vários cards de uma vez.**
