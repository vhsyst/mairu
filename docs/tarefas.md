# Tarefas: etapas 0 a 6

Este arquivo diz **o que** cada tarefa entrega. O andamento fica em `PROGRESS.md`.

Faça uma tarefa por vez, na ordem. Comece uma conversa nova a cada tarefa, com este pedido:

> Continue o projeto a partir do PROGRESS.md. Mostre o plano antes de escrever código.

## Etapa 0: provas técnicas

- **T-01 Projeto base.** Criar o projeto com electron-vite, React, TypeScript e Tailwind, com as pastas de `docs/arquitetura.md`, na pasta atual e sem apagar os arquivos que já existem. Rodar `git config core.hooksPath .githooks`. Criar os scripts `dev`, `build`, `typecheck`, `lint`, `test` e `validate`. O `validate` roda `node .ai/check.mjs`, `typecheck`, `lint` e `test`, nessa ordem. Configurar o lint para recusar importações entre camadas fora da tabela do `AGENTS.md`.
  - Pronto quando: a janela abre com `npm run dev` e uma consulta simples ao better-sqlite3 responde no processo principal, `npm run validate` passa, uma importação de `infrastructure` dentro de `domain` falha no lint, e o git recusa um commit de teste com `Co-Authored-By` ou com título acima de 100 caracteres.
- **T-02 Áudio.** Página de teste com um MP3 local de pelo menos 10 minutos, servido por `media://`.
  - Pronto quando: a barra salta para qualquer ponto, a velocidade vai de 0,5x a 2x sem mudar o tom, e um caminho fora da pasta é recusado.
- **T-03 Grifo.** Página de teste que grifa um trecho de Markdown com a CSS Custom Highlight API e o reencontra após editar o texto.
  - Pronto quando: há testes para texto inserido antes, trecho repetido, trecho com negrito no meio e trecho apagado.
- **T-04 Vault grande.** Script que gera um vault com 20 mil cards e 200 mil revisões e mede a primeira abertura e as seguintes. Vira o script `perf`, usado pela skill `performance`.
  - Pronto quando: a abertura normal fica abaixo de 3 s no seu Windows. Anotar os números em `docs/performance.md`.
- **T-05 Instalador.** Gerar o instalador do Windows e o AppImage do Linux. Criar os scripts `dist`, `test:e2e` e `test:package`, usados pela skill `build`. Por ora, os testes só abrem o app e conferem o SQLite.
  - Pronto quando: o app instalado abre, e o SQLite funciona nele.

As páginas de teste de T-02 e T-03 são descartáveis. A lógica de grifo e o protocolo de áudio ficam.

## Etapa 1: vault, flashcards e MAR

### Base

- **T-06 Leitura e escrita do vault.** Ler e gravar todos os tipos de arquivo de `formato-do-vault.md`, com gravação segura e detecção de problemas.
  - Regras: RN-48, RN-52, RN-54. Requisitos: RNF-05, RNF-16.
  - Pronto quando: ler e gravar um arquivo sem mudanças não altera nenhum byte do conteúdo, e um arquivo com conflito de git nunca é tocado.
- **T-07 Histórico.** Acrescentar eventos, juntar arquivos de várias instalações e desfazer.
  - Regras: RN-23, RN-49, RN-51.
  - Pronto quando: o resultado é o mesmo em qualquer ordem de leitura dos arquivos, inclusive com fusos diferentes.
- **T-08 Domínio da revisão.** FSRS, dia de estudo, deck do dia, limite de novos e "Rever hoje".
  - Regras: RN-16, RN-19 a RN-22, RN-24 a RN-29, RN-50. A RN-23 vem do histórico (T-07).
  - Pronto quando: cada regra tem teste, incluindo estudo à 1h da manhã e "Rever hoje" pendente de um dia para o outro.
- **T-09 Índice.** Montar, atualizar só o que mudou e refazer do zero.
  - Requisitos: RF-51, RNF-04.
  - Pronto quando: apagar o índice e reabrir mostra exatamente os mesmos dados.
- **T-10 Prova de sincronismo.** Teste automatizado com dois clones git do mesmo vault, alterados em paralelo.
  - Requisito: RNF-15.
  - Pronto quando: o merge sai limpo e os dois lados calculam o mesmo deck do dia.

### Telas

- **T-11 Início e vaults.** Criar, abrir, trocar e reabrir o último. Requisitos: RF-48, RF-49, RF-50. Regras: RN-45, RN-46, RN-47, RN-53.
- **T-12 Decks e cards.** Criar, editar, excluir e ver todos, com áudio já na criação. Requisitos: RF-22, RF-24, RF-25. Regras: RN-10, RN-14, RN-15, RN-34, RN-35. A ligação com histórias (RF-23) entra na etapa 2.
- **T-13 Player.** Componente único, usado depois nas histórias. Requisitos: RF-35, RF-36, RF-37. Regra: RN-36.
- **T-14 Revisão.** Virar o card, quatro ações, progresso da sessão e "Rever hoje". Requisitos: RF-27, RF-29. Regras: RN-17, RN-18, RN-23. Incluir teclado (RF-30) e desfazer (RF-31), que são baratos aqui.
- **T-15 MAR.** Registrar, listar, editar, excluir e ver o resumo da semana e do mês. Requisitos: RF-43, RF-44, RF-45, RNF-14. Regras: RN-37 a RN-44.
- **T-16 Painel.** Deck do dia, "Rever hoje" e MAR, com espaço reservado para a história atual. Requisitos: RF-01, RF-02, RNF-06, RNF-07.
- **T-17 Teste de ponta a ponta.** Criar vault, deck e cards, revisar com um Pular, registrar MAR, fechar e reabrir. Vale para `test:e2e` e `test:package`.

### Identidade visual

- **T-18 Design e logo novos.** Aplicar a identidade da Mairú, a vaquinha roxa e amarela que lê um livro, em todo o app. Não é só trocar cores: pode reorganizar o layout, a hierarquia e os componentes. O visual deve ser moderno, chamativo e animado, com cantos bem arredondados.
  - Especificação: `docs/design.md`, obrigatório e lido por inteiro antes de começar. Requisitos: RNF-01, RNF-03, RNF-06, RNF-07, RNF-08, RNF-13, RNF-14.
  - Pronto quando: a lista da seção 10 do `docs/design.md` vale para todas as telas, os ícones novos aparecem na janela e no instalador, não resta cor fixa nem `stone-*` no `renderer`, as metas de `docs/performance.md` continuam cumpridas, e `validate`, `test:e2e` e `test:package` passam.

**Prioridades do pedido**

- Botões e campos em pílula, cards com 32 px, painéis brancos sobre fundo lilás claro.
- Um único bloco roxo de destaque por tela, com as manchas da vaquinha. O roxo domina.
- Amarelo só no grifo, na parte atual da história, na mascote e na logo. Nunca faixas iguais de roxo, amarelo e branco.
- Lemonada nos títulos de tela e Figtree no resto.
- Movimento em tudo que é interativo, sem nunca atrasar uma ação.
- A mascote aparece no painel, na tela inicial, nos estados vazios e no fim da revisão. Nunca durante a revisão ou a leitura.

| Cor | Hex | Uso |
|---|---|---|
| Roxo Mairú | `#6420C4` | Dominante: botões principais e item ativo |
| Roxo-escuro | `#2E0F66` | Textos |
| Amarelo | `#FFD21E` | Mascote, grifos e pequenos destaques |
| Lilás claro | `#F4EFFC` | Fundo |
| Branco | `#FFFFFF` | Cards |

**Material de origem**, ainda fora do repositório, no computador do usuário (`~` é a pasta pessoal):

| Origem | O que é | Destino |
|---|---|---|
| `~/Downloads/mairu-design-cores/docs/design/` | Telas esperadas, referências, prévia, fontes da prévia e marca com a mascote animada | `docs/design/` |
| `~/Pictures/mairu-logo-mascote/` | A logo nova, com todas as variações, e os ícones em `build/` | `docs/design/marca/` e `build/`, na raiz |

O `~/Downloads/mairu-previa-cores.html` é a mesma prévia em um arquivo só, e não precisa ser copiado. As duas pastas têm os mesmos desenhos. Quando o arquivo existir nas duas, use o de `mairu-logo-mascote`, que é menor por não ter metadados. A mascote animada só existe na outra.

**Etapas.** Mostre o resultado e espere a aprovação ao fim de cada uma, e de cada tela na etapa 3. `npm run validate` passa em todas.

1. **Diagnóstico.** Copiar o material, ver as imagens de `docs/design/telas/` e `docs/design/referencias/`, abrir a prévia e o app, listar telas e componentes atuais e mostrar o plano. O design em preto e branco citado no pedido nunca foi aplicado: o app usa o visual provisório, em tons `stone` do Tailwind.
2. **Base.** Tokens, as duas fontes, logo, mascote, ícones do app e os componentes compartilhados que as telas atuais usam: botão, campo, área de texto, controle segmentado, etiqueta, card, diálogo, player, estado vazio e navegação. Checkbox e popup de nota ficam para as etapas que os usam.
3. **Telas.** Uma por vez: painel, revisão, decks e cards, MAR, início e vaults. Comparar com as imagens em 1360, 900 e 480 px.
4. **Revisão final.** Procurar restos do visual antigo, conferir a seção 10 em todas as telas, medir com `npm run perf` e testar o app empacotado.

**Limites**

- Mudar só a interface, em `src/renderer/`, e os ícones. Regras, IPC e formato do vault ficam como estão. Se faltar um dado, pergunte.
- Não criar telas nem botões de funções que não existem. Histórias e grifos seguem o mesmo design nas etapas 2 e 3, e o tema escuro (RF-42), na 4: agora, só os nomes das cores ficam prontos.
- Na interface, o nome é "Mairú". Pastas, pacotes e código continuam `mairu`.
- Dependências já aprovadas pelo usuário: `@fontsource-variable/figtree`, `@fontsource/lemonada` e `lucide-react`. Qualquer outra, explique antes.
- Não alterar testes só para passar. Se a navegação mudar, ajuste como o teste chega à tela, mas mantenha tudo o que ele confere.

**Cuidados já identificados**

- As imagens mostram dados que o IPC não entrega: minutos por dia no gráfico da semana, quantidade de cards novos no deck do dia e o nome do usuário. Também mostram "Componentes", o botão de tema e as histórias, que não entram. Pergunte ao usuário sobre os dados antes de fazer o painel.
- O diálogo de MAR da imagem junta título e link e não tem a data. O app mantém os campos separados e a data (RN-37, RN-38).
- A CSP do build bloqueia `data:`, e o Vite embute assim arquivos com menos de 4 KB, como o SVG da cabeça. Prefira `assetsInlineLimit: 0` no `electron.vite.config.ts` a afrouxar a CSP. O problema só aparece no app compilado.
- O giro do card dura 420 ms, mas a meta de virar é de 100 ms (RNF-03): a resposta começa no mesmo quadro do clique e o teclado funciona durante o giro.
- Os testes de ponta a ponta e o `scripts/perf/` acham os elementos por nome e papel acessíveis. Preserve-os sempre que o texto não precisar mudar.
- O grifo tem a cor fixa em `main.css` (`::highlight(note)`): passe para `mark` e `on-mark`.

### Primeira versão

Depois da T-18, gerar a versão 0.1.0 com a skill `build`.

**Fim da etapa:** a semana de uso antes das histórias foi dispensada pelo usuário em 28/12/2026.

## Etapa 2: histórias

História e deck são independentes, e a ligação é opcional (RN-11). As telas esperam a aprovação do usuário ao fim de cada tarefa.

- **T-19 Domínio e índice.** Estado, partes lidas, parte atual, conclusões e releitura, calculados do histórico. O índice busca os eventos por história.
  - Regras: RN-01 a RN-05, RN-08.
  - Pronto quando: cada regra tem teste, e o índice atualizado é igual ao refeito do zero.
- **T-20 Criar, editar e excluir.** Lista e editor, com áudio geral e por parte, reordenar partes e dividir um texto pelas linhas em branco. Requisitos: RF-06 a RF-10. Regras: RN-01, RN-06, RN-34, RN-35.
  - Pronto quando: uma história com áudios é criada em um vault vazio, sem deck, e excluí-la mantém os decks e os áudios ainda usados.
- **T-21 Leitura.** Players, marcar como lida, "Você está aqui", abrir na primeira parte não lida, tamanho da fonte, concluir, reabrir e reler. Requisitos: RF-11 a RF-15, RF-33, RF-34. Regras: RN-02 a RN-05, RN-36.
  1. Ações em `application/stories`: marcar e desmarcar parte, começar, concluir, reabrir e reler. Todas gravam com `recordEvent`, e recusam a ação se o estado mudou desde que a tela o leu, para um clique duplo não gravar dois eventos. Mover `recordEvent` para fora de `application/review`, porque deixa de ser só da revisão.
  2. Parte com `id: null`, de arquivo feito à mão: salvar a história com o id já preenchido antes de gravar o evento. Salvar sem mudar nada não regrava o arquivo.
  3. `StoryScreen`: lida em `soft` com o checkbox marcado, atual com contorno `accent` e a etiqueta "Você está aqui" em `mark`, e as outras em `surface`. Abrir já rolado até a parte atual. O checkbox compartilhado ainda não existe.
  4. `AudioPlayer` ganha o tom `inverse`, para o áudio da história inteira. É o bloco de destaque da tela.
  5. "Começar", "Concluir", "Reabrir" e "Reler". Com todas as partes lidas, a tela sugere concluir. Se faltar alguma, pede confirmação (RN-04).
  6. Fonte por botão e por `Ctrl +`, `Ctrl -` e `Ctrl 0`, guardada na máquina com `AppDataFile`, e não no vault. O menu padrão do Electron usa esses atalhos para o zoom da janela: conferir se não disputam.
  - Pronto quando: dá para estudar uma história inteira, fechar o app no meio e continuar da mesma parte.
- **T-22 Painel e decks.** História atual e "Continuar", demais histórias, recomendação, ligar decks a histórias e folhear. Requisitos: RF-03, RF-04, RF-23, RF-26. Regras: RN-07 a RN-09, RN-11, RN-12.
  1. Recomendação em `domain/stories`, com `progressOf` e `rereadDayOf`, que já existem. Ela é calculada, nunca salva.
  2. Painel: história recomendada ao lado do deck do dia, com o progresso em segmentos (`StoryProgress`) e "Continuar", que abre a leitura. As demais ficam abaixo, com as concluídas no fim. Sem histórias, o painel oferece criar a primeira. Rever o lugar do MAR, que hoje ocupa esse espaço.
  3. Ligar pelo formulário do deck. A ligação fica só no campo `stories` do `deck.md`, e ids de histórias excluídas são ignorados. Mostrar as histórias no deck, e os decks na história.
  4. Folhear todos os cards do deck a partir da história, sem notas e sem gravar evento.
  - Pronto quando: cada passo da RN-07 tem teste, e folhear não grava nada no histórico.

## Etapa 3: anotações

Um grifo e um post-it são arquivos em `notes/`, no formato de `docs/formato-do-vault.md`. A leitura, a gravação, o índice (`notesOf`) e a busca do trecho (`domain/notes/highlight-anchor.ts`) já existem. Faltam as ações, o IPC e as telas.

- **T-23 Grifos.** Grifar com ou sem nota, nota flutuante e remoção. Requisitos: RF-16 a RF-18. Regras: RN-30, RN-31, RN-33.
  1. Ações em `application/notes`: criar grifo, salvar a nota e excluir. Excluir precisa de `removeNote` na `VaultFilesPort` e vai para a lixeira. A cor é sempre `yellow`.
  2. Ao selecionar texto de uma única parte, aparece "Grifar" e "Grifar e anotar". Seleção que passa de uma parte não oferece nada. Seleção sobre um grifo abre o que já existe.
  3. Pintar com `features/notes/text-highlight.ts`, que hoje pinta um trecho por nome: precisa aceitar vários grifos e o que está aberto, em `ink` com texto `surface`.
  4. O grifo pintado não é um elemento da página. Achar o clique pela posição do texto, e oferecer um caminho pelo teclado e pelo leitor de tela, como uma lista de grifos na coluna de notas.
  5. Popup de 260 px ao lado do trecho, sempre dentro da janela, com ler, editar e remover. Remover com nota pede confirmação (RN-33).
  6. Remover a página de teste: `features/highlight-test`, `main/ipc/highlight-test.ts`, `highlightTest` no IPC, `MAIRU_TEST_HIGHLIGHT` e o que o `App.tsx` usa dela.
  - Pronto quando: os grifos reaparecem ao reabrir a história e são alcançáveis pelo teclado.
- **T-24 Post-its.** Coluna lateral em Markdown, que se esconde e, em janela estreita, vira painel recolhido. Requisitos: RF-19, RF-20, RNF-06.
  1. Criar, editar e excluir post-its (`type: sticky`), do mais antigo ao mais novo.
  2. Botão de esconder no topo da história. A escolha fica na máquina, como o tamanho da fonte.
  3. A coluna também mostra os grifos sem nota que perderam o trecho, como "sem lugar", com a opção de remover.
  - Pronto quando: tudo funciona em 1360, 900 e 480 px, e um texto não salvo não se perde ao esconder a coluna.
- **T-25 Edição sem perder notas.** Regra: RN-32.
  1. O editor desenha cada parte e envia o texto renderizado ao salvar, porque o `domain` não conhece Markdown.
  2. Gravar a história primeiro. Depois, procurar cada grifo: se achou, atualizar a âncora; se não, com nota vira `sticky`, com o trecho citado antes do texto; sem nota, o arquivo fica como está.
  3. Tratar também a parte excluída e a edição feita por fora: abrir a história nunca grava, e a conversão só acontece no próximo salvamento.
  4. No editor, a confirmação de excluir uma parte diz quantas notas ela tem.
  - Pronto quando: apagar o trecho, ou a parte inteira, nunca perde uma nota, mesmo se o app fechar entre as duas gravações.
- **T-27 Logo oficial.** Feita antes do passo 5 da T-26. A arte oficial é só a cabeça da vaquinha, parada, e substitui a mascote com corpo da T-18. Origem: `~/Pictures/mairu-logo-oficial/`.
  1. Trocar `docs/design/marca/` e os ícones de `build/`, copiados sem alterar nenhum byte.
  2. Barra lateral: logo horizontal. Barra estreita: só a cabeça. Barra de baixo: nada.
  3. Apagar `mairu-mascote-*` e `mairu-icone-minimo`, com o código e as animações que só serviam a eles.
  - Pronto quando: não resta referência à arte antiga, os SVGs do app são idênticos aos oficiais e o ícone novo aparece na janela.
- **T-28 Layout para a nova logo.** Feita depois da T-27. Origem: `~/Pictures/mairu-design-oficial/`. Cores, fontes, IPC e formato do vault não mudam.
  1. Juntar o `design.md` novo ao atual, sem perder o que foi decidido nas etapas 2 e 3, e trocar a prévia e as imagens das telas.
  2. Deck do dia: pilha de três cards em CSS, sem vaquinha.
  3. Tela inicial: logo vertical no painel roxo. Fim da revisão: cabeça, totais e botões. Estados vazios: cabeça com 120 px.
  4. "Rever hoje" continua acima do deck do dia (RN-29). Nome do usuário, "6 novos" e botão de tema das imagens ficam de fora.
  5. Refazer as fotos do `README.md`.
  - Pronto quando: as telas batem com `docs/design/telas/` em 1360, 1100, 900 e 480 px, `validate` e `test:e2e` passam e o usuário aprova.
- **T-29 Modo escuro.** Adiantada da etapa 4 a pedido do usuário, antes do passo 5 da T-26. Requisito: RF-42. Especificação: `docs/design-escuro.md`. O tema claro não muda.
  1. Tokens do escuro em `main.css`, com `done`, `raise` e `stack`, e a arte `fundo-roxo-escuro` na barra lateral e nos estados vazios.
  2. Regras em `domain/theme` e `application/theme`, e a escolha em `preferences.json`, na pasta de dados do app.
  3. O `main` lê o tema antes de criar a janela, para ela não piscar em branco, e recusa valores desconhecidos.
  4. Tela Ajustes, com Claro, Escuro e Igual ao sistema, e botão de sol ou lua no painel.
  - Pronto quando: a seção 7 de `docs/design-escuro.md` foi conferida, `validate` e `test:e2e` passam e o usuário aprova.
- **T-26 Fechamento.**
  1. Teste de ponta a ponta: criar, ler, grifar, anotar, editar, concluir, fechar, reabrir e refazer o índice.
  2. Ampliar `tests/vault-sync.test.ts`: partes lidas, notas e partes diferentes alteradas em dois clones.
  3. Medir no `npm run perf` a lista e a abertura de uma história, com 500 histórias, e registrar em `docs/performance.md`. Refazer as medições antigas, porque o índice mudou na T-19.
  4. Atualizar o `README.md`, que ainda diz que as histórias são uma próxima etapa, e as fotos.
  5. Gerar a versão com a skill `build` e rodar `test:package`. Testar no Linux.
  - Pronto quando: o app instalado passa em tudo, e as metas de desempenho são cumpridas.

## Etapa 4: uso diário (0.2.0)

O detalhe de cada feature (F) está em `docs/roadmap.md`, e as regras, em `docs/planejamento.md`. Vale para as etapas 4 a 6:

- **Dados** diz o que muda no vault. Nada pode quebrar um vault existente (RN-55). Se, durante a tarefa, isso parecer necessário, pare e apresente o problema, a migração e a cópia de segurança antes de continuar.
- As telas funcionam nos dois temas, só com o teclado, com movimento reduzido e em 480 px, e esperam a aprovação do usuário.

- **T-30 Base segura.** Regras: RN-55, RN-86. Dados: nenhum.
  1. Gravar em `tests/` um vault no formato da 0.1.0, com conteúdo fictício e todos os tipos de arquivo e de evento, gerado pelo código da tag `v0.1.0`. Cada versão publicada acrescenta o seu.
  2. Testar que ele abre sem problemas e sem mudar nenhum byte, com os mesmos vencimentos e progresso, e que editar um item preserva os campos desconhecidos.
  3. Ignorar eventos de tipo desconhecido. Um teste de `history-files.test.ts` espera hoje que eles virem problema: mude-o, com `docs/formato-do-vault.md`. Um campo inválido em um tipo conhecido continua sendo problema.
  4. Negar todos os pedidos de permissão da janela. Hoje nada no `main` os trata.
  - Pronto quando: o teste do vault antigo roda no `npm run validate` e falha se um campo obrigatório novo for criado.
- **T-31 Cópia diária.** Requisito: RF-40. Regra: RN-87. Dados: nenhum no vault. As cópias ficam na pasta de dados do app.
  1. Copiar `mairu.json`, histórias, notas, decks, cards, MAR e histórico, byte a byte, também os arquivos com problema. Uma pasta por cópia, sem dependência nova.
  2. Montar a cópia em uma pasta temporária e renomear no fim: uma cópia pela metade nunca conta entre as 7.
  3. Em Ajustes: data da última cópia, botão para abrir a pasta e como restaurar.
  - Pronto quando: uma cópia aberta como vault tem os mesmos itens e vencimentos, a abertura continua dentro das metas e uma falha não apaga as cópias boas.
- **T-32 Lista de problemas.** Requisitos: RF-52, RF-53. Regra: RN-52. Dados: nenhum.
  1. Em Ajustes: cada arquivo, o motivo em linguagem simples, a linha quando houver, e abrir o local. O índice já guarda os problemas (`problems()`), mas nenhuma tela os mostra.
  2. Aviso no painel quando houver algum, e o botão de refazer o índice.
  - Pronto quando: um conflito do git e um id repetido aparecem na lista, e somem depois de corrigidos.
- **T-33 Idiomas da interface (F-01).** Regras: RN-57, RN-58. Requisito: RNF-13. Dados: nenhum. A escolha fica em `preferences.json`.
  1. Estrutura, com português e inglês. Confirmar com o usuário, no plano, os dicionários próprios no lugar do `i18next`.
  2. Espanhol e japonês, com a conferência da fonte e das larguras.
  3. Atualizar "Idioma e convenções" no `AGENTS.md`.
  - Pronto quando: o da F-01.
- **T-34 Ícones e cantos (F-02).** Dados: nenhum. Dependência nova: `@phosphor-icons/react`, no lugar de `lucide-react`. As quatro notas da revisão ficam sem ícone.
  1. **Base, painel e revisão.** Trocar os raios em `main.css` pelos da tabela da F-02 e criar dois tokens que faltam: um para botões e campos de uma linha, outro para o bloco roxo, que hoje usa o do card. Instalar o Phosphor (2.1.10, MIT) e criar `renderer/components/icons.ts`, que liga cada ação ao seu ícone. O tipo `LucideIcon` aparece em `Button`, `IconButton`, `LinkPill` e `Navigation`. **Parar e mostrar o painel e a revisão, nos dois temas.** Como os componentes são comuns, as outras telas já mudam em parte.
  2. **Outras telas.** Ícone nos botões de ação com texto que já existem. Remover o `lucide-react` e criar um teste que recuse a volta dele e raios fixos no código, como `rounded-md` em `ReviewCard`. Conferir as telas nos quatro idiomas em 480 px, porque os ícones alargam os botões.
  3. **Fechamento.** Atualizar o `design.md` (seções 1, 5, 6 e 9, que ainda dizem "Tudo é redondo" e "Lucide"), os raios do `design-escuro.md` e a stack do `AGENTS.md`. Rodar `validate`, `test:e2e` e `perf -- open`.
  - Sugestões para o que a F-02 não define, **ainda a confirmar com o usuário**: itens do menu, seletor segmentado, escolha de idioma e links de deck com raio 12, e a parte interna do seletor com 8; barra de baixo da janela estreita com 16; no botão de destaque, a seta continua e o círculo dela vira um quadrado de raio 8; botões das quatro notas com 12, no lugar de 24.
  - Pronto quando: o da F-02, com o painel e a revisão aprovados antes das outras telas.
- **T-35 Arrastar e soltar áudio (F-03).** Regra: RN-35. Dados: nenhum formato novo.
  - Pronto quando: o da F-03.
- **T-36 Atalhos `R` e `E` (F-04).** Regras: RN-59 a RN-61. Dados: nenhum. Os `keydown` de hoje estão em `ReviewScreen`, `BrowseScreen`, `use-font-size` e nos formulários.
  - Pronto quando: o da F-04.
- **T-37 Mover card (F-05).** Regra: RN-62. Dados: o arquivo muda de pasta, sem mudar de conteúdo. Uma versão antiga entende. Um card por vez, com "Desfazer". Depende da T-32, por causa do id repetido.
  - Pronto quando: o da F-05, e um teste com dois clones do git mostra o id repetido na lista de problemas, sem perder nenhum arquivo.
- **T-38 Filtros (F-06).** Requisito: RF-05. Regra: RN-63. Dados: nenhum.
  - Pronto quando: o da F-06.
- **T-39 Busca geral (F-07).** Dados: só o índice, que se refaz sozinho: aumentar `INDEX_VERSION`.
  - Pronto quando: o da F-07, e a primeira abertura com o índice novo continua dentro das metas.
- **T-40 README e licença (F-08).** `LICENSE` com MIT, arte da mascote à parte, README nos dois idiomas e fotos novas. Corrigir a frase que diz que o AppImage só foi aberto no Fedora do WSL.
  - Pronto quando: o da F-08. Depois, o usuário publica a 0.2.0 com a skill `release`.

## Etapa 5: história bilíngue (0.3.0)

- **T-41 Tradução (F-09).** Regras: RN-64 a RN-67. Dados: arquivo novo e opcional, `translation.md`. A 0.1.0 não o enxerga.
  1. Documentar em `docs/formato-do-vault.md` antes do código.
  2. Incluir o arquivo no índice, na busca, na cópia diária e na conferência de excluir a história.
  3. Uma parte sem id recebe um antes de ter tradução, com `ensurePartIds`.
  - Pronto quando: o da F-09.
- **T-42 Trecho de áudio (F-10).** Regras: RN-68 a RN-70. Dados: campo novo e opcional, `clip`. A 0.1.0 o preserva e toca o áudio inteiro.
  - Pronto quando: o da F-10.
- **T-43 Grifo vira card (F-11).** Requisito: RF-21. Regras: RN-71, RN-72. Dados: nenhum formato novo. Sem estimar o trecho do áudio.
  - Pronto quando: o da F-11.
- **T-44 Microfone (F-12).** Regras: RN-73, RN-74. Dados: nenhum formato novo, se a gravação usar uma extensão que a 0.1.0 já aceita.
  1. Prova técnica no Linux e no Windows. Se não houver um formato que salte para qualquer ponto depois de reaberto, mostrar as opções antes de seguir.
  2. Liberar só o microfone, só para a janela do app.
  - Pronto quando: o da F-12.

## Etapa 6: motivação (0.4.0)

- **T-45 Streaks (F-13).** Regras: RN-56, RN-75 a RN-77. Dados: nenhum. Sai do histórico que já existe, sem dia de folga.
  - Pronto quando: o da F-13.
- **T-46 Quiz (F-14).** Regras: RN-79 a RN-82. Dados: evento novo, `quiz_finished`. A 0.1.0 o registra como problema e não o apaga; da T-30 em diante, é ignorado. Múltipla escolha e ditado.
  - Pronto quando: o da F-14.

## Sem data

Vaquinha que cresce (F-15), vaquinha animada (F-16), exportar e importar em `.zip` (RF-39) e mover vários cards de uma vez.
