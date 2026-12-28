# Tarefas: etapas 0 e 1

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

**Fim da etapa:** use o app por uma semana antes de começar as histórias. Anote o que incomodar.
