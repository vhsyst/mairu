---
name: security
description: Procura vulnerabilidades nas versões dos pacotes e na lógica do código do Mairú, e sugere correções. Use quando o usuário pedir uma análise de segurança ou de vulnerabilidades.
argument-hint: "[pacotes|codigo|caminho]"
---

# Analisar a segurança

Esta skill **analisa e sugere**. Só mude código ou pacotes depois que o usuário aprovar.

Sem argumento, analise tudo. Com `pacotes` ou `codigo`, só essa parte. Com um caminho, só ele.

## Modelo de ameaça

O app é local e de um só usuário, mas o conteúdo do vault **não é confiável**: ele pode chegar por `git pull`, por um `.zip` ou por texto colado da internet. A pergunta central é: *um arquivo malicioso no vault consegue executar código, ler ou gravar fora da pasta, ou enviar dados?*

## 1. Pacotes

1. `npm audit --json` e `npm outdated --json`. Se não houver rede, diga que esta parte não foi verificada.
2. Para cada alerta, veja se o pacote vai para o app ou só é usado no desenvolvimento, e se o código afetado é alcançado.
3. Confira na página oficial se a versão do Electron ainda recebe correções. Ele inclui o Chromium, então é o pacote mais importante.
4. Procure pacotes sem uso, abandonados ou com scripts de instalação inesperados.
5. Leia as notas de versão antes de sugerir uma atualização maior. Nunca sugira `npm audit fix --force`.

O `ts-fsrs` tem versão fixa: atualizá-lo pode mudar os agendamentos. Trate como mudança de comportamento.

## 2. Código

**Electron**
- `contextIsolation` e `sandbox` ligados; `nodeIntegration` desligado; `webSecurity` ligado.
- CSP restritiva, sem `unsafe-eval` e sem origem remota.
- Navegação e abertura de janelas bloqueadas; permissões negadas por padrão.
- `shell.openExternal` só com `http` e `https`, após validar com `new URL()`.
- Cada canal IPC valida quem chamou e o formato dos dados. O preload expõe funções específicas, nunca o `ipcRenderer`.
- Fuses revisados no app empacotado.

**Arquivos**
- Todo caminho vindo do vault ou da interface é resolvido e conferido dentro do vault, também após seguir links simbólicos. Vale para `media://`, anexos e exclusão.
- A importação de `.zip` recusa caminhos com `..`, absolutos ou links, e limita tamanho e quantidade.
- A gravação é segura e não sobrescreve arquivo alterado por fora.

**Dados**
- SQL sempre com parâmetros, nunca com texto concatenado.
- Markdown sem HTML bruto; links `javascript:` e `file:` bloqueados; imagens remotas não são carregadas, pois vazariam acesso e quebrariam a RNF-01.
- YAML e JSON do vault validados por esquema, com limite de tamanho.
- Expressões regulares sobre texto do usuário sem risco de travar o app.

**Privacidade**
- Nenhuma chamada de rede do app. Logs sem conteúdo das notas.

## 3. Confirmar

Para cada suspeita, siga o dado da entrada até o ponto perigoso. Se possível, escreva um teste que demonstre o problema, usando um vault temporário. O que não for confirmado aparece como "a verificar", não como vulnerabilidade.

## 4. Relatar

Ordene por gravidade: crítica, alta, média, baixa. Para cada item:

- **Onde:** `arquivo:linha` ou pacote e versão
- **Problema:** o que um arquivo malicioso conseguiria fazer
- **Correção sugerida:** a versão exata, ou o trecho de código novo
- **Risco da correção:** o que pode quebrar e como testar

Termine com o que foi verificado e está correto, o que não foi verificado e quais correções fazer primeiro. Pergunte quais aplicar.

## 5. Aplicar, se aprovado

Uma correção por vez, com teste que falha antes e passa depois. Rode `npm run validate` a cada uma. Registre em `PROGRESS.md` o que ficou pendente.
