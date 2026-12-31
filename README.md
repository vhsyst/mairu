# Mairú

App desktop pessoal e offline para estudar idiomas. Você lê e ouve histórias em partes, grifa e anota, cria flashcards que o app decide quando revisar, e guarda suas horas de escuta. Cada idioma fica em um **vault**, uma pasta de arquivos comuns no seu computador.

![Painel do Mairú, com o deck do dia, a história em andamento e as horas de escuta da semana](docs/imagens/painel.png)

> Em desenvolvimento. Vaults, histórias, anotações, flashcards, revisão, registro de escuta e tema escuro já funcionam. A próxima etapa é o acabamento.

## Como usar

1. **Instale.** Os instaladores ficam em [Releases](https://github.com/vhsyst/mairu/releases). Se não houver um para o seu sistema, [gere o app](#rodar-e-gerar-o-app).
2. **Crie um vault** para o idioma: em "Criar vault", escolha uma pasta vazia. Para usar um vault que já existe, escolha "Abrir pasta".
3. **Adicione conteúdo.** Em Histórias, cole um texto e divida-o em partes. Em Decks, crie um deck e seus cards.
4. **Estude pelo Início.** Ele mostra os cards do dia, a história em que você parou e as horas de escuta da semana.

Para atualizar, abra o instalador novo por cima. Seus vaults e suas preferências continuam no lugar.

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

### Tema claro e escuro

Em Ajustes, escolha Claro, Escuro ou Igual ao sistema, que é o padrão. O botão de sol ou lua do Início troca na hora. A escolha vale para todos os vaults deste computador.

![Painel do Mairú no tema escuro](docs/imagens/painel-escuro.png)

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
| `npm run test:package` | Repete os testes de ponta a ponta no app empacotado. Rode o `dist` antes |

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

## Como contribuir

1. Em um clone novo, rode `npm install` e `git config core.hooksPath .githooks`, que ativa a conferência das mensagens de commit.
2. Leia o [AGENTS.md](AGENTS.md), com as regras do projeto, e o [PROGRESS.md](PROGRESS.md), com o que está pronto e o que vem a seguir.
3. Para mudar uma tela, siga o [design](docs/design.md). Para mudar o que é gravado, siga o [formato do vault](docs/formato-do-vault.md).
4. Escreva o teste junto com o código e cite nele a regra, como em `RN-27: is never due before the next study day`.
5. Antes de enviar, rode `npm run validate`. Se mudou a interface, rode também `npm run build` e `npm run test:e2e`.

Código e commits são em inglês, com o título no formato `type(scope): summary` e até 100 caracteres. A documentação é em português do Brasil, e a interface tem quatro idiomas, em `src/shared/locales/`. Dependências novas precisam de um motivo.

Encontrou um problema? Abra uma [issue](https://github.com/vhsyst/mairu/issues) com o sistema, a versão e os passos para repetir. Não anexe seu vault: ele tem seus dados de estudo.

## Documentação

- [Arquitetura](docs/arquitetura.md)
- [Planejamento, regras e requisitos](docs/planejamento.md)
- [Formato do vault](docs/formato-do-vault.md)
- [Design](docs/design.md) e [tema escuro](docs/design-escuro.md)
- [Tarefas](docs/tarefas.md)
- [Desempenho](docs/performance.md)
- [Progresso](PROGRESS.md)

## Licença

O código usa a licença [MIT](LICENSE). O nome, o logo, a mascote e os ícones do Mairú ficam fora dela: veja [LICENSE-ARTWORK.md](LICENSE-ARTWORK.md).
