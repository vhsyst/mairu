---
name: review-frontend
description: Revisa a organização do código e as boas práticas de frontend do Mairú (React, TypeScript, Tailwind, acessibilidade). Use quando o usuário pedir uma revisão de código, de organização ou da interface.
argument-hint: "[caminho|tudo]"
---

# Revisar organização e frontend

Sem argumento, revise as mudanças sem commit. Se não houver, revise o último commit. Com um caminho, só ele. Com `tudo`, `src/` inteiro, uma pasta por vez.

Leia o código em volta antes de criticar. Siga o padrão que o projeto já usa, a menos que ele seja o problema.

## O que verificar

**Organização**
- Cada arquivo está na camada certa, conforme `docs/arquitetura.md`. Regra de negócio fica em `src/domain/`, não em componente, ação ou consulta.
- As importações respeitam a tabela do `AGENTS.md`. O `renderer` só importa de `shared`.
- Portas existem só para arquivos, índice, relógio e áudio.
- Arquivos agrupados por função do app (`review`, `stories`, `listening`), com nomes em inglês que dizem o que fazem.
- Um arquivo com mais de um motivo para mudar deve ser dividido. Duas cópias parecidas ainda podem ser aceitáveis; três pedem extração.
- Sem código morto, comentário que repete o código ou abstração usada uma só vez.

**React**
- Componente com uma responsabilidade. A lógica de tela fica em hooks.
- Nada de estado que pode ser calculado de outro estado.
- `useEffect` só para sincronizar com algo externo, sempre com limpeza. Áudio e ouvintes são os casos típicos.
- Chaves de lista com o id do item, nunca o índice.
- Zustand só para estado compartilhado, com seletores específicos.
- `memo`, `useMemo` e `useCallback` só com medição que justifique.

**TypeScript**
- Sem `any`, sem `as` para calar erro, sem `!` sem motivo.
- Estados impossíveis não são representáveis: use uniões, não vários booleanos.
- Dados que chegam do IPC têm tipo compartilhado.

**Interface**
- Toda tela trata carregando, vazio, erro e conteúdo longo.
- Funciona a partir de 480 px (RNF-06) e com a fonte ampliada (RF-14).
- Cores e espaços vêm do tema do Tailwind, sem valores soltos repetidos.
- Ação destrutiva pede confirmação e diz o que será perdido.

**Acessibilidade (RNF-08)**
- Botão é `<button>`, campo tem rótulo, ícone sozinho tem nome acessível.
- Tudo funciona pelo teclado, com foco visível. Popup devolve o foco ao fechar.
- Informação não depende só de cor. Contraste AA.

**Testes**
- Regras têm teste no domínio, com o código da RN. Testes de tela verificam o que o usuário vê, não detalhes internos.

## Como relatar

Rode `npm run validate` e, se a interface mudou, abra o app e veja as telas afetadas em janela larga e estreita. Se não conseguir abrir, diga isso.

Separe em três grupos:

1. **Corrigir:** causa erro, quebra uma regra ou impede o uso
2. **Melhorar:** dificulta a manutenção
3. **Opcional:** preferência, no máximo três itens

Cada item traz `arquivo:linha`, o problema concreto e a mudança sugerida. Não invente itens para preencher: "nada a corrigir" é uma resposta válida.

Pergunte quais aplicar. Ao aplicar, não mude o comportamento junto com a organização, e rode `npm run validate` no fim.
