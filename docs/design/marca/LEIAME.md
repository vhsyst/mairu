# Marca oficial da Mairú

O desenho da vaquinha é da noiva do Victor. Os arquivos daqui são a versão em vetor da arte dela, com as mesmas formas. Não redesenhe, incline, estique ou simplifique. As artes recebidas estão em `original/`.

- `simbolo/`: só a cabeça
- `logo/`: cabeça com o nome ao lado, cabeça com o nome em cima (vertical) e só o nome
- `icone/`: ícone do app. O `pequeno` (até 48 px) só tem margem menor, e o `macos` tem a margem que o sistema pede
- `build/`: ícones para o electron-builder. Copie para a raiz do projeto

## Qual versão usar

| Final do nome | Onde usar | Manchas e chifres |
|---|---|---|
| `fundo-claro` | Branco e lilás claro | #6420C4 |
| `fundo-escuro` | Roxo Mairú (#6420C4) | #2E0F66 |
| `fundo-roxo-escuro` | Roxo-escuro (#2E0F66) e tema escuro | #6420C4 |
| `mono-roxo` | Uma cor, em fundo claro | sem manchas |
| `mono-branco` | Uma cor, em fundo roxo ou escuro | vazadas, mostram o fundo |

## Troca dos arquivos antigos

Os nomes são os mesmos do pacote `mairu-logo-mascote`, então basta substituir. Mudanças:

- Novos: todos os `fundo-roxo-escuro`. Antes, `fundo-escuro` servia para qualquer fundo escuro
- Saíram: a pasta `mascote/` e `mairu-icone-minimo`, porque não eram o desenho oficial. Apague-os do projeto
- `mairu-mascote-animada.svg` e `mairu-mascote-animada-clara.svg`, do design das telas, também saem. Só a cabeça oficial é usada
- As proporções mudaram um pouco: defina só a largura ou só a altura

## Cores e fontes: sem mudança

Roxo #6420C4, roxo-escuro #2E0F66, amarelo #FFD21E, lilás claro #F4EFFC, branco #FFFFFF. Lemonada 700 no nome e em títulos de destaque, Figtree no resto.
