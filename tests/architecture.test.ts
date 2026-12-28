import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ESLint } from 'eslint'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// A tabela do AGENTS.md, repetida aqui de propósito: é o que o lint precisa cumprir.
const ALLOWED: Record<string, string[]> = {
  domain: [],
  application: ['domain'],
  infrastructure: ['application', 'domain'],
  main: ['application', 'infrastructure', 'shared'],
  preload: ['shared'],
  renderer: ['shared'],
  shared: [],
}
const layers = Object.keys(ALLOWED)

let project: string
let eslint: ESLint

async function brokenRules(layer: string, source: string, file = 'feature/probe.ts') {
  const [result] = await eslint.lintText(`import '${source}'\n`, {
    filePath: join(project, 'src', layer, file),
  })
  return result?.messages.map((message) => message.ruleId ?? message.message) ?? []
}

beforeAll(() => {
  // Projeto temporário com um arquivo por camada, para testar todas as combinações.
  project = mkdtempSync(join(tmpdir(), 'mairu-layers-'))
  for (const layer of layers) {
    mkdirSync(join(project, 'src', layer, 'feature'), { recursive: true })
    writeFileSync(join(project, 'src', layer, 'feature', 'target.ts'), 'export {}\n')
    writeFileSync(join(project, 'src', layer, 'feature', 'probe.ts'), 'export {}\n')
  }
  process.env['ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH'] = project
  eslint = new ESLint({ cwd: project, overrideConfigFile: resolve('eslint.config.js') })
})

afterAll(() => {
  delete process.env['ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH']
  rmSync(project, { recursive: true, force: true })
})

describe('imports between layers', () => {
  const pairs = layers.flatMap((from) => layers.map((to) => ({ from, to })))

  it.each(pairs)('$from -> $to', async ({ from, to }) => {
    const allowed = from === to || ALLOWED[from]?.includes(to)
    expect(await brokenRules(from, `../../${to}/feature/target`)).toEqual(
      allowed ? [] : ['boundaries/dependencies'],
    )
  })
})

describe('imports of packages', () => {
  it.each([
    ['domain', 'electron'],
    ['domain', 'node:fs'],
    ['domain', 'better-sqlite3'],
    ['application', 'node:fs'],
    ['shared', 'electron'],
    ['renderer', 'electron'],
    ['renderer', 'node:fs'],
    ['renderer', 'fs'],
    ['renderer', 'better-sqlite3'],
  ])('%s cannot import %s', async (layer, source) => {
    expect(await brokenRules(layer, source)).toEqual(['no-restricted-imports'])
  })

  it.each([
    ['domain', 'ts-fsrs'],
    ['infrastructure', 'better-sqlite3'],
    ['main', 'electron'],
    ['preload', 'electron'],
    ['renderer', 'react'],
  ])('%s can import %s', async (layer, source) => {
    expect(await brokenRules(layer, source)).toEqual([])
  })

  it('only domain tests can import vitest', async () => {
    expect(await brokenRules('domain', 'vitest')).toEqual(['no-restricted-imports'])
    expect(await brokenRules('domain', 'vitest', 'feature/probe.test.ts')).toEqual([])
  })
})
