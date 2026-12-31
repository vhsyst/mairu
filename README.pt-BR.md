<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/design/marca/mairu-logo-fundo-escuro.svg">
    <img src="docs/design/marca/mairu-logo-fundo-claro.svg" alt="Mairú" width="320">
  </picture>
</p>

<p align="center"><a href="README.md">English</a> · <strong>Português</strong></p>

O Mairú é um app desktop e offline para estudar idiomas. Você lê e ouve histórias em partes, grifa e anota, cria flashcards que o app decide quando revisar e registra suas horas de escuta. Cada idioma fica em um **vault**, uma pasta de arquivos comuns no seu computador.

![Início do Mairú, com o deck do dia, a história em andamento e as horas de escuta da semana](docs/imagens/pt-BR/home.png)

## Como instalar

Os instaladores ficam em [Releases](https://github.com/vhsyst/mairu/releases).

| Sistema | Instalador |
|---|---|
| Linux, 64 bits | `mairu-<versão>-linux-x86_64.AppImage` |
| Windows, 64 bits | `mairu-<versão>-win-x64.exe` |
| macOS | Não há. O app não foi testado nele |

O instalador da 0.2.0 para Windows ainda não saiu. Até lá, use a [0.1.0](https://github.com/vhsyst/mairu/releases/tag/v0.1.0), que tem menos funções, ou [gere o app](#como-rodar-o-código).

**No Linux,** marque o arquivo como executável antes de abrir:

```bash
chmod +x mairu-*-linux-x86_64.AppImage
```

**No Windows,** pode aparecer um aviso de autor (ou fornecedor) desconhecido. Ele aparece porque o instalador não é assinado com um certificado pago, e o Windows não consegue confirmar quem o fez. Se você o baixou da página de Releases acima e quer continuar, clique em "Mais informações" e em "Executar assim mesmo".

Para atualizar, abra o instalador novo por cima no Windows, ou troque o AppImage no Linux. Seus vaults e suas preferências continuam no lugar.

## Primeiros passos

1. **Crie um vault** para o idioma: em "Criar vault", escolha uma pasta vazia. Se você já tem um vault, escolha "Abrir pasta".
2. **Adicione conteúdo.** Em Histórias, cole um texto e divida-o em partes. Em Decks, crie um deck e seus cards.
3. **Estude pelo Início.** Ele mostra os cards do dia, a história em que você parou e as horas de escuta da semana.

## O que ele faz

### Histórias em partes

Cole um texto e divida-o em partes. A história inteira e cada parte podem ter um áudio. Você marca o que já leu, e o app abre onde você parou. Ao concluir, dá para reler do começo sem perder as notas.

![Uma história com áudio, trechos grifados e a coluna de notas](docs/imagens/pt-BR/story.png)

Selecione um trecho com o mouse para grifar, com ou sem nota. Os post-its guardam notas gerais ao lado do texto. Se você editar a história, os grifos acompanham o texto. Se um trecho com nota sumir, a nota vira um post-it que o cita.

### Revisão com FSRS

O deck do dia junta os cards vencidos e até 10 novos. Você vira o card e diz o quanto lembrou. O algoritmo FSRS calcula a próxima data, com alvo de 90% de retenção.

![Verso de um card, com o áudio e as quatro respostas](docs/imagens/pt-BR/review.png)

Um card pulado vai para "Rever hoje" e fica lá até você lembrar, mesmo que seja só no dia seguinte. O dia de estudo vira às 4h.

### Decks e cards

Frente e verso aceitam Markdown, e cada card pode ter um áudio, com velocidade ajustável. Você pode ligar um deck a histórias, folheá-lo sem afetar a revisão e mover um card para outro deck sem perder o histórico.

![Um deck com seus cards](docs/imagens/pt-BR/deck.png)

Para anexar um áudio, solte o arquivo no card, na história ou em uma parte. O app o copia para dentro do vault. São aceitos MP3, M4A, OGG, OPUS, WAV e FLAC.

### Busca e filtros

`Ctrl+F` procura nas histórias, cards, decks e notas do vault, sem diferenciar maiúsculas e acentos. Abrir um resultado leva até a palavra. As listas de histórias, decks e cards também têm filtros próprios.

![Resultados da busca por uma palavra, em histórias e cards](docs/imagens/pt-BR/search.png)

### Registro de escuta (MAR)

MAR é a escuta contínua de conteúdo autêntico, como podcasts e séries, sem pausar para traduzir. Ela acontece fora do app. Aqui você anota título ou link, duração, compreensão de 1 a 5 e o que ficou na cabeça.

![Resumo de MAR e lista de sessões](docs/imagens/pt-BR/mar.png)

### Temas e idiomas

O tema pode ser claro, escuro ou igual ao do sistema. A interface está em português, inglês, espanhol e japonês. Os textos em espanhol e japonês ainda não foram revisados por quem fala esses idiomas, então correções são bem-vindas.

![Início do Mairú no tema escuro](docs/imagens/pt-BR/home-dark.png)

## Atalhos do teclado

No macOS, use `Cmd` no lugar de `Ctrl`. Aperte `?` no app para ver esta lista.

| Onde | Tecla | Ação |
|---|---|---|
| Em todo o vault | `Ctrl+F` | Buscar no vault |
| | `R` | Repetir o áudio |
| | `E` | Editar o card ou a história |
| | `?` | Mostrar os atalhos |
| Revisão | `Espaço` | Virar o card |
| | `1` | Pular: não lembrei |
| | `2`, `3`, `4` | Difícil, Moderado, Fácil |
| | `Ctrl+Z` | Desfazer a última resposta |
| Ao folhear um deck | `←`, `→` | Card anterior e próximo |
| História | `Ctrl -`, `Ctrl +` | Diminuir e aumentar a fonte |
| | `Ctrl 0` | Voltar a fonte ao tamanho padrão |

## Onde ficam seus dados

Tudo o que você cria fica na pasta que você escolheu para o vault:

```text
<vault>/
├── mairu.json                  nome e configuração da revisão
├── stories/<história>/story.md
├── stories/<história>/notes/<id>.md
├── decks/<deck>/deck.md
├── decks/<deck>/cards/<id>.md
├── listening/<ano>/<data>-<id>.md
├── history/<mês>/<instalação>.jsonl
└── audio/
```

- **Os arquivos são a fonte da verdade.** São Markdown e JSON, legíveis sem o app. O índice em SQLite é local e pode ser apagado e refeito.
- **Cópia diária.** Uma vez por dia, o app copia os textos e o histórico para outra pasta do mesmo computador e guarda as 7 cópias mais recentes. Os áudios não entram. Ajustes mostra a pasta e como restaurar uma cópia.
- **Pronto para git.** Cada instalação escreve no próprio arquivo de histórico, para dois computadores não entrarem em conflito nele. O app não executa git: isso fica com você.
- **Nada é sobrescrito às cegas.** Um arquivo inválido ou alterado por fora é avisado, não substituído. O que você exclui vai para a lixeira do sistema.
- **Sem rede.** Não há conta, nuvem nem telemetria. Links abrem no navegador.

O formato completo está em [docs/formato-do-vault.md](docs/formato-do-vault.md).

## Como rodar o código

Requer Node 24 ou superior e git, usado por um dos testes.

```bash
git clone https://github.com/vhsyst/mairu.git
cd mairu
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre o app em desenvolvimento, com dados separados do app instalado |
| `npm run validate` | Confere tipos, lint e testes |
| `npm run build` | Compila o app em `out/` |
| `npm run test:e2e` | Testa o app compilado de ponta a ponta. Rode o `build` antes |
| `npm run perf` | Mede os tempos com um vault de 500 histórias e 20 mil cards |
| `npm run dist` | Gera o instalador do sistema atual em `dist/` |
| `npm run test:package` | Repete os testes de ponta a ponta no app empacotado. Rode o `dist` antes |

O app usa Electron, React, TypeScript, Tailwind, SQLite e `ts-fsrs`, em arquitetura hexagonal. O lint confere as dependências entre as camadas.

| Pasta | Papel |
|---|---|
| `src/domain/` | Regras puras, sem disco, banco ou relógio |
| `src/application/` | Uma ação do usuário por arquivo, e as interfaces |
| `src/infrastructure/` | Arquivos do vault, SQLite e áudio |
| `src/main/` e `src/preload/` | Electron, janelas e a ponte com a tela |
| `src/renderer/` | Telas React, sem acesso a disco nem banco |
| `src/shared/` | Tipos da comunicação entre os processos e textos da interface |

## Como contribuir

Encontrou um problema? Abra uma [issue](https://github.com/vhsyst/mairu/issues) com o sistema, a versão do app e os passos para repetir. Não anexe seu vault: ele tem seus dados de estudo.

Para mudar o código:

1. Depois do `npm install`, rode `git config core.hooksPath .githooks`, que ativa a conferência das mensagens de commit.
2. Leia o [AGENTS.md](AGENTS.md), com as regras do projeto, e o [PROGRESS.md](PROGRESS.md), com o que está pronto e o que vem a seguir.
3. Para mudar uma tela, siga o [design](docs/design.md). Para mudar o que é gravado, siga o [formato do vault](docs/formato-do-vault.md).
4. Escreva o teste junto com o código e cite nele a regra, como em `RN-27: is never due before the next study day`.
5. Antes de enviar, rode `npm run validate`. Se mudou a interface, rode também `npm run build` e `npm run test:e2e`.

Código e commits são em inglês, com o título no formato `type(scope): summary` e até 100 caracteres. Os documentos do projeto são em português do Brasil: [arquitetura](docs/arquitetura.md), [regras e requisitos](docs/planejamento.md), [roadmap](docs/roadmap.md), [tarefas](docs/tarefas.md) e [desempenho](docs/performance.md). Dependências novas precisam de um motivo.

## Licença

O código usa a licença [MIT](LICENSE). O nome, o logo, a mascote e os ícones do Mairú ficam fora dela: veja [LICENSE-ARTWORK.md](LICENSE-ARTWORK.md).
