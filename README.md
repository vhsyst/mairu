<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/design/marca/mairu-logo-fundo-escuro.svg">
    <img src="docs/design/marca/mairu-logo-fundo-claro.svg" alt="Mairú" width="320">
  </picture>
</p>

<p align="center"><strong>English</strong> · <a href="README.pt-BR.md">Português</a></p>

Mairú is an offline desktop app for studying languages. You read and listen to stories in parts, highlight and take notes, create flashcards that the app schedules for review, and log your listening hours. Each language lives in a **vault**, a folder of ordinary files on your computer.

![Mairú home screen, with today's deck, the story in progress and the listening time of the week](docs/imagens/en/home.png)

## Install

Installers are on the [Releases](https://github.com/vhsyst/mairu/releases) page.

| System | Installer |
|---|---|
| Linux, 64-bit | `mairu-<version>-linux-x86_64.AppImage` |
| Windows, 64-bit | `mairu-<version>-win-x64.exe` |
| macOS | None. The app has not been tested there |

The Windows installer for 0.2.0 is not out yet. Until then, you can use [0.1.0](https://github.com/vhsyst/mairu/releases/tag/v0.1.0), which has fewer features, or [build the app](#run-the-code).

**On Linux,** make the file executable before opening it:

```bash
chmod +x mairu-*-linux-x86_64.AppImage
```

**On Windows,** you may see a warning about an unknown publisher. It appears because the installer is not signed with a paid certificate, so Windows cannot confirm who made it. If you downloaded it from the Releases page above and want to continue, click "More info" and then "Run anyway".

To update, open the new installer over the old version on Windows, or replace the AppImage on Linux. Your vaults and preferences stay where they are.

## Getting started

1. **Create a vault** for the language: choose "Create vault" and pick an empty folder. If you already have a vault, choose "Open folder".
2. **Add content.** In Stories, paste a text and split it into parts. In Decks, create a deck and its cards.
3. **Study from Home.** It shows today's cards, the story you stopped at and your listening time this week.

## What it does

### Stories in parts

Paste a text and split it into parts. The whole story and each part can have audio. You mark what you have read, and the app opens where you stopped. After finishing a story, you can read it again from the start without losing your notes.

![A story with audio, highlighted passages and the notes column](docs/imagens/en/story.png)

Select a passage with the mouse to highlight it, with or without a note. Sticky notes keep general remarks next to the text. If you edit the story, the highlights follow the text. If a passage with a note is gone, the note becomes a sticky note that quotes it.

### Reviews with FSRS

Today's deck has the cards that are due and up to 10 new ones. You flip the card and say how well you remembered it. The FSRS algorithm calculates the next date, aiming at 90% retention.

![The back of a card, with its audio and the four answers](docs/imagens/en/review.png)

A skipped card goes to "Review again today" and stays there until you remember it, even if that is only the next day. The study day changes at 4 a.m.

### Decks and cards

The front and back support Markdown, and each card can have audio with adjustable speed. You can link a deck to stories, browse it without affecting the reviews, and move a card to another deck without losing its history.

![A deck with its cards](docs/imagens/en/deck.png)

To attach audio, drop the file on a card, a story or a part. The app copies it into the vault. It accepts MP3, M4A, OGG, OPUS, WAV and FLAC.

### Search and filters

`Ctrl+F` searches the stories, cards, decks and notes of the vault, ignoring case and accents. Opening a result takes you to the word. The lists of stories, decks and cards also have their own filters.

![Search results for a word, in stories and cards](docs/imagens/en/search.png)

### Listening log (MAR)

MAR is what the app calls continuous listening to authentic content, such as podcasts and series, without pausing to translate. It happens outside the app. Here you write down the title or link, the duration, how much you understood from 1 to 5, and what stuck with you.

![MAR summary and list of sessions](docs/imagens/en/mar.png)

### Themes and languages

The theme can be light, dark or the same as your system. The interface is available in English, Portuguese, Spanish and Japanese. The Spanish and Japanese texts have not been reviewed by speakers of those languages yet, so corrections are welcome.

![Mairú home screen in the dark theme](docs/imagens/en/home-dark.png)

## Keyboard shortcuts

On macOS, use `Cmd` in place of `Ctrl`. Press `?` in the app to see this list.

| Where | Key | Action |
|---|---|---|
| Anywhere in a vault | `Ctrl+F` | Search the vault |
| | `R` | Replay the audio |
| | `E` | Edit the card or story |
| | `?` | Show the shortcuts |
| Review | `Space` | Flip the card |
| | `1` | Skip: I didn't remember |
| | `2`, `3`, `4` | Hard, Moderate, Easy |
| | `Ctrl+Z` | Undo the last answer |
| Browsing a deck | `←`, `→` | Previous and next card |
| Story | `Ctrl -`, `Ctrl +` | Smaller and larger text |
| | `Ctrl 0` | Reset the text size |

## Where your data lives

Everything you create stays in the vault folder that you chose:

```text
<vault>/
├── mairu.json                  name and review settings
├── stories/<story>/story.md
├── stories/<story>/notes/<id>.md
├── decks/<deck>/deck.md
├── decks/<deck>/cards/<id>.md
├── listening/<year>/<date>-<id>.md
├── history/<month>/<installation>.jsonl
└── audio/
```

- **Your files are the source of truth.** They are Markdown and JSON, readable without the app. The SQLite index is local and can be deleted and rebuilt.
- **Daily backup.** Once a day, the app copies the texts and history to another folder on the same computer and keeps the 7 most recent copies. Audio is not included. Settings shows the folder and how to restore a copy.
- **Ready for git.** Each installation writes to its own history file, so two computers do not conflict there. The app never runs git: that part is up to you.
- **No blind overwriting.** A file that is invalid or changed outside the app is reported, not replaced. What you delete goes to the system trash.
- **No network.** There is no account, cloud or telemetry. Links open in your browser.

The full format is in [docs/formato-do-vault.md](docs/formato-do-vault.md), in Portuguese.

## Run the code

You need Node 24 or later, and git, which one of the tests uses.

```bash
git clone https://github.com/vhsyst/mairu.git
cd mairu
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Opens the app in development, with data separate from the installed app |
| `npm run validate` | Checks types, lint and tests |
| `npm run build` | Compiles the app into `out/` |
| `npm run test:e2e` | Tests the compiled app from end to end. Run `build` first |
| `npm run perf` | Measures times with a vault of 500 stories and 20,000 cards |
| `npm run dist` | Creates the installer for the current system in `dist/` |
| `npm run test:package` | Repeats the end-to-end tests on the packaged app. Run `dist` first |

The app uses Electron, React, TypeScript, Tailwind, SQLite and `ts-fsrs`, in a hexagonal architecture. Lint checks the dependencies between layers.

| Folder | Role |
|---|---|
| `src/domain/` | Pure rules, without disk, database or clock |
| `src/application/` | One user action per file, and the interfaces |
| `src/infrastructure/` | Vault files, SQLite and audio |
| `src/main/` and `src/preload/` | Electron, windows and the bridge to the screen |
| `src/renderer/` | React screens, without access to disk or database |
| `src/shared/` | Types for communication between processes, and the interface texts |

## Contributing

Found a problem? Open an [issue](https://github.com/vhsyst/mairu/issues) with your system, the app version and the steps to repeat it. Don't attach your vault: it has your study data.

To change the code:

1. After `npm install`, run `git config core.hooksPath .githooks`, which turns on the commit message check.
2. Read [AGENTS.md](AGENTS.md), with the project rules, and [PROGRESS.md](PROGRESS.md), with what is done and what comes next.
3. To change a screen, follow the [design](docs/design.md). To change what is written to disk, follow the [vault format](docs/formato-do-vault.md).
4. Write the test along with the code and name the rule in it, as in `RN-27: is never due before the next study day`.
5. Before sending, run `npm run validate`. If you changed the interface, also run `npm run build` and `npm run test:e2e`.

Code and commits are in English, with titles in the form `type(scope): summary`, up to 100 characters. The project documents are in Brazilian Portuguese: [architecture](docs/arquitetura.md), [rules and requirements](docs/planejamento.md), [roadmap](docs/roadmap.md), [tasks](docs/tarefas.md) and [performance](docs/performance.md). New dependencies need a reason.

## License

The code is under the [MIT](LICENSE) license. The Mairú name, logo, mascot and icons are not covered by it: see [LICENSE-ARTWORK.md](LICENSE-ARTWORK.md).
