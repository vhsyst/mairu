# Desempenho

Usado pela skill `performance`. As metas valem para o p95, com o vault de teste de 500 histórias, 20 mil cards e 200 mil revisões.

## Metas

| Operação | Meta | Origem |
|---|---|---|
| Abrir o app, com índice pronto | 3.000 ms | RNF-03 |
| Virar um card | 100 ms | RNF-03 |
| Responder um card e ver o próximo | 150 ms | proposta |
| Criar um card, sem áudio | 200 ms | proposta |
| Abrir uma história | 300 ms | proposta |
| Começar a tocar um áudio | 300 ms | proposta |
| Trocar de vault, com índice pronto | 2.000 ms | proposta |
| Abrir o resumo de MAR | 200 ms | proposta |
| Refazer o índice do zero | 15.000 ms | proposta |

As metas marcadas como "proposta" são um ponto de partida. Revise depois da T-04, com os números do seu computador.

## Histórico

| Data | Commit | Máquina | Operação | Mediana | p95 | Na meta? | O que mudou |
|---|---|---|---|---|---|---|---|
| 2026-12-28 | T-02 | Windows 11 | Começar a tocar um áudio (MP3 de 12 min, 20 vezes, build) | 7 ms | 8 ms | sim | Primeira medição, com o arquivo já em cache |
