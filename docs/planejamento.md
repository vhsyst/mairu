---
titulo: Planejamento do Mairú
data: 2026-12-28
status: rascunho para revisão
tags: [projeto, mairu, electron, idiomas, fsrs]
---

# Mairú: planejamento

> [!info] Como ler
> Itens marcados com **(sugestão)** não estavam no seu pedido. São acréscimos meus que você pode cortar. Os códigos (RN, RF, RNF) servem para citar cada item depois, no Claude Code.

## 1. Viabilidade

**O projeto é viável.** Todas as funções pedidas têm solução madura e gratuita, e o escopo é favorável: um único usuário, sem nuvem, sem login e sem integração externa.

| Parte | Dificuldade | Motivo |
|---|---|---|
| Histórias, decks e cards (criar, editar, excluir) | Baixa | Cadastro comum em arquivos locais |
| Agendamento FSRS | Baixa | Já existe biblioteca pronta, `ts-fsrs` |
| Player com velocidade e barra de tempo | Baixa a média | O Chromium já faz quase tudo; falta servir o arquivo local de forma que a barra funcione |
| Progresso por parte e recomendação diária | Baixa | São regras simples sobre dados locais |
| Registro de MAR e resumo semanal ou mensal | Baixa | Formulário curto e somas sobre dados locais |
| Vaults em arquivos de texto, prontos para git | Média | O formato precisa nascer certo, porque tudo depende dele |
| **Grifos com nota em texto editável** | **Alta** | Se o texto muda, o grifo precisa reencontrar o trecho certo |
| Instaladores para Windows, Linux e macOS | Média | O do macOS precisa ser gerado em um Mac |

**Riscos a tratar cedo**

1. **Grifos após edição do texto.** Solução na seção 7.3. Deve ser testada antes de construir as telas.
2. **Formato do vault.** Mudar o formato depois de meses de uso é caro. Por isso ele foi definido e testado agora (seção 7), mesmo que backup e exportação fiquem para o fim.
3. **Perda de dados.** Sem nuvem, um disco com defeito apaga tudo. O git ou a exportação (RF-39 e RF-40) cobrem isso.
4. **Avisos de segurança na instalação.** Sem certificado pago, Windows e macOS alertam que o app é de autor desconhecido. Para uso próprio, isso é aceitável.

## 2. Briefing da ideia

**Em uma frase:** um utilitário diário e offline para estudar idiomas com histórias divididas em partes, com áudio e anotações, fixar o que foi aprendido com flashcards agendados por FSRS e registrar as horas de escuta real. Cada idioma vive em seu próprio vault.

**Problema que resolve:** hoje o texto, o áudio, as anotações e os flashcards tendem a ficar em lugares diferentes, e é você quem precisa lembrar onde parou e o que revisar.

**Rotina esperada**

1. Abrir o app e ver quantos cards revisar hoje.
2. Revisar o deck do dia e, no fim, os cards pulados.
3. Abrir a história recomendada, já na parte em que parou.
4. Ler e ouvir a parte, grifar, anotar e criar cards.
5. Marcar a parte como lida.
6. Depois de ouvir um podcast ou vídeo fora do app, registrar a sessão de MAR em poucos segundos.

**Princípios**

- Flashcards em primeiro plano, histórias em segundo.
- O app organiza e agenda. O conteúdo é sempre seu, inserido à mão.
- O app não controla idioma nem assunto. Quem separa os idiomas é você, criando vaults.
- Seus dados são arquivos comuns em uma pasta sua, legíveis sem o app.
- O MAR acontece fora do app. Aqui você só registra, sem interromper a escuta.
- Tudo funciona sem internet.

**Fora do escopo:** nuvem própria, comandos de git dentro do app (você usa o git por fora), contas, vários usuários, geração automática de texto, áudio ou cards, tradução automática e versão para celular.

### Glossário

| Termo | Significado |
|---|---|
| **Vault** | Pasta no computador com tudo de um idioma: histórias, decks, áudios, progresso e ajustes |
| **História** | Título mais corpo, dividido em uma ou mais partes |
| **Parte** | Bloco da história em Markdown, com áudio opcional e marcação de lido. Pode ter um ou vários parágrafos |
| **Grifo** | Trecho destacado dentro de uma parte, com ou sem nota |
| **Post-it** | Nota breve em Markdown, ligada à história ou a um grifo |
| **Card** | Frente, verso e áudio opcional |
| **Deck** | Pasta de cards correlatos, ligada a histórias |
| **Deck do dia** | Fila calculada com os cards de todos os decks do vault que o FSRS manda revisar hoje |
| **Rever hoje** | Deck temporário com os cards pulados |
| **MAR** | Escuta contínua de conteúdo autêntico (podcasts, entrevistas, séries), sem pausar para traduzir |
| **Sessão de MAR** | Registro de uma escuta: título ou link, duração, compreensão e o que ficou na cabeça |

A definição de MAR vem das capturas da sua conversa com o Gemini. Não encontrei uma página do Mairo Vergara que a confirmasse, então corrija se o curso ensinar diferente.

## 3. Regras de negócio

### Vaults

- **RN-45** Tudo pertence a um vault. Deck do dia, recomendação, MAR, resumo e metas de revisão nunca misturam vaults.
- **RN-46** Um vault fica aberto por vez, e o app reabre o último usado.
- **RN-47** Você escolhe onde a pasta fica. Copiar a pasta para outra máquina e abri-la basta para continuar de onde parou.
- **RN-48** Os arquivos do vault são a fonte da verdade. O SQLite é só um índice local, que pode ser apagado e refeito.
- **RN-49** O histórico só cresce: nenhuma linha é alterada ou apagada. Desfazer uma resposta grava um novo registro que anula o anterior.
- **RN-50** O agendamento do FSRS é sempre calculado a partir do histórico. Com os mesmos arquivos, duas máquinas chegam ao mesmo resultado.
- **RN-51** Se o mesmo card for revisado em duas máquinas antes de sincronizar, as duas respostas contam, em ordem cronológica.
- **RN-52** Um arquivo inválido ou com conflito de git é mostrado em uma lista de problemas e nunca é sobrescrito. O resto do vault funciona.
- **RN-53** Remover um vault da lista do app não apaga a pasta.
- **RN-54** Um vault criado por uma versão mais nova do app não é aberto até você atualizar, para evitar danos.

### Histórias e progresso

- **RN-01** Toda história tem título e pelo menos uma parte.
- **RN-02** Uma história está em um de três estados: *não iniciada*, *em andamento* ou *concluída*.
- **RN-03** Ela passa a *em andamento* quando você clica em "Começar" ou marca a primeira parte como lida.
- **RN-04** Só você conclui uma história. Quando todas as partes estão lidas, o app sugere concluir. Se ainda faltarem partes, ele pede confirmação.
- **RN-05** Uma história concluída pode ser reaberta. "Reler" zera as marcas de lido e mantém grifos, notas e o histórico de conclusões.
- **RN-06** Excluir uma história remove suas partes, grifos, notas e os áudios que nada mais usa. Os decks ligados a ela continuam existindo.

### Recomendação da história do dia

- **RN-07** O app recomenda uma história por dia, nesta ordem:
  1. em andamento, começando pela estudada mais recentemente;
  2. concluída com releitura vencida;
  3. não iniciada, começando pela mais antiga;
  4. se nada disso existir, a concluída há mais tempo sem leitura.
- **RN-08** A releitura vence 7, 30 e 90 dias após a última conclusão, conforme o número de vezes que você já concluiu. Reabrir desfaz a última conclusão, que deixa de contar. O FSRS não se aplica a histórias.
- **RN-09** Você pode ignorar a recomendação e abrir qualquer história.

### Decks e cards

- **RN-10** Todo card pertence a um único deck.
- **RN-11** Um deck pode estar ligado a várias histórias, e uma história a vários decks. A ligação é opcional.
- **RN-12** O deck de uma história é uma pasta: mostra **todos** os cards, sem recomendação. Folhear esses cards não pede nota e **não altera o FSRS**.
- **RN-13** O deck do dia não é uma pasta. É uma fila calculada sobre todos os decks, então nunca precisa ser montado à mão.
- **RN-14** Editar um card preserva seu histórico de revisão.
- **RN-15** Excluir um deck exclui seus cards, após confirmação com a quantidade afetada.

### Revisão com FSRS

- **RN-16** As quatro ações correspondem às quatro notas do FSRS:

| Botão | Nota do FSRS | Quando usar |
|---|---|---|
| **Pular** | Again | Não lembrei |
| **Difícil** | Hard | Lembrei com muito esforço |
| **Moderado** | Good | Lembrei com algum esforço |
| **Fácil** | Easy | Lembrei na hora |

- **RN-17** "Difícil" significa que você **lembrou**. A documentação do Anki alerta que usar Hard quando se esqueceu deixa os intervalos altos demais. Por isso, a tela deve explicar a diferença.
- **RN-18** As notas só aparecem depois de virar o card. "Pular" pode ser usado antes, já que significa não ter lembrado.
- **RN-19** Entram no deck do dia os cards com revisão vencida ou que vence hoje, mais os cards novos até o limite diário.
- **RN-20** **(sugestão)** O limite inicial é de 10 cards novos por dia, ajustável. Sem limite, criar 80 cards em um dia gera um acúmulo de revisões nos dias seguintes.
- **RN-21** O alvo de retenção inicial é de 90%, o mesmo padrão do Anki.
- **RN-22** **(sugestão)** O dia de estudo vira às 4h, para que estudar depois da meia-noite ainda conte como o mesmo dia.
- **RN-23** Toda nota gera um registro permanente no histórico de revisões.

### Deck temporário "Rever hoje"

- **RN-24** Um card pulado é registrado no FSRS como esquecido, sai do deck do dia e entra em "Rever hoje".
- **RN-25** Em "Rever hoje", responder Difícil, Moderado ou Fácil tira o card do deck. Pular de novo o mantém lá.
- **RN-26** Essas respostas também são registradas no FSRS, que considera o intervalo curto entre elas.
- **RN-27** Depois de sair de "Rever hoje", o card só volta, no mínimo, no próximo dia de estudo.
- **RN-28** Quando o último card sai, o deck desaparece.
- **RN-29** Se você fechar o app antes de terminar, "Rever hoje" continua disponível no dia seguinte e aparece primeiro. O card nunca fica nas duas filas ao mesmo tempo.

### Grifos, post-its e áudio

- **RN-30** Um grifo pode existir sem nota. Um grifo tem no máximo uma nota.
- **RN-31** Um grifo fica dentro de uma única parte. Dois grifos não se sobrepõem: selecionar sobre um grifo abre o que já existe.
- **RN-32** Se uma edição apagar o trecho grifado, a nota **não é perdida**: ela vira um post-it da história, com o texto original citado. Se o grifo não tinha nota, ele aparece como "sem lugar" na coluna de notas, com a opção de remover.
- **RN-33** Remover um grifo com nota pede confirmação.
- **RN-34** Cada história, parte e card aceita um áudio, sempre opcional.
- **RN-35** O arquivo anexado é **copiado** para dentro do vault. Mover ou apagar o original não quebra o player.
- **RN-36** Só um áudio toca por vez.

### Registro de MAR

- **RN-37** Uma sessão de MAR tem título ou link (pelo menos um dos dois), duração em minutos e compreensão de 1 a 5. "O que ficou na cabeça" é opcional.
- **RN-38** A data é a de hoje por padrão e pode ser alterada, para registrar uma escuta esquecida **(sugestão)**.
- **RN-39** O registro não altera o FSRS, os decks nem a recomendação de histórias.
- **RN-40** O mesmo conteúdo pode ser registrado mais de uma vez, e cada sessão soma suas horas.
- **RN-41** Só as sessões registradas contam como horas de MAR. O áudio das histórias não entra, porque é estudo guiado.
- **RN-42** O resumo mostra as horas de MAR ao lado dos cards revisados no mesmo período. Um card conta uma vez por dia, mesmo que tenha sido pulado e revisto.
- **RN-43** A semana vai de segunda a domingo, e o mês segue o calendário. Os dois respeitam a virada do dia da RN-22.
- **RN-44** O link é apenas guardado. Clicar nele abre o navegador, e o app não baixa nem toca o conteúdo.

**(sugestão)** Legenda para a nota de compreensão, para que ela signifique sempre a mesma coisa:

| Nota | Significado |
|---|---|
| 1 | Quase nada, só palavras soltas |
| 2 | Peguei o tema, mas perdi o fio |
| 3 | Segui o fio da meada, com várias lacunas |
| 4 | Entendi a maior parte |
| 5 | Entendi quase tudo, sem esforço |

### Próximas versões

Regras da 0.2.0 à 0.4.0. Cada uma passa a valer quando a sua tarefa é concluída.

**Compatibilidade e proteção dos dados**

- **RN-55** Um vault criado por qualquer versão publicada abre nas seguintes sem perda e sem conversão. Abrir não muda nenhum byte. Campos e arquivos novos são sempre opcionais.
- **RN-56** Streak e resultado do quiz são calculados do histórico, nunca salvos como número.
- **RN-86** Um evento de tipo desconhecido no histórico é ignorado e preservado, sem entrar na lista de problemas: ele veio de uma versão mais nova.
- **RN-87** Na primeira abertura de cada dia, e antes da primeira abertura por uma versão nova do app, os textos e o histórico são copiados para fora do vault, sem os áudios. Ficam as 7 cópias mais recentes. Uma falha avisa, mas não impede o uso.

**Interface, atalhos e busca**

- **RN-57** O idioma da interface é da máquina, como o tema, e não tem relação com o idioma estudado no vault. Fica no mesmo arquivo de preferências do tema.
- **RN-58** Mudar o idioma nunca altera o conteúdo do usuário nem os valores gravados no vault.
- **RN-59** `R` toca de novo, do início, o último áudio usado na tela atual. Se nenhum tocou ainda, toca o do card atual ou, na história, o da parte atual. Na revisão, ao passar para outro card, `R` vale para o novo card.
- **RN-60** `E` abre a edição do que está em foco: o card atual na revisão, o card selecionado no deck ou a história aberta. Salvar ou cancelar volta ao mesmo lugar, com o card do mesmo lado.
- **RN-61** Atalhos de uma letra não funcionam enquanto se digita (campo ou área de texto), com um diálogo aberto ou com `Ctrl`, `Alt` ou `Cmd` pressionados.
- **RN-62** Mover preserva id, texto, áudio, vencimento e todo o histórico de revisão.
- **RN-63** A busca ignora maiúsculas e acentos: "licao" acha "Lição".

**Tradução**

- **RN-64** A tradução é opcional por parte e sempre escrita pelo usuário. Parte sem tradução não mostra o botão. História sem nenhuma também não mostra o geral.
- **RN-65** Toda história abre com a tradução escondida, para que a leitura comece pelo idioma estudado.
- **RN-66** Grifos e notas existem só no texto original. Mostrar a tradução não muda a posição de nenhum grifo.
- **RN-67** Excluir uma parte exclui a tradução dela, e a confirmação avisa. Reordenar as partes não desfaz a ligação.

**Trecho, card do grifo e gravação**

- **RN-68** O card guarda só o arquivo e os dois tempos. O áudio original nunca é cortado nem alterado.
- **RN-69** Trocar ou remover o áudio da história não afeta o card, que continua apontando para o arquivo antigo. Um áudio usado por um card nunca vai para a lixeira.
- **RN-70** Um trecho inválido (início depois do fim, além da duração ou de outro arquivo) toca o áudio inteiro, e o editor avisa. O arquivo não é corrigido sozinho.
- **RN-71** Nenhum card é criado sem o usuário confirmar frente, verso e deck.
- **RN-72** O card fica independente. Editar ou excluir o texto, o grifo ou a tradução depois não o altera.
- **RN-73** O microfone só liga depois de clicar em "Gravar" e desliga ao parar, cancelar, trocar de tela ou fechar. Enquanto grava, a tela mostra isso o tempo todo.
- **RN-74** A gravação só entra no vault ao salvar o item. Cancelar não deixa arquivo para trás.

**Streaks e quiz**

- **RN-75** Um dia conta com pelo menos uma destas ações: um card respondido, uma parte lida ou uma sessão de MAR. Respostas desfeitas não contam. O quiz passa a contar na F-14.
- **RN-76** Vale o dia de estudo que vira às 4h (RN-22). Para o MAR, vale a data da sessão, então registrar uma escuta esquecida recupera o dia.
- **RN-77** Hoje sem estudo ainda não quebra a sequência. Ela só quebra quando o dia termina.
- **RN-79** O quiz **não altera o FSRS**. Reconhecer a resposta entre quatro é mais fácil do que lembrar, e contar isso como revisão deixaria os intervalos longos demais.
- **RN-80** As opções erradas vêm primeiro do mesmo deck e nunca têm o mesmo texto da certa. Se faltarem cards, o modo aparece indisponível e diz quantos faltam.
- **RN-81** O ditado ignora maiúsculas, pontuação e espaços a mais. Acentos e apóstrofos contam como diferença, mas são mostrados à parte.
- **RN-82** Um quiz terminado grava um evento `quiz_finished` e conta como estudo no streak.

## 4. Requisitos funcionais

Prioridade: **P1** forma a primeira versão utilizável, **P2** completa o seu pedido, **P3** pode ficar para depois.

### Vaults

| Código | Requisito | Prioridade |
|---|---|---|
| RF-48 | Criar um vault, escolhendo nome e pasta | P1 |
| RF-49 | Abrir uma pasta que já é um vault | P1 |
| RF-50 | Trocar de vault pela lista dos recentes | P1 |
| RF-51 | Perceber mudanças feitas fora do app, como um `git pull`, ao voltar para a janela | P1 |
| RF-52 | Listar arquivos com problema e abrir o local de cada um | P2 |
| RF-53 | Refazer o índice por um botão nos ajustes **(sugestão)** | P2 |

### Painel inicial

| Código | Requisito | Prioridade |
|---|---|---|
| RF-01 | Mostrar em destaque o deck do dia, com total de cards e botão "Revisar" | P1 |
| RF-02 | Mostrar "Rever hoje" quando houver cards pulados | P1 |
| RF-03 | Mostrar a história atual com ênfase, seu progresso e o botão "Continuar" | P1 |
| RF-04 | Listar as demais histórias abaixo, com as já concluídas no fim | P1 |
| RF-05 | Buscar histórias e decks pelo nome **(sugestão)** | P3 |

### Histórias

| Código | Requisito | Prioridade |
|---|---|---|
| RF-06 | Criar, editar e excluir histórias | P1 |
| RF-07 | Adicionar, editar, reordenar e excluir partes | P1 |
| RF-08 | Colar um texto inteiro e dividi-lo em partes pelas linhas em branco **(sugestão)** | P2 |
| RF-09 | Escrever cada parte em Markdown | P1 |
| RF-10 | Anexar, trocar e remover o áudio da história e de cada parte, na criação e na edição | P1 |

### Leitura e estudo

| Código | Requisito | Prioridade |
|---|---|---|
| RF-11 | Marcar e desmarcar cada parte como lida | P1 |
| RF-12 | Diferenciar visualmente partes lidas, a parte atual e as que faltam | P1 |
| RF-13 | Abrir a história direto na primeira parte não lida | P1 |
| RF-14 | Aumentar e diminuir a fonte por botão e atalho (`Ctrl +`, `Ctrl -`, `Ctrl 0`), lembrando a escolha | P1 |
| RF-15 | Concluir, reabrir e reler a história | P1 |
| RF-16 | Grifar uma palavra ou frase, sem nota | P2 |
| RF-17 | Grifar e adicionar nota no mesmo gesto | P2 |
| RF-18 | Clicar no grifo e abrir a nota em um post-it flutuante ao lado do trecho | P2 |
| RF-19 | Criar, editar e excluir post-its gerais da história, em Markdown, na lateral do texto | P2 |
| RF-20 | Esconder e mostrar os post-its laterais | P2 |
| RF-21 | Criar um card a partir de um trecho selecionado **(sugestão)** | P3 |

### Decks e flashcards

| Código | Requisito | Prioridade |
|---|---|---|
| RF-22 | Criar, editar e excluir decks | P1 |
| RF-23 | Ligar um deck a uma ou mais histórias | P1 |
| RF-24 | Criar, editar e excluir cards, com áudio já na criação | P1 |
| RF-25 | Ver todos os cards de um deck, frente e verso | P1 |
| RF-26 | Folhear o deck de uma história sem afetar o agendamento | P2 |
| RF-27 | Revisar o deck do dia com Pular, Difícil, Moderado e Fácil | P1 |
| RF-28 | Mostrar em cada botão quando o card volta, como faz o Anki **(sugestão)** | P2 |
| RF-29 | Revisar o deck temporário "Rever hoje" | P1 |
| RF-30 | Revisar pelo teclado: espaço vira, `1` a `4` respondem **(sugestão)** | P2 |
| RF-31 | Desfazer a última resposta **(sugestão)** | P2 |
| RF-32 | Mostrar um resumo ao fim da sessão **(sugestão)** | P3 |

### Áudio

| Código | Requisito | Prioridade |
|---|---|---|
| RF-33 | Exibir o player da história inteira no topo do texto | P1 |
| RF-34 | Exibir um player em cada parte que tenha áudio | P1 |
| RF-35 | Exibir um player no card que tenha áudio | P1 |
| RF-36 | Tocar, pausar e escolher o ponto exato em uma barra de tempo | P1 |
| RF-37 | Controlar a velocidade de 0,5x a 2x, sem alterar o tom da voz | P1 |
| RF-38 | Voltar e avançar 5 segundos **(sugestão)** | P2 |

### Dados e ajustes

| Código | Requisito | Prioridade |
|---|---|---|
| RF-39 | Exportar o vault inteiro em um `.zip` e importá-lo em outra máquina | P2 |
| RF-40 | Fazer uma cópia automática diária dos textos e do histórico, fora do vault, guardando as 7 últimas, com a data da última em Ajustes | P2 |
| RF-41 | Ajustar, por vault, cards novos por dia e retenção-alvo **(sugestão)** | P2 |
| RF-42 | Alternar entre tema claro, escuro ou igual ao do sistema | P3 |

### Registro de MAR

| Código | Requisito | Prioridade |
|---|---|---|
| RF-43 | Oferecer o botão "Registrar sessão de MAR" no painel, com um formulário curto | P1 |
| RF-44 | Listar, editar e excluir sessões registradas | P1 |
| RF-45 | Mostrar o resumo da semana e do mês: horas de MAR ao lado dos cards revisados | P1 |
| RF-46 | Mostrar a compreensão média do período **(sugestão)** | P2 |
| RF-47 | Navegar por semanas e meses anteriores **(sugestão)** | P2 |

## 5. Requisitos não funcionais

| Código | Categoria | Requisito |
|---|---|---|
| RNF-01 | Offline | Todas as funções operam sem internet. O app não faz nenhuma chamada de rede. Links de MAR abrem no navegador |
| RNF-02 | Plataformas | Windows 10 ou superior e Linux x64. macOS com o mesmo código, quando precisar |
| RNF-03 | Desempenho | Abrir em até 3 s e virar um card em até 100 ms |
| RNF-04 | Volume | Manter o desempenho com 500 histórias, 20 mil cards e 200 mil revisões |
| RNF-05 | Integridade | Cada ação é salva na hora. Fechar o app de repente não perde a última resposta |
| RNF-06 | Responsividade | Funcionar a partir de 480 px de largura. Em janelas estreitas, os post-its laterais viram um painel recolhido |
| RNF-07 | Usabilidade | Iniciar a revisão do dia com um clique após abrir o app |
| RNF-08 | Acessibilidade | Contraste mínimo WCAG AA e uso completo por teclado. O estado "lido" não depende só de cor |
| RNF-09 | Segurança | Interface isolada do sistema, sem acesso direto a arquivos. O HTML dentro do Markdown é bloqueado |
| RNF-10 | Portabilidade dos dados | Textos em Markdown, histórico em JSON Lines e áudios no formato original, todos legíveis sem o app |
| RNF-11 | Manutenção | Regras de negócio separadas da interface e cobertas por testes automatizados |
| RNF-12 | Evolução | O formato do vault tem versão e é atualizado sem perda de dados |
| RNF-13 | Idioma | Interface em português do Brasil. A partir da 0.2.0 (T-33), também em inglês, espanhol e japonês |
| RNF-14 | Agilidade | Registrar uma sessão de MAR em até 15 s, sem sair do painel |
| RNF-15 | Sincronismo | Mudanças em itens diferentes, feitas em duas máquinas, se juntam no git sem conflito |
| RNF-16 | Compatibilidade | Nomes de arquivo válidos em Windows, Linux e macOS, e quebras de linha sempre LF |

As metas numéricas de RNF-03, RNF-04, RNF-06 e RNF-14 são propostas minhas, para termos o que testar.

## 6. Ferramentas

### Electron ou Tauri?

**Recomendo Electron.** Ele leva o próprio Chromium, então áudio, grifos e layout se comportam igual nos três sistemas. O Tauri usa o navegador de cada sistema, e no Linux isso significa WebKitGTK.

| Critério | Electron | Tauri 2 |
|---|---|---|
| Motor da interface | O mesmo em todos os sistemas | Um diferente por sistema |
| Áudio no Linux | Codecs incluídos | Depende do sistema; há relatos de MP3 que não toca |
| Tela no Linux | Previsível | Problemas documentados, sobretudo com placas NVIDIA |
| Tamanho | Cerca de 120 a 160 MB compactado, só o runtime | Bem menor |
| Memória | Maior | Menor |
| Linguagem | Só TypeScript | TypeScript e Rust |

O custo do Electron é tamanho e memória, pouco relevante em um app pessoal. O app é instalado e abre como qualquer programa, mas a interface é feita com tecnologia web, e não com os componentes nativos de cada sistema.

### Stack recomendada

Versões consultadas em 28/12/2026.

| Função | Ferramenta | Por quê |
|---|---|---|
| Base | Electron 45 e TypeScript | Um só código para os três sistemas |
| Build | electron-vite 6 | Recarrega rápido durante o desenvolvimento |
| Interface | React 19 e Tailwind CSS 4 | Bem documentados e conhecidos pelo Claude Code |
| Estado da tela | Zustand 5 | Pequeno e simples |
| Dados | Markdown e JSON Lines no vault | Legíveis, leves e bons para git |
| Índice local | SQLite com better-sqlite3 13 | Consultas e buscas rápidas, sem ir para o git |
| Agendamento | ts-fsrs 6 | Implementa o FSRS-7 e é mantido pela comunidade do algoritmo |
| Leitura do Markdown | react-markdown 10 | Não executa HTML do texto por padrão |
| Edição do Markdown | Campo de texto com prévia | Sem dependência e leve com muitas partes |
| Áudio | Elemento `<audio>` com controles próprios | Já tem velocidade e posição, sem biblioteca extra |
| Testes | Vitest 5 e Playwright | Regras de negócio e fluxo completo |
| Instaladores | electron-builder 26 | Gera `.exe`, AppImage, `.deb` e `.dmg` |

O `ts-fsrs` 6 pede **Node 24 ou superior**. O Electron 45 já inclui o Node 24, mas sua máquina também precisa dele para desenvolver.

## 7. Arquitetura

### 7.1 Arquivos ou SQLite?

**Os dois, com papéis diferentes.** Os arquivos do vault guardam a verdade. O SQLite fica fora do vault, na pasta interna do app, e só acelera consultas.

| Opção | Leve e rápida | Funciona com git | Legível sem o app |
|---|---|---|---|
| Só SQLite | Sim | Não: é um binário, e duas máquinas geram um conflito sem solução | Não |
| Só arquivos | Lenta para buscas e somas | Sim | Sim |
| **Arquivos + índice SQLite** | Sim | Sim | Sim |

### 7.2 O vault

```text
Ingles/
├── mairu.json                 nome, versão do formato e metas de revisão
├── .gitattributes             criado pelo app, para o git tratar bem os arquivos
├── stories/
│   └── the-lighthouse-k3f9/
│       ├── story.md           texto completo, com um marcador por parte
│       └── notes/             um arquivo por grifo ou post-it
├── decks/
│   └── the-lighthouse-a81c/
│       ├── deck.md            nome e histórias ligadas
│       └── cards/             um arquivo por card
├── listening/2026/            um arquivo por sessão de MAR
├── history/2026-12/           um arquivo por máquina: revisões e partes lidas
└── audio/
```

Três ideias sustentam o sincronismo:

1. **Um item, um arquivo.** Criar cards em duas máquinas gera arquivos diferentes, que o git junta sozinho.
2. **Cada máquina escreve só no seu histórico.** Dois computadores nunca alteram o mesmo arquivo de revisões.
3. **Progresso é calculado, não salvo.** Vencimento de card, "Rever hoje" e partes lidas saem do histórico, então não há dois valores para conflitar.

O formato completo, campo a campo, está em `docs/formato-do-vault.md`, no kit do Claude Code.

### 7.3 Camadas

A arquitetura é a **Hexagonal (Ports and Adapters)**, em versão enxuta. Do DDD, aproveitamos o domínio isolado e o vocabulário único. A explicação completa, com um exemplo passo a passo, está em `docs/arquitetura.md`, no kit.

```mermaid
flowchart LR
  R["renderer<br/>telas React"] -->|IPC| M["main<br/>Electron"]
  M --> A["application<br/>ações do usuário"]
  A --> D["domain<br/>regras, FSRS"]
  I["infrastructure<br/>vault, SQLite, áudio"] -->|implementa as portas| A
  M -->|monta| I
```

- **`renderer`:** só exibe dados e envia ações. Não acessa arquivos nem o índice.
- **`application`:** uma ação por arquivo, como "responder card". Coordena os passos.
- **`domain`:** TypeScript puro. Aqui ficam as RNs, e é o que mais recebe testes.
- **`infrastructure`:** única que lê e grava no vault e no SQLite. O arquivo vem primeiro, o índice depois.

### 7.4 O que testei

Simulei um vault com 20 mil cards, 500 histórias e 200 mil revisões, em Linux:

| Operação | Tempo |
|---|---|
| Verificar todos os arquivos ao abrir | 0,04 s |
| Ler todos os arquivos, só na primeira abertura | 0,06 s |
| Recalcular o FSRS de todo o histórico, só ao refazer o índice | 3,1 s |
| Recalcular 200 cards após um `git pull` | 0,03 s |
| Buscar o deck do dia | menos de 0,01 s |

Os arquivos já estavam em cache, então espere tempos maiores no Windows, sobretudo com antivírus. A folga ainda é grande, e o Windows será medido na etapa 0.

No git, fiz mudanças em dois clones ao mesmo tempo: revisões, cards novos, cards diferentes editados e partes diferentes da mesma história. O merge saiu **sem conflito**. Editar o **mesmo card** nos dois gerou conflito, como esperado, e cai na RN-52.

### 7.5 Usando git

- `git init` na pasta do vault, uma vez. Depois, `commit` e `push` ao terminar, e `pull` antes de começar.
- O índice não vai para o git, porque fica fora da pasta.
- **Áudio é o que pesa.** O git guarda para sempre cada áudio já enviado, mesmo depois de apagado. O GitHub recusa arquivos acima de 100 MiB e recomenda repositórios de até 1 GB. Se crescer demais, dá para usar Git LFS nos áudios.
- Prefira um repositório **privado**: suas notas e, possivelmente, textos e áudios de terceiros estarão nele.

### 7.6 Decisões técnicas

**Grifos que sobrevivem à edição.** Guardar o trecho, um pouco do texto ao redor e a posição, em vez de inserir marcas no Markdown. Ao salvar uma edição, o app procura o trecho de novo. Se não achar, aplica a RN-32. A pintura usa a CSS Custom Highlight API, que não altera o conteúdo da página.

**Áudio local com barra de tempo.** A interface não lê arquivos diretamente. Um protocolo próprio (`media://`) entrega o áudio, registrado com suporte a streaming e a pedidos parciais do arquivo. Sem isso, a barra pode não funcionar. Validar na etapa 0.

**FSRS.** Testei a biblioteca com a configuração padrão. Respondendo sempre "Moderado", um card novo volta em cerca de 5, 26, 92 e 293 dias. Um card pulado e depois acertado pode vencer de novo no mesmo dia, e é por isso que a RN-27 existe: ela é regra nossa, não da biblioteca.

## 8. Telas

| Tela | Conteúdo |
|---|---|
| **Início** | Criar vault, abrir pasta e lista dos recentes. Só aparece sem vault aberto |
| **Painel** | Seletor de vault, deck do dia no topo, "Rever hoje" se houver, história atual em destaque, botão de MAR com o resumo da semana, demais histórias |
| **Revisão** | Um card centralizado, player, virar, quatro ações e progresso da sessão |
| **Leitura** | Player geral no topo, partes com marca de lido, post-its na lateral, zoom e "Concluir" |
| **Editor de história** | Título, áudio geral e lista de partes, cada uma com texto e áudio |
| **Decks** | Lista de decks e, dentro de cada um, todos os cards |
| **MAR** | Resumo da semana e do mês, e a lista de sessões |
| **Ajustes** | Metas de revisão do vault, tema, exportação e problemas encontrados |

## 9. Etapas de construção

| Etapa | Entrega | Pronto quando |
|---|---|---|
| **0. Provas técnicas** | Grifo que sobrevive à edição, áudio com barra, leitura de vault grande, instalador simples | Tudo funciona no Windows e no Linux |
| **1. Vault, flashcards e MAR** | Criar e trocar de vault, decks, cards, áudio, FSRS, "Rever hoje", registro de MAR e resumo | Dá para usar todos os dias no lugar do Anki |
| **2. Histórias** | Editor, partes, players, progresso e recomendação | Dá para estudar uma história inteira |
| **3. Anotações** | Grifos, notas flutuantes e post-its laterais | Todo o seu pedido está atendido |
| **4. Uso diário (0.2.0)** | Cópia automática, lista de problemas, idiomas, ícones, atalhos, mover card e busca | Uso contínuo sem medo de perder dados |
| **5. História bilíngue (0.3.0)** | Tradução, trecho de áudio, grifo vira card e microfone | Dá para criar um card completo sem sair da leitura |
| **6. Motivação (0.4.0)** | Streaks e quiz | A constância aparece e os cards são praticados de outro jeito |

As etapas 4 a 6 estão detalhadas em `docs/roadmap.md`. Exportar e importar em `.zip` (RF-39) ficou sem data.

## 10. Nome

O software se chama **Mairú**, em homenagem a Mairo Vergara. Em pastas e no código, sem acento: `mairu`.

Não achei app de idiomas com esse nome, embora existam ferramentas para programadores chamadas `mairu` no GitHub. A checagem não incluiu registro de marcas. Se um dia você publicar o app, peça autorização ao Mairo Vergara.

## 11. Decisões

**Confirmadas em 28/12/2026**

- [x] **"Pular":** conta como "não lembrei" no FSRS e leva o card para "Rever hoje" (RN-24).
- [x] **Notas:** a nota de um grifo abre flutuante; as notas gerais ficam na lateral e podem ser escondidas.
- [x] **Registro de MAR:** entra no projeto.
- [x] **Nome:** Mairú.
- [x] **Vaults:** um por idioma, em pasta escolhida por você e compatível com git. Exportação e backup ficam para a etapa final.
- [x] **Releitura de histórias:** após 7, 30 e 90 dias (RN-08).
- [x] **Editor de histórias:** campo de texto com prévia, sem CodeMirror.
- [x] **Grifos:** não se sobrepõem (RN-31), e o que perde o trecho e não tem nota fica "sem lugar" (RN-32).
- [x] **Depois das etapas 2 e 3:** criar card a partir de um trecho (RF-21) e busca (RF-05).

**Confirmadas em 31/12/2026**

- [x] **Compatibilidade:** nenhuma mudança que quebre vaults existentes sem mapeamento e aprovação antes (RN-55).
- [x] **Idiomas da interface:** português, inglês, espanhol e japonês.
- [x] **Licença:** MIT para o código, com a arte da mascote à parte.
- [x] **Cortes:** estimativa do trecho de áudio, modo "Pares" e dia de folga no streak. A vaquinha que cresce e a animada ficam sem data.

**Em aberto** (segui a opção indicada; mude o que não combinar com você)

- [ ] **Horas de MAR:** contam só as sessões registradas, sem o áudio das histórias (RN-41).
- [ ] **Deck de uma história:** serve só para consultar e folhear, sem afetar o FSRS (RN-12).
- [ ] **Cards novos por dia:** 10 (RN-20).
- [ ] **Card:** um único áudio, disponível na frente e no verso.

## Fontes

- [ts-fsrs](https://www.npmjs.com/package/ts-fsrs)
- [Anki: opções de deck e FSRS](https://docs.ankiweb.net/deck-options.html?highlight=fsrs)
- [Electron: protocolos próprios e streaming](https://electronjs.org/docs/latest/api/protocol)
- [Electron: relato de mídia local que não toca](https://www.github.com/electron/electron/issues/40447)
- [Tauri: problemas gráficos no Linux](https://v2.tauri.app/develop/debug/linux-graphics/)
- [Tauri: relato de MP3 que não toca no Linux](https://github.com/tauri-apps/tauri/issues/9326)
- [GitHub: limites para arquivos grandes](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
