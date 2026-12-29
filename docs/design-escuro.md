# Design do modo escuro

Complementa o `docs/design.md`. Layout, medidas, fontes, bordas e movimento são os mesmos do tema claro. Aqui está só o que muda: tons, sombras, arte da marca, escolha do tema e como ela fica salva.

Quando este arquivo e o `docs/design.md` divergirem sobre o tema escuro, vale este. Isso inclui a frase sobre não construir o seletor antes da hora: a hora é esta.

Imagens: `docs/design/telas-escuro/`. Prévia com movimento: `docs/design/previa-escuro.html`. Na prévia, o tema é trocado por um atributo e salvo no navegador. No app, siga as seções 2 e 5.

## 1. Direção

- O fundo é roxo quase preto, nunca preto ou cinza puro.
- Quanto mais alto o elemento, mais claro o tom: `canvas`, depois `surface`, depois `soft`.
- O bloco roxo de destaque (`inverse`) é igual nos dois temas. Continua um por tela.
- O roxo de ação vira lilás claro com texto roxo-escuro, porque o roxo original some no fundo escuro.
- O amarelo continua só como marca-texto, na parte atual da história e na marca.

## 2. Tokens

Junte ao CSS de tokens que já existe. Os nomes de cor são os mesmos, então os componentes não mudam. São novos apenas `done`, `raise`, `stack`, `elev-rest` e `elev-raised`.

```css
:root {
  color-scheme: light;
  --done: #E9DEFB;
  --raise: transparent;
  --stack: #C9B1F2;
  --elev-rest: 0 1px 2px rgb(46 15 102 / .05), 0 8px 24px rgb(46 15 102 / .07);
  --elev-raised: 0 2px 4px rgb(46 15 102 / .08), 0 20px 48px rgb(46 15 102 / .20);
}

@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --canvas: #150730;  --surface: #23104A;  --soft: #32196A;  --done: #1C0C3D;
    --ink: #F4EFFC;  --ink-2: #C9B1F2;
    --line: #32196A;  --line-strong: #9A7FD0;  --raise: #4A2C82;
    --accent: #C9B1F2;  --on-accent: #2E0F66;
    --bar: #5E4A8A;  --stack: #32196A;
    --elev-rest: 0 0 #0000;
    --elev-raised: 0 20px 48px rgb(0 0 0 / .55);
  }
}

@theme inline {
  --color-done: var(--done);
  --color-raise: var(--raise);
  --color-stack: var(--stack);
  --shadow-rest: var(--elev-rest);
  --shadow-raised: var(--elev-raised);
}
```

Três cuidados:

- **Ordem:** o bloco `@media` vem depois do `:root` do tema claro.
- **Sombras:** retire `--shadow-rest` e `--shadow-raised` do bloco `@theme` antigo. O Tailwind copia o valor da sombra para dentro da classe, então ali ela não muda com o tema. No `@theme inline`, muda.
- **Sem sombra** é `0 0 #0000`, e não `none`, porque o Tailwind junta várias sombras em uma lista.

Não mudam: `inverse`, `inverse-2`, `spot`, `on-inverse`, `on-inverse-2`, `line-inverse`, `mark` e `on-mark`.

### Contraste no escuro

Mínimo de 4,5 para texto e 3 para borda de controle.

| Combinação | Contraste |
|---|---|
| `ink` em `canvas` / `surface` / `soft` | 16,8 / 14,9 / 12,5 |
| `ink-2` em `canvas` / `surface` / `soft` | 10,0 / 8,9 / 7,5 |
| `on-accent` em `accent` | 8,0 |
| `on-inverse` em `inverse` | 8,2 |
| `on-mark` em `mark` | 10,5 |
| `line-strong` em `canvas` / `surface` / `soft` | 5,7 / 5,1 / 4,3 |

## 3. O que se comporta diferente

| Elemento | No escuro |
|---|---|
| Cards e painéis | Sem sombra. O tom `surface` separa do fundo. |
| Diálogo, popover e frente do flashcard | `shadow-raised` mais contorno interno de 1 px em `raise`. |
| Botão principal e item ativo do menu | Fundo `accent` lilás, texto e ícone `on-accent`. |
| Parte lida e história concluída | Fundo `done`, mais apagado que `surface`. |
| Pilha atrás do flashcard | Fundo `stack`: opacidade 1 e 0,55. No claro: 0,6 e 0,3. |
| Barras do gráfico | `bar`. A barra de hoje usa `accent`. |
| Marca-texto | Igual ao claro: `mark` com `on-mark`. |
| Pilha do "Deck do dia" | Igual ao claro. Os cards continuam brancos. |

## 4. Logo e vaquinha

Use a arte oficial de `docs/design/marca/`, sem alterar nenhum detalhe.

| Lugar | Claro | Escuro |
|---|---|---|
| Barra lateral | `mairu-logo-fundo-claro.svg` | `mairu-logo-fundo-roxo-escuro.svg` |
| Barra estreita e estados vazios | `mairu-cabeca-fundo-claro.svg` | `mairu-cabeca-fundo-roxo-escuro.svg` |
| Tela inicial, no painel roxo | `mairu-logo-vertical-fundo-escuro.svg` | o mesmo |
| Fim da revisão, no bloco roxo | `mairu-cabeca-fundo-escuro.svg` | o mesmo |

Troque pelo próprio HTML, sem estado no React:

```html
<picture>
  <source srcset="mairu-logo-fundo-roxo-escuro.svg" media="(prefers-color-scheme: dark)">
  <img src="mairu-logo-fundo-claro.svg" alt="Mairú">
</picture>
```

No código, importe os SVGs como os demais assets. Nunca use `filter`, `invert` ou opacidade para adaptar a arte. O ícone do app não muda.

## 5. Escolha do tema

Três opções: **Claro**, **Escuro** e **Igual ao sistema**. O padrão, na primeira vez, é "Igual ao sistema".

**Em Ajustes:** card "Aparência" com três miniaturas lado a lado, em um grupo de rádio (`fieldset`). Miniatura com raio de 24 px e proporção 16:11. A escolhida tem contorno de 3 px em `accent`, afastado 3 px. Abaixo de 680 px, viram uma lista. Texto de apoio: "A escolha vale para todos os vaults e continua ao reabrir o app." O item Ajustes fica no fim da barra lateral, acima do vault.

**No topo do painel:** botão redondo com sol no escuro e lua no claro. Ele troca para o oposto do que está na tela e salva "Claro" ou "Escuro". O nome acessível diz a ação: "Mudar para o tema claro" ou "Mudar para o tema escuro".

A troca vale na hora, sem reiniciar e sem perder o que está na tela, como um áudio tocando ou um formulário preenchido. Uma transição suave de até 240 ms é opcional, e não acontece com movimento reduzido.

## 6. Como fica salvo

O tema é da máquina, não do vault (`docs/formato-do-vault.md`). Fica na pasta de dados do app, `app.getPath('userData')`, no mesmo arquivo das outras preferências da máquina. Se ainda não houver um, crie `preferences.json`:

```json
{ "theme": "dark" }
```

Valores: `light`, `dark` e `system`. Não use `localStorage` nem o banco do vault.

**Ao abrir o app**, no processo principal e nesta ordem:

1. Leia a preferência depois do `app.whenReady()` e antes de criar a janela.
2. Defina `nativeTheme.themeSource` com o valor lido. É isso que faz o `prefers-color-scheme` do CSS, os menus e as bordas da janela seguirem a escolha.
3. Crie a janela com `backgroundColor` do tema: `#150730` no escuro e `#F4EFFC` no claro, conforme `nativeTheme.shouldUseDarkColors`. Sem isso, o app pisca em branco ao abrir.

**Ao trocar:**

1. A tela chama `window.mairu`, que só expõe ler e definir o tema.
2. O processo principal aceita apenas os três valores e recusa o resto.
3. Aplica em `nativeTheme.themeSource` e grava na mesma hora, sem esperar o app fechar. Grave em um arquivo temporário e renomeie, preservando as outras preferências.
4. Se a gravação falhar, o tema continua aplicado e a tela avisa que a escolha não foi salva.
5. No evento `updated` do `nativeTheme`, atualize o `backgroundColor` da janela e avise a tela, para o botão e as miniaturas acompanharem.

Arquivo ausente, corrompido ou com valor desconhecido: use `system`, sem travar e sem mostrar erro.

## 7. Está pronto quando

- [ ] Escolher Escuro, fechar o app por completo e reabrir: abre escuro, sem piscar em branco. O mesmo vale para Claro.
- [ ] Em "Igual ao sistema", mudar o tema do computador muda o app aberto.
- [ ] Trocar de vault, ou não ter nenhum aberto, não muda o tema.
- [ ] Com o arquivo de preferências corrompido, o app abre normalmente.
- [ ] Trocar o tema durante uma história não para o áudio nem perde texto digitado.
- [ ] Nenhuma cor fixa sobrou nos componentes. Só tokens.
- [ ] As telas batem com `docs/design/telas-escuro/` em 1360, 900 e 480 px, e o tema claro continua igual a antes.
- [ ] Foco do teclado visível nos dois temas.
