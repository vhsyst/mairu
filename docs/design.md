# Design da Mairú

Fonte única das decisões visuais. Vale para todas as telas, inclusive as que ainda serão criadas.

- **Prévia navegável:** `docs/design/previa.html` (abra no navegador)
- **Imagens das telas:** `docs/design/telas/`
- **Marca:** `docs/design/marca/`, com a logo e a mascote oficiais e os ícones do app
- **Inspiração:** `docs/design/referencias/`, só no computador do autor, fora do git. São de outros apps e em preto e branco: copie as formas e o espaço, não as cores nem o conteúdo.

A prévia mostra aparência e movimento com dados de exemplo. "Componentes", "Fim da revisão" e "Tela inicial" estão no menu dela só para navegar: não são itens do menu do app. Não copie o HTML dela para o app: recrie em React, com componentes. A prévia e as imagens das telas são de antes da T-34, com cantos mais redondos, outros ícones e outros espaços. Se elas e este arquivo divergirem, vale este arquivo. As regras de `docs/planejamento.md` valem mais que os dois.

## 1. Direção

Painéis brancos de cantos suaves flutuam sobre um lilás bem claro. Em cada tela, **um único bloco roxo** concentra a atenção. Os números são grandes, os textos são curtos, tudo responde ao toque com movimento e a Mairú, a vaquinha, dá as boas-vindas.

1. **Cantos suaves, e só o principal é bem redondo.** O flashcard e o bloco de destaque têm 28 px. Cards têm 16, e botões e campos, 12. Pílula e círculo ficam para etiquetas, player, progresso e botões só com ícone.
2. **Roxo é ação e destaque.** Botão principal, item ativo e o bloco de destaque. Se tudo é roxo, nada se destaca.
3. **Amarelo é marca-texto.** Só marca um lugar: o grifo e a parte em que você está. Fora disso, aparece apenas na mascote, na logo e em uma linha da pilha do "Deck do dia".
4. **Tamanho cria hierarquia.** Um número de 88 px ao lado de um texto de 16 px, em vez de muitos tamanhos parecidos.
5. **Espaço separa.** Use respiro e tom antes de usar linhas e bordas.
6. **As manchas são a assinatura.** As manchas da vaquinha aparecem, em roxo pouco mais escuro, nos blocos de destaque: painel, verso do card e fim da revisão.

## 2. Cores

**Nenhum componente usa cor fixa**: só os nomes abaixo, definidos em um único arquivo.

| Nome | Uso | Claro | Escuro |
|---|---|---|---|
| `canvas` | Fundo da janela | `#F4EFFC` | `#150730` |
| `surface` | Cards, barra lateral, campos | `#FFFFFF` | `#23104A` |
| `soft` | Área dentro de um card, item concluído | `#E9DEFB` | `#32196A` |
| `ink` | Texto e ícones | `#2E0F66` | `#F4EFFC` |
| `ink-2` | Texto de apoio | `#5E4A8A` | `#C9B1F2` |
| `line` | Divisória decorativa | `#E9DEFB` | `#32196A` |
| `line-strong` | Borda de campo, checkbox e trilho | `#8267B8` | `#9A7FD0` |
| `accent` | Botão principal, item ativo, progresso, títulos em Lemonada | `#6420C4` | `#C9B1F2` |
| `on-accent` | Texto sobre `accent` | `#FFFFFF` | `#2E0F66` |
| `inverse` | Bloco de destaque | `#6420C4` | igual |
| `inverse-2` | Etiqueta dentro do destaque | `#3C1487` | igual |
| `spot` | Manchas dentro do destaque | `#5719AE` | igual |
| `on-inverse` | Texto no destaque | `#FFFFFF` | igual |
| `on-inverse-2` | Texto de apoio no destaque | `#E9DEFB` | igual |
| `line-inverse` | Trilho e borda no destaque | `#B794F0` | igual |
| `mark` | Grifo, parte atual | `#FFD21E` | igual |
| `on-mark` | Texto sobre `mark` | `#2E0F66` | igual |
| `bar` | Barra de gráfico inativa, cards atrás do flashcard | `#C9B1F2` | `#5E4A8A` |

`accent` e `inverse` são iguais no tema claro, mas têm papéis diferentes: no escuro, `accent` clareia para continuar legível.

### Combinações aprovadas

Contraste calculado. O mínimo é 4,5 para texto e 3 para borda de controle.

| Texto ou borda | Sobre | Claro | Escuro |
|---|---|---|---|
| `ink` | `surface` | 15,3 | 14,9 |
| `ink` | `canvas` | 13,5 | 16,8 |
| `ink` | `soft` | 11,8 | 12,5 |
| `ink-2` | `surface` | 7,4 | 8,9 |
| `ink-2` | `canvas` | 6,6 | 10,0 |
| `ink-2` | `soft` | 5,8 | 7,5 |
| `accent` | `surface` | 8,2 | 8,9 |
| `accent` | `canvas` | 7,3 | 10,0 |
| `on-accent` | `accent` | 8,2 | 8,0 |
| `on-inverse` | `inverse` | 8,2 | 8,2 |
| `on-inverse-2` | `inverse` | 6,4 | 6,4 |
| `on-inverse` | `inverse-2` | 12,8 | 12,8 |
| `on-mark` | `mark` | 10,5 | 10,5 |
| `line-strong` | `surface` | 4,6 | 5,1 |
| `line-strong` | `canvas` | 4,1 | 5,7 |
| `line-strong` | `soft` | 3,6 | 4,3 |
| `line-inverse` | `inverse` | 3,3 | 3,3 |

- **Nunca escreva em amarelo sobre fundo claro**: o contraste é 1,4. Amarelo é fundo, com texto `on-mark`.
- Não ponha roxo, amarelo e branco em faixas ou blocos do mesmo tamanho lado a lado. O roxo domina e o amarelo é pontual.
- Não crie um tom mais claro que `ink-2` para texto. Nem para placeholder ou item desativado.
- `line` não delimita controles: tem pouco contraste. Use `line-strong`.
- Estado nunca depende só do tom. Junte ícone, texto ou forma.
- O tema escuro tem especificação própria, em `docs/design-escuro.md`, com três tons a mais: `done` (parte lida e história concluída), `raise` (contorno do que flutua) e `stack` (cards atrás do flashcard). Use-os também no claro, onde nada muda à vista.

## 3. Tipografia

Duas fontes, incluídas no app, porque ele não acessa a rede:

- **Lemonada 700**, a letra da logo: só no título da tela e nas frases de boas-vindas, estado vazio e conclusão. Sempre em `accent`, nunca abaixo de 20 px.
- **Figtree Variable**: todo o resto, inclusive números, botões, flashcards e leitura.

Alternativa nas duas: `system-ui`, que cobre idiomas que elas não têm, como japonês. Com a interface em japonês, os títulos saem na fonte do sistema, a linha quebra entre expressões (`word-break: auto-phrase`) e o `h2` não aperta as letras.

| Papel | Tamanho / linha | Peso | Entre letras |
|---|---|---|---|
| Número de destaque | 88 / 0,9 | 600 | -0,05em |
| Número médio | 44 / 1 | 600 | -0,035em |
| Título da tela (`h1`), em Lemonada | 32 / 1,35 | 700 | 0 |
| Frase de vazio ou conclusão, em Lemonada | 24 / 1,35 | 700 | 0 |
| Frase do flashcard | 36 / 1,2 | 600 | -0,025em |
| Título da história no painel | 28 / 1,25 | 600 | -0,025em |
| Título de card (`h2`) | 22 / 1,25 | 600 | -0,015em |
| Subtítulo (`h3`) | 18 / 1,3 | 600 | -0,01em |
| Leitura da história | 20 / 1,75 | 400 | 0 |
| Texto comum | 16 / 1,5 | 400 | 0 |
| Botão | 16 | 600 | 0 |
| Label | 14 / 1,5 | 600 | 0 |
| Legenda, data e etiqueta | 13 / 1,5 | 400 a 600 | 0 |

- Nada abaixo de 12 px.
- Números que mudam usam `tabular-nums`.
- Só a primeira letra em maiúscula. Nada de texto todo em caixa alta.
- Texto de leitura com até 62 caracteres por linha. O zoom (RF-14) altera só ele.
- Abaixo de 680 px: `h1` 23, número de destaque 72, flashcard 28, leitura 18.

## 4. Espaçamento

Escala: **4, 8, 12, 16, 20, 24, 28, 32, 40, 48**. Não use valores fora dela.

| Onde | Valor |
|---|---|
| Margem da janela | 20 (16 abaixo de 680) |
| Entre cards ou blocos, lado a lado ou empilhados | 20 |
| Dentro do card e do diálogo | 28 (20 abaixo de 680) |
| Cabeçalho da tela até o conteúdo | 28 |
| Acima do título de uma seção sem card, como "Outras histórias" | 28, e 20 dele até os cards |
| Título do card até o conteúdo | 20 |
| Título até o texto de apoio | 6 |
| Label até o campo | 8 |
| Entre campos | 20 |
| Entre botões | 12 |
| Ícone até o texto | 10 a 12 |

O flashcard é a exceção: 32 por dentro, e 24 abaixo de 680.

Use `gap` no elemento pai em vez de `margin` nos filhos. As telas usam `gap-5`, e o cabeçalho soma `pb-2` para chegar aos 28. A distância é a que se vê: um botão mais alto que o título não pode aumentá-la.

## 5. Bordas, cantos e sombras

| Elemento | Raio |
|---|---|
| Flashcard e bloco de destaque | 28 |
| Janela de diálogo | 20 |
| Card, barra lateral e barra de baixo | 16 |
| Botão com texto, campo de uma linha, item do menu, controle segmentado, escolha de idioma, link de deck ou história, botão de nota | 12 |
| Post-it, popup, área de texto, aviso | 12 |
| Quadro pequeno dentro de um card, linha de lista | 10 |
| Dentro de um botão, item do menu ou controle segmentado | 8 |
| Barra de gráfico e checkbox | 6 |
| Botão só com ícone, etiqueta, player, barra de progresso | total (999) |

Use só os nomes da seção 9, como `rounded-card`. `tests/screen-design.test.ts` recusa qualquer outro.


- Um elemento interno nunca tem raio maior que o do card que o contém. Pílulas são a exceção.
- Cards não têm borda: o tom já os separa do fundo.
- Borda de controle: 1,5 px `line-strong`. Tracejada significa indisponível ou "adicionar".
- Sombra de repouso: `0 1px 2px rgb(46 15 102 / .05), 0 8px 24px rgb(46 15 102 / .07)`.
- Sombra elevada (hover, popup, diálogo, flashcard): `0 2px 4px rgb(46 15 102 / .08), 0 20px 48px rgb(46 15 102 / .20)`.
- Sombras são arroxeadas, não pretas. Sem sombra no bloco `inverse` nem em `soft`, exceto em flashcard e popup.

## 6. Componentes

### Botões

Altura 48, lados 24, raio 12, peso 600.

| Tipo | Aparência | Quando |
|---|---|---|
| Destaque | `accent`, com quadro claro de 36 px e raio 8 à esquerda. Nele vai a seta, ou o ícone da ação ao criar, salvar ou concluir | A ação principal da tela ou do card |
| Primário | `accent`, sem o quadro | Confirmar em formulário e diálogo |
| Secundário | Sem fundo, texto e borda 1,5 px `accent`. No hover, inverte | Ação alternativa |
| Discreto | Só texto, em `accent`. No hover, fundo `soft` | Ação de baixa importância |
| Ícone | Círculo de 48 (40 em espaço pequeno), sempre com nome acessível | Fechar, voltar, editar |

No bloco `inverse`, o botão de destaque inverte: fundo `on-inverse`, texto `inverse`.

| Estado | Efeito |
|---|---|
| Hover | Escala 1,03. No botão de destaque, a seta gira 45 graus |
| Pressionado | Escala 0,96 em 120 ms |
| Foco pelo teclado | Contorno de 2 px `ink`, afastado 3 px. Dentro do destaque, `on-inverse` |
| Desativado | Fundo `soft`, texto `ink-2`, borda tracejada. Nunca só opacidade |
| Carregando | Mantém a largura e troca o ícone por um giro |

Um só botão de destaque por card. Ação destrutiva usa o verbo ("Excluir deck"), pede confirmação e diz o que será perdido.

### Campos

- Altura 52, raio 12, lados 22, texto 16, fundo `surface`, borda 1,5 px `line-strong`.
- Área de texto: altura mínima 108, raio 12, espaço interno 16 e 22.
- **Label sempre visível acima**, 14/600, a 8 px. O placeholder só dá exemplo.
- Hover: borda `accent`. Foco: borda `accent` de 2,5 px e halo de 4 px com 22% de `accent`.
- Erro: borda `ink` de 2 px e, abaixo, ícone com texto que diz como corrigir ("Digite só números, como 45.").
- Opcional vem escrito no label: "O que ficou na cabeça (opcional)".

### Área de áudio

- É a mesma no card, na história e em cada parte: caixa de raio 12 e altura mínima 184, com conteúdo no centro e contorno de 1,5 px em traços de 8 com vãos de 7. O contorno é um SVG, porque o CSS não controla os traços.
- **Sem áudio:** contorno `line-strong`, ícone de arquivo de áudio de 44 px com selo de envio, "Arraste o áudio aqui ou", "clique para escolher" em `accent` e os formatos em `ink-2`. A caixa inteira é o botão. No hover, fundo `soft`.
- **Com áudio:** fundo `soft`, selo de visto, o nome do arquivo e os botões de trocar e remover. A altura não muda.
- **Arrastando um arquivo sobre a janela:** o contorno de todas vira `accent`. A que está sob o cursor fica em `soft`, com contorno de 2 px, o ícone sobe e o texto vira "Solte para anexar" ou "Solte para trocar".

### Atalhos do teclado

- Um botão só com ícone que tem atalho mostra a tecla na dica, como "Editar card (E)".
- `?` abre a lista de atalhos: um diálogo com os grupos em 13/600 `ink-2` e cada tecla em um quadro de raio 6 com borda 1,5 px `line-strong`.
- No deck, um clique seleciona o card, que fica em `canvas`. `E` e `R` valem para ele.

### Seleção

- **Controle segmentado:** trilho `soft` de raio 12, 4 px de espaço interno, opções com 44 de altura e raio 8, a ativa em `accent`. Serve para semana e mês e para a compreensão de 1 a 5.
- **Campo de escolha:** a lista do sistema com a aparência do campo de texto e uma seta de 20 px. Serve para muitas opções, ou onde o controle segmentado não cabe.
- **Checkbox:** 26 px, raio 6. Ao marcar, preenche com `accent` e o sinal cresce.
- **Etiqueta:** altura 30, lados 12, texto 13/600. Em andamento é `accent`, "Você está aqui" é `mark`, não iniciada só tem borda, concluída tem ícone de visto.

### Cards

| Tipo | Fundo | Uso |
|---|---|---|
| Padrão | `surface` | Quase tudo |
| Destaque | `inverse` | Um por tela |
| Suave | `soft` | Conteúdo concluído ou secundário |

Só cards clicáveis sobem 4 px no hover. Não coloque card dentro de card: use um quadro `soft`.

### Player

Pílula com botão redondo de 44, tempo atual, barra, duração e velocidade. A trilha tem 8 px e o marcador, 20 px. O player da história inteira usa `inverse`. Os de cada parte usam `soft`. Ao tocar, o ícone vira pausa e a barra avança sem saltos. Em um card com trecho, tempo, duração e barra contam só o trecho.

**Trecho de um áudio:** no formulário do card, "Usar trecho de um áudio" fica depois da área de áudio e abre um quadro `soft` no próprio diálogo. Ele traz a escolha do áudio, o player inteiro em `surface` e uma linha para cada ponta: o tempo com décimos, − e + de 0,1 s e "Marcar". As duas linhas ficam alinhadas em colunas. No fim, "Ouvir trecho" e "Remover trecho". Na lista do deck, os tempos vêm depois do nome do arquivo.

### Diálogo, popup e listas

- **Diálogo:** até 480 px de largura, raio 20, espaço interno 28, fundo `rgb(30 8 70 / .55)`. `Esc` fecha e o foco volta para onde estava.
- **Popup de nota:** 260 px, `inverse`, raio 12, ao lado do trecho grifado e sempre dentro da janela.
- **Menu "Mais":** botão de ícone com três pontos, no canto do item. Abre um popup `surface` de raio 12, com itens de 44 px, ícone, nome e a tecla do atalho, se houver. As setas andam, `Esc` ou um clique fora fecham. A ação mais usada fica sempre à vista, e o menu junta as outras quando o item teria três ou mais. Nunca use um menu de uma ação só. Está no card do deck (mover, excluir), no topo do deck e no topo da história (editar, excluir).
- **Busca no vault (`Ctrl+F`):** diálogo de 640 px com o campo e, abaixo, a lista em altura fixa de até 448 px, para a janela não pular a cada letra. Os grupos têm título 13/600 `ink-2` com a quantidade ("20 de 137"). Cada resultado traz ícone, nome, trecho de até 2 linhas e o lugar (parte, deck ou história), com a palavra em `mark`. As traduções têm um grupo próprio, e abrir uma mostra a tradução da parte. O escolhido fica em `soft`. Ao abrir, a palavra aparece em `accent` por 3 segundos, no centro da janela.
- **Filtro de lista:** no topo de Histórias, Decks e dos cards de um deck. Campo de busca e, à direita, uma escolha de 256 px (abaixo dele, na janela estreita). Na linha seguinte, a quantidade ("2 de 3 histórias") e "Limpar filtros", que só aparece com um filtro em uso. Sem resultado, a linha diz o texto procurado. Os itens não repetem a animação de entrada ao filtrar.
- **Mover card:** diálogo com os outros decks, em linhas de 56 px com a quantidade de cards. Um clique já move. Com mais de 6 decks, aparece um campo de busca acima.
- **Aviso com desfazer:** card `surface` com sombra elevada, preso ao fim da janela, com o texto, "Desfazer" e fechar. Não some sozinho.
- **Lista:** linhas de pelo menos 56 px, com raio 10 e fundo `soft` no hover. Sem linhas divisórias em todas as bordas.
- **Barra de seleção:** card `surface` acima do texto selecionado, com "Grifar" (principal) e "Grifar e anotar". Abaixo dele, se não couber. Uma seleção que passa de uma parte não a mostra.
- **Grifo:** fundo `mark`, texto `on-mark`, com cantos retos, porque a CSS Custom Highlight API não aceita raio. Com a nota aberta, fica `ink` com texto `surface`.
- **Vazio:** a cabeça da vaquinha, uma frase em Lemonada, uma linha de apoio e um botão para começar.

### Mascote e logo

A vaquinha é arte oficial, desenhada à mão, e é **só a cabeça, parada**. Não existe versão com corpo, sentada, com livro ou animada: não crie uma. Arquivos em `docs/design/marca/`. Copie para os recursos do `renderer` os que usar.

| Fundo | Final do nome |
|---|---|
| `surface` ou `canvas`, tema claro | `fundo-claro` |
| `inverse`, nos dois temas | `fundo-escuro` |
| `surface` ou `canvas`, tema escuro | `fundo-roxo-escuro` |

| Tela | O que entra | Onde | Largura |
|---|---|---|---|
| Barra lateral | Logo horizontal, `mairu-logo-*` | Topo | 168 |
| Barra estreita (680 a 1080) | Cabeça, `mairu-cabeca-*` | Topo | 52 |
| Barra de baixo (até 680) | Nada | | |
| Tela inicial | Logo vertical, `mairu-logo-vertical-fundo-escuro` | Centro do painel roxo | até 340, e 210 abaixo de 680 |
| Painel, inclusive "Deck do dia" | Nada, além da barra lateral | | |
| Fim da revisão | Cabeça, `mairu-cabeca-fundo-escuro` | Centro, no topo do bloco roxo | até 260 |
| Estados vazios | Cabeça, `mairu-cabeca-*` | Centro, acima da frase | 120 |
| Revisão, história, formulários, diálogos e listas | Nada, além da barra lateral | | |
| Instalador | Ícones de `build/` | Raiz do projeto | |

- **Preserve o desenho.** Use sempre os arquivos, com `<img>`, e defina só a largura. Não redesenhe, recolora, incline, estique, corte, espelhe ou simplifique.
- **Sem animação própria.** Ela entra junto com o bloco em que está e fica parada. Quem dá vida ao fundo são as manchas.
- Nenhum texto ou botão fica por cima dela. No app, ela é pequena. Só a tela inicial e o fim da revisão têm a versão grande.
- Se for só decorativa, use `alt=""`. Na logo, `alt="Mairú"`.
- Na interface, o nome é sempre **Mairú**, com acento. Nomes técnicos continuam `mairu`.

### Ícones

Phosphor (`@phosphor-icons/react`), tamanho 20. Não misture famílias nem use emoji como ícone.

- Peso `regular` nos botões, `fill` no item ativo do menu, `duotone` em destaques e telas vazias, e `bold` no sinal do checkbox.
- Todo botão de ação com texto tem um ícone à esquerda, com `aria-hidden`. "Cancelar" e as quatro notas da revisão ficam sem.
- `src/renderer/components/icons.ts` liga cada ação ao seu ícone e é o único arquivo que importa a biblioteca. Uma ação nova entra ali.

## 7. Layout e telas

| Largura | Navegação | Conteúdo |
|---|---|---|
| Acima de 1080 | Barra lateral flutuante, com ícone e nome: 20% da janela, de 232 a 280 | Grade de 12 colunas, até 1152. Com a lateral, 1500 no total, no centro da janela |
| 680 a 1080 | Barra lateral de 80, só ícones | Blocos principais em largura total |
| 480 a 680 | Barra de raio 16, fixa embaixo | Uma coluna |

A barra lateral traz a logo, Início, Revisar, Histórias, Decks e MAR. No rodapé fica o vault aberto, que abre a troca de vault, e, acima dele, Ajustes, com a escolha do tema e do idioma, as cópias de segurança e os arquivos com problema. Em janela baixa, a barra lateral rola. Mostre apenas o que já existe no app. A moldura da janela continua a do sistema.

- **Painel:** no topo, ao lado de "Registrar sessão de MAR", o botão de sol ou lua troca o tema. O deck do dia é o bloco `inverse`, com número de 88 px, manchas, uma pilha de três cards à direita e "Revisar agora". Ao lado, a história atual com o progresso em segmentos, um por parte: lida em `accent`, atual em `mark`, as outras em `soft`. Acima deles, "Rever hoje" (só se houver cards). Abaixo, o resumo da semana e até 6 das demais histórias, com as concluídas no fim em `soft` e "Ver todas" quando há mais.
- **Arquivos com problema:** no painel, abaixo do título e só quando houver algum, um aviso `surface` com borda `ink` de 2 px, a quantidade e "Ver problemas", que abre Ajustes já no card. Em Ajustes, o último card lista os 20 primeiros em quadros `soft` de raio 12, com caminho, motivo, o que fazer e "Abrir local", e "Mostrar todos" se houver mais. No fim do card, "Refazer o índice" mostra o andamento e o resultado.
- **Pilha do "Deck do dia":** decorativa, feita em CSS e sem vaquinha. Três cards de 148 px de largura, proporção 7:9, raio 12, a 80 px da borda e centrados na altura: `line-inverse` a 15 graus, `on-inverse-2` a 6 e `on-inverse` a -4. O da frente tem três linhas, a do meio em `mark`. No hover do bloco, eles se abrem em leque. Abaixo de 680: 98 px, no canto de baixo. Ela diminui antes de encostar no texto, some se não houver cards para revisar e usa `aria-hidden`.
- **Revisão:** tela limpa, com o progresso no topo e o flashcard no centro, até 760 px. Atrás dele aparecem as bordas dos próximos. A frente é `surface` e o verso, `inverse` com manchas nos cantos. As quatro notas têm o mesmo peso visual e uma legenda: Pular "Não lembrei", Difícil "Lembrei com muito esforço", Moderado "Lembrei com algum esforço", Fácil "Lembrei na hora". Antes de virar, só Pular fica ativo (RN-17 e RN-18).
- **História:** título, player geral e um card por parte. Lida é `soft` com o checkbox marcado. A atual tem contorno de 2 px `accent` e a etiqueta "Você está aqui". As que faltam ficam em `surface`. Acima das partes ficam o estado, o progresso em segmentos e "Começar", ou "Reabrir" e "Reler". "Concluir" fica depois da última. Os decks ligados ficam antes das partes, cada um com "Folhear": o flashcard da revisão, sem notas, com "Anterior" e "Próximo". As notas ficam em uma coluna de 260 px, que pode ser escondida pelo botão do topo. Até 1080 px, ela fica depois das partes e começa recolhida: o mesmo botão a abre e leva até ela. Com um post-it não salvo na coluna escondida, o botão ganha um ponto `accent`. Primeiro vêm os post-its, em quadros `soft` de raio 12, com "Novo post-it" no fim. Depois, ela lista os grifos na ordem do texto, com a parte e "Com nota", e abre a mesma nota que o clique no trecho: é o caminho do teclado. Um grifo cujo trecho sumiu aparece no fim: com nota, como "Trecho não encontrado"; sem nota, como "Sem lugar", com o botão de remover na linha. A tradução abre escondida e aparece abaixo do original, no mesmo tamanho e em `ink-2`. Uma parte traduzida tem "Mostrar tradução" depois do texto. O botão do topo mostra ou esconde todas e só existe se houver alguma.
- **Histórias:** grade de cards como a dos decks, com título, estado e progresso em segmentos. As em andamento vêm primeiro e as concluídas no fim, em `soft`. "Nova história" fica no topo.
- **Editor de história:** título e áudio geral em um card, e um card por parte, com texto, prévia, áudio e os botões de subir, descer e excluir. "Adicionar parte" e "Dividir um texto" ficam depois da última. Salvar e Cancelar ficam sempre à vista, no fim da janela. Sair com mudanças não salvas pede confirmação. Excluir uma parte com grifos diz quantas notas viram post-its e quantos grifos ficam sem lugar, mesmo se o texto dela já estiver em branco, e avisa que a tradução também sai. A tradução começa recolhida, em um botão "Tradução (opcional)", ou "Editar tradução" se já houver uma, e abre um campo abaixo do texto. "Colar a tradução" abre um diálogo de 640 px, com a prévia de cada parte ao lado da sua tradução: com par, em `soft`; sem par, com contorno tracejado.
- **Decks:** grade de cards com nome, quantidade e histórias ligadas. Dentro do deck, lista com frente e verso.
- **MAR:** resumo no topo e lista de sessões abaixo. O registro é um diálogo de quatro campos, aberto do painel.
- **Fim da revisão:** bloco `inverse` de até 760 px, com a cabeça, "Revisão concluída" em Lemonada, os totais em quadros `inverse-2` e os botões. "Rever os pulados" é o destaque, só quando houver cards. Os cards revisados são os da sessão aberta.
- **Tela inicial e vaults:** sem barra lateral, até 1120 px. À esquerda, painel `inverse` com manchas e a logo vertical. À direita, card com título, "Criar vault", "Abrir pasta" e os recentes. Abaixo de 680, um sobre o outro.

## 8. Movimento

O app deve parecer vivo, mas nunca fazer você esperar.

| Nome | Valor | Uso |
|---|---|---|
| Rápido | 120 ms | Pressionar |
| Base | 200 ms | Cor, foco, opacidade |
| Lento | 360 ms | Subir, abrir, crescer |
| Saída suave | `cubic-bezier(.2, .8, .2, 1)` | Entradas e deslocamentos |
| Mola | `linear(...)`, na seção 9 | Botões, checkbox e popup |

| Momento | Movimento |
|---|---|
| Abrir uma tela | Blocos sobem 18 px e aparecem em 480 ms, com 50 ms entre um e outro, até 8 blocos |
| Painel | O número conta até o valor em 700 ms, as barras crescem, as manchas flutuam devagar |
| **Virar o card** | Giro 3D em 420 ms, que começa no mesmo quadro do clique |
| **Responder** | O card sai em 320 ms, para a esquerda se pulado e para a direita se lembrado, e o próximo sobe da pilha |
| Marcar parte como lida | O sinal cresce, o card muda para `soft` e o segmento preenche |
| Abrir nota ou diálogo | Cresce de 0,9 ou 0,96 até 1, a partir de onde foi chamado |
| Terminar a revisão | O bloco roxo sobe e aparece com o resumo. Uma vez, até 1,2 s |

O virar e o responder são os momentos mais repetidos do app: capriche neles primeiro.

- **Nunca bloqueie a ação.** Durante qualquer animação, teclado e clique funcionam. Quem responde rápido interrompe a animação anterior.
- Anime só `transform` e `opacity`. Cor e borda podem ter transição curta.
- Animações contínuas: só as manchas e o player tocando. As manchas param com a janela oculta.
- Com `prefers-reduced-motion`, sem deslocamento, giro ou repetição.
- Comece com CSS e a Web Animations API, que o Chromium já traz: `@starting-style`, `linear()` e `element.animate()`. Uma biblioteca só com motivo explicado.
- As metas de `docs/performance.md` continuam valendo. Meça a virada do card depois de aplicar o design.

## 9. Tokens para o Tailwind 4

```css
@import "tailwindcss";

:root {
  --canvas: #F4EFFC;  --surface: #FFFFFF;  --soft: #E9DEFB;
  --ink: #2E0F66;  --ink-2: #5E4A8A;
  --line: #E9DEFB;  --line-strong: #8267B8;
  --accent: #6420C4;  --on-accent: #FFFFFF;
  --inverse: #6420C4;  --inverse-2: #3C1487;  --spot: #5719AE;
  --on-inverse: #FFFFFF;  --on-inverse-2: #E9DEFB;  --line-inverse: #B794F0;
  --mark: #FFD21E;  --on-mark: #2E0F66;  --bar: #C9B1F2;
}

@theme inline {
  --color-canvas: var(--canvas);
  --color-surface: var(--surface);
  --color-soft: var(--soft);
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-line: var(--line);
  --color-line-strong: var(--line-strong);
  --color-accent: var(--accent);
  --color-on-accent: var(--on-accent);
  --color-inverse: var(--inverse);
  --color-inverse-2: var(--inverse-2);
  --color-spot: var(--spot);
  --color-on-inverse: var(--on-inverse);
  --color-on-inverse-2: var(--on-inverse-2);
  --color-line-inverse: var(--line-inverse);
  --color-mark: var(--mark);
  --color-on-mark: var(--on-mark);
  --color-bar: var(--bar);
}

@theme {
  --font-display: "Lemonada", "Figtree Variable", system-ui, sans-serif;
  --font-sans: "Figtree Variable", system-ui, sans-serif;
  --radius-check: 6px;
  --radius-bar: 6px;
  --radius-inner: 8px;
  --radius-tile: 10px;
  --radius-note: 12px;
  --radius-control: 12px;
  --radius-card: 16px;
  --radius-dialog: 20px;
  --radius-feature: 28px;
  --radius-flashcard: 28px;
  --shadow-rest: 0 1px 2px rgb(46 15 102 / .05), 0 8px 24px rgb(46 15 102 / .07);
  --shadow-raised: 0 2px 4px rgb(46 15 102 / .08), 0 20px 48px rgb(46 15 102 / .20);
  --ease-smooth: cubic-bezier(.2, .8, .2, 1);
  --ease-spring: linear(0, .009, .035 2.1%, .141, .281 6.7%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1.004 83.8%, 1);
}
```

Uso: `bg-surface text-ink rounded-card shadow-rest p-7`. O tema escuro troca só os valores do `:root`. O bloco completo está em `src/renderer/main.css`.

## 10. Uma tela está pronta quando

- Só usa os nomes da seção 2, sem cor solta no código.
- A mascote e a logo vêm dos arquivos oficiais, sem alteração, na versão certa para o fundo.
- O amarelo só aparece em grifo, parte atual, pilha do "Deck do dia", mascote e logo.
- Tem um bloco de destaque, no máximo, e a ação principal é óbvia em dois segundos.
- Funciona em 1360, 900 e 480 px, sem rolagem horizontal.
- Trata vazio, carregando, erro e texto longo.
- Funciona só com o teclado, com foco visível.
- Nenhuma animação atrasa uma ação, e tudo funciona com movimento reduzido.
