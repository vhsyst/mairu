import { builtinModules } from 'node:module'
import boundaries from 'eslint-plugin-boundaries'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

// Mesma tabela do AGENTS.md: o que cada camada pode importar.
const LAYERS = {
  domain: [],
  application: ['domain'],
  infrastructure: ['application', 'domain'],
  main: ['application', 'infrastructure', 'shared'],
  preload: ['shared'],
  renderer: ['shared'],
  shared: [],
}

// Camadas puras: além dos próprios arquivos, só os pacotes listados.
function onlyPackages(layer, packages) {
  const rule = (allowed) => ({
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            regex: `^(?!\\.{1,2}(/|$)${allowed.map((name) => `|${name}$`).join('')})`,
            message: `A camada ${layer} não pode importar este pacote.`,
          },
        ],
      },
    ],
  })
  return [
    { files: [`src/${layer}/**/*.{ts,tsx}`], rules: rule(packages) },
    { files: [`src/${layer}/**/*.test.{ts,tsx}`], rules: rule([...packages, 'vitest']) },
  ]
}

export default defineConfig(
  globalIgnores(['out', 'dist', 'coverage', 'test-results', 'playwright-report']),
  tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': Object.keys(LAYERS).map((type) => ({ type, pattern: `src/${type}` })),
      'import/resolver': { node: { extensions: ['.ts', '.tsx', '.js', '.json'] } },
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message: 'A camada {{ from.element.types.[0] }} não pode importar {{ to.element.types.[0] }}.',
          policies: Object.entries(LAYERS)
            .filter(([, allowed]) => allowed.length > 0)
            .map(([type, allowed]) => ({
              from: { element: { type } },
              allow: { to: { element: { types: allowed } } },
            })),
        },
      ],
    },
  },
  onlyPackages('domain', ['ts-fsrs']),
  onlyPackages('application', []),
  onlyPackages('shared', []),
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['electron', 'better-sqlite3', ...builtinModules],
          patterns: [{ regex: '^(node:|electron/)', message: 'O renderer não acessa o sistema.' }],
        },
      ],
    },
  },
)
