# Desempenho

Usado pela skill `performance`. As metas valem para o p95, com o vault de teste de 500 histórias, 20 mil cards e 200 mil revisões.

## Metas

| Operação | Meta | Origem |
|---|---|---|
| Abrir o app, com índice pronto | 3.000 ms | RNF-03 |
| Virar um card | 100 ms | RNF-03 |
| Responder um card e ver o próximo | 150 ms | proposta |
| Criar um card, sem áudio | 200 ms | proposta |
| Abrir a lista de histórias | 300 ms | proposta na T-26 |
| Abrir uma história | 300 ms | proposta |
| Começar a tocar um áudio | 300 ms | proposta |
| Trocar de vault, com índice pronto | 2.000 ms | proposta, viável na T-04 |
| Abrir o resumo de MAR | 200 ms | proposta |
| Buscar no vault | 150 ms | roadmap, F-07 |
| Refazer o índice do zero | 15.000 ms | proposta, viável na T-04, com pouca folga |

As metas marcadas como "proposta" são um ponto de partida. Revistas na T-04: nenhuma mudou. As que dependem de telas serão revistas quando elas existirem.

## Como medir

`npm run perf` compila o app e mede tudo em pouco mais de um minuto. Para uma só operação: `npm run perf -- open` (ou `rebuild`, `pull`, `create`, `answer`, `listening`, `stories`, `search`, `backup`). Para registrar o tempo de refazer o índice, use `npm run perf -- rebuild --full`, que faz 10 execuções em vez de 3.

- O vault gerado fica em `mairu-perf`, na pasta temporária do sistema, e é reaproveitado. Pode ser apagado.
- "Abrir o app" vai do início do processo até o painel ser desenhado, com o deck do dia e o MAR. Até a T-15, ia só até a janela carregar e o vault ser lido.
- No Linux, se `/tmp` for `tmpfs`, use `TMPDIR` em uma pasta pessoal: na memória, o disco não é medido. Deixe a janela do app visível até o fim, e meça o índice de novo se o vault acabou de ser gerado.
- O cache de disco do Windows não é limpo. A primeira abertura depois de ligar o computador pode ser mais lenta.
- `backup` mede a abertura que espera a cópia, como em uma versão nova, e a que faz a cópia do dia em segundo plano. Nas outras medições, a cópia de hoje já está feita.
- "Abrir uma história" vai do clique na lista até o texto e os grifos serem desenhados.
- "Buscar no vault" vai do texto digitado até os resultados serem desenhados, com seis buscas: da que acha 17 mil cards à que não acha nada.
- O resumo de MAR é medido com um mês cheio: a medição copia para o mês atual as revisões do último mês gerado e as apaga no fim.
- Com 10 execuções, o p95 é a mais lenta delas.
- O índice é atualizado em um worker. "blocked" é a maior pausa do processo principal nesse tempo, que travaria a janela.

## Histórico

| Data | Commit | Máquina | Operação | Mediana | p95 | Na meta? | O que mudou |
|---|---|---|---|---|---|---|---|
| 2026-12-28 | T-02 | Windows 11 | Começar a tocar um áudio (MP3 de 12 min, 20 vezes, build) | 7 ms | 8 ms | sim | Primeira medição, com o arquivo já em cache |
| 2026-12-28 | T-04 | Windows 11, i7-1165G7, 32 GB | Abrir o app, com índice pronto (10 vezes) | 1.017 ms | 1.185 ms | sim | Protótipo do índice |
| 2026-12-28 | T-04 | a mesma | Só o vault, com índice pronto (10 vezes) | 621 ms | 757 ms | sim | Quase tudo é conferir os 23 mil arquivos |
| 2026-12-28 | T-04 | a mesma | Abrir o vault com 200 cards editados e revisados (10 vezes) | 805 ms | 1.056 ms | sem meta | Simula um `git pull` |
| 2026-12-28 | T-04 | a mesma | Refazer o índice do zero (10 vezes) | 12.845 ms | 14.595 ms | sim | FSRS 5,9 s, interpretar e gravar 4,7 s, ler 1,8 s |
| 2026-12-28 | T-06 | a mesma | Ler e validar os 23.400 itens do vault, sem histórico nem índice (6 vezes, em Node) | 2.835 ms | 3.583 ms | sem meta | Leitor definitivo. Só ocorre ao refazer o índice |
| 2026-12-28 | T-09 | a mesma | Abrir o app, com índice pronto (10 vezes) | 1.163 ms | 1.207 ms | sim | Índice definitivo, em um worker |
| 2026-12-28 | T-09 | a mesma | Só o vault, com índice pronto (10 vezes) | 785 ms | 837 ms | sim | Montar as filas do dia leva cerca de 100 ms |
| 2026-12-28 | T-09 | a mesma | Abrir o vault com 200 cards editados e revisados (10 vezes) | 1.160 ms | 1.444 ms | sem meta | Mais lento que o protótipo da T-04 (805 ms) |
| 2026-12-28 | T-09 | a mesma | Refazer o índice do zero (3 vezes) | 9.577 ms | 10.269 ms | sim | Era 14.706 ms antes de criar os índices do SQLite só no fim. Pausa de cerca de 22 ms no processo principal |
| 2026-12-28 | T-11 | a mesma | Abrir o app, com índice pronto (10 vezes) | 1.275 ms | 1.451 ms | sim | Com a tela Início. O índice não mudou, e a janela leva 382 ms para carregar |
| 2026-12-28 | T-11 | a mesma | Só o vault, com índice pronto (10 vezes) | 867 ms | 1.067 ms | sim | Mesmo código da T-09 (785 ms) |
| 2026-12-28 | T-12 | a mesma | Criar um card, sem áudio (50 vezes) | 42 ms | 50 ms | sim | Do pedido da tela até o deck voltar com o card. Não inclui desenhar a lista |
| 2026-12-28 | T-12 | a mesma | Refazer o índice do zero (3 vezes) | 9.701 ms | 10.143 ms | sim | Com mais um índice do SQLite, para listar os cards de um deck |
| 2026-12-28 | T-12 | a mesma | Abrir o app, com índice pronto (10 vezes) | 1.201 ms | 1.251 ms | sim | |
| 2026-12-28 | T-12 | a mesma | Só o vault, com índice pronto (10 vezes) | 825 ms | 864 ms | sim | |
| 2026-12-28 | T-13 | a mesma | Começar a tocar um áudio (20 arquivos WAV de 12 min, build) | 2 ms | 3 ms | sim | Player definitivo. Do clique ao evento `playing`, com a duração já lida e os arquivos em cache |
| 2026-12-28 | T-14 | a mesma | Virar um card (50 vezes) | 27 ms | 39 ms | sim | Primeira medição. Do clique até o verso ser desenhado |
| 2026-12-28 | T-14 | a mesma | Responder um card e ver o próximo (50 vezes) | 80 ms | 83 ms | sim | Primeira medição. Do clique até o próximo card ser desenhado, com a gravação no histórico |
| 2026-12-28 | T-15 | a mesma | Abrir o resumo de MAR (50 vezes) | 107 ms | 109 ms | sim | Primeira medição. Do clique até o resumo e a lista serem desenhados, com 400 sessões e 15.632 revisões no mês |
| 2026-12-28 | T-16 | a mesma | Abrir o app até o painel, com índice pronto (10 vezes) | 1.108 ms | 1.141 ms | sim | Primeira medição até o painel ser desenhado |
| 2026-12-28 | T-16 | a mesma | Só o vault, com índice pronto (10 vezes) | 777 ms | 842 ms | sim |  |
| 2026-12-28 | T-16 | a mesma | Refazer o índice do zero (3 vezes) | 9.993 ms | 10.874 ms | sim |  |
| 2026-12-28 | T-16 | a mesma | Criar um card, sem áudio (50 vezes) | 63 ms | 73 ms | sim | Era 50 ms (p95) na T-12. A criação não mudou |
| 2026-12-28 | T-16 | a mesma | Responder um card e ver o próximo (50 vezes) | 93 ms | 120 ms | sim | Era 83 ms (p95) na T-14. A revisão não mudou |
| 2026-12-28 | T-16 | a mesma | Abrir o resumo de MAR (50 vezes) | 107 ms | 147 ms | sim | Mesma mediana da T-15 |
| 2026-12-28 | T-18 | a mesma | Abrir o app até o painel, com índice pronto (10 vezes) | 1.265 ms | 1.316 ms | sim | Com o design novo |
| 2026-12-28 | T-18 | a mesma | Só o vault, com índice pronto (10 vezes) | 1.009 ms | 1.206 ms | sim | O índice não mudou |
| 2026-12-28 | T-18 | a mesma | Abrir o vault com 200 cards editados e revisados (10 vezes) | 1.398 ms | 1.552 ms | sem meta |  |
| 2026-12-28 | T-18 | a mesma | Refazer o índice do zero (3 vezes) | 11.073 ms | 11.143 ms | sim | O índice não mudou |
| 2026-12-28 | T-18 | a mesma | Criar um card, sem áudio (50 vezes) | 74 ms | 89 ms | sim |  |
| 2026-12-28 | T-18 | a mesma | Virar um card (50 vezes) | 27 ms | 27 ms | sim | Com o giro do card |
| 2026-12-28 | T-18 | a mesma | Responder um card e ver o próximo (50 vezes) | 94 ms | 94 ms | sim | Com a animação de saída |
| 2026-12-28 | T-18 | a mesma | Abrir o resumo de MAR (50 vezes) | 127 ms | 155 ms | sim | Outra medição no mesmo dia deu 172 ms |
| 2026-12-28 | T-26 | a mesma | Refazer o índice do zero (3 vezes) | 9.820 ms | 9.828 ms | sim | Com os eventos das histórias no índice, desde a T-19 |
| 2026-12-28 | T-26 | a mesma | Abrir o app até o painel, com índice pronto (10 vezes) | 1.220 ms | 1.369 ms | sim | Com a história recomendada no painel |
| 2026-12-28 | T-26 | a mesma | Só o vault, com índice pronto (10 vezes) | 852 ms | 980 ms | sim |  |
| 2026-12-28 | T-26 | a mesma | Abrir o vault com 200 cards editados e revisados (10 vezes) | 1.240 ms | 1.419 ms | sem meta |  |
| 2026-12-28 | T-26 | a mesma | Criar um card, sem áudio (50 vezes) | 118 ms | 138 ms | sim | Era 89 ms (p95) na T-18. Causa não investigada |
| 2026-12-28 | T-26 | a mesma | Virar um card (50 vezes) | 27 ms | 27 ms | sim |  |
| 2026-12-28 | T-26 | a mesma | Responder um card e ver o próximo (50 vezes) | 81 ms | 94 ms | sim |  |
| 2026-12-28 | T-26 | a mesma | Abrir o resumo de MAR (50 vezes) | 114 ms | 136 ms | sim |  |
| 2026-12-28 | T-26 | a mesma | Abrir a lista de histórias (50 vezes) | 162 ms | 175 ms | sim | Primeira medição, com 500 histórias |
| 2026-12-28 | T-26 | a mesma | Abrir uma história (50 vezes) | 65 ms | 73 ms | sim | Primeira medição, com 3 a 8 partes e 4 grifos |
| 2026-12-31 | T-26 | CachyOS, i7-1165G7, btrfs | Refazer o índice do zero (3 vezes) | 10.032 ms | 10.143 ms | sim | Primeira medição no Linux. Logo depois de gerar o vault, deu 15.730 ms, com p95 de 17.741 ms, fora da meta. Com o vault na memória, 9.812 ms |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.580 ms | 1.983 ms | sim | A janela leva 928 ms para carregar |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 675 ms | 690 ms | sim |  |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Abrir o vault com 200 cards editados e revisados (10 vezes) | 1.061 ms | 1.504 ms | sem meta |  |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Criar um card, sem áudio (50 vezes) | 117 ms | 149 ms | sim |  |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Virar um card (50 vezes) | 14 ms | 15 ms | sim |  |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Responder um card e ver o próximo (50 vezes) | 77 ms | 90 ms | sim |  |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Abrir o resumo de MAR (50 vezes) | 139 ms | 153 ms | sim |  |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Abrir a lista de histórias (50 vezes) | 193 ms | 232 ms | sim | A medição anterior deu 226 ms, com p95 de 319 ms, fora da meta. Pouca folga |
| 2026-12-31 | T-26 | a mesma, no CachyOS | Abrir uma história (50 vezes) | 65 ms | 78 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Refazer o índice do zero (3 vezes) | 10.696 ms | 10.767 ms | sim | Vault em `tmpfs`, e não em btrfs. Acontece uma vez ao atualizar da 0.1.0, porque `INDEX_VERSION` mudou |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.463 ms | 2.228 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 552 ms | 566 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Abrir o vault com 200 cards editados e revisados (10 vezes) | 853 ms | 1.139 ms | sem meta |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Criar um card, sem áudio (50 vezes) | 119 ms | 149 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Virar um card (50 vezes) | 27 ms | 27 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Responder um card e ver o próximo (50 vezes) | 80 ms | 94 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Abrir o resumo de MAR (50 vezes) | 141 ms | 152 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Abrir a lista de histórias (50 vezes) | 215 ms | 246 ms | sim |  |
| 2026-12-31 | T-30 | a mesma, no CachyOS | Abrir uma história (50 vezes) | 65 ms | 90 ms | sim |  |
| 2026-12-31 | T-31 | a mesma, no CachyOS | Abrir o app até o painel, copiando o vault antes (3 vezes) | 2.818 ms | 3.222 ms | sem meta | Vault em btrfs. Só na primeira abertura de cada versão. Com `fsync` em cada arquivo, eram 53.987 ms |
| 2026-12-31 | T-31 | a mesma, no CachyOS | Abrir o app até o painel, com a cópia do dia em segundo plano (10 vezes) | 1.890 ms | 2.443 ms | sim | Antes de separar a gravação garantida, o p95 chegou a 3.288 ms |
| 2026-12-31 | T-32 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.479 ms | 1.753 ms | sim | O painel agora consulta os problemas |
| 2026-12-31 | T-33 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.737 ms | 1.951 ms | sim | Vault em btrfs. Os quatro idiomas vão no mesmo arquivo da tela |
| 2026-12-31 | T-33 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 692 ms | 801 ms | sim |  |
| 2026-12-31 | T-34 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.451 ms | 1.850 ms | sim | Phosphor no lugar do Lucide: o arquivo da tela tem 1.446 kB |
| 2026-12-31 | T-34 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 580 ms | 696 ms | sim |  |
| 2026-12-31 | T-37 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.256 ms | 1.482 ms | sim |  |
| 2026-12-31 | T-37 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 524 ms | 546 ms | sim |  |
| 2026-12-31 | T-38 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 716 ms | 1.083 ms | sim |  |
| 2026-12-31 | T-38 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 519 ms | 552 ms | sim |  |
| 2026-12-31 | T-38 | a mesma, no CachyOS | Abrir a lista de histórias (50 vezes) | 178 ms | 201 ms | sim | Com o filtro no topo |
| 2026-12-31 | T-38 | a mesma, no CachyOS | Abrir uma história (50 vezes) | 65 ms | 78 ms | sim |  |
| 2026-12-31 | T-38 | a mesma, no CachyOS | Filtrar 500 histórias, da letra digitada até a lista mudar (132 vezes) | 7 ms | 11 ms | sem meta | Script avulso, em janela `headless`. Até o quadro seguinte, o p95 foi 74 ms |
| 2026-12-31 | T-39 | a mesma, no CachyOS | Buscar no vault (60 vezes) | 53 ms | 67 ms | sim | Primeira medição |
| 2026-12-31 | T-39 | a mesma, no CachyOS | Refazer o índice do zero (3 vezes) | 9.975 ms | 10.238 ms | sim | Vault em `tmpfs`. Com o texto de cada item no índice, que foi de 79 para 88 MB. Acontece uma vez ao atualizar |
| 2026-12-31 | T-39 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.220 ms | 1.298 ms | sim |  |
| 2026-12-31 | T-39 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 496 ms | 507 ms | sim |  |
| 2026-12-31 | T-42 | a mesma, no CachyOS | Refazer o índice do zero (3 vezes) | 9.681 ms | 10.102 ms | sim | Acontece uma vez ao atualizar, com o índice na versão 7 |
| 2026-12-31 | T-42 | a mesma, no CachyOS | Abrir o app até o painel, com índice pronto (10 vezes) | 1.227 ms | 1.262 ms | sim |  |
| 2026-12-31 | T-42 | a mesma, no CachyOS | Só o vault, com índice pronto (10 vezes) | 489 ms | 499 ms | sim |  |
