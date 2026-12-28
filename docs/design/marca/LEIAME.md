# Marca da Mairú

- `logo/`: nome com a cabeça, nome com a mascote inteira (vertical) e só o nome
- `mascote/`: a Mairú de corpo inteiro, lendo
- `simbolo/`: só a cabeça
- `icone/`: ícone do app, com versões simplificadas (`pequeno` até 48 px, `minimo` até 24 px) e margem para macOS
- `build/`: ícones para o electron-builder. Copie para a raiz do projeto

"fundo-claro" e "fundo-escuro" dizem onde usar cada arquivo.

## Cores

| Nome | Hex | Uso |
|---|---|---|
| Roxo Mairú | #6420C4 | Cor dominante: ação principal, item ativo, bloco de destaque |
| Roxo-escuro | #2E0F66 | Texto |
| Amarelo | #FFD21E | Mascote, grifos e pequenos destaques |
| Lilás claro | #F4EFFC | Fundo |
| Branco | #FFFFFF | Cards |

Só dentro dos desenhos: #3C1487 (manchas sobre roxo), #E9DEFB e #C9B1F2 (páginas do livro).

| Contraste | Valor |
|---|---|
| Branco sobre roxo | 8,2 |
| Roxo sobre lilás claro | 7,3 |
| Roxo-escuro sobre branco | 15,3 |
| Roxo-escuro sobre amarelo | 10,5 |
| Amarelo sobre roxo | 5,7 |
| Amarelo sobre branco | 1,4 (nunca usar em texto) |

Deixe o roxo dominar. Evite faixas ou blocos iguais de amarelo, branco e roxo lado a lado.

## Fontes

- **Lemonada** 700 (`@fontsource/lemonada`): nome e títulos de destaque
- **Figtree** (`@fontsource-variable/figtree`): todo o resto, como já está no design
