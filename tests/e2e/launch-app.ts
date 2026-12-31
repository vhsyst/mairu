import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron, type ElectronApplication } from '@playwright/test'

const ROOT = join(import.meta.dirname, '../..')

/** O app empacotado. `MAIRU_APP_PATH` testa outra cópia, como a instalada. */
function findPackagedApp(): string {
  const custom = process.env['MAIRU_APP_PATH']
  if (custom) {
    if (!existsSync(custom)) throw new Error(`MAIRU_APP_PATH não existe: ${custom}`)
    return custom
  }
  const dist = join(ROOT, 'dist')
  const files = existsSync(dist) ? readdirSync(dist) : []
  const appImage = files.find((file) => file.endsWith('.AppImage'))
  const path = process.platform === 'linux' ? appImage && join(dist, appImage) : join(dist, 'win-unpacked', 'mairu.exe')
  if (!path || !existsSync(path)) throw new Error('App empacotado não encontrado em dist/. Rode antes: npm run dist')
  return path
}

function findCompiledEntry(): string {
  const entry = join(ROOT, 'out', 'main', 'index.js')
  if (!existsSync(entry)) throw new Error('App compilado não encontrado em out/. Rode antes: npm run build')
  return ROOT
}

export interface LaunchedApp {
  app: ElectronApplication
  close(): Promise<void>
}

/**
 * Abre o app com uma pasta de dados temporária, sem tocar nos dados reais do usuário. Com `dataFolder`,
 * usa essa pasta e não a apaga, para poder reabrir o app. Sem preferências, começa no claro e em
 * português: o resultado não pode depender do tema nem do idioma do computador.
 */
export async function launchApp(packaged: boolean, dataFolder?: string): Promise<LaunchedApp> {
  const target = packaged ? { executablePath: findPackagedApp() } : { args: [findCompiledEntry()] }
  const userData = dataFolder ?? mkdtempSync(join(tmpdir(), 'mairu-e2e-'))
  const preferences = join(userData, 'preferences.json')
  if (!existsSync(preferences)) writeFileSync(preferences, '{"theme":"light","language":"pt-BR"}')
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] =>
        entry[1] !== undefined &&
        !['ELECTRON_RENDERER_URL', 'ELECTRON_RUN_AS_NODE'].includes(entry[0]),
    ),
  )
  const removeUserData = () => {
    if (!dataFolder) rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  try {
    const app = await _electron.launch({
      ...target,
      args: [...(target.args ?? []), `--user-data-dir=${userData}`],
      env,
      // Sem isto, o Playwright ignoraria o tema escolhido no app.
      colorScheme: null,
    })
    return {
      app,
      close: async () => {
        await app.close()
        removeUserData()
      },
    }
  } catch (error) {
    removeUserData()
    throw error
  }
}
