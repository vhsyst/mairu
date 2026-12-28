import { defineConfig } from '@playwright/test'

// Cada projeto abre uma versão do app: a compilada em out/ ou a empacotada em dist/.
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.spec.ts',
  timeout: 60_000,
  forbidOnly: true,
  reporter: 'list',
  projects: [{ name: 'compiled' }, { name: 'packaged' }],
})
