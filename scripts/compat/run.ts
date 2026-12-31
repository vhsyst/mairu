import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { runnerImport } from 'vite'

// Uso: npm run compat:vault               grava tests/vaults/<versão do package.json>
//      npm run compat:vault -- <pasta>    grava em outra pasta
//
// Rode uma vez por versão, com o código que será publicado.

const project = join(import.meta.dirname, '../..')
const { version } = JSON.parse(readFileSync(join(project, 'package.json'), 'utf8')) as { version: string }
const target = resolve(process.argv[2] ?? join(project, 'tests/vaults', version))

// O Vite resolve os imports sem extensão de `src/`, que o Node não aceita.
const { module } = await runnerImport<typeof import('./create-vault.ts')>(join(import.meta.dirname, 'create-vault.ts'), {
  root: project,
  configFile: false,
  logLevel: 'error',
})
await module.createVersionVault(target)
console.log(`Vault da versão ${version} gravado em ${target}`)
