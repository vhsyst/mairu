# Mairú

App desktop pessoal e offline para estudar idiomas. Você lê e ouve histórias em partes, grifa e anota, cria flashcards que o app decide quando revisar, e guarda suas horas de escuta. Cada idioma fica em um **vault**, uma pasta de arquivos comuns no seu computador.

![Painel do Mairú, com o deck do dia, a história em andamento e as horas de escuta da semana](docs/imagens/painel.png)

> Em desenvolvimento. Vaults, histórias, anotações, flashcards, revisão e registro de escuta já funcionam. A próxima etapa é o acabamento.

## O que ele faz

### Histórias em partes

Cole um texto e divida-o em partes. A história inteira e cada parte podem ter um áudio. Você marca o que já leu, e o app abre onde você parou. Ao concluir, dá para reler do começo sem perder as notas. O painel recomenda qual história continuar.

![Uma história com áudio, trechos grifados e a coluna de notas](docs/imagens/historia.png)

Selecione um trecho com o mouse para grifar, com ou sem nota. Os post-its guardam notas gerais ao lado do texto. Se você editar a história, os grifos acompanham o texto. Se o trecho sumir, a nota vira um post-it que o cita, e nunca é perdida.

| Tecla | Ação |
|---|---|
| Ctrl + e Ctrl - | Aumentar e diminuir a fonte |
| Ctrl + 0 | Voltar ao tamanho normal |

### Revisão com FSRS

O deck do dia junta os cards vencidos e até 10 novos. Você vira o card e diz o quanto lembrou. O algoritmo FSRS calcula a próxima data, com alvo de 90% de retenção.

![Verso de um card, com o áudio e as quatro respostas](docs/imagens/revisao.png)

| Tecla | Ação |
|---|---|
| Espaço | Virar o card |
| 1 | Pular: não lembrei |
| 2 | Difícil |
| 3 | Moderado |
| 4 | Fácil |
| Ctrl + Z | Desfazer a última resposta |

Um card pulado vai para "Rever hoje" e fica lá até você lembrar. Se fechar o app antes, ele continua esperando no dia seguinte. O dia de estudo vira às 4h.

### Decks e cards

Frente e verso aceitam Markdown, e cada card pode ter um áudio, com velocidade ajustável. Um deck pode ser ligado a histórias e folheado sem afetar a revisão. O arquivo de áudio é copiado para dentro do vault.

![Um deck com quatro cards](docs/imagens/deck.png)

### Registro de escuta (MAR)

MAR é a escuta contínua de conteúdo autêntico, como podcasts e séries, sem pausar para traduzir. Ela acontece fora do app: aqui você anota título ou link, duração, compreensão de 1 a 5 e o que ficou na cabeça. O resumo mostra as horas da semana e do mês ao lado dos cards revisados.

![Resumo de MAR e lista de sessões](docs/imagens/mar.png)

## Como seus dados são guardados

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

- **Os arquivos são a fonte da verdade.** São Markdown e JSON, legíveis sem o app. O SQLite é só um índice local, que pode ser apagado e refeito.
- **O histórico só cresce.** Vencimentos e progresso são calculados a partir dele, nunca salvos como campo. Desfazer uma resposta acrescenta uma linha.
- **Pronto para git.** Cada instalação escreve no próprio arquivo de histórico, para duas máquinas não entrarem em conflito. O app não executa git: isso fica com você.
- **Nada é sobrescrito às cegas.** Um arquivo inválido ou alterado por fora é avisado, não substituído. O que você exclui vai para a lixeira do sistema.
- **Sem rede.** Não há conta, nuvem nem telemetria. Links abrem no navegador.

O formato completo está em [docs/formato-do-vault.md](docs/formato-do-vault.md).

## Rodar e gerar o app

Requer Node 24 ou superior e git, usado por um dos testes.

```bash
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

O app é testado no Windows 11. No Linux, o AppImage só foi aberto no Fedora do WSL até agora, e no macOS nada foi testado. O instalador não é assinado, então o Windows pode avisar que o autor é desconhecido.

## Como o código se organiza

Electron, React, TypeScript, Tailwind, SQLite e `ts-fsrs`, em arquitetura hexagonal. As dependências entre as camadas são conferidas pelo lint.

| Pasta | Papel |
|---|---|
| `src/domain/` | Regras puras, sem disco, banco ou relógio |
| `src/application/` | Uma ação do usuário por arquivo, e as interfaces |
| `src/infrastructure/` | Arquivos do vault, SQLite e áudio |
| `src/main/` e `src/preload/` | Electron, janelas e a ponte com a tela |
| `src/renderer/` | Telas React, sem acesso a disco nem banco |
| `src/shared/` | Tipos da comunicação entre os processos |

## Documentação

- [Arquitetura](docs/arquitetura.md)
- [Planejamento, regras e requisitos](docs/planejamento.md)
- [Formato do vault](docs/formato-do-vault.md)
- [Design](docs/design.md)
- [Desempenho](docs/performance.md)
- [Progresso](PROGRESS.md)
